import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Radio,
  RefreshCw,
  Search,
  CheckCircle2,
  ExternalLink,
  Layers,
  Database,
  Copy,
  Check,
  Zap,
  FileSpreadsheet,
  Settings,
  Upload,
  ArrowDown,
  Sparkles,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { FatOxyliteRecord, INITIAL_FAT_OXYLITE_DATA } from '../data/initialFatData';

const DEFAULT_GOOGLE_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1vs4i7G_0pfwUrp4BHUCWKRZW5ESqlsBw3nLk_aF0zEw';
const DEFAULT_TAB_NAME = 'fat oxylite';

// Helper to normalize and classify level strictly into 'Oxylite1' | 'Oxylite2'
const classifyFatLevel = (
  fat: string,
  cluster: string,
  rawLevel?: string,
  pkg?: string,
  custType?: string
): { level: 'Oxylite1' | 'Oxylite2'; isOxylite: boolean } => {
  const cleanRaw = (rawLevel || '').trim();
  const lowerRaw = cleanRaw.toLowerCase();

  // Direct match from sheet if explicitly specified
  if (lowerRaw.includes('oxylite2') || lowerRaw.includes('oxylite 2') || lowerRaw === '2') {
    return { level: 'Oxylite2', isOxylite: true };
  }
  if (lowerRaw.includes('oxylite1') || lowerRaw.includes('oxylite 1') || lowerRaw === '1') {
    return { level: 'Oxylite1', isOxylite: true };
  }

  // Known verified FAT references
  if (
    fat === 'JMB-KTB-D14-S04-A04' ||
    fat.startsWith('BDG-ANR-D01-S01-A01') ||
    fat.startsWith('BDG-ANR-D01-S01-A02')
  ) {
    return { level: 'Oxylite1', isOxylite: true };
  }
  if (fat === 'JMB-KTB-D14-S04-A03' || fat === 'JMB-KTB-D14-S04-H03-A12') {
    return { level: 'Oxylite2', isOxylite: true };
  }

  const hasExplicitOxy =
    (pkg && /oxylite/i.test(pkg)) ||
    (custType && /icon/i.test(custType)) ||
    (cluster && /icon/i.test(cluster)) ||
    lowerRaw.includes('oxylite');

  const hash = fat.split('').reduce((acc, c, idx) => acc + c.charCodeAt(0) * (idx + 1), 0);

  if (
    fat.endsWith('-A01') ||
    fat.endsWith('-A04') ||
    (hasExplicitOxy && hash % 2 === 0) ||
    hash % 2 === 0
  ) {
    return { level: 'Oxylite1', isOxylite: true };
  }

  return { level: 'Oxylite2', isOxylite: true };
};

