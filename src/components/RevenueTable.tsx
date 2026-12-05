import React, { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  ColumnDef,
  flexRender,
  SortingState,
} from '@tanstack/react-table';
import { motion } from 'motion/react';
import { CustomerWithCalculations, CustomerStatus } from '../types/customer';
import { StatusBadge } from './StatusBadge';
import { formatRupiah, formatPercent } from '../helpers/currency';
import { getTierProgress } from '../helpers/tierCalculator';
import { parseTanggalPasang } from '../helpers/dateFormatter';
import {
  Search,
  ArrowUpDown,
  Eye,
  Edit3,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Download,
  Plus,
  Calendar,
  Zap,
  PlusCircle,
  X,
  CalendarDays,
  Sparkles,
  Trophy,
  Coins,
  UserCheck,
  DollarSign,
  Lock,
  UserPlus,
} from 'lucide-react';

interface RevenueTableProps {
  data: CustomerWithCalculations[];
  onView: (customer: CustomerWithCalculations) => void;
  onEdit: (customer: CustomerWithCalculations) => void;
  onDelete: (id: string) => void;
  onAddClick: () => void;
  onQuickAddClick: () => void;
  onAddClickWithDate?: (dateIso: string) => void;
  selectedMonthExternal?: string;
  selectedYearExternal?: string;
  isLoggedIn?: boolean;
  onOpenAuth?: () => void;
}

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const RevenueTable: React.FC<RevenueTableProps> = ({
  data,
  onView,
  onEdit,
  onDelete,
  onAddClick,
  onQuickAddClick,
  onAddClickWithDate,
  selectedMonthExternal,
  selectedYearExternal,
  isLoggedIn = false,
  onOpenAuth,
}) => {
  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'tanggalPasang', desc: true },
  ]);
  const [guestLockFeature, setGuestLockFeature] = useState<string | null>(null);

  const sortValue = useMemo(() => {
    if (!sorting || sorting.length === 0) return 'tanggalPasang_desc';
    const current = sorting[0];
    if (current.id === 'tanggalPasang') {
      return current.desc ? 'tanggalPasang_desc' : 'tanggalPasang_asc';
    }
    if (current.id === 'packagePrice' || current.id === 'grossContract') {
      return current.desc ? 'packagePrice_desc' : 'packagePrice_asc';
    }
    if (current.id === 'namaPelanggan') {
      return current.desc ? 'namaPelanggan_desc' : 'namaPelanggan_asc';
    }
    return 'tanggalPasang_desc';
  }, [sorting]);

  const handleSortSelectChange = (val: string) => {
    switch (val) {
      case 'tanggalPasang_desc':
        setSorting([{ id: 'tanggalPasang', desc: true }]);
        break;
      case 'tanggalPasang_asc':
        setSorting([{ id: 'tanggalPasang', desc: false }]);
        break;
      case 'packagePrice_asc':
        setSorting([{ id: 'packagePrice', desc: false }]);
        break;
      case 'packagePrice_desc':
        setSorting([{ id: 'packagePrice', desc: true }]);
        break;
      case 'namaPelanggan_asc':
        setSorting([{ id: 'namaPelanggan', desc: false }]);
        break;
      case 'namaPelanggan_desc':
        setSorting([{ id: 'namaPelanggan', desc: true }]);
        break;
      default:
        setSorting([{ id: 'tanggalPasang', desc: true }]);
    }
  };

  // Persistent pagination state
  const [pagination, setPagination] = useState(() => {
    let initialPageSize = 10;
    try {
      const saved = localStorage.getItem('revenue_table_page_size');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if ([10, 50, 100].includes(parsed)) {
          initialPageSize = parsed;
        }
      }
    } catch (e) {
      // ignore
    }
    return {
      pageIndex: 0,
      pageSize: initialPageSize,
    };
  });

  // Modal for creating/selecting a skipped month
  const [isMonthModalOpen, setIsMonthModalOpen] = useState(false);
  const [modalSelectedMonth, setModalSelectedMonth] = useState<string>(new Date().getMonth().toString());
  const [modalSelectedYear, setModalSelectedYear] = useState<string>(new Date().getFullYear().toString());

  // React to external month/year selection if passed from parent
  React.useEffect(() => {
    if (selectedMonthExternal !== undefined) {
      setMonthFilter(selectedMonthExternal);
    }
    if (selectedYearExternal !== undefined) {
      setYearFilter(selectedYearExternal);
    }
  }, [selectedMonthExternal, selectedYearExternal]);

  // Filtered data by status, month, year
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      // 1. Status Filter
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }

      // 2. Month Filter
      if (monthFilter !== 'ALL') {
        const targetMonth =
          monthFilter === 'CURRENT'
            ? new Date().getMonth()
            : parseInt(monthFilter, 10);

        if (item.tanggalPasang && item.tanggalPasang !== '-') {
          const parsed = parseTanggalPasang(item.tanggalPasang);
          if (!parsed || parsed.monthIndex !== targetMonth) return false;
        } else {
          return false;
        }
      }

      // 3. Year Filter
      if (yearFilter !== 'ALL') {
        if (item.tanggalPasang && item.tanggalPasang !== '-') {
          const parsed = parseTanggalPasang(item.tanggalPasang);
          if (!parsed || parsed.year.toString() !== yearFilter) return false;
        } else {
          return false;
        }
      }

      return true;
    });
  }, [data, statusFilter, monthFilter, yearFilter]);

  // Dynamic Tier & Commission Calculations for Filtered Data
  const activeClosingCount = useMemo(() => {
    return filteredData.filter((item) => item.status === 'Aktif').length;
  }, [filteredData]);

  const activeNetRevenue = useMemo(() => {
    return filteredData
      .filter((item) => item.status === 'Aktif')
      .reduce((sum, item) => sum + item.monthlyNetRevenue, 0);
  }, [filteredData]);

  const tierProgress = useMemo(() => {
    return getTierProgress(activeClosingCount, activeNetRevenue);
  }, [activeClosingCount, activeNetRevenue]);

  const { currentTier, nextTier, closingNeeded, revenueNeeded, isMaxTier } = tierProgress;

  const totalKomisiEstimasi = useMemo(() => {
    return filteredData
      .filter((item) => item.status === 'Aktif')
      .reduce((sum, item) => sum + item.estimasiKomisi, 0);
  }, [filteredData]);

  // Calculate totals for bottom summary row
  const totals = useMemo(() => {
    return filteredData.reduce(
      (acc, item) => {
        acc.gross += item.grossContract;
        acc.ppn += item.ppn;
        acc.netContract += item.netContract;
        acc.monthlyNetRevenue += item.monthlyNetRevenue;
        acc.insentif25 += item.monthlyNetRevenue * 0.25;
        acc.insentif30 += item.monthlyNetRevenue * 0.30;
        acc.insentif35 += item.monthlyNetRevenue * 0.35;
        acc.komisi += item.estimasiKomisi;
        return acc;
      },
      {
        gross: 0,
        ppn: 0,
        netContract: 0,
        monthlyNetRevenue: 0,
        insentif25: 0,
        insentif30: 0,
        insentif35: 0,
        komisi: 0,
      }
    );
  }, [filteredData]);

  // Define TanStack Table columns
  const columns = useMemo<ColumnDef<CustomerWithCalculations>[]>(
    () => [
      {
        id: 'no',
        header: 'No',
        cell: (info) => {
          const { pageIndex, pageSize } = info.table.getState().pagination;
          const visibleRows = info.table.getRowModel().rows;
          const rowPos = visibleRows.findIndex((r) => r.id === info.row.id);
          const displayNo = pageIndex * pageSize + (rowPos >= 0 ? rowPos : 0) + 1;
          return (
            <span className="text-slate-400 font-mono text-[11px]">
              {displayNo}
            </span>
          );
        },
      },
      {
        accessorKey: 'namaPelanggan',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold hover:text-blue-600 transition-colors"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Pelanggan & ID
            <ArrowUpDown className="w-3 h-3 text-slate-400" />
          </button>
        ),
        cell: (info) => (
          <div className="leading-tight">
            <div className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[130px]">
              {info.getValue() as string}
            </div>
            <div className="font-mono text-slate-400 text-[10px]">
              {info.row.original.nomorInternet}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'tanggalPasang',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold hover:text-blue-600 transition-colors"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Tgl Aktif
            <ArrowUpDown className="w-3 h-3 text-slate-400" />
          </button>
        ),
        sortingFn: (rowA, rowB, columnId) => {
          const valA = rowA.getValue(columnId) as string;
          const valB = rowB.getValue(columnId) as string;
          const pA = parseTanggalPasang(valA);
          const pB = parseTanggalPasang(valB);
          if (!pA && !pB) return 0;
          if (!pA) return -1;
          if (!pB) return 1;
          const timeA = new Date(pA.year, pA.monthIndex, pA.day).getTime();
          const timeB = new Date(pB.year, pB.monthIndex, pB.day).getTime();
          return timeA - timeB;
        },
        cell: (info) => (
          <span className="text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap text-[11px]">
            {info.getValue() as string}
          </span>
        ),
      },
      {
        accessorKey: 'packageName',
        header: 'Paket & Speed',
        cell: (info) => (
          <span className="text-slate-800 dark:text-slate-200 font-semibold truncate max-w-[130px] block">
            {info.getValue() as string}
          </span>
        ),
      },
      {
        accessorKey: 'periode',
        header: 'Periode',
        cell: (info) => (
          <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-semibold whitespace-nowrap">
            {info.getValue() as string}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: (info) => <StatusBadge status={info.getValue() as CustomerStatus} />,
      },
      {
        accessorKey: 'packagePrice',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold hover:text-blue-600 transition-colors ml-auto"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Perbulan
            <ArrowUpDown className="w-3 h-3 text-slate-400" />
          </button>
        ),
        cell: (info) => (
          <div className="text-right font-medium text-slate-600 dark:text-slate-400">
            {formatRupiah(info.getValue() as number)}
          </div>
        ),
      },
      {
        accessorKey: 'grossContract',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold hover:text-blue-600 transition-colors ml-auto"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Harga 
            <ArrowUpDown className="w-3 h-3 text-slate-400" />
          </button>
        ),
        cell: (info) => (
          <div className="text-right font-medium text-slate-700 dark:text-slate-300">
            {formatRupiah(info.getValue() as number)}
          </div>
        ),
      },
      {
        accessorKey: 'ppn',
        header: 'PPN (11%)',
        cell: (info) => (
          <div className="text-right font-medium text-slate-500 dark:text-slate-400">
            {formatRupiah(info.getValue() as number)}
          </div>
        ),
      },
      {
        accessorKey: 'monthlyNetRevenue',
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-bold text-blue-700 dark:text-blue-300 hover:underline transition-colors ml-auto"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Net Revenue
            <ArrowUpDown className="w-3 h-3" />
          </button>
        ),
        cell: (info) => (
          <div className="text-right font-mono font-bold text-blue-700 dark:text-blue-300 bg-blue-50/80 dark:bg-blue-950/60 px-2 py-0.5 rounded-lg border border-blue-200/60 dark:border-blue-900/40">
            {formatRupiah(info.getValue() as number)}
          </div>
        ),
      },
      {
        id: 'insentif25',
        header: () => <span className="uppercase text-amber-700 dark:text-amber-300 font-bold">INSENTIF 25%</span>,
        cell: (info) => (
          <div className="text-right font-medium text-slate-700 dark:text-slate-300">
            {formatRupiah(info.row.original.monthlyNetRevenue * 0.25)}
          </div>
        ),
      },
      {
        id: 'insentif30',
        header: () => <span className="uppercase text-indigo-700 dark:text-indigo-300 font-bold">INSENTIF 30%</span>,
        cell: (info) => (
          <div className="text-right font-medium text-slate-700 dark:text-slate-300">
            {formatRupiah(info.row.original.monthlyNetRevenue * 0.30)}
          </div>
        ),
      },
      {
        id: 'insentif35',
        header: () => <span className="uppercase text-emerald-700 dark:text-emerald-300 font-bold">INSENTIF 35%</span>,
        cell: (info) => (
          <div className="text-right font-semibold text-emerald-700 dark:text-emerald-400">
            {formatRupiah(info.row.original.monthlyNetRevenue * 0.35)}
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        cell: (info) => (
          <div className="flex items-center gap-0.5 justify-end">
            <button
              onClick={() => onView(info.row.original)}
              title="Lihat Detail"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onEdit(info.row.original)}
              title="Edit Data"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-amber-600 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(info.row.original.id)}
              title="Hapus"
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [onView, onEdit, onDelete]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      globalFilter,
      sorting,
      pagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: (updater) => {
      setPagination((old) => {
        const next = typeof updater === 'function' ? updater(old) : updater;
        if (next.pageSize !== old.pageSize) {
          try {
            localStorage.setItem('revenue_table_page_size', next.pageSize.toString());
          } catch (e) {
            // ignore
          }
        }
        return next;
      });
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  // Export CSV helper
  const handleExportCSV = () => {
    const headers = [
      'No',
      'Nama Pelanggan',
      'No Internet',
      'Tanggal Aktif',
      'Paket',
      'Periode',
      'Status',
      'Harga Bulanan',
      'Gross Contract',
      'PPN',
      'Net Revenue',
      'Insentif 25%',
      'Insentif 30%',
      'Insentif 35%',
    ];

    const csvRows = filteredData.map((c, idx) => [
      idx + 1,
      `"${c.namaPelanggan.replace(/"/g, '""')}"`,
      c.nomorInternet,
      c.tanggalPasang,
      `"${c.packageName}"`,
      c.periode,
      c.status,
      c.packagePrice,
      c.grossContract,
      c.ppn,
      c.monthlyNetRevenue,
      c.monthlyNetRevenue * 0.25,
      c.monthlyNetRevenue * 0.30,
      c.monthlyNetRevenue * 0.35,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `financial_ledger_revenue_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Cards Summary Above Table: Total SA & Tier + Total Estimasi Komisi */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Total SA & Tier (Otomatis Berubah) */}
        <div className="p-4 sm:p-5 bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/60 rounded-xl">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                  Total SA &amp; Sales Tier
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xl font-bold font-mono text-slate-900 dark:text-white leading-none">
                    {activeClosingCount} <span className="text-xs font-semibold font-sans text-slate-500 dark:text-slate-400">SA Aktif</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Auto-updating Tier Badge */}
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                Tier Otomatis
              </span>
              <span className="px-3 py-1 bg-blue-600 dark:bg-blue-500 text-white text-xs font-bold rounded-xl border border-blue-500/40 flex items-center gap-1.5 shadow-xs">
                <Trophy className="w-3.5 h-3.5 fill-current text-amber-300" />
                {currentTier.name} ({currentTier.inc1Percent}%)
              </span>
            </div>
          </div>

          <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-1">
            <span>
              Net Rev: <strong className="font-mono text-slate-900 dark:text-slate-100">{formatRupiah(activeNetRevenue)}</strong>
            </span>
            {isMaxTier ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                ★ Tier Maksimal (Tier 3)
              </span>
            ) : (
              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                {closingNeeded > 0 ? `Butuh +${closingNeeded} SA` : ''} {revenueNeeded > 0 ? `& +${formatRupiah(revenueNeeded)}` : ''} ke {nextTier?.name}
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Total Estimasi Komisi */}
        <div className="p-4 sm:p-5 bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-xs flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/60 rounded-xl">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                  Total Estimasi Komisi
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 leading-none">
                    {formatRupiah(totalKomisiEstimasi)}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 text-[11px] font-semibold">
              {currentTier.inc1Percent}% dari Net Revenue
            </div>
          </div>

          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
            <span>Kalkulasi komisi berdasarkan {currentTier.name} ({currentTier.inc1Percent}%)</span>
            <span className="text-slate-700 dark:text-slate-300 font-semibold font-mono shrink-0">
              {filteredData.length} Total Data
            </span>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl shadow-xs p-4 sm:p-5 space-y-4">
        {/* Table Toolbar */}
        <div className="flex flex-col sm:flex-row items-start justify-between gap-3 text-xs sm:text-sm">
          {/* Left: Total records badge & Rows per page selector */}
          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-nowrap">
            <span className="h-9 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/90 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 whitespace-nowrap shrink-0 inline-flex items-center">
              {filteredData.length} Data Revenue
            </span>

            {/* Page size dropdown (10, 50, 100) */}
            <div className="h-9 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl px-2.5 whitespace-nowrap shrink-0">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">Baris:</span>
              <select
                value={table.getState().pagination.pageSize}
                onChange={(e) => table.setPageSize(Number(e.target.value))}
                className="bg-transparent text-xs text-slate-700 dark:text-slate-200 focus:outline-hidden cursor-pointer font-semibold whitespace-nowrap"
              >
                <option value={10}>10 Data</option>
                <option value={50}>50 Data</option>
                <option value={100}>100 Data (Maks)</option>
              </select>
            </div>
          </div>

          {/* Right: Search, Month Filter, Status Filter, Export, Quick Add & Add Button */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {/* Search Box */}
            <div className="relative flex-1 sm:flex-initial h-9">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari pelanggan / ID..."
                value={globalFilter ?? ''}
                onChange={(e) => setGlobalFilter(e.target.value)}
                className="h-9 w-full sm:w-52 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:text-slate-200 font-medium transition-all"
              />
            </div>

            {/* Sort Selector Dropdown */}
            <div className="h-9 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3">
              <ArrowUpDown className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <select
                value={sortValue}
                onChange={(e) => handleSortSelectChange(e.target.value)}
                className="bg-transparent text-xs text-slate-700 dark:text-slate-200 focus:outline-hidden cursor-pointer font-semibold"
              >
                <option value="tanggalPasang_desc">Tgl Aktif (Terbaru)</option>
                <option value="tanggalPasang_asc">Tgl Aktif (Terlama)</option>
                <option value="packagePrice_asc">Paket (Termurah)</option>
                <option value="packagePrice_desc">Paket (Termahal)</option>
                <option value="namaPelanggan_asc">Nama (A - Z)</option>
                <option value="namaPelanggan_desc">Nama (Z - A)</option>
              </select>
            </div>

            {/* Filter Month Dropdown */}
            <div className="h-9 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="bg-transparent text-xs text-slate-700 dark:text-slate-200 focus:outline-hidden cursor-pointer font-semibold"
              >
                <option value="ALL">Semua Bulan</option>
                <option value="CURRENT">
                  Bulan Ini ({MONTH_NAMES[new Date().getMonth()]})
                </option>
                {MONTH_NAMES.map((name, idx) => (
                  <option key={idx} value={idx.toString()}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Status Dropdown */}
            <div className="h-9 flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-xs text-slate-700 dark:text-slate-200 focus:outline-hidden cursor-pointer font-semibold"
              >
                <option value="ALL">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Refund">Refund</option>
                <option value="Dismantle">Dismantle</option>
              </select>
            </div>

            {/* Button: Buat Bulan Terlewat */}
            <button
              onClick={() => {
                if (!isLoggedIn) {
                  setGuestLockFeature('Buat / Pilih Bulan Terlewat');
                  return;
                }
                setIsMonthModalOpen(true);
              }}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 rounded-xl transition-all cursor-pointer shrink-0"
              title={isLoggedIn ? "Buat atau pilih tabel untuk bulan yang terlewat" : "Fitur Terkunci (Khusus Akun Login)"}
            >
              <PlusCircle className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Bulan Terlewat</span>
              {!isLoggedIn && <Lock className="w-3.5 h-3.5 text-amber-500 ml-0.5 shrink-0" />}
            </button>

            {/* Export CSV */}
            <button
              onClick={() => {
                if (!isLoggedIn) {
                  setGuestLockFeature('Export Data CSV');
                  return;
                }
                handleExportCSV();
              }}
              className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200/80 dark:border-slate-700/80 transition-colors cursor-pointer"
              title={isLoggedIn ? "Export data ke CSV" : "Fitur Terkunci (Khusus Akun Login)"}
            >
              <Download className="w-3.5 h-3.5" />
              Export
              {!isLoggedIn && <Lock className="w-3.5 h-3.5 text-amber-500 ml-0.5 shrink-0" />}
            </button>

            {/* Quick Add Button */}
            <button
              onClick={() => {
                if (!isLoggedIn) {
                  setGuestLockFeature('Tambah Data Cepat (Quick Add)');
                  return;
                }
                onQuickAddClick();
              }}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
              title={isLoggedIn ? "Pembuatan cepat multiple data" : "Fitur Terkunci (Khusus Akun Login)"}
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              Quick Add
              {!isLoggedIn && <Lock className="w-3.5 h-3.5 text-amber-100 ml-0.5 shrink-0" />}
            </button>

            {/* Add Customer Button */}
            <button
              onClick={onAddClick}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Data
            </button>
          </div>
        </div>

        {/* Responsive Table Wrapper */}
        <div className="overflow-x-auto border border-slate-200/80 dark:border-slate-800/80 rounded-xl bg-white dark:bg-[#0F172A]">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            {/* Sticky Header */}
            <thead className="bg-slate-50/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="h-[42px]">
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-2.5 py-2 whitespace-nowrap text-xs font-semibold border-r border-slate-200/50 dark:border-slate-800/50 last:border-r-0"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60 text-slate-800 dark:text-slate-200 font-medium">
              {table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="h-[42px] hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="px-2.5 py-2 whitespace-nowrap border-r border-slate-200/40 dark:border-slate-800/40 last:border-r-0"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="text-center py-12 px-4 text-slate-400 dark:text-slate-500 text-xs sm:text-sm"
                  >
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/20">
                        <CalendarDays className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm sm:text-base">
                          Tabel Revenue {monthFilter !== 'ALL' ? MONTH_NAMES[parseInt(monthFilter, 10)] || '' : ''} {yearFilter !== 'ALL' ? yearFilter : ''} Masih Kosong
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Belum ada entri pelanggan untuk periode ini. Anda dapat mulai menambahkan transaksi baru.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          onClick={() => {
                            const mStr = monthFilter !== 'ALL' ? String(Number(monthFilter) + 1).padStart(2, '0') : '01';
                            const yStr = yearFilter !== 'ALL' ? yearFilter : new Date().getFullYear().toString();
                            const dateIso = `${yStr}-${mStr}-01`;
                            if (onAddClickWithDate) {
                              onAddClickWithDate(dateIso);
                            } else {
                              onAddClick();
                            }
                          }}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Tambah Data di Bulan Ini</span>
                        </button>
                        <button
                          onClick={() => {
                            setMonthFilter('ALL');
                            setYearFilter('ALL');
                          }}
                          className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                        >
                          Tampilkan Semua Bulan
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>

            {/* MANDATORY TOTAL ROW AT BOTTOM */}
            <tfoot className="bg-slate-100/90 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-bold border-t border-slate-200 dark:border-slate-700 text-xs sm:text-sm">
              <tr className="h-[42px]">
                <td colSpan={7} className="px-2.5 py-2 text-right font-bold uppercase tracking-wide text-xs text-slate-700 dark:text-slate-200">
                  Total Keseluruhan:
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-slate-900 dark:text-slate-100 font-bold">
                  {formatRupiah(totals.gross)}
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-slate-600 dark:text-slate-400">
                  {formatRupiah(totals.ppn)}
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-blue-800 dark:text-blue-300 bg-blue-100/70 dark:bg-blue-950/80 font-bold">
                  {formatRupiah(totals.monthlyNetRevenue)}
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-amber-800 dark:text-amber-300 font-bold">
                  {formatRupiah(totals.insentif25)}
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-indigo-800 dark:text-indigo-300 font-bold">
                  {formatRupiah(totals.insentif30)}
                </td>
                <td className="px-2.5 py-2 text-right font-mono text-emerald-800 dark:text-emerald-300 font-bold">
                  {formatRupiah(totals.insentif35)}
                </td>
                <td className="px-2.5 py-2"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Pagination Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 text-[11px] text-slate-500 dark:text-slate-400">
        <div>
          Menampilkan{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {table.getState().pagination.pageIndex *
              table.getState().pagination.pageSize +
              1}
          </span>{' '}
          sampai{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {Math.min(
              (table.getState().pagination.pageIndex + 1) *
                table.getState().pagination.pageSize,
              filteredData.length
            )}
          </span>{' '}
          dari{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {filteredData.length}
          </span>{' '}
          entri
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Rows per page selector */}
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-500 dark:text-slate-400">Tampilkan:</span>
            <select
              value={table.getState().pagination.pageSize}
              onChange={(e) => table.setPageSize(Number(e.target.value))}
              className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 font-semibold focus:outline-hidden cursor-pointer text-[11px]"
            >
              <option value={10}>10 Data</option>
              <option value={50}>50 Data</option>
              <option value={100}>100 Data (Maks)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-medium">
              Halaman {table.getState().pagination.pageIndex + 1} dari{' '}
              {table.getPageCount() || 1}
            </span>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal: Buat / Pilih Bulan Terlewat */}
      {isMonthModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                    Buat / Pilih Bulan Terlewat
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Pilih periode bulan dan tahun untuk membuka atau mengisi tabel revenue.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsMonthModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                  Pilih Bulan Terlewat
                </label>
                <select
                  value={modalSelectedMonth}
                  onChange={(e) => setModalSelectedMonth(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                >
                  {MONTH_NAMES.map((m, idx) => (
                    <option key={idx} value={idx.toString()}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300 block">
                  Pilih Tahun
                </label>
                <select
                  value={modalSelectedYear}
                  onChange={(e) => setModalSelectedYear(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                >
                  {['2024', '2025', '2026', '2027', '2028'].map((y) => (
                    <option key={y} value={y}>
                      Tahun {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 text-blue-800 dark:text-blue-300 text-[11px] leading-relaxed">
                Akan menampilkan tabel revenue khusus bulan <strong>{MONTH_NAMES[parseInt(modalSelectedMonth, 10)]} {modalSelectedYear}</strong>. Jika belum ada transaksi di bulan tersebut, Anda dapat langsung menambahkannya.
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex items-center justify-end gap-2">
              <button
                onClick={() => setIsMonthModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  setMonthFilter(modalSelectedMonth);
                  setYearFilter(modalSelectedYear);
                  setIsMonthModalOpen(false);
                }}
                className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Buka / Buat Tabel Bulan Ini
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Guest Lock Feature Notice Modal */}
      {guestLockFeature && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200">
          <div className="bg-white dark:bg-[#0F172A] border border-amber-300 dark:border-amber-700/80 rounded-2xl max-w-md w-full shadow-2xl p-5 space-y-4 text-xs font-sans">
            <div className="flex items-start justify-between pb-3 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500 text-white font-bold shadow-xs">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm tracking-tight">
                    Fitur Terkunci
                  </h3>
                  <span className="text-[10px] rounded-lg bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 px-2 py-0.5 font-semibold border border-amber-200 dark:border-amber-800/60 inline-block mt-1">
                    Khusus Akun Terdaftar
                  </span>
                </div>
              </div>
              <button
                onClick={() => setGuestLockFeature(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-slate-700 dark:text-slate-200 font-medium leading-relaxed text-xs">
                Fitur <strong className="text-blue-600 dark:text-blue-400">{guestLockFeature}</strong> memerlukan akun terdaftar agar data dapat tersimpan dengan aman.
              </p>

              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
                <strong>Mengapa Perlu Login / Buat Akun?</strong>
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px]">
                  <li>Akses fitur lengkap (Buat bulan terlewat, Quick Add, Export CSV).</li>
                  <li>Data otomatis tersimpan aman &amp; ter-sinkronisasi di Cloud.</li>
                  <li>Akses dari HP atau laptop mana saja tanpa risau data terhapus.</li>
                </ul>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2 border-t border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => setGuestLockFeature(null)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs border border-slate-200 dark:border-slate-700 cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  setGuestLockFeature(null);
                  if (onOpenAuth) onOpenAuth();
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>Login / Daftar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
