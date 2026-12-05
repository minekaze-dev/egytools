import React from 'react';
import { motion } from 'motion/react';
import { UserCheck, Trophy } from 'lucide-react';
import { GlobalStats } from '../types/customer';
import { getTierProgress } from '../helpers/tierCalculator';
import { formatRupiah } from '../helpers/currency';

interface StatsCardProps {
  stats: GlobalStats;
  targetSa?: number;
}

export const StatsCard: React.FC<StatsCardProps> = ({ stats, targetSa }) => {
  const progress = getTierProgress(stats.totalClosing, stats.totalMonthlyNetRevenue);
  const { currentTier, nextTier, isMaxTier, revenueNeeded } = progress;
  const effectiveTargetSa = targetSa && targetSa > 0 ? targetSa : nextTier?.minClosing || currentTier.minClosing;
  const saNeeded = Math.max(0, effectiveTargetSa - stats.totalClosing);

  const now = new Date();
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const currentPeriod = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-3"
    >
      {/* Top Row: Performance Summary */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/70 shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              Performa Closing &amp; Tier
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px]">
              <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                {currentTier.level === 0 ? 'Belum Mencapai Tier' : currentTier.name}
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-blue-600 text-[10px] text-white font-bold">
                {currentTier.inc1Percent}%
              </span>
            </div>
          </div>
        </div>

        <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded-lg border border-blue-200/80 dark:border-blue-800/70 shrink-0">
          {currentPeriod}
        </span>
      </div>

      {/* Stacked Progress Section */}
      <div className="space-y-2.5">
        {/* Closing Progress */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">
              Closing (SA):{' '}
              <span className="text-slate-900 dark:text-slate-100 font-bold font-mono">{stats.totalClosing}</span>{' '}
              <span className="font-mono">/ {effectiveTargetSa}</span>
            </span>
            {saNeeded > 0 ? (
              <span className="text-amber-600 dark:text-amber-400 font-semibold font-mono">-{saNeeded} SA</span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Target Capai</span>
            )}
          </div>
          <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/80 dark:border-slate-700/80">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: `${Math.min(100, (stats.totalClosing / Math.max(1, effectiveTargetSa)) * 100)}%`,
              }}
              className="h-full bg-blue-600 rounded-full"
            />
          </div>
        </div>

        {/* Revenue Progress */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400 truncate pr-2">
              Revenue:{' '}
              <span className="text-slate-900 dark:text-slate-100 font-bold font-mono">
                {formatRupiah(stats.totalMonthlyNetRevenue)}
              </span>{' '}
              <span className="font-mono">/ {formatRupiah(nextTier?.minRevenue || currentTier.minRevenue)}</span>
            </span>
            {revenueNeeded > 0 ? (
              <span className="text-amber-600 dark:text-amber-400 font-semibold font-mono shrink-0">
                -{formatRupiah(revenueNeeded)}
              </span>
            ) : (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">Target Capai</span>
            )}
          </div>
          <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/80 dark:border-slate-700/80">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: isMaxTier
                  ? '100%'
                  : `${Math.min(100, (stats.totalMonthlyNetRevenue / (nextTier?.minRevenue || 1)) * 100)}%`,
              }}
              className="h-full bg-emerald-600 rounded-full"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
};

