export interface AttendanceRecord {
  id: string;
  dateKey: string; // YYYY-MM-DD (local date)
  dayName: string; // e.g. 'Sabtu'
  dateFormatted: string; // e.g. '5 Desember 2026'
  checkInIso: string;
  checkInTime: string; // HH:mm:ss
  checkOutIso?: string | null;
  checkOutTime?: string | null;
  durationSeconds?: number;
  status: 'checked_in' | 'checked_out';
}
