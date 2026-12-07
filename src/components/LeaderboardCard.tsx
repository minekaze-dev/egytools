import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Trophy, RefreshCw, Users } from 'lucide-react';
import { PaidCallsAgentSaData } from '../helpers/paidCallsSheetParser';

interface LeaderboardCardProps {
  sheetAgents: PaidCallsAgentSaData[];
  highlightAgentName?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const normalizeName = (val: string) =>
  val.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

export const LeaderboardCard: React.FC<LeaderboardCardProps> = ({
  sheetAgents,
  highlightAgentName = 'Rifki Maulana',
  onRefresh,
  isRefreshing = false,
}) => {
  const { entries, totalTeamSa, reportDate } = useMemo(() => {
    const normHighlight = normalizeName(highlightAgentName);

    const sorted = [...sheetAgents]
      .sort((a, b) => {
        if (b.saActive !== a.saActive) return b.saActive - a.saActive;
        return a.agentName.localeCompare(b.agentName, 'id-ID');
      })
      .map((agent, index) => {
        const normAgent = normalizeName(agent.agentName);
        const isHighlighted =
          Boolean(normHighlight) &&
          (normAgent === normHighlight ||
            normAgent.includes(normHighlight) ||
            normHighlight.includes(normAgent));

        return {
          id: `${agent.agentName}-${index}`,
          name: agent.agentName,
          totalSa: agent.saActive,
          isHighlighted,
        };
      });

    const sumSa = sorted.reduce((acc, item) => acc + item.totalSa, 0);
    const detectedDate = sheetAgents.find((a) => a.reportDate)?.reportDate || '07 Desember 2026';

    return {
      entries: sorted,
      totalTeamSa: sumSa,
      reportDate: detectedDate,
    };
  }, [sheetAgents, highlightAgentName]);

  const getRankBadgeStyle = (rank: number) => {
    if (rank === 1) {
      return 'bg-amber-400/20 text-amber-600 dark:text-amber-300 border-amber-400/50';
    }
    if (rank === 2) {
      return 'bg-slate-300/25 text-slate-600 dark:text-slate-300 border-slate-400/40';
    }
    if (rank === 3) {
      return 'bg-orange-400/20 text-orange-600 dark:text-orange-300 border-orange-400/40';
    }
    return 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700/70';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs h-full flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/70 shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              Leaderboard SA
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {reportDate}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 font-mono"
            title={`Total SA Tim (${entries.length} Agent)`}
          >
            Total {totalTeamSa} SA
          </span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
              title="Muat ulang Leaderboard"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Column Labels */}
      <div className="flex items-center justify-between px-2 pt-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
        <span>Nama ({entries.length})</span>
        <span>Total SA</span>
      </div>

      {/* Ranked Agent List from Sheet (tab paid & calls) */}
      <div className="flex-1 overflow-y-auto max-h-[245px] pr-0.5 space-y-1.5">
        {entries.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 px-4">
            <Users className="w-7 h-7 mb-2 opacity-40" />
            <p className="text-xs font-medium">Data leaderboard belum tersedia.</p>
          </div>
        ) : (
          entries.map((entry, idx) => {
            const rank = idx + 1;
            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl border transition-colors ${
                  entry.isHighlighted
                    ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-200/80 dark:border-blue-800/70'
                    : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200/60 dark:border-slate-800/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-lg border text-[11px] font-extrabold font-mono flex items-center justify-center shrink-0 ${getRankBadgeStyle(
                      rank
                    )}`}
                  >
                    {rank}
                  </span>
                  <span
                    className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate"
                    title={entry.name}
                  >
                    {entry.name}
                  </span>
                </div>

                <span
                  className={`text-xs font-extrabold font-mono px-2 py-0.5 rounded-lg shrink-0 ${
                    entry.totalSa > 0
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700/70'
                  }`}
                >
                  {entry.totalSa} SA
                </span>
              </div>
            );
          })
        )}
      </div>
    </motion.div>
  );
};
