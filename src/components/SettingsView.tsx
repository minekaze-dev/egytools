import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  User, 
  Target, 
  Save, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  Cloud, 
  Database,
  Info,
  ShieldCheck,
  Palette,
  Square,
  Sparkles,
  Sliders,
  Users,
  Clock,
  Sun,
  Moon,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppTheme } from '../types/customer';

interface SettingsViewProps {
  user: any;
  currentName: string;
  monthlyTargetSa: number;
  uiStyle?: 'klasik' | 'modern';
  theme?: AppTheme;
  onChangeTheme?: (theme: AppTheme) => void;
  showLeadsMenu?: boolean;
  showFollowUpMenu?: boolean;
  onSaveSettings: (
    newName: string, 
    newTargetSa: number, 
    newUiStyle?: 'klasik' | 'modern',
    newShowLeads?: boolean,
    newShowFollowUp?: boolean,
    newTheme?: AppTheme
  ) => Promise<void>;
  onOpenSqlModal: () => void;
  isPasswordRecovery?: boolean;
  onPasswordRecoveryComplete?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  currentName,
  monthlyTargetSa,
  uiStyle = 'klasik',
  theme = 'light',
  onChangeTheme,
  showLeadsMenu = false,
  showFollowUpMenu = false,
  onSaveSettings,
  onOpenSqlModal,
  isPasswordRecovery = false,
  onPasswordRecoveryComplete,
}) => {
  const [fullName, setFullName] = useState(currentName);
  const [targetSa, setTargetSa] = useState<number>(monthlyTargetSa);
  const [styleMode, setStyleMode] = useState<'klasik' | 'modern'>(uiStyle);
  const [selectedTheme, setSelectedTheme] = useState<AppTheme>(theme);
  const [showLeads, setShowLeads] = useState<boolean>(showLeadsMenu);
  const [showFollowUp, setShowFollowUp] = useState<boolean>(showFollowUpMenu);
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Password Change (Standard) & Create New Password (Recovery Only) States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('');
  const [showRecoveryNewPassword, setShowRecoveryNewPassword] = useState(false);
  const [showRecoveryConfirmPassword, setShowRecoveryConfirmPassword] = useState(false);

  const [isPasswordLoading, setIsPasswordLoading] = useState(false);
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState<string | null>(null);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setFullName(currentName);
  }, [currentName]);

  useEffect(() => {
    setTargetSa(monthlyTargetSa);
  }, [monthlyTargetSa]);

  useEffect(() => {
    setStyleMode(uiStyle);
  }, [uiStyle]);

  useEffect(() => {
    setSelectedTheme(theme);
  }, [theme]);

  useEffect(() => {
    setShowLeads(showLeadsMenu);
  }, [showLeadsMenu]);

  useEffect(() => {
    setShowFollowUp(showFollowUpMenu);
  }, [showFollowUpMenu]);

  const handleSelectTheme = (newTheme: AppTheme) => {
    setSelectedTheme(newTheme);
    if (onChangeTheme) {
      onChangeTheme(newTheme);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setErrorMsg('Nama pengguna tidak boleh kosong.');
      return;
    }

    if (targetSa < 1) {
      setErrorMsg('Target SA bulanan minimal 1.');
      return;
    }

    setIsLoading(true);
    try {
      await onSaveSettings(trimmedName, targetSa, styleMode, showLeads, showFollowUp, selectedTheme);
      setSuccessMsg('Pengaturan berhasil disimpan!');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      console.error('Error saving settings:', err);
      setErrorMsg(err.message || 'Gagal menyimpan pengaturan.');
    } finally {
      setIsLoading(false);
    }
  };

  // Standard Change Password Handler (Requires Previous Password)
  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccessMsg(null);
    setPasswordErrorMsg(null);

    if (!user?.email) {
      setPasswordErrorMsg('Sesi akun tidak ditemukan. Silakan login ulang.');
      return;
    }

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordErrorMsg('Harap lengkapi semua kolom password.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordErrorMsg('Password baru minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordErrorMsg('Konfirmasi password baru tidak cocok.');
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordErrorMsg('Password baru tidak boleh sama dengan password sebelumnya.');
      return;
    }

    setIsPasswordLoading(true);
    try {
      // Verify previous password stored in database via Supabase Auth
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });

      if (verifyError) {
        setPasswordErrorMsg('Password sebelumnya tidak sesuai. Silakan periksa kembali.');
        return;
      }

      // Update to new password in database
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
        data: {
          password_updated_at: new Date().toISOString(),
        },
      });

      if (updateError) {
        setPasswordErrorMsg(updateError.message || 'Gagal mengganti password.');
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmNewPassword(false);
      setPasswordSuccessMsg('Password berhasil diubah dan tersimpan di database!');
      setTimeout(() => setPasswordSuccessMsg(null), 5000);
    } catch (err: any) {
      setPasswordErrorMsg(err?.message || 'Gagal mengganti password.');
    } finally {
      setIsPasswordLoading(false);
    }
  };

  // Recovery Mode Create New Password Handler (Only shown for Forgot Password reset flow)
  const handleRecoveryPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccessMsg(null);
    setPasswordErrorMsg(null);

    if (!recoveryNewPassword || !recoveryConfirmPassword) {
      setPasswordErrorMsg('Harap isi password baru dan konfirmasi password baru.');
      return;
    }

    if (recoveryNewPassword.length < 6) {
      setPasswordErrorMsg('Password baru minimal 6 karakter.');
      return;
    }

    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setPasswordErrorMsg('Konfirmasi password baru tidak cocok.');
      return;
    }

    setIsPasswordLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: recoveryNewPassword,
        data: {
          password_updated_at: new Date().toISOString(),
        },
      });

      if (updateError) {
        setPasswordErrorMsg(updateError.message || 'Gagal membuat password baru.');
        return;
      }

      setRecoveryNewPassword('');
      setRecoveryConfirmPassword('');
      setShowRecoveryNewPassword(false);
      setShowRecoveryConfirmPassword(false);
      if (onPasswordRecoveryComplete) {
        onPasswordRecoveryComplete();
      }
      setPasswordSuccessMsg('Password baru berhasil dibuat dan tersimpan di database!');
      setTimeout(() => setPasswordSuccessMsg(null), 6000);
    } catch (err: any) {
      setPasswordErrorMsg(err?.message || 'Gagal membuat password baru.');
    } finally {
      setIsPasswordLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-2 sm:p-4 animate-in fade-in duration-300">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white dark:bg-[#0F172A] border-2 border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-blue-600 text-white rounded-none border-2 border-blue-700">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-wide">
              Pengaturan Sistem & Profil
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
              Atur profil pengguna dan target bulanan Sales Active (SA) untuk dashboard.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/60 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs flex items-center gap-1.5 uppercase">
              <Cloud className="w-3.5 h-3.5 text-emerald-500" />
              Cloud Synchronized
            </span>
          ) : (
            <span className="px-3 py-1 bg-amber-50 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-extrabold text-xs flex items-center gap-1.5 uppercase">
              <Cloud className="w-3.5 h-3.5 text-amber-500" />
              Mode Tamu (Local)
            </span>
          )}
        </div>
      </div>

      {/* SPECIAL RECOVERY SECTION: BUAT PASSWORD BARU (ONLY FOR FORGOT PASSWORD FLOW) */}
      {user && isPasswordRecovery && (
        <form
          onSubmit={handleRecoveryPasswordSubmit}
          className="p-5 bg-white dark:bg-[#0F172A] border-2 border-amber-400 dark:border-amber-600 space-y-4 shadow-md animate-in slide-in-from-top-2 duration-300"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-amber-100 dark:border-amber-900/60">
            <div className="p-2 bg-amber-500 text-white border border-amber-600">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
                Buat Password Baru
              </h2>
              <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold mt-0.5">
                Anda masuk melalui tautan Lupa Password. Silakan buat password baru untuk akun Anda.
              </p>
            </div>
          </div>

          {passwordErrorMsg && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center gap-2.5 font-bold text-xs">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{passwordErrorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Password Sebelumnya
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" />
                <input
                  type="password"
                  value="••••••••••••"
                  readOnly
                  disabled
                  aria-label="Password sebelumnya terverifikasi otomatis"
                  className="w-full pl-9 pr-24 py-2 bg-emerald-50/70 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-800 text-slate-700 dark:text-slate-200 font-bold cursor-not-allowed opacity-90"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wide pointer-events-none">
                  Otomatis
                </span>
              </div>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">
                Terverifikasi via link reset (tidak perlu input ulang).
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Password Baru (Min. 6 Karakter)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type={showRecoveryNewPassword ? 'text' : 'password'}
                  required
                  value={recoveryNewPassword}
                  onChange={(e) => setRecoveryNewPassword(e.target.value)}
                  placeholder="Masukkan password baru..."
                  className="w-full pl-9 pr-10 py-2 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold focus:outline-hidden focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowRecoveryNewPassword(!showRecoveryNewPassword)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-transparent cursor-pointer"
                  title={showRecoveryNewPassword ? 'Sembunyikan Password' : 'Tampilkan Password'}
                >
                  {showRecoveryNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Konfirmasi Password Baru
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type={showRecoveryConfirmPassword ? 'text' : 'password'}
                  required
                  value={recoveryConfirmPassword}
                  onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru..."
                  className="w-full pl-9 pr-10 py-2 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold focus:outline-hidden focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowRecoveryConfirmPassword(!showRecoveryConfirmPassword)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-transparent cursor-pointer"
                  title={showRecoveryConfirmPassword ? 'Sembunyikan Password' : 'Tampilkan Password'}
                >
                  {showRecoveryConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isPasswordLoading}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-black text-xs uppercase border-2 border-amber-700 flex items-center gap-2 transition-all cursor-pointer"
            >
              {isPasswordLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan Password...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  <span>Buat Password Baru</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Status Messages */}
        {successMsg && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-3 font-bold text-xs uppercase animate-in slide-in-from-top-2 duration-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center gap-3 font-bold text-xs uppercase animate-in slide-in-from-top-2 duration-200">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* SECTION 1: PROFIL PENGGUNA */}
        <div className="p-5 bg-white dark:bg-[#0F172A] border-2 border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-100 dark:border-slate-800">
            <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
              Profil Pengguna
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Nama Lengkap / Tampilan
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Masukkan nama pengguna..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold focus:outline-hidden focus:border-blue-600"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1 font-medium">
                Nama ini muncul di bilah navigasi utama sebelah tombol logout.
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Status Akun & Email
              </label>
              <div className="px-3 py-2 bg-slate-100 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 font-mono font-bold text-slate-700 dark:text-slate-300 truncate">
                {user ? user.email : 'Tamu (Offline / Local Storage)'}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 font-medium">
                {user ? 'Akun Anda terhubung dengan Supabase Cloud Storage.' : 'Data tersimpan lokal di browser ini.'}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 2: TEMA TAMPILAN (COLOR THEMES) */}
        <div className="p-5 bg-white dark:bg-[#0F172A] border-2 border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-100 dark:border-slate-800">
            <Palette className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
                Tema Warna Aplikasi (Color Theme)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Pilih tema warna latar belakang aplikasi, termasuk tema khusus Space (Ungu Gradasi Oren).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Option 1: Mode Terang */}
            <button
              type="button"
              onClick={() => handleSelectTheme('light')}
              className={`p-4 text-left transition-all cursor-pointer flex flex-col justify-between border-2 ${
                selectedTheme === 'light'
                  ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 text-slate-900 dark:text-slate-100 ring-1 ring-amber-500'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 border-2 ${selectedTheme === 'light' ? 'border-amber-500 bg-amber-500 text-white' : 'border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                  <Sun className="w-5 h-5" />
                </div>
                <div className="flex items-center justify-between flex-1">
                  <span className="font-black text-xs uppercase tracking-wide">
                    Mode Terang
                  </span>
                  {selectedTheme === 'light' && (
                    <span className="px-1.5 py-0.2 bg-amber-500 text-white text-[9px] font-bold uppercase">
                      Aktif
                    </span>
                  )}
                </div>
              </div>
            </button>

            {/* Option 2: Mode Gelap */}
            <button
              type="button"
              onClick={() => handleSelectTheme('dark')}
              className={`p-4 text-left transition-all cursor-pointer flex flex-col justify-between border-2 ${
                selectedTheme === 'dark'
                  ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 text-slate-900 dark:text-slate-100 ring-1 ring-indigo-500'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 border-2 ${selectedTheme === 'dark' ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                  <Moon className="w-5 h-5" />
                </div>
                <div className="flex items-center justify-between flex-1">
                  <span className="font-black text-xs uppercase tracking-wide">
                    Mode Gelap
                  </span>
                  {selectedTheme === 'dark' && (
                    <span className="px-1.5 py-0.2 bg-indigo-500 text-white text-[9px] font-bold uppercase">
                      Aktif
                    </span>
                  )}
                </div>
              </div>
            </button>

            {/* Option 3: Tema Space (Ungu Biru) */}
            <button
              type="button"
              onClick={() => handleSelectTheme('space')}
              className={`p-4 text-left transition-all cursor-pointer flex flex-col justify-between border-2 relative overflow-hidden ${
                selectedTheme === 'space'
                  ? 'border-indigo-500 bg-gradient-to-br from-purple-950/60 to-blue-950/40 text-white ring-2 ring-indigo-500 shadow-lg shadow-purple-950/50'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 hover:border-indigo-400/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 border-2 ${selectedTheme === 'space' ? 'border-indigo-400 bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-xs' : 'border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="flex items-center justify-between flex-1">
                  <span className="font-black text-xs uppercase tracking-wide bg-gradient-to-r from-purple-300 to-blue-300 bg-clip-text text-transparent">
                    Tema Space
                  </span>
                  <span className="px-1.5 py-0.2 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-[9px] font-black uppercase">
                    {selectedTheme === 'space' ? 'Aktif' : 'Khusus'}
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* SECTION 3: MODE TAMPILAN (STYLE UI) */}
        <div className="p-5 bg-white dark:bg-[#0F172A] border-2 border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-100 dark:border-slate-800">
            <Palette className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
                Gaya Tampilan (UI Style Mode)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Pilih gaya tampilan bentuk sudut antarmuka aplikasi sesuai selera Anda.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Option 1: Klasik */}
            <button
              type="button"
              onClick={() => setStyleMode('klasik')}
              className={`p-4 text-left transition-all cursor-pointer flex items-start gap-3.5 ${
                styleMode === 'klasik'
                  ? 'border-2 border-blue-600 bg-blue-50/40 dark:bg-blue-950/30 text-blue-900 dark:text-blue-100 rounded-none'
                  : 'border-2 border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 hover:border-slate-300 rounded-none'
              }`}
            >
              <div className={`p-2 border-2 ${styleMode === 'klasik' ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                <Square className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wide">
                  Mode Klasik (Flat &amp; Boxy)
                  {styleMode === 'klasik' && (
                    <span className="px-1.5 py-0.5 bg-blue-600 text-white text-[9px] font-bold uppercase">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal font-medium">
                  Tampilan kaku &amp; tegas dengan sudut tajam (0px border-radius) khas sistem enterprise/dashboard.
                </p>
              </div>
            </button>

            {/* Option 2: Modern */}
            <button
              type="button"
              onClick={() => setStyleMode('modern')}
              className={`p-4 text-left transition-all cursor-pointer flex items-start gap-3.5 rounded-2xl ${
                styleMode === 'modern'
                  ? 'bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/10'
                  : 'border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <div className={`p-2.5 rounded-xl ${styleMode === 'modern' ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wide">
                  Mode Modern (Fresh Rounded)
                  {styleMode === 'modern' && (
                    <span className="px-2 py-0.5 bg-emerald-500 text-slate-950 text-[9px] font-black uppercase rounded-full shadow-xs">
                      Aktif
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal font-medium">
                  Tampilan modern &amp; fresh dengan sudut membulat halus (rounded-2xl), tanpa border kaku, dan bayangan lembut.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* SECTION 3: TARGET SA BULANAN */}
        <div className="p-5 bg-white dark:bg-[#0F172A] border-2 border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-100 dark:border-slate-800">
            <Target className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
                Target Sales Active (SA) Per Bulan
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Independen dari tier komisi. Ditampilkan khusus pada card target bulanan di Dashboard.
              </p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Jumlah Target SA Bulanan
              </label>
              <div className="flex items-center gap-3">
                <div className="relative max-w-xs w-full">
                  <Target className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-indigo-500" />
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    required
                    value={targetSa}
                    onChange={(e) => setTargetSa(parseInt(e.target.value, 10) || 0)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono font-black text-sm focus:outline-hidden focus:border-indigo-600"
                  />
                </div>
                <span className="font-extrabold text-slate-700 dark:text-slate-300 uppercase">
                  SA / Bulan
                </span>
              </div>
            </div>

            {/* Explanatory Box */}
            <div className="p-3.5 bg-indigo-50/60 dark:bg-indigo-950/30 border-2 border-indigo-200 dark:border-indigo-900 flex items-start gap-3">
              <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div className="text-[11px] text-indigo-950 dark:text-indigo-200 leading-relaxed font-medium">
                <strong>Catatan Penting:</strong> Target SA bulanan ini digunakan untuk mengukur progres pencapaian target kerja pribadi Anda setiap bulan. Perhitungan tier komisi (Tier 1-4) tetap mengacu pada aturan resmi skema penutupan SA dan revenue bersih.
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 4: MODUL & MENU NAVIGASI (LEADS & FOLLOW UP) - HIDE IN GUEST MODE */}
        {user && (
          <div className="p-5 bg-white dark:bg-[#0F172A] border-2 border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-100 dark:border-slate-800">
              <Sliders className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
                  Modul &amp; Menu Navigasi CRM
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Aktifkan atau matikan modul Leads dan Follow Up sesuai kebutuhan penggunaan Anda.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Toggle 1: Leads */}
              <label className={`p-4 border-2 transition-all cursor-pointer flex items-start gap-3.5 select-none ${
                showLeads 
                  ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30 text-slate-900 dark:text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400'
              }`}>
                <input 
                  type="checkbox"
                  checked={showLeads}
                  onChange={(e) => setShowLeads(e.target.checked)}
                  className="mt-1 w-4 h-4 text-blue-600 border-slate-300 rounded-none focus:ring-blue-500 cursor-pointer"
                />
                <div>
                  <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wide">
                    <Users className="w-4 h-4 text-blue-600 shrink-0" />
                    Menu Leads (Prospek)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal font-medium">
                    Menampilkan menu pencatatan calon pelanggan, status survei, dan konversi ke Revenue.
                  </p>
                </div>
              </label>

              {/* Toggle 2: Follow Up */}
              <label className={`p-4 border-2 transition-all cursor-pointer flex items-start gap-3.5 select-none ${
                showFollowUp 
                  ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/30 text-slate-900 dark:text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400'
              }`}>
                <input 
                  type="checkbox"
                  checked={showFollowUp}
                  onChange={(e) => setShowFollowUp(e.target.checked)}
                  className="mt-1 w-4 h-4 text-emerald-600 border-slate-300 rounded-none focus:ring-emerald-500 cursor-pointer"
                />
                <div>
                  <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wide">
                    <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
                    Menu Follow Up (Reminder CS)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal font-medium">
                    Menampilkan jadwal pengingat prospek, respon follow up, dan tombol kirim WhatsApp CS.
                  </p>
                </div>
              </label>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              💡 <strong>Tips:</strong> Jika kedua modul dimatikan, aplikasi akan berjalan sebagai sistem murni pencatatan &amp; rekapitulasi <strong>Revenue &amp; Sales Active (SA)</strong> saja.
            </div>
          </div>
        )}

        {/* Submit Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-black text-xs uppercase border-2 border-blue-700 flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyimpan Pengaturan...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Simpan Pengaturan</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* SECTION 5: KEAMANAN & GANTI PASSWORD (NORMAL LOGGED IN USER, HIDDEN IN GUEST OR RECOVERY MODE) */}
      {user && !isPasswordRecovery && (
        <form
          onSubmit={handleChangePasswordSubmit}
          className="p-5 bg-white dark:bg-[#0F172A] border-2 border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-100 dark:border-slate-800">
            <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">
                Ganti Password
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Masukkan password sebelumnya untuk verifikasi sebelum menyimpan password baru ke database.
              </p>
            </div>
          </div>

          {passwordSuccessMsg && (
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5 font-bold text-xs uppercase animate-in slide-in-from-top-2 duration-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{passwordSuccessMsg}</span>
            </div>
          )}

          {passwordErrorMsg && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 flex items-center gap-2.5 font-bold text-xs animate-in slide-in-from-top-2 duration-200">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{passwordErrorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Password Sebelumnya */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Password Sebelumnya
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold focus:outline-hidden focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-transparent cursor-pointer"
                  title={showCurrentPassword ? 'Sembunyikan Password' : 'Tampilkan Password'}
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Password Baru */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Password Baru (Min. 6)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold focus:outline-hidden focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-transparent cursor-pointer"
                  title={showNewPassword ? 'Sembunyikan Password' : 'Tampilkan Password'}
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Konfirmasi Password Baru */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase">
                Konfirmasi Password Baru
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type={showConfirmNewPassword ? 'text' : 'password'}
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold focus:outline-hidden focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-transparent cursor-pointer"
                  title={showConfirmNewPassword ? 'Sembunyikan Password' : 'Tampilkan Password'}
                >
                  {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isPasswordLoading}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-black text-xs uppercase border-2 border-blue-700 flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              {isPasswordLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memperbarui Password...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Ganti Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
