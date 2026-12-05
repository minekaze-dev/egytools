import React, { useState } from 'react';
import { motion } from 'motion/react';
import { formatRupiah } from '../helpers/currency';
import { getTierProgress } from '../helpers/tierCalculator';
import { TIERS } from '../constants/tier';
import { Trophy, TrendingUp, AlertCircle, Info, ChevronRight, CheckCircle2 } from 'lucide-react';

interface TierCardProps {
  activeClosing: number;
  activeRevenue: number;
}

export const TierCard: React.FC<TierCardProps> = ({
  activeClosing,
  activeRevenue,
}) => {
  const [showMatrixModal, setShowMatrixModal] = useState(false);
  const progress = getTierProgress(activeClosing, activeRevenue);
  const { currentTier, nextTier, closingNeeded, revenueNeeded, isMaxTier } =
    progress;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex flex-col justify-between"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/70">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Tier Saat Ini:
              </span>
              <span className="px-2.5 py-0.5 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/70">
                {currentTier.name} ({currentTier.inc1Percent}%)
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              {isMaxTier
                ? 'Selamat! Anda telah mencapai Tier tertinggi (Tier 3).'
                : `Target berikutnya: ${nextTier?.name} (${nextTier?.inc1Percent}%)`}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowMatrixModal(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 px-3 py-1.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/70 transition-colors cursor-pointer"
        >
          <Info className="w-3.5 h-3.5" />
          Detail Matriks Tier
        </button>
      </div>

      {/* Progress Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
        {/* Closing SA Progress */}
        <div className="space-y-2 p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800/70">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Progress Closing (SA)
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
              {activeClosing}{' '}
              <span className="text-slate-400 font-medium">
                / {nextTier ? nextTier.minClosing : currentTier.minClosing} SA
              </span>
            </span>
          </div>

          <div className="w-full bg-slate-200/80 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-200 dark:border-slate-700/80">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: isMaxTier
                  ? '100%'
                  : `${Math.min(
                      100,
                      (activeClosing / (nextTier?.minClosing || 1)) * 100
                    )}%`,
              }}
              transition={{ duration: 0.5 }}
              className="bg-blue-600 dark:bg-blue-500 h-2.5 rounded-full"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            {closingNeeded > 0 ? (
              <span className="text-amber-600 dark:text-amber-400">
                Butuh {closingNeeded} Closing lagi
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Target SA Terpenuhi
              </span>
            )}
            <span className="font-mono">Min SA: {nextTier?.minClosing || currentTier.minClosing}</span>
          </div>
        </div>

        {/* Revenue Progress */}
        <div className="space-y-2 p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800/70">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Progress Net Revenue
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
              {formatRupiah(activeRevenue)}{' '}
              <span className="text-slate-400 font-medium">
                / {formatRupiah(nextTier ? nextTier.minRevenue : currentTier.minRevenue)}
              </span>
            </span>
          </div>

          <div className="w-full bg-slate-200/80 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden border border-slate-200 dark:border-slate-700/80">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: isMaxTier
                  ? '100%'
                  : `${Math.min(
                      100,
                      (activeRevenue / (nextTier?.minRevenue || 1)) * 100
                    )}%`,
              }}
              transition={{ duration: 0.5 }}
              className="bg-emerald-600 dark:bg-emerald-500 h-2.5 rounded-full"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
            {revenueNeeded > 0 ? (
              <span className="text-amber-600 dark:text-amber-400">
                Tambah Revenue {formatRupiah(revenueNeeded)}
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Target Revenue Terpenuhi
              </span>
            )}
            <span className="font-mono">
              Target: {formatRupiah(nextTier?.minRevenue || currentTier.minRevenue)}
            </span>
          </div>
        </div>
      </div>

      {/* Mandatory Condition Notice */}
      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/70 text-[11px] text-amber-800 dark:text-amber-300">
        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>
          <strong>Aturan Tier:</strong> Tier harus memenuhi <strong>Jumlah SA DAN Net Revenue</strong>. Jika salah satu belum terpenuhi, Tier tidak naik.
        </span>
      </div>

      {/* Tier Matrix Modal */}
      {showMatrixModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 max-w-lg w-full shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3 border-slate-200/80 dark:border-slate-800">
              <h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Matriks Syarat &amp; Komisi Tier Sales
              </h3>
              <button
                onClick={() => setShowMatrixModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-bold px-2.5 py-1 rounded-xl border border-slate-200/80 dark:border-slate-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Berikut adalah aturan resmi kenaikan Tier Komisi Sales. Kedua syarat (Minimal SA &amp; Minimal Revenue) wajib dipenuhi bersamaan.
            </p>

            <div className="overflow-x-auto border rounded-xl border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200/80 dark:border-slate-800">
                  <tr>
                    <th className="p-3">Tier</th>
                    <th className="p-3">Syarat SA</th>
                    <th className="p-3">Syarat Revenue</th>
                    <th className="p-3 text-right">Persentase Komisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 text-slate-800 dark:text-slate-200 font-semibold">
                  {TIERS.map((t) => {
                    const isCurrent = t.level === currentTier.level;
                    return (
                      <tr
                        key={t.level}
                        className={
                          isCurrent
                            ? 'bg-amber-50/90 dark:bg-amber-950/50 font-bold text-amber-950 dark:text-amber-100'
                            : ''
                        }
                      >
                        <td className="p-3 flex items-center gap-1.5">
                          {t.name}
                          {isCurrent && (
                            <span className="text-[10px] bg-amber-500 text-slate-950 px-2 py-0.5 rounded-lg font-bold">
                              Saat ini
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-mono">
                          {t.minClosing === 0 ? '< 15 SA' : `≥ ${t.minClosing} SA`}
                        </td>
                        <td className="p-3 font-mono">
                          {t.minRevenue === 0
                            ? '< Rp3.750.000'
                            : `≥ ${formatRupiah(t.minRevenue)}`}
                        </td>
                        <td className={`p-3 text-right font-bold font-mono ${isCurrent ? 'text-amber-700 dark:text-amber-300' : 'text-blue-600 dark:text-blue-400'}`}>
                          {t.inc1Percent}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <button
                onClick={() => setShowMatrixModal(false)}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};
