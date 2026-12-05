import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  LogIn,
  LogOut,
  Clock,
  CalendarDays,
  CheckCircle2,
  Trash2,
  Timer,
  History,
} from 'lucide-react';
import { AttendanceRecord } from '../types/attendance';

interface AbsensiViewProps {
  userName: string;
  records: AttendanceRecord[];
  onCheckIn: () => void;
  onCheckOut: () => void;
  onDeleteRecord: (id: string) => void;
}

const INDONESIAN_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const INDONESIAN_MONTHS = [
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

const pad2 = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

const formatDurationClock = (totalSeconds: number) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
};

const formatDurationReadable = (totalSeconds: number) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${hrs} jam ${mins} menit ${secs} detik`;
};

const getJakartaParts = (d: Date) => {
  try {
    const numParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const idParts = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).formatToParts(d);

    const getNum = (t: string) => numParts.find((p) => p.type === t)?.value || '';
    const getId = (t: string) => idParts.find((p) => p.type === t)?.value || '';
    const hh = String(parseInt(getNum('hour'), 10) % 24).padStart(2, '0');
    return {
      dateKey: `${getNum('year')}-${getNum('month')}-${getNum('day')}`,
      dayName: getId('weekday'),
      dateFormatted: `${getId('day')} ${getId('month')} ${getId('year')}`,
      timeFormatted: `${hh}:${getNum('minute')}:${getNum('second')}`,
    };
  } catch {
    return {
      dateKey: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
      dayName: INDONESIAN_DAYS[d.getDay()],
      dateFormatted: `${d.getDate()} ${INDONESIAN_MONTHS[d.getMonth()]} ${d.getFullYear()}`,
      timeFormatted: `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`,
    };
  }
};

export const AbsensiView: React.FC<AbsensiViewProps> = ({
  userName,
  records,
  onCheckIn,
  onCheckOut,
  onDeleteRecord,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const wibInfo = getJakartaParts(now);
  const todayKey = wibInfo.dateKey;
  const todayDayName = wibInfo.dayName;
  const todayDateFormatted = wibInfo.dateFormatted;
  const currentTimeFormatted = wibInfo.timeFormatted;

  const activeRecord = records.find((r) => r.status === 'checked_in') || null;
  const latestTodayRecord = records.find((r) => r.dateKey === todayKey) || null;

  // Calculate displayed big timer seconds:
  // If checked in: live ticking from checkInIso -> now
  // Else if checked out today: show latest today's total duration
  // Else: 0
  let displayedSeconds = 0;
  if (activeRecord) {
    displayedSeconds = Math.max(
      0,
      Math.floor((now.getTime() - new Date(activeRecord.checkInIso).getTime()) / 1000)
    );
  } else if (latestTodayRecord && latestTodayRecord.durationSeconds !== undefined) {
    displayedSeconds = latestTodayRecord.durationSeconds;
  }

  // Total seconds worked today across all sessions
  const totalTodaySeconds = records
    .filter((r) => r.dateKey === todayKey)
    .reduce((acc, r) => {
      if (r.status === 'checked_in') {
        return acc + Math.max(0, Math.floor((now.getTime() - new Date(r.checkInIso).getTime()) / 1000));
      }
      return acc + (r.durationSeconds || 0);
    }, 0);

  return (
    <div className="space-y-4">
      {/* Main Attendance & Big Running Work Timer Card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-5 sm:p-7 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-6"
      >
        {/* Top Row: Title + Live Date & Clock */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-800/70">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Absensi Kerja &mdash; {userName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Catat jam Check In, Check Out, dan pantau durasi kerja secara real-time
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <CalendarDays className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                {todayDayName}, {todayDateFormatted}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 text-xs font-bold font-mono text-slate-800 dark:text-slate-100">
              <Clock className="w-3.5 h-3.5 text-indigo-500" />
              <span>{currentTimeFormatted}</span>
            </div>
          </div>
        </div>

        {/* Center Big Running Work Duration Timer */}
        <div className="py-4 sm:py-6 px-4 rounded-2xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 text-center space-y-3">
          <div className="flex items-center justify-center">
            {activeRecord ? (
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
                Sedang Bekerja (Timer Aktif)
              </span>
            ) : latestTodayRecord ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 text-blue-700 dark:text-blue-300 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Sudah Check Out Hari Ini
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold">
                <Clock className="w-3.5 h-3.5" />
                Belum Check In
              </span>
            )}
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-1">
              Durasi Jam Bekerja
            </div>
            <div className="text-5xl sm:text-7xl font-extrabold font-mono tracking-tight tabular-nums text-slate-900 dark:text-white">
              {formatDurationClock(displayedSeconds)}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 mt-2">
              {activeRecord
                ? `Sudah bekerja selama ${formatDurationReadable(displayedSeconds)}`
                : latestTodayRecord
                ? `Total durasi sesi terakhir: ${formatDurationReadable(displayedSeconds)} • Total hari ini: ${formatDurationReadable(totalTodaySeconds)}`
                : 'Klik tombol Check In di bawah untuk mulai mencatat jam kerja hari ini'}
            </p>
          </div>

          {/* Saved Check-In Confirmation Details */}
          {(activeRecord || latestTodayRecord) && (
            <div className="max-w-xl mx-auto mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
              {(() => {
                const displayRec = activeRecord || latestTodayRecord!;
                return (
                  <>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Hari &amp; Tanggal
                      </div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                        {displayRec.dayName}, {displayRec.dateFormatted}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#0F172A] border border-emerald-200/80 dark:border-emerald-900/60">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Check In Tersimpan
                      </div>
                      <div className="text-sm font-extrabold font-mono text-emerald-700 dark:text-emerald-300 mt-0.5">
                        {displayRec.checkInTime}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Check Out
                      </div>
                      <div className="text-sm font-extrabold font-mono text-slate-800 dark:text-slate-100 mt-0.5">
                        {displayRec.checkOutTime || 'Belum Check Out'}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>

        {/* Action Buttons: Check In & Check Out */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
          <button
            type="button"
            onClick={onCheckIn}
            disabled={!!activeRecord}
            className={`py-3.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all border ${
              activeRecord
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70 opacity-75 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-md shadow-emerald-600/20 hover:-translate-y-0.5 cursor-pointer'
            }`}
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>
              {activeRecord
                ? `Sudah Check In (${activeRecord.checkInTime})`
                : latestTodayRecord
                ? 'Check In Shift Baru'
                : 'Check In Sekarang'}
            </span>
          </button>

          <button
            type="button"
            onClick={onCheckOut}
            disabled={!activeRecord}
            className={`py-3.5 px-5 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all border ${
              !activeRecord
                ? 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-800 cursor-not-allowed'
                : 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-md shadow-rose-600/20 hover:-translate-y-0.5 cursor-pointer'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Check Out</span>
          </button>
        </div>
      </motion.div>

      {/* Saved Attendance History */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/80 dark:border-indigo-800/70">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                Riwayat Absensi Tersimpan
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Catatan lengkap hari, tanggal, jam Check In &amp; Check Out Anda
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold border border-slate-200/80 dark:border-slate-700">
            {records.length} Catatan
          </span>
        </div>

        {records.length === 0 ? (
          <div className="py-10 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            Belum ada riwayat absensi. Klik <strong>Check In Sekarang</strong> untuk menyimpan absensi pertama Anda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 font-bold">Hari</th>
                  <th className="py-2.5 px-3 font-bold">Tanggal</th>
                  <th className="py-2.5 px-3 font-bold">Check In</th>
                  <th className="py-2.5 px-3 font-bold">Check Out</th>
                  <th className="py-2.5 px-3 font-bold">Durasi Kerja</th>
                  <th className="py-2.5 px-3 font-bold">Status</th>
                  <th className="py-2.5 px-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {records.map((rec) => {
                  const rowSeconds =
                    rec.status === 'checked_in'
                      ? Math.max(0, Math.floor((now.getTime() - new Date(rec.checkInIso).getTime()) / 1000))
                      : rec.durationSeconds || 0;

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                    >
                      <td className="py-3 px-3 font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                        {rec.dayName}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {rec.dateFormatted}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {rec.checkInTime}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {rec.checkOutTime || '-'}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatDurationClock(rowSeconds)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {rec.status === 'checked_in' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 text-[11px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Sedang Bekerja
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 text-[11px] font-bold">
                            Selesai
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          title="Hapus catatan absensi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
