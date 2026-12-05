import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, Lock, Eye, EyeOff, User as UserIcon, LogIn, UserPlus, KeyRound, AlertCircle, CheckCircle2, Loader2, ArrowLeft, Wifi } from 'lucide-react';
import { supabase } from '../lib/supabase';

type AuthMode = 'login' | 'register' | 'forgot_password';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: AuthMode;
  onSuccess?: () => void;
  variant?: 'modal' | 'inline';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onSuccess,
  variant = 'modal',
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Form inputs
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // UI States
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetMessages = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSwitchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setShowPassword(false);
    setShowConfirmPassword(false);
    resetMessages();
  };

  const formatAuthError = (message?: string, fallback?: string): string => {
    const msg = (message || '').toLowerCase();
    if (msg.includes('invalid login credentials')) {
      return 'Email atau kata sandi salah. Pastikan akun sudah terdaftar dan kata sandi benar.';
    }
    if (msg.includes('email not confirmed')) {
      return 'Email belum diverifikasi. Silakan cek kotak masuk atau folder spam email Anda.';
    }
    if (msg.includes('user already registered')) {
      return 'Email ini sudah terdaftar. Silakan masuk melalui tab Login atau gunakan Lupa Password.';
    }
    if (msg.includes('rate limit') || msg.includes('security purposes') || msg.includes('too many requests')) {
      return 'Terlalu banyak percobaan dalam waktu singkat. Silakan tunggu sebentar lalu coba lagi.';
    }
    return message || fallback || 'Terjadi kesalahan. Silakan coba lagi.';
  };

  // Submit Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Harap isi email dan kata sandi.');
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        setErrorMsg(formatAuthError(error.message, 'Gagal login. Periksa kembali email dan kata sandi Anda.'));
        return;
      }

      if (data.user) {
        sessionStorage.removeItem('isp_crm_password_recovery');
        const resolvedName =
          data.user.user_metadata?.full_name ||
          data.user.email?.split('@')[0] ||
          cleanEmail.split('@')[0];
        const nowIso = new Date().toISOString();
        try {
          const { error: profErr } = await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: resolvedName,
            email: data.user.email || cleanEmail,
            last_seen_at: nowIso,
            updated_at: nowIso,
          });
          if (profErr) {
            await supabase.from('profiles').upsert({
              id: data.user.id,
              full_name: resolvedName,
              updated_at: nowIso,
            });
          }
        } catch {
          // Ignore profile sync failure
        }
        setSuccessMsg('Login berhasil!');
        if (onSuccess) {
          onSuccess();
        } else {
          onClose();
        }
      }
    } catch (err: any) {
      setErrorMsg(formatAuthError(err?.message, 'Gagal login. Periksa kembali email dan kata sandi Anda.'));
    } finally {
      setIsLoading(false);
    }
  };

  // Submit Register
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMsg('Harap lengkapi semua kolom pendaftaran.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsLoading(true);
    try {
      const resolvedName = fullName.trim() || cleanEmail.split('@')[0];
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: resolvedName,
            password_updated_at: new Date().toISOString(),
          },
        },
      });

      if (error) {
        setErrorMsg(formatAuthError(error.message, 'Gagal mendaftar. Email mungkin sudah terdaftar.'));
        return;
      }

      if (data.session && data.user) {
        sessionStorage.removeItem('isp_crm_password_recovery');
        // Initialize profile record in database
        const nowIso = new Date().toISOString();
        try {
          const { error: profErr } = await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: resolvedName,
            email: data.user.email || cleanEmail,
            last_seen_at: nowIso,
            updated_at: nowIso,
          });
          if (profErr) {
            await supabase.from('profiles').upsert({
              id: data.user.id,
              full_name: resolvedName,
              updated_at: nowIso,
            });
          }
        } catch {
          // Ignore profile init failure if schema not yet initialized
        }

        setSuccessMsg('Akun berhasil dibuat & Anda telah masuk!');
        if (onSuccess) {
          onSuccess();
        } else {
          onClose();
        }
      } else if (data.user) {
        setSuccessMsg('Pendaftaran berhasil! Silakan periksa email Anda untuk verifikasi atau gunakan akun Anda.');
      }
    } catch (err: any) {
      setErrorMsg(formatAuthError(err?.message, 'Gagal mendaftar. Email mungkin sudah terdaftar.'));
    } finally {
      setIsLoading(false);
    }
  };

  // Submit Reset Password
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Harap masukkan alamat email Anda.');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin,
      });

      if (error) {
        setErrorMsg(formatAuthError(error.message, 'Gagal mengirim email reset password.'));
        return;
      }

      sessionStorage.removeItem('isp_crm_recovery_completed_ts');
      setSuccessMsg('Link instruksi reset password telah dikirimkan ke email Anda!');
    } catch (err: any) {
      setErrorMsg(formatAuthError(err?.message, 'Gagal mengirim email reset password.'));
    } finally {
      setIsLoading(false);
    }
  };

  const isInline = variant === 'inline';
  const labelCls = isInline
    ? 'block font-bold text-slate-900 dark:text-slate-100 mb-1.5'
    : 'block font-semibold text-slate-700 dark:text-slate-300 mb-1.5';
  const inputCls = isInline
    ? 'w-full pl-10 pr-3.5 py-2.5 bg-white/80 dark:bg-slate-900/75 backdrop-blur-xs border border-white/70 dark:border-white/20 rounded-xl text-slate-950 dark:text-white font-semibold placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-hidden focus:bg-white/95 dark:focus:bg-slate-900/95 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 transition-all'
    : 'w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-900 dark:text-slate-100 font-medium focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';
  const passwordInputCls = isInline
    ? 'w-full pl-10 pr-10 py-2.5 bg-white/80 dark:bg-slate-900/75 backdrop-blur-xs border border-white/70 dark:border-white/20 rounded-xl text-slate-950 dark:text-white font-semibold placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-hidden focus:bg-white/95 dark:focus:bg-slate-900/95 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 transition-all'
    : 'w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl text-slate-900 dark:text-slate-100 font-medium focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20';

  const cardContent = (
    <div
      id={isInline ? undefined : 'auth-modal'}
      className={
        isInline
          ? 'relative w-full bg-transparent text-slate-950 dark:text-white flex flex-col'
          : 'bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-blue-500/80 rounded-2xl max-w-md w-full shadow-2xl dark:shadow-[0_0_32px_rgba(59,130,246,0.28)] overflow-hidden flex flex-col'
      }
    >
      {/* Inline Seamless Header with Modern WiFi Animation */}
      {isInline && (
        <div className="px-6 sm:px-8 pt-6 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 text-white shadow-md shadow-blue-600/25 flex items-center justify-center shrink-0">
              <motion.span
                animate={{ scale: [1, 1.45, 1.7], opacity: [0.5, 0.18, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-2xl border-2 border-cyan-400"
              />
              <motion.span
                animate={{ scale: [1, 1.32, 1.52], opacity: [0.4, 0.14, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut', delay: 0.7 }}
                className="absolute inset-0 rounded-2xl border border-blue-400"
              />
              <motion.div
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Wifi className="w-5 h-5" />
              </motion.div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-950 dark:text-white text-base sm:text-lg tracking-tight">
                  {mode === 'login' && 'Masuk ke The Achievers'}
                  {mode === 'register' && 'Buat Akun Baru'}
                  {mode === 'forgot_password' && 'Lupa Kata Sandi'}
                </h3>
                {/* Animated WiFi equalizer bars */}
                <span className="inline-flex items-end gap-0.5 h-3">
                  {[0.35, 0.75, 1, 0.55].map((h, i) => (
                    <motion.span
                      key={i}
                      animate={{ scaleY: [h, 1, 0.3, h] }}
                      transition={{
                        duration: 1.05,
                        repeat: Infinity,
                        delay: i * 0.15,
                        ease: 'easeInOut',
                      }}
                      className="w-0.5 h-full bg-blue-600 dark:bg-cyan-400 rounded-full origin-bottom"
                    />
                  ))}
                </span>
              </div>
              <p className="text-[11px] text-slate-800 dark:text-slate-200 font-semibold mt-0.5">
                {mode === 'login' && 'Simpan & sinkronkan data CRM ke Cloud Database'}
                {mode === 'register' && 'Daftar dengan Email untuk akses Cloud gratis'}
                {mode === 'forgot_password' && 'Kirimkan instruksi pemulihan kata sandi'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-white/45 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title="Tutup panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Modal Header (when used as popup modal inside app) */}
      {!isInline && (
        <div className="px-6 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-xs">
              {mode === 'login' && <LogIn className="w-4 h-4" />}
              {mode === 'register' && <UserPlus className="w-4 h-4" />}
              {mode === 'forgot_password' && <KeyRound className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-[15px]">
                {mode === 'login' && 'Masuk ke The Achievers'}
                {mode === 'register' && 'Buat Akun Baru'}
                {mode === 'forgot_password' && 'Lupa Kata Sandi'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {mode === 'login' && 'Simpan & sinkronkan data CRM ke Cloud Database'}
                {mode === 'register' && 'Daftar dengan Email untuk akses Cloud gratis'}
                {mode === 'forgot_password' && 'Kirimkan instruksi pemulihan kata sandi'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200/80 dark:border-slate-800 cursor-pointer"
            title="Tutup panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Tab Selection */}
      {mode !== 'forgot_password' && (
        <div
          className={`flex p-1 gap-1 rounded-xl border ${
            isInline
              ? 'mx-6 sm:mx-8 mt-2 mb-0 bg-white/40 dark:bg-slate-900/50 border-white/50 dark:border-white/15 backdrop-blur-xs'
              : 'm-4 mb-0 bg-slate-100 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSwitchMode('login')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'login'
                ? isInline
                  ? 'bg-white/85 dark:bg-slate-800/90 text-blue-700 dark:text-cyan-300 shadow-xs border border-white/80 dark:border-white/15'
                  : 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs border border-slate-200/80 dark:border-slate-700'
                : isInline
                ? 'text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Login</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('register')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'register'
                ? isInline
                  ? 'bg-white/85 dark:bg-slate-800/90 text-blue-700 dark:text-cyan-300 shadow-xs border border-white/80 dark:border-white/15'
                  : 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs border border-slate-200/80 dark:border-slate-700'
                : isInline
                ? 'text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register</span>
          </button>
        </div>
      )}

      {/* Form Content */}
      <div className={isInline ? 'px-6 sm:px-8 py-5 space-y-4' : 'p-6 space-y-4'}>
        {/* Notification Messages */}
        {errorMsg && (
          <div className={`p-3 rounded-xl flex items-start gap-2.5 text-xs animate-in fade-in font-semibold border ${
            isInline
              ? 'bg-rose-50/90 dark:bg-rose-950/80 border-rose-300/80 dark:border-rose-800 text-rose-800 dark:text-rose-200 backdrop-blur-xs'
              : 'bg-rose-50/95 dark:bg-rose-950/60 border-rose-200 dark:border-rose-900/80 text-rose-700 dark:text-rose-300'
          }`}>
            <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${isInline ? 'text-rose-600 dark:text-rose-400' : 'text-rose-600 dark:text-rose-400'}`} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className={`p-3 rounded-xl flex items-start gap-2.5 text-xs animate-in fade-in font-semibold border ${
            isInline
              ? 'bg-emerald-50/90 dark:bg-emerald-950/80 border-emerald-300/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 backdrop-blur-xs'
              : 'bg-emerald-50/95 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900/80 text-emerald-700 dark:text-emerald-300'
          }`}>
            <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${isInline ? 'text-emerald-600 dark:text-emerald-400' : 'text-emerald-600 dark:text-emerald-400'}`} />
            <span>{successMsg}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {/* Form Login */}
            {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5 text-xs">
              <div>
                <label className={labelCls}>
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className={isInline ? 'font-bold text-slate-900 dark:text-slate-100' : 'font-semibold text-slate-700 dark:text-slate-300'}>
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('forgot_password')}
                    className={`text-[11px] hover:underline font-bold cursor-pointer ${isInline ? 'text-blue-800 dark:text-cyan-300' : 'text-blue-600 dark:text-blue-400'}`}
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={passwordInputCls}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-hidden cursor-pointer"
                    title={showPassword ? 'Sembunyikan Kata Sandi' : 'Tampilkan Kata Sandi'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-xl shadow-sm shadow-blue-600/20 transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Masuk</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Form Register */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5 text-xs">
              <div>
                <label className={labelCls}>
                  Nama Lengkap
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Nama Sales / Pengguna"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Kata Sandi (min. 6 Karakter)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={passwordInputCls}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-hidden cursor-pointer"
                    title={showPassword ? 'Sembunyikan Kata Sandi' : 'Tampilkan Kata Sandi'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className={labelCls}>
                  Konfirmasi Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={passwordInputCls}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-hidden cursor-pointer"
                    title={showConfirmPassword ? 'Sembunyikan Kata Sandi' : 'Tampilkan Kata Sandi'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-xl shadow-sm shadow-blue-600/20 transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mendaftarkan...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Daftar Sekarang</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Form Forgot Password */}
          {mode === 'forgot_password' && (
            <form onSubmit={handleForgotPassword} className="space-y-4 text-xs">
              <button
                type="button"
                onClick={() => handleSwitchMode('login')}
                className={`flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  isInline ? 'text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Login</span>
              </button>

              <div>
                <label className={labelCls}>
                  Masukkan Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengirim Email...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Kirim Instruksi Reset Password</span>
                  </>
                )}
              </button>
            </form>
          )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );

  if (isInline) {
    return cardContent;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      {cardContent}
    </div>
  );
};
