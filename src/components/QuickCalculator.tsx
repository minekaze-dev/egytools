import React, { useState } from 'react';
import {
  Calculator,
  Plus,
  Trash2,
  Sparkles,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  Award,
  Zap,
  User,
  HelpCircle,
  Info,
  Eye,
} from 'lucide-react';
import { BillingPeriod } from '../types/customer';
import { calculateRevenue } from '../helpers/revenueCalculator';
import { getCurrentTier, getTierProgress } from '../helpers/tierCalculator';
import { formatRupiah } from '../helpers/currency';

interface QuickItem {
  id: string;
  price: number;
  period: BillingPeriod;
  qty: number;
}

interface QuickCalculatorProps {
  onBackToLanding?: () => void;
  onEnterDashboard?: () => void;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

const PACKAGE_PRICES = [
  { label: 'Stream 50 Mbps — Rp185.000 /bln', value: 185000 },
  { label: 'Stream 50 Mbps (Reguler) — Rp199.000 /bln', value: 199000 },
  { label: 'Stream 75 Mbps (SMT) — Rp297.000 /bln', value: 297000 },
  { label: 'Stream 100 Mbps (SMT) — Rp350.000 /bln', value: 350000 },
  { label: 'Stream 150 Mbps (SMT) — Rp450.000 /bln', value: 450000 },
  { label: 'Stream 200 Mbps (SMT) — Rp540.000 /bln', value: 540000 },
  { label: 'Stream 100 Mbps — Rp242.000 /bln', value: 242000 },
  { label: 'Stream Sports 200 Mbps Promo — Rp277.500 /bln', value: 277500 },
  { label: 'Stream 150 Mbps — Rp306.000 /bln', value: 306000 },
  { label: 'Stream 200 Mbps — Rp356.000 /bln', value: 356000 },
  { label: 'Stream Plus TV 100 Mbps — Rp299.000 /bln', value: 299000 },
  { label: 'Stream Plus TV 150 Mbps — Rp359.000 /bln', value: 359000 },
  { label: 'Stream Plus TV 200 Mbps — Rp409.000 /bln', value: 409000 },
  { label: 'Oxylite 50 — Rp110.000 /bln', value: 110000 },
  { label: 'Oxylite 75 — Rp138.750 /bln', value: 138750 },
  { label: 'Oxylite 100 — Rp166.500 /bln', value: 166500 },
];

const PERIOD_OPTIONS: BillingPeriod[] = ['Bulanan', '3 Bulan', '6 Bulan', 'Tahunan'];

export const QuickCalculator: React.FC<QuickCalculatorProps> = ({
  onBackToLanding,
  onEnterDashboard,
  darkMode,
  onToggleDarkMode,
}) => {
  const [userName, setUserName] = useState('');
  const [nameError, setNameError] = useState('');
  const [itemsError, setItemsError] = useState('');
  const [items, setItems] = useState<QuickItem[]>([]);

  // Custom single item builder state
  const [customPrice, setCustomPrice] = useState<number>(185000);
  const [customPeriod, setCustomPeriod] = useState<BillingPeriod>('Bulanan');
  const [customQty, setCustomQty] = useState<number>(1);

  // Flow states: 'input' | 'calculating' | 'result' | 'details'
  const [calcState, setCalcState] = useState<'input' | 'calculating' | 'result' | 'details'>('input');
  const [calcProgress, setCalcProgress] = useState(0);

  // Add custom item
  const handleAddItem = () => {
    if (!customPrice || customPrice <= 0 || customQty <= 0) return;
    setItemsError('');
    setItems((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        price: customPrice,
        period: customPeriod,
        qty: customQty,
      },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = Math.max(1, item.qty + delta);
          return { ...item, qty: newQty };
        }
        return item;
      })
    );
  };

  // Calculate totals
  let totalClosing = 0;
  let totalMonthlyNetRevenue = 0;
  let yearlyActiveQty = 0;

  items.forEach((item) => {
    const rev = calculateRevenue(item.price, item.period);
    totalClosing += item.qty;
    totalMonthlyNetRevenue += rev.monthlyNetRevenue * item.qty;
    if (item.period === 'Tahunan') {
      yearlyActiveQty += item.qty;
    }
  });

  const currentTier = getCurrentTier(totalClosing, totalMonthlyNetRevenue);
  const tierProgress = getTierProgress(totalClosing, totalMonthlyNetRevenue);
  const inc1Percent = currentTier.inc1Percent;
  const baseKomisi = Math.round((totalMonthlyNetRevenue * inc1Percent) / 100);
  const totalKomisiTahunan = yearlyActiveQty * 200000;
  const totalKomisi = currentTier.level > 0 ? baseKomisi + totalKomisiTahunan : totalKomisiTahunan;

  // Start calculation animation
  const handleStartCalculate = () => {
    if (!userName.trim()) {
      setNameError('Isi nama Anda dulu!');
      return;
    }

    setNameError('');

    if (items.length === 0) {
      setItemsError('Mohon tambahkan minimal 1 paket penjualan terlebih dahulu.');
      return;
    }

    setItemsError('');
    setCalcState('calculating');
    setCalcProgress(0);

    const interval = setInterval(() => {
      setCalcProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setCalcState('result');
          return 100;
        }
        return prev + 25;
      });
    }, 80);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-1 sm:px-2 pt-3 sm:pt-4 pb-2 font-sans">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200/80 dark:border-slate-800 gap-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-600 text-white shadow-xs shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              Hitung Cepat Revenue &amp; Komisi
              <span className="text-[10px] bg-amber-400 text-slate-950 px-2 py-0.5 rounded-lg font-bold shrink-0">
                Simulasi
              </span>
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              Hitung estimasi komisi &amp; kenaikan tier secara instan
            </p>
          </div>
        </div>
      </div>

      {/* FULL CENTERED ANIMATION STATE */}
      {calcState === 'calculating' && (
        <div className="my-8 max-w-2xl mx-auto p-8 rounded-3xl bg-white dark:bg-[#0F172A] border border-blue-500/70 text-center space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-4 border-blue-200 dark:border-blue-900 border-t-blue-600 animate-spin"></div>
            <Zap className="w-8 h-8 text-amber-500" />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Menganalisis &amp; Menghitung Komisi...
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Memproses Net Revenue &amp; Tier Kualifikasi untuk{' '}
              <span className="text-blue-600 dark:text-blue-400 font-bold">{userName}</span>
            </p>
          </div>

          {/* Progress Bar */}
          <div className="max-w-md mx-auto space-y-2">
            <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200/80 dark:border-slate-700 overflow-hidden p-0.5">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-75"
                style={{ width: `${calcProgress}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] font-mono font-bold text-slate-400">
              <span>HITUNG REVENUE</span>
              <span>{calcProgress}%</span>
              <span>KUALIFIKASI TIER</span>
            </div>
          </div>
        </div>
      )}

      {/* FULL CENTERED RESULT ANNOUNCEMENT STATE */}
      {calcState === 'result' && (
        <div className="my-6 max-w-3xl mx-auto space-y-4 animate-in fade-in zoom-in-95 duration-200">
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-blue-900 via-slate-900 to-slate-950 text-white border border-amber-400/70 shadow-2xl space-y-5 text-center">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs mx-auto">
              <Award className="w-4 h-4 fill-current" />
              <span>Hasil Simulasi Komisi The Achievers</span>
            </div>

            {/* Result Message */}
            <div className="space-y-3">
              {totalKomisi > 0 && currentTier.level > 0 ? (
                <>
                  <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-white">
                    Selamat <span className="text-amber-300 underline">{userName}</span>!
                  </h3>
                  <p className="text-sm sm:text-base font-semibold text-slate-200 leading-relaxed rounded-2xl bg-white/10 p-4 border border-white/15 max-w-2xl mx-auto">
                    Anda sudah berhasil mendapatkan komisi dengan{' '}
                    <span className="text-emerald-300 font-bold underline">
                      {currentTier.name}
                    </span>{' '}
                    dengan perkiraan komisi sebesar{' '}
                    <span className="text-amber-300 font-mono font-extrabold text-xl sm:text-2xl block sm:inline mt-1 sm:mt-0">
                      {formatRupiah(totalKomisi)}
                    </span>
                    {totalKomisiTahunan > 0 && (
                      <span className="block text-xs font-semibold text-amber-200 mt-1">
                        (Termasuk +{formatRupiah(totalKomisiTahunan)} Komisi Tahunan)
                      </span>
                    )}
                    !
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-rose-300">
                    Maaf <span className="underline">{userName}</span>,
                  </h3>
                  <p className="text-sm sm:text-base font-semibold text-slate-200 leading-relaxed rounded-2xl bg-rose-950/40 border border-rose-500/40 p-4 max-w-2xl mx-auto">
                    Anda <span className="text-rose-300 font-bold">belum berhak dapat komisi bulan ini</span> karena belum mencapai kualifikasi batas minimum tier sales (Tier 1).
                  </p>
                </>
              )}
            </div>

            {/* Stats Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-white/10 max-w-2xl mx-auto">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 font-semibold block">
                  Total Closing
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono text-white">
                  {totalClosing} SA
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 font-semibold block">
                  Net Revenue / Bln
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono text-blue-300">
                  {formatRupiah(totalMonthlyNetRevenue)}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 font-semibold block">
                  Level Tier
                </span>
                <span className="text-sm sm:text-base font-extrabold text-amber-300">
                  {currentTier.name}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <span className="text-[10px] text-slate-400 font-semibold block">
                  Rate INC1
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono text-emerald-300">
                  {inc1Percent}%
                </span>
              </div>
            </div>

            {/* Action Buttons in Full Result Screen */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto">
              <button
                onClick={() => setCalcState('details')}
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Eye className="w-4 h-4" />
                <span>Lihat Detail</span>
              </button>

              <button
                onClick={() => setCalcState('input')}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs sm:text-sm border border-slate-600/80 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Hitung Ulang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INPUT OR DETAILS SPLIT VIEW */}
      {(calcState === 'input' || calcState === 'details') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT COLUMN: Input Form & Items List */}
          <div className="lg:col-span-7 space-y-3.5">
            {/* Input Nama User */}
            <div
              className={`p-4 rounded-2xl bg-white dark:bg-[#0F172A] border transition-colors shadow-xs ${
                nameError
                  ? 'border-rose-500 bg-rose-50/30 dark:bg-rose-950/20'
                  : 'border-slate-200/80 dark:border-slate-800/80'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Nama Lengkap / Sales <span className="text-rose-500">*</span></span>
                </label>
                {nameError && (
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-950/80 px-2 py-0.5 rounded-lg border border-rose-200 dark:border-rose-800">
                    {nameError}
                  </span>
                )}
              </div>
              <input
                type="text"
                value={userName}
                onChange={(e) => {
                  setUserName(e.target.value);
                  if (e.target.value.trim()) setNameError('');
                }}
                placeholder="Contoh: Budi Santoso"
                className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border font-semibold text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 ${
                  nameError
                    ? 'border-rose-500 text-rose-900 dark:text-rose-200'
                    : 'border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white focus:border-blue-500'
                }`}
              />
              {nameError && (
                <p className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>Isi nama Anda dulu sebelum melakukan perhitungan.</span>
                </p>
              )}
            </div>

            {/* Quick Add Form Section */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b pb-2 border-slate-100 dark:border-slate-800">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-emerald-600" />
                  Tambah Paket Penjualan
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">
                  Pilih Paket
                </span>
              </div>

              {/* Package Inputs */}
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-12 sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Harga Paket (Rp)
                  </label>
                  <select
                    value={customPrice}
                    onChange={(e) => setCustomPrice(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white font-mono text-xs font-semibold focus:outline-hidden focus:border-blue-500"
                  >
                    {PACKAGE_PRICES.map((pkg) => (
                      <option key={pkg.value} value={pkg.value}>
                        {pkg.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-6 sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Periode
                  </label>
                  <select
                    value={customPeriod}
                    onChange={(e) => setCustomPeriod(e.target.value as BillingPeriod)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white font-semibold text-xs focus:outline-hidden focus:border-blue-500"
                  >
                    {PERIOD_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-6 sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Jumlah (SA)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      value={customQty}
                      onChange={(e) => setCustomQty(Math.max(1, Number(e.target.value)))}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-white font-mono text-xs font-bold"
                    />
                    <button
                      onClick={handleAddItem}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shrink-0 cursor-pointer shadow-xs"
                      title="Tambah Paket"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {itemsError && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 text-[11px] text-rose-700 dark:text-rose-300 font-semibold flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>{itemsError}</span>
                </div>
              )}
            </div>

            {/* Added Items List */}
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white">
                  Daftar Penjualan ({items.length} Paket &bull; Total {totalClosing} SA)
                </h3>
                {items.length > 0 && (
                  <button
                    onClick={() => setItems([])}
                    className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Reset Semua
                  </button>
                )}
              </div>

              {items.length === 0 ? (
                <div className="py-10 text-center rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                  <HelpCircle className="w-7 h-7 mx-auto mb-1.5 opacity-50" />
                  <p className="text-xs font-bold">Belum Ada Paket Ditambahkan</p>
                  <p className="text-[11px] mt-0.5">Pilih paket dari dropdown di atas lalu klik tombol +</p>
                </div>
              ) : (
                <div className="space-y-2 min-h-[160px] max-h-[360px] overflow-y-auto pr-1">
                  {items.map((item, index) => {
                    const rev = calculateRevenue(item.price, item.period);
                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 h-5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                            {index + 1}
                          </span>
                          <div>
                            <div className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                              {formatRupiah(item.price)}{' '}
                              <span className="text-[10px] font-sans font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded-md border border-blue-200/80 dark:border-blue-800/70 ml-1">
                                {item.period}
                              </span>
                            </div>
                            <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                              Net/bln: {formatRupiah(rev.monthlyNetRevenue)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
                            <button
                              onClick={() => handleUpdateQty(item.id, -1)}
                              className="px-2 py-1 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-2.5 py-1 text-xs font-mono font-bold text-slate-900 dark:text-white border-x border-slate-200 dark:border-slate-700">
                              {item.qty} SA
                            </span>
                            <button
                              onClick={() => handleUpdateQty(item.id, 1)}
                              className="px-2 py-1 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <button
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Live Summary or Detailed Calculated Breakdown */}
          <div className="lg:col-span-5 space-y-3.5">
            {/* INITIAL BEFORE CALCULATION VIEW */}
            {calcState === 'input' && (
              <div className="p-5 rounded-2xl bg-slate-900 dark:bg-slate-950 text-white border border-slate-800 space-y-4 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 fill-current" />
                    Ringkasan Penjualan
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    Sebelum Hitung
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="flex justify-between items-center rounded-xl bg-white/5 p-3 border border-white/10">
                    <span className="text-xs text-slate-300 font-semibold">Total Closing</span>
                    <span className="text-sm font-extrabold font-mono text-amber-400">{totalClosing} SA</span>
                  </div>

                  <div className="flex justify-between items-center rounded-xl bg-white/5 p-3 border border-white/10">
                    <span className="text-xs text-slate-300 font-semibold">Total Net/Bln</span>
                    <span className="text-sm font-extrabold font-mono text-blue-400">{formatRupiah(totalMonthlyNetRevenue)}</span>
                  </div>
                </div>

                <button
                  onClick={handleStartCalculate}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                >
                  <Sparkles className="w-4 h-4 fill-current" />
                  <span>Hitung &amp; Lihat Hasil Simulasi</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <p className="text-[11px] text-slate-400 text-center font-medium">
                  Klik tombol di atas untuk memproses animasi &amp; melihat hasil komisi &amp; tier kualifikasi.
                </p>
              </div>
            )}

            {/* DETAILED RESULTS AFTER "LIHAT DETAIL" IS CLICKED */}
            {calcState === 'details' && (
              <div className="space-y-3.5 animate-in fade-in duration-200">
                {/* Main Hero Summary Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-900 via-slate-900 to-slate-950 text-white border border-amber-400/70 shadow-lg space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <div className="inline-flex items-center gap-1.5 text-amber-400 font-bold text-xs">
                      <Award className="w-4 h-4 fill-current" />
                      <span>Rincian Komisi Sales ({userName || 'Sales'})</span>
                    </div>
                    <button
                      onClick={() => setCalcState('result')}
                      className="text-[11px] font-semibold text-slate-300 hover:text-white underline cursor-pointer"
                    >
                      Pesan Ucapan
                    </button>
                  </div>

                  {/* Calculated Stats Grid with Tier & Komisi NOW visible */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center rounded-xl bg-white/5 p-2.5 border border-white/10">
                      <span className="text-xs text-slate-300 font-semibold">Total Closing</span>
                      <span className="text-xs font-extrabold font-mono text-white">{totalClosing} SA</span>
                    </div>

                    <div className="flex justify-between items-center rounded-xl bg-white/5 p-2.5 border border-white/10">
                      <span className="text-xs text-slate-300 font-semibold">Net Revenue / Bln</span>
                      <span className="text-xs font-extrabold font-mono text-blue-300">{formatRupiah(totalMonthlyNetRevenue)}</span>
                    </div>

                    <div className="flex justify-between items-center rounded-xl bg-white/10 p-2.5 border border-white/15">
                      <span className="text-xs text-amber-300 font-bold">Level Tier Kualifikasi</span>
                      <span className="text-xs font-extrabold text-amber-300">{currentTier.name} ({inc1Percent}%)</span>
                    </div>

                    <div className="flex justify-between items-center rounded-xl bg-emerald-950/60 p-3 border border-emerald-500/50">
                      <span className="text-xs text-emerald-300 font-bold">Estimasi Komisi</span>
                      <span className="text-sm font-extrabold font-mono text-amber-300">{formatRupiah(totalKomisi)}</span>
                    </div>
                  </div>
                </div>

                {/* Tier Next Level Progress Card */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-2.5">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span>Status Kualifikasi Tier Sales</span>
                  </h4>

                  {tierProgress.isMaxTier ? (
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>TIER MAKSIMAL (Tier 3) - Rate 35%!</span>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-slate-600 dark:text-slate-400">
                          Menuju <strong className="text-blue-600 dark:text-blue-400">{tierProgress.nextTier?.name}</strong>:
                        </span>
                        <span className="font-mono text-slate-900 dark:text-white text-[10px]">
                          Sisa {tierProgress.closingNeeded} SA &bull; {formatRupiah(tierProgress.revenueNeeded)} Net
                        </span>
                      </div>

                      <div className="space-y-1.5 text-[10px]">
                        <div>
                          <div className="flex justify-between text-slate-500 font-semibold mb-1">
                            <span>Progres SA ({totalClosing}/{tierProgress.nextTier?.minClosing})</span>
                            <span>{Math.round(tierProgress.closingProgressPercent)}%</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-blue-600 h-2 rounded-full transition-all"
                              style={{ width: `${tierProgress.closingProgressPercent}%` }}
                            ></div>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-slate-500 font-semibold mb-1">
                            <span>Progres Revenue ({Math.round(tierProgress.revenueProgressPercent)}%)</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-600 h-2 rounded-full transition-all"
                              style={{ width: `${tierProgress.revenueProgressPercent}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={() => setCalcState('input')}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Hitung Ulang</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
