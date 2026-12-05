import React from 'react';
import { Percent, ShieldCheck } from 'lucide-react';
import { TIERS } from '../constants/tier';
import { formatRupiah } from '../helpers/currency';

interface TierRulesCardProps {
  activeTierLevel?: number;
}

export const TierRulesCard: React.FC<TierRulesCardProps> = ({ activeTierLevel = 0 }) => {
  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/70">
            <Percent className="w-4 h-4" />
          </div>
          <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
            Ketentuan Komisi
          </h4>
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-2.5 py-1 rounded-lg border border-blue-200/80 dark:border-blue-800/70">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Nominal Tier Revenue</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {TIERS.filter((t) => t.level !== 0).map((tier) => {
          const isCurrentTier = activeTierLevel === tier.level;
          const isReached = activeTierLevel >= tier.level;

          return (
            <div
              key={tier.level}
              className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                isCurrentTier
                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-600/80 ring-2 ring-amber-400/30'
                  : isReached
                  ? 'bg-amber-50/50 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/60'
                  : 'bg-slate-50/80 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800/80'
              }`}
            >
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-bold text-xs ${
                      isCurrentTier
                        ? 'text-amber-950 dark:text-amber-200'
                        : isReached
                        ? 'text-amber-900 dark:text-amber-300'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {tier.name}
                  </span>
                  {isCurrentTier && (
                    <span className="px-1.5 py-0.5 bg-amber-500 text-slate-950 font-bold text-[9px] uppercase tracking-wider rounded-md">
                      Aktif
                    </span>
                  )}
                </div>
                <div
                  className={`text-xs font-bold font-mono mt-0.5 ${
                    isCurrentTier
                      ? 'text-amber-800 dark:text-amber-300'
                      : isReached
                      ? 'text-amber-700/80 dark:text-amber-400/80'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {formatRupiah(tier.minRevenue)}
                </div>
              </div>
              <div className="text-right">
                <span
                  className={`text-sm font-extrabold font-mono ${
                    isCurrentTier
                      ? 'text-amber-900 dark:text-amber-200'
                      : isReached
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {tier.inc1Percent}%
                </span>
                <div
                  className={`text-[10px] font-semibold ${
                    isCurrentTier
                      ? 'text-amber-800 dark:text-amber-400'
                      : isReached
                      ? 'text-amber-700 dark:text-amber-500'
                      : 'text-slate-400'
                  }`}
                >
                  Komisi
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

