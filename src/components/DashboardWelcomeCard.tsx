import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Clock,
  Calendar,
  ArrowRight,
  CheckCircle2,
  Target,
  TrendingUp,
  CircleDollarSign,
  Gift,
  RefreshCw,
  Megaphone,
  Check,
} from 'lucide-react';
import { AttendanceRecord } from '../types/attendance';
import { GlobalStats } from '../types/customer';
import { TIERS } from '../constants/tier';
import { formatRupiah } from '../helpers/currency';
import { PaidCallsAgentSaData } from '../helpers/paidCallsSheetParser';

interface DashboardWelcomeCardProps {
  userName: string;
  activeAttendance?: AttendanceRecord | null;
  activeTierLevel?: number;
  stats?: GlobalStats;
  paidCallsSaData?: PaidCallsAgentSaData | null;
  onRefreshSaFromSheet?: () => void;
  isRefreshingSa?: boolean;
  onOpenAbsensi: () => void;
  onBroadcastNeedData?: () => void;
  isSendingNeedData?: boolean;
  needDataSentSuccess?: boolean;
}

const getIndonesiaTimeInfo = () => {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const getPart = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const weekday = getPart('weekday');
    const day = getPart('day');
    const month = getPart('month');
    const year = getPart('year');
    const hourStr = getPart('hour');
    const minuteStr = getPart('minute');
    const hour = parseInt(hourStr, 10) % 24;

    const greetingPeriod =
      hour >= 4 && hour < 11
        ? 'Selamat pagi'
        : hour >= 11 && hour < 15
        ? 'Selamat siang'
        : hour >= 15 && hour < 18
        ? 'Selamat sore'
        : 'Selamat malam';

    return {
      dateLabel: `${weekday}, ${day} ${month} ${year}`,
      timeLabel: `${String(hour).padStart(2, '0')}:${minuteStr} WIB`,
      greetingPeriod,
    };
  } catch {
    const hour = now.getHours();
    const greetingPeriod =
      hour >= 4 && hour < 11
        ? 'Selamat pagi'
        : hour >= 11 && hour < 15
        ? 'Selamat siang'
        : hour >= 15 && hour < 18
        ? 'Selamat sore'
        : 'Selamat malam';

    return {
      dateLabel: now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      timeLabel: `${String(hour).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`,
      greetingPeriod,
    };
  }
};

