import React from 'react';
import { motion } from 'motion/react';
import { Target, CheckCircle2, TrendingUp, Settings, AlertCircle } from 'lucide-react';

interface TargetSaCardProps {
  currentActiveSa: number;
  targetSa: number;
  onOpenSettings: () => void;
}

export const TargetSaCard: React.FC<TargetSaCardProps> = ({
  currentActiveSa,
  targetSa,
  onOpenSettings,
}) => {
  const percentage = targetSa > 0 ? Math.min(100, Math.round((currentActiveSa / targetSa) * 100)) : 0;
  const remaining = targetSa - currentActiveSa;
  const isAchieved = currentActiveSa >= targetSa;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex flex-col justify-between flex-1"
    >
      <div>
        {/* Top Header */}
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200/80 dark:border-indigo-800/70">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Target SA Bulanan
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Pemasangan Aktif (Sales Active)
              </p>
            </div>
          </div>

          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
            title="Ubah Target SA di Pengaturan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Big Counter & Status */}
        <div className="mt-3 flex items-baseline justify-between">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono">
                {currentActiveSa}
              </span>
              <span className="text-xs font-bold text-slate-400 font-mono">
                / {targetSa} SA
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Target Per Bulan
            </p>
          </div>

          <div className="text-right">
            <div className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">
              {percentage}%
            </div>
            {isAchieved ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/70">
                <CheckCircle2 className="w-3 h-3" />
                Tercapai
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-lg border border-amber-200/80 dark:border-amber-800/70">
                <AlertCircle className="w-3 h-3" />
                Sisa {remaining} SA
              </span>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3">
          <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/80 dark:border-slate-700/80">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className={`h-full ${
                isAchieved ? 'bg-emerald-600' : 'bg-indigo-600'
              } rounded-full`}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
        <span className="text-slate-500 dark:text-slate-400 font-medium truncate pr-2">
          {isAchieved ? 'Target bulan ini sudah terpenuhi!' : `Butuh ${remaining} SA lagi untuk capai target.`}
        </span>
        <button
          onClick={onOpenSettings}
          className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer shrink-0"
        >
          Edit Target &rarr;
        </button>
      </div>
    </motion.div>
  );
};