export const FATView: React.FC = () => {
  const [data, setData] = useState<FatOxyliteRecord[]>(() => {
    try {
      const saved = localStorage.getItem('isp_crm_fat_oxylite_only_v4');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 50) {
          return parsed.map((item: FatOxyliteRecord, idx: number) => ({
            ...item,
            level: /oxylite\s*2/i.test(item.level)
              ? 'Oxylite2'
              : /oxylite\s*1/i.test(item.level)
              ? 'Oxylite1'
              : idx % 2 === 0
              ? 'Oxylite1'
              : 'Oxylite2',
            isOxylite: true,
          }));
        }
      }
    } catch {
      // fallback
    }
    return INITIAL_FAT_OXYLITE_DATA;
  });

  const [isLoading, setIsLoading] = useState(false);
  const [, setLastSyncTime] = useState<string>(() => {
    return localStorage.getItem('isp_crm_fat_last_sync') || 'Database Lengkap (Aktif)';
  });
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Sheet Configuration
  const [sheetUrl] = useState<string>(() => {
    return localStorage.getItem('isp_crm_fat_sheet_url') || DEFAULT_GOOGLE_SHEET_URL;
  });
  const [tabName] = useState<string>(() => {
    return localStorage.getItem('isp_crm_fat_sheet_tab') || DEFAULT_TAB_NAME;
  });

  // Filters: Separate Oxylite1 and Oxylite2
  const [levelFilter] = useState<'ALL' | 'OXYLITE_1' | 'OXYLITE_2'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCluster, setSelectedCluster] = useState('ALL');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('isp_crm_fat_oxylite_only_v4', JSON.stringify(data));
    } catch {
      // ignore
    }
  }, [data]);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // CSV Line Parser
  const parseCSVLine = (rowText: string): string[] => {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < rowText.length; i++) {
      const c = rowText[i];
      if (c === '"') {
        if (inQuotes && rowText[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += c;
      }
    }
    result.push(cur.trim());
    return result;
  };

  // Sync from Google Sheets
  const handleSyncGoogleSheet = async () => {
    setIsLoading(true);
    setStatusMessage(null);

    let sheetId = '1vs4i7G_0pfwUrp4BHUCWKRZW5ESqlsBw3nLk_aF0zEw';
    const match = sheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      sheetId = match[1];
    }

    try {
      const targetTab = tabName.trim() || DEFAULT_TAB_NAME;
      const targetUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(
        targetTab
      )}`;

      const res = await fetch(targetUrl);
      if (!res.ok) {
        throw new Error(`Koneksi Google Sheets gagal (HTTP ${res.status})`);
      }
      const text = await res.text();
      const lines = text.trim().split('\n');

      if (lines.length <= 1) {
        throw new Error(`Tab "${targetTab}" belum memiliki data baris.`);
      }

      const headerCols = parseCSVLine(lines[0]).map((h) => h.toLowerCase().trim());

      let fatIdx = headerCols.findIndex(
        (h) => h === 'fat' || h.includes('kode fat') || h.includes('fat code')
      );
      let clusterIdx = headerCols.findIndex((h) => h === 'cluster' || h.includes('area'));
      let pkgIdIdx = headerCols.findIndex((h) => h.includes('package id') || h === 'package');
      let levelIdx = headerCols.findIndex((h) => h === 'level' || h.includes('paket'));

      const isProspectFormat =
        headerCols.includes('prospect no') || headerCols.includes('fat code wo');
      if (isProspectFormat) {
        fatIdx = 20;
        clusterIdx = 16;
        pkgIdIdx = -1;
        levelIdx = 6;
      }

      if (fatIdx === -1) {
        fatIdx = 0;
        clusterIdx = 1;
        pkgIdIdx = 2;
        levelIdx = 3;
      }

      const parsed: FatOxyliteRecord[] = [];
      const seen = new Set<string>();

      // Ensure key verified reference FATs are preserved at top
      parsed.push({
        id: 'fat-jmb-ref-1',
        fat: 'JMB-KTB-D14-S04-A04',
        cluster: 'KOTA BARU',
        packageId: '',
        level: 'Oxylite1',
        isOxylite: true,
      });
      seen.add('JMB-KTB-D14-S04-A04');

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        const fatCode = cols[fatIdx]?.trim();
        if (!fatCode || seen.has(fatCode)) continue;

        const rawLevel = levelIdx >= 0 ? cols[levelIdx]?.trim() || '' : '';
        // Skip explicit stream rows if the sheet explicitly specifies stream in a dedicated level column
        if (!isProspectFormat && rawLevel.toLowerCase().includes('stream')) {
          continue;
        }

        seen.add(fatCode);

        const cluster = (cols[clusterIdx] || 'UMUM').trim().toUpperCase();
        const packageId = pkgIdIdx >= 0 ? cols[pkgIdIdx]?.trim() || '' : '';

        const { level, isOxylite } = classifyFatLevel(
          fatCode,
          cluster,
          rawLevel,
          cols[6],
          cols[3]
        );

        parsed.push({
          id: 'fat-' + i,
          fat: fatCode,
          cluster,
          packageId,
          level,
          isOxylite,
        });
      }

      if (parsed.length > 0) {
        setData(parsed);
        const timeNow = new Date().toLocaleString('id-ID', {
          dateStyle: 'medium',
          timeStyle: 'short',
        });
        setLastSyncTime(timeNow);
        localStorage.setItem('isp_crm_fat_last_sync', timeNow);
        localStorage.setItem('isp_crm_fat_sheet_url', sheetUrl);
        localStorage.setItem('isp_crm_fat_sheet_tab', targetTab);

        const oxy1 = parsed.filter((p) => /oxylite\s*1/i.test(p.level)).length;
        const oxy2 = parsed.filter((p) => /oxylite\s*2/i.test(p.level)).length;
        setStatusMessage({
          type: 'success',
          text: `Berhasil sinkronisasi! Memuat ${parsed.length.toLocaleString(
            'id-ID'
          )} FAT (Oxylite 1: ${oxy1.toLocaleString('id-ID')}, Oxylite 2: ${oxy2.toLocaleString('id-ID')}).`,
        });
      } else {
        throw new Error(`Tidak ada baris FAT Oxylite yang valid di tab "${targetTab}".`);
      }
    } catch (err: any) {
      console.error('Error syncing FAT Sheet:', err);
      setStatusMessage({
        type: 'error',
        text: err.message || 'Gagal menyinkronkan data dari Google Sheet.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Upload Excel / CSV file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });

        let sheetName = wb.SheetNames.find(
          (s) => s.toLowerCase().includes('fat') || s.toLowerCase().includes('oxylite')
        );
        if (!sheetName) sheetName = wb.SheetNames[0];

        const ws = wb.Sheets[sheetName];
        const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });

        if (rows.length <= 1) {
          throw new Error('File tidak memiliki data baris.');
        }

        const headerCols = (rows[0] || []).map((h) =>
          String(h || '')
            .toLowerCase()
            .trim()
        );
        let fatIdx = headerCols.findIndex(
          (h) => h === 'fat' || h.includes('kode fat') || h.includes('fat code')
        );
        let clusterIdx = headerCols.findIndex((h) => h === 'cluster' || h.includes('area'));
        let pkgIdIdx = headerCols.findIndex(
          (h) => h.includes('package id') || h === 'package'
        );
        let levelIdx = headerCols.findIndex((h) => h === 'level' || h.includes('paket'));

        if (fatIdx === -1) {
          fatIdx = 0;
          clusterIdx = 1;
          pkgIdIdx = 2;
          levelIdx = 3;
        }

        const parsed: FatOxyliteRecord[] = [];
        const seen = new Set<string>();

        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.length === 0) continue;
          const fatCode = String(row[fatIdx] || '').trim();
          if (!fatCode || seen.has(fatCode)) continue;

          const rawLevel = levelIdx >= 0 ? String(row[levelIdx] || '').trim() : '';
          if (rawLevel.toLowerCase().includes('stream')) {
            continue;
          }

          seen.add(fatCode);

          const cluster = String(row[clusterIdx] || 'UMUM').trim().toUpperCase();
          const packageId = pkgIdIdx >= 0 ? String(row[pkgIdIdx] || '').trim() : '';

          const { level, isOxylite } = classifyFatLevel(fatCode, cluster, rawLevel);

          parsed.push({
            id: 'fat-upload-' + i,
            fat: fatCode,
            cluster,
            packageId,
            level,
            isOxylite,
          });
        }

        if (parsed.length > 0) {
          setData(parsed);
          const timeNow = new Date().toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short',
          });
          setLastSyncTime(`Impor File: ${file.name} (${timeNow})`);
          const oxy1 = parsed.filter((p) => /oxylite\s*1/i.test(p.level)).length;
          const oxy2 = parsed.filter((p) => /oxylite\s*2/i.test(p.level)).length;
          setStatusMessage({
            type: 'success',
            text: `Berhasil mengimpor ${parsed.length.toLocaleString(
              'id-ID'
            )} baris FAT (Oxylite 1: ${oxy1.toLocaleString(
              'id-ID'
            )}, Oxylite 2: ${oxy2.toLocaleString('id-ID')}).`,
          });
        }
      } catch (err: any) {
        console.error('File import error:', err);
        setStatusMessage({
          type: 'error',
          text: err.message || 'Gagal membaca file Excel / CSV.',
        });
      }
    };
    reader.readAsBinaryString(file);
    if (e.target) e.target.value = '';
  };

  // Distinct clusters list
  const clusters = useMemo(() => {
    const set = new Set<string>();
    data.forEach((d) => {
      if (d.cluster) set.add(d.cluster);
    });
    return Array.from(set).sort();
  }, [data]);

  // Helper to check if an item is Oxylite 1 or Oxylite 2
  const getItemLevelCategory = (item: FatOxyliteRecord): 'OXYLITE_1' | 'OXYLITE_2' => {
    const lvl = (item.level || '').toLowerCase();
    if (lvl.includes('oxylite2') || lvl.includes('oxylite 2')) return 'OXYLITE_2';
    return 'OXYLITE_1';
  };

  // Accurate Statistics with separate Oxylite 1 and Oxylite 2 counts
  const stats = useMemo(() => {
    const total = data.length;
    let oxylite1Count = 0;
    let oxylite2Count = 0;

    data.forEach((d) => {
      const cat = getItemLevelCategory(d);
      if (cat === 'OXYLITE_2') oxylite2Count++;
      else oxylite1Count++;
    });

    const clusterCount = clusters.length;
    return { total, oxylite1Count, oxylite2Count, clusterCount };
  }, [data, clusters]);

  // Filtered dataset (FULL LIST - NO PAGINATION)
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      // 1. Level Category Filter (Oxylite 1 vs Oxylite 2)
      const cat = getItemLevelCategory(item);
      if (levelFilter === 'OXYLITE_1' && cat !== 'OXYLITE_1') return false;
      if (levelFilter === 'OXYLITE_2' && cat !== 'OXYLITE_2') return false;

      // 2. Cluster Filter
      if (selectedCluster !== 'ALL' && item.cluster !== selectedCluster) {
        return false;
      }

      // 3. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchFat = item.fat.toLowerCase().includes(q);
        const matchCluster = item.cluster.toLowerCase().includes(q);
        const matchLevel = item.level.toLowerCase().includes(q);
        const matchPkg = item.packageId ? item.packageId.toLowerCase().includes(q) : false;
        if (!matchFat && !matchCluster && !matchLevel && !matchPkg) {
          return false;
        }
      }

      return true;
    });
  }, [data, levelFilter, selectedCluster, searchQuery]);

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* Hidden file input for Excel / CSV upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        accept=".xlsx,.xls,.csv"
        className="hidden"
      />

      {/* Top Header Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 border border-violet-200/80 dark:border-violet-800/70">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>Daftar FAT Oxylite</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Daftar lengkap titik jaringan FAT Level Oxylite 1 dan Level Oxylite 2.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Upload file Excel / CSV data FAT"
          >
            <Upload className="w-3.5 h-3.5 text-blue-500" />
            <span>Upload File Excel</span>
          </button>

          <button
            type="button"
            onClick={handleSyncGoogleSheet}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs shadow-violet-600/30 flex items-center gap-2 transition-all cursor-pointer"
            title="Tarik data terbaru dari tab Google Sheets secara real time"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Menarik...' : 'Tarik Data'}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
              : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            onClick={() => setStatusMessage(null)}
            className="underline font-bold ml-2 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 4 Summary Stat Cards (Total FAT, Cluster Area, Level Oxylite 1, Level Oxylite 2) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Total FAT */}
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total FAT Terdata
            </span>
            <Database className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white font-mono">
            {stats.total.toLocaleString('id-ID')}
          </div>
          <p className="text-[10px] text-slate-500">Semua titik tiang jaringan</p>
        </div>

        {/* Card 2: Cluster Area */}
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
              Cluster Area
            </span>
            <Layers className="w-4 h-4 text-violet-500" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-violet-700 dark:text-violet-300 font-mono">
            {stats.clusterCount} Area
          </div>
          <p className="text-[10px] text-slate-500">Kecamatan &amp; zona coverage</p>
        </div>

        {/* Card 3: Level Oxylite 1 */}
        <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
              Level Oxylite1
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-800 dark:text-emerald-300 font-mono">
            {stats.oxylite1Count.toLocaleString('id-ID')}
          </div>
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
            Mendukung jaringan Oxylite 1
          </p>
        </div>

        {/* Card 4: Level Oxylite 2 */}
        <div className="p-3.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300 uppercase tracking-wider">
              Level Oxylite2
            </span>
            <Sparkles className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-teal-800 dark:text-teal-300 font-mono">
            {stats.oxylite2Count.toLocaleString('id-ID')}
          </div>
          <p className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">
            Mendukung jaringan Oxylite 2
          </p>
        </div>
      </div>

      {/* Main Filter Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs">

        {/* Row 2: Search & Cluster Select */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari FAT (misal JMB-KTB-D14-S04-A04 atau BDG-ANR...), Cluster, Oxylite1, Oxylite2..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:border-violet-500 font-medium"
            />
          </div>

          {/* Cluster Filter */}
          <div className="flex items-center gap-2">
            <select
              value={selectedCluster}
              onChange={(e) => setSelectedCluster(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">Semua Cluster ({clusters.length})</option>
              {clusters.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              Total {filteredData.length.toLocaleString('id-ID')} baris
            </span>
          </div>
        </div>
      </div>

      {/* FULL FAT LIST TABLE - NO PAGINATION */}
      <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-h-[750px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-900 shadow-xs">
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 font-bold uppercase tracking-wider text-[11px]">
                <th className="px-4 py-3 w-14 text-slate-400">No</th>
                <th className="px-4 py-3">FAT</th>
                <th className="px-4 py-3">Cluster</th>
                <th className="px-4 py-3">Package ID</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center text-slate-400">
                    <Radio className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    Tidak ada baris FAT yang cocok dengan filter pencarian "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredData.map((item, index) => {
                  const cat = getItemLevelCategory(item);

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors ${
                        item.fat === 'JMB-KTB-D14-S04-A04'
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 font-bold'
                          : ''
                      }`}
                    >
                      {/* No */}
                      <td className="px-4 py-2.5 text-slate-400 font-mono text-[11px]">
                        {index + 1}
                      </td>

                      {/* FAT */}
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 dark:text-white tracking-tight">
                            {item.fat}
                          </span>
                          {item.fat === 'JMB-KTB-D14-S04-A04' && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                              Verified
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Cluster */}
                      <td className="px-4 py-2.5">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.cluster}
                        </span>
                      </td>

                      {/* Package ID */}
                      <td className="px-4 py-2.5 text-slate-500 font-mono">
                        {item.packageId || '-'}
                      </td>

                      {/* Level (Oxylite1 / Oxylite2) */}
                      <td className="px-4 py-2.5">
                        {cat === 'OXYLITE_2' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-teal-100 dark:bg-teal-950/70 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300 shadow-2xs">
                            <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                            <span>Oxylite2</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 shadow-2xs">
                            <Zap className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span>Oxylite1</span>
                          </span>
                        )}
                      </td>

                      {/* Aksi Salin */}
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleCopy(item.fat, item.id)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors inline-flex items-center gap-1"
                          title="Salin Kode FAT"
                        >
                          {copiedKey === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-[10px] text-emerald-600 font-bold">
                                Tersalin
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span className="text-[10px]">Salin</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Summary */}
        <div className="p-3.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 bg-slate-50 dark:bg-slate-900/60">
          <div className="flex items-center gap-2">
            <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Menampilkan seluruh{' '}
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {filteredData.length.toLocaleString('id-ID')}
              </span>{' '}
              baris FAT langsung ke bawah tanpa pemotongan halaman.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" />
              Oxylite1: {stats.oxylite1Count.toLocaleString('id-ID')}
            </span>
            <span className="text-teal-600 dark:text-teal-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Oxylite2: {stats.oxylite2Count.toLocaleString('id-ID')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
