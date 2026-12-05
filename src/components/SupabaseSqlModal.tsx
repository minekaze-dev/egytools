import React, { useState } from 'react';
import { Database, Copy, Check, X, Code, ShieldCheck, Terminal } from 'lucide-react';

interface SupabaseSqlModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SUPABASE_SQL_SCRIPT = `-- ========================================================
-- OXYTOOL CRM: SUPABASE DATABASE SETUP & MIGRATION SCRIPT
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xlaanrhjojnijmqfjsir/sql
-- ========================================================

-- 1. Create / Update the customers table (Revenue Table)
CREATE TABLE IF NOT EXISTS public.customers (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  "namaPelanggan" TEXT NOT NULL,
  "nomorInternet" TEXT,
  "nomorHP" TEXT,
  area TEXT DEFAULT '-',
  sales TEXT,
  "packageId" TEXT,
  "packageName" TEXT,
  "packagePrice" NUMERIC DEFAULT 0,
  periode TEXT DEFAULT 'Bulanan',
  "tanggalPasang" TEXT,
  status TEXT DEFAULT 'Aktif',
  catatan TEXT,
  "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure all required columns exist on existing customers tables:
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS "namaPelanggan" TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS "nomorInternet" TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS "nomorHP" TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS area TEXT DEFAULT '-';
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS sales TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS "packageId" TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS "packageName" TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS "packagePrice" NUMERIC DEFAULT 0;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS periode TEXT DEFAULT 'Bulanan';
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS "tanggalPasang" TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Aktif';
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS catatan TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ DEFAULT NOW();

-- Compatibility columns for snake_case
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS nama_pelanggan TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS nomor_internet TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS nomor_hp TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS package_id TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS package_name TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS package_price NUMERIC;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS tanggal_pasang TEXT;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ;

-- 2. Create / Update the leads table
CREATE TABLE IF NOT EXISTS public.leads (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  "namaCalonPelanggan" TEXT,
  "namaLead" TEXT,
  "nomorHP" TEXT,
  alamat TEXT,
  "alamatAlur" TEXT,
  area TEXT DEFAULT '-',
  "paketDiminati" TEXT,
  "sumberLead" TEXT,
  "statusSurvei" TEXT DEFAULT 'Prospek Baru',
  "assignedSales" TEXT,
  "assignedCS" TEXT,
  "tanggalKontak" TEXT,
  "convertedCustomerId" TEXT REFERENCES public.customers(id) ON DELETE SET NULL,
  catatan TEXT,
  keterangan TEXT,
  "mediaImages" JSONB DEFAULT '[]'::jsonb,
  "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "namaCalonPelanggan" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "namaLead" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "nomorHP" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS alamat TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "alamatAlur" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS area TEXT DEFAULT '-';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "paketDiminati" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "sumberLead" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "statusSurvei" TEXT DEFAULT 'Prospek Baru';
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "assignedSales" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "assignedCS" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "tanggalKontak" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "convertedCustomerId" TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS catatan TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS keterangan TEXT;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "mediaImages" JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ DEFAULT NOW();

-- 3. Create / Update the follow_up_schedules table
CREATE TABLE IF NOT EXISTS public.follow_up_schedules (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  "namaCustomer" TEXT NOT NULL,
  "nomorHP" TEXT,
  area TEXT DEFAULT '-',
  "tipeFollowUp" TEXT DEFAULT '-',
  "tanggalFollowUp" TEXT,
  "waktuFollowUp" TEXT,
  status TEXT DEFAULT 'Pending',
  "customerType" TEXT DEFAULT 'Lead',
  "referenceId" TEXT,
  "assignedCS" TEXT,
  "catatanHasil" TEXT,
  keterangan TEXT,
  "packageId" TEXT,
  "packageName" TEXT,
  "packagePrice" NUMERIC DEFAULT 0,
  periode TEXT,
  "nomorInternet" TEXT,
  jumlah_follow_up INT DEFAULT 1,
  "jumlahFollowUp" INT DEFAULT 1,
  "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS "namaCustomer" TEXT;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS "nomorHP" TEXT;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS area TEXT DEFAULT '-';
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS "tanggalFollowUp" TEXT;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Pending';
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS "referenceId" TEXT;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS "catatanHasil" TEXT;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS keterangan TEXT;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS "nomorInternet" TEXT;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS jumlah_follow_up INT DEFAULT 1;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS "jumlahFollowUp" INT DEFAULT 1;
ALTER TABLE public.follow_up_schedules ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMPTZ DEFAULT NOW();

-- 4. Create / Update profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  monthly_target_sa INTEGER DEFAULT 10,
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ DEFAULT NOW();

-- 5. Create chat_messages table (Obrolan Tim & PING!)
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id TEXT PRIMARY KEY,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_name TEXT,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  message_type TEXT DEFAULT 'text',
  media_urls JSONB DEFAULT '[]'::jsonb,
  is_edited BOOLEAN DEFAULT FALSE,
  edited_at TIMESTAMPTZ,
  is_deleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS media_urls JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 6. Create attendance_logs table (Absensi Kerja)
CREATE TABLE IF NOT EXISTS public.attendance_logs (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date_key TEXT NOT NULL,
  day_name TEXT NOT NULL,
  date_formatted TEXT NOT NULL,
  check_in_iso TEXT NOT NULL,
  check_in_time TEXT NOT NULL,
  check_out_iso TEXT,
  check_out_time TEXT,
  duration_seconds INTEGER,
  status TEXT NOT NULL DEFAULT 'checked_in',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Enable Row Level Security (RLS) on all tables
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_up_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;

-- 8. Create / Recreate RLS Policies
DROP POLICY IF EXISTS "Users manage their own customers" ON public.customers;
CREATE POLICY "Users manage their own customers" ON public.customers
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage their own leads" ON public.leads;
CREATE POLICY "Users manage their own leads" ON public.leads
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage their own follow_up_schedules" ON public.follow_up_schedules;
CREATE POLICY "Users manage their own follow_up_schedules" ON public.follow_up_schedules
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage their own profiles" ON public.profiles;
CREATE POLICY "Users manage their own profiles" ON public.profiles
  FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;
CREATE POLICY "Authenticated users can view all profiles" ON public.profiles
  FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can view their own chat messages" ON public.chat_messages;
CREATE POLICY "Users can view their own chat messages" ON public.chat_messages
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Users can send chat messages" ON public.chat_messages;
CREATE POLICY "Users can send chat messages" ON public.chat_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Users can update read status on received messages" ON public.chat_messages;
CREATE POLICY "Users can update read status on received messages" ON public.chat_messages
  FOR UPDATE USING (auth.uid() = receiver_id OR auth.uid() = sender_id)
  WITH CHECK (auth.uid() = receiver_id OR auth.uid() = sender_id);

DROP POLICY IF EXISTS "Users manage their own attendance_logs" ON public.attendance_logs;
CREATE POLICY "Users manage their own attendance_logs" ON public.attendance_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 9. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);
CREATE INDEX IF NOT EXISTS idx_leads_user_id ON public.leads(user_id);
CREATE INDEX IF NOT EXISTS idx_followups_user_id ON public.follow_up_schedules(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender_id ON public.chat_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_receiver_id ON public.chat_messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON public.chat_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_logs_user_id ON public.attendance_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_logs_check_in ON public.attendance_logs(check_in_iso DESC);

-- 9. Enable Supabase Realtime safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'chat_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
  END IF;
END $$;

-- ========================================================
-- Done! Database schema is ready.
-- ========================================================`;

export const SupabaseSqlModal: React.FC<SupabaseSqlModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCRIPT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-[15px] flex items-center gap-2">
                Skrip SQL Supabase
                <span className="text-[10px] px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800/70">
                  Ready to Run
                </span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Salin skrip di bawah dan jalankan di Dashboard Supabase SQL Editor Anda.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200/80 dark:border-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/70 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <p className="text-blue-900 dark:text-blue-200 leading-relaxed text-[11px]">
              Skrip ini akan membuat tabel <strong>customers</strong> beserta <strong>Row Level Security (RLS)</strong> agar data setiap pengguna yang login tersimpan aman secara terisolasi.
            </p>
          </div>

          <div className="relative rounded-xl border border-slate-800 bg-[#020617] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-900/80 text-[11px] text-slate-400 font-mono">
              <span className="flex items-center gap-1.5 font-semibold">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                schema_supabase.sql
              </span>
              <button
                onClick={handleCopy}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-500 text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Skrip SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed max-h-[320px]">
              <code>{SUPABASE_SQL_SCRIPT}</code>
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