export const DashboardWelcomeCard: React.FC<DashboardWelcomeCardProps> = ({
  userName,
  activeAttendance,
  activeTierLevel = 0,
  stats,
  paidCallsSaData,
  onRefreshSaFromSheet,
  isRefreshingSa = false,
  onOpenAbsensi,
  onBroadcastNeedData,
  isSendingNeedData = false,
  needDataSentSuccess = false,
}) => {
  const [timeInfo, setTimeInfo] = useState(() => getIndonesiaTimeInfo());

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeInfo(getIndonesiaTimeInfo());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const displayedTotalSa = paidCallsSaData ? paidCallsSaData.saActive : (stats?.totalClosing ?? 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-600/10 via-indigo-600/5 to-cyan-500/10 dark:from-blue-950/60 dark:via-indigo-950/40 dark:to-[#0F172A] border border-blue-200/80 dark:border-blue-800/60 shadow-xs"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 dark:text-blue-300 bg-white/80 dark:bg-blue-950/70 px-2.5 py-1 rounded-lg border border-blue-200/80 dark:border-blue-800/70">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {timeInfo.dateLabel} &bull; {timeInfo.timeLabel}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Hai, {userName}</span>
            <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
          </h2>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
            {timeInfo.greetingPeriod}! Selamat datang di Cockpit Sales. Pantau progres revenue dan absensi kerja Anda hari ini.
          </p>
        </div>

        {/* Quick Actions: Butuh Data + Attendance Status / Shortcut */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onBroadcastNeedData && (
            <button
              type="button"
              onClick={onBroadcastNeedData}
              disabled={isSendingNeedData}
              title="Kirim notifikasi ke semua anggota tim bahwa Anda butuh data customer untuk kejar target"
              className={`px-4 py-2.5 rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 transition-all cursor-pointer disabled:opacity-70 ${
                needDataSentSuccess
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-orange-500/20'
              }`}
            >
              {needDataSentSuccess ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Notif Terkirim</span>
                </>
              ) : (
                <>
                  <Megaphone className={`w-4 h-4 shrink-0 ${isSendingNeedData ? 'animate-bounce' : ''}`} />
                  <span>{isSendingNeedData ? 'Mengirim...' : 'Butuh Data'}</span>
                </>
              )}
            </button>
          )}

          {activeAttendance ? (
            <button
              type="button"
              onClick={onOpenAbsensi}
              className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-950/80 border border-emerald-200/80 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Check In: {activeAttendance.checkInTime}</span>
              <ArrowRight className="w-3.5 h-3.5 opacity-75" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAbsensi}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs shadow-blue-600/20 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              <span>Absensi / Check In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Summary Cards (Total SA, Revenue, Insentif 1, Bonus Tahunan) */}
      <div className="mt-3.5 grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
        {/* Card 1: Total SA Active (Sheet paid & calls - Rifki Maulana) */}
        <div
          className="relative overflow-hidden rounded-xl p-2.5 sm:p-3 bg-gradient-to-r from-red-600 to-rose-700 border border-red-500/40 text-white shadow-xs"
          title={
            paidCallsSaData
              ? `${paidCallsSaData.agentName} • Target ${paidCallsSaData.targetSa} SA (${paidCallsSaData.percentage})`
              : 'Total SA Active'
          }
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-1">
              <span className="block text-[10px] sm:text-[11px] font-medium text-white/90 truncate">
                Total SA Active
              </span>
              {onRefreshSaFromSheet && (
                <button
                  type="button"
                  onClick={onRefreshSaFromSheet}
                  disabled={isRefreshingSa}
                  className="p-0.5 rounded hover:bg-white/20 text-white/85 hover:text-white transition-colors cursor-pointer shrink-0"
                  title="Perbarui Total SA Active"
                >
                  <RefreshCw className={`w-3 h-3 ${isRefreshingSa ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-base sm:text-lg md:text-xl font-extrabold font-mono tracking-tight text-white truncate">
                {displayedTotalSa}
              </span>
              {paidCallsSaData && (
                <span className="text-[10px] font-medium text-white/85 truncate">
                  {paidCallsSaData.agentName}
                </span>
              )}
            </div>
          </div>
          <Target className="w-9 h-9 sm:w-11 sm:h-11 absolute -bottom-1 -right-1 text-white/20 pointer-events-none" />
        </div>

        {/* Card 2: Revenue */}
        <div className="relative overflow-hidden rounded-xl p-2.5 sm:p-3 bg-gradient-to-r from-orange-500 to-amber-600 border border-orange-500/40 text-white shadow-xs">
          <div className="relative z-10">
            <span className="block text-[10px] sm:text-[11px] font-medium text-white/90 truncate">
              Revenue
            </span>
            <div className="text-base sm:text-lg md:text-xl font-extrabold font-mono tracking-tight text-white mt-0.5 truncate">
              {formatRupiah(stats?.totalMonthlyNetRevenue ?? 0)}
            </div>
          </div>
          <TrendingUp className="w-9 h-9 sm:w-11 sm:h-11 absolute -bottom-1 -right-1 text-white/20 pointer-events-none" />
        </div>

        {/* Card 3: Insentif 1 Sales */}
        <div className="relative overflow-hidden rounded-xl p-2.5 sm:p-3 bg-gradient-to-r from-emerald-700 to-green-800 border border-emerald-500/40 text-white shadow-xs">
          <div className="relative z-10">
            <span className="block text-[10px] sm:text-[11px] font-medium text-white/90 truncate">
              Insentif 1 Sales
            </span>
            <div className="text-base sm:text-lg md:text-xl font-extrabold font-mono tracking-tight text-white mt-0.5 truncate">
              {formatRupiah(stats?.totalKomisiSales ?? 0)}
            </div>
          </div>
          <CircleDollarSign className="w-9 h-9 sm:w-11 sm:h-11 absolute -bottom-1 -right-1 text-white/20 pointer-events-none" />
        </div>

        {/* Card 4: Bonus Tahunan (Tahunan 200rb) - Ungu Pastel seperti Menu FAT */}
        <div className="relative overflow-hidden rounded-xl p-2.5 sm:p-3 bg-[#8A6CE6] border border-[#7859D9] text-white shadow-xs">
          <div className="relative z-10">
            <span className="block text-[10px] sm:text-[11px] font-medium text-white/95 truncate" title="Bonus Tahunan (Rp200rb per SA Tahunan)">
              Bonus Tahunan
            </span>
            <div className="text-base sm:text-lg md:text-xl font-extrabold font-mono tracking-tight text-white mt-0.5 truncate">
              {formatRupiah(stats?.totalKomisiTahunan ?? 0)}
            </div>
          </div>
          <Gift className="w-9 h-9 sm:w-11 sm:h-11 absolute -bottom-1 -right-1 text-white/20 pointer-events-none" />
        </div>
      </div>

      {/* Compact Tier 1-3 Commission Summary */}
      <div className="mt-3.5 pt-3 border-t border-blue-200/60 dark:border-blue-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider shrink-0">
          Ketentuan Komisi
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {TIERS.filter((t) => t.level !== 0).map((tier) => {
            const isCurrent = activeTierLevel === tier.level;
            const isReached = activeTierLevel >= tier.level;

            return (
              <div
                key={tier.level}
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border text-[11px] transition-colors ${
                  isCurrent
                    ? 'bg-amber-100/90 dark:bg-amber-950/70 border-amber-300 dark:border-amber-600 text-amber-950 dark:text-amber-200 font-bold'
                    : isReached
                    ? 'bg-amber-50/70 dark:bg-amber-950/35 border-amber-200/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-300'
                    : 'bg-white/75 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-700/70 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className="font-bold">{tier.name}</span>
                <span className="font-mono font-semibold text-slate-600 dark:text-slate-300">
                  {formatRupiah(tier.minRevenue)}
                </span>
                <span className="font-extrabold font-mono text-blue-600 dark:text-blue-400">
                  {tier.inc1Percent}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
