import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  LogIn,
  ShieldCheck,
  CheckCircle2,
  Wifi,
  ArrowLeft,
  MessageCircle,
  BarChart3,
  TrendingUp,
  Users,
  Clock,
} from 'lucide-react';
import { AppTheme } from '../types/customer';
import { AuthModal } from './AuthModal';

const STATIC_WALLPAPER_PRIMARY = 'https://i.imgur.com/56lZEcO.jpg';
const STATIC_WALLPAPER_FALLBACK = 'https://imgur.com/56lZEcO.jpg';

interface LandingPageProps {
  onEnterApp: () => void;
  onOpenAuth?: () => void;
  onAuthSuccess?: () => void;
  user: any;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  theme?: AppTheme;
  onSelectTheme?: (theme: AppTheme) => void;
  uiStyle?: 'modern' | 'klasik';
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onEnterApp,
  onAuthSuccess,
  user,
}) => {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [wallpaperSrc, setWallpaperSrc] = useState(STATIC_WALLPAPER_PRIMARY);
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  const handleWallpaperError = () => {
    if (wallpaperSrc !== STATIC_WALLPAPER_FALLBACK) {
      setWallpaperSrc(STATIC_WALLPAPER_FALLBACK);
    } else {
      setWallpaperFailed(true);
    }
  };

  return (
    <div className="h-screen max-h-screen w-full relative flex flex-col justify-between font-sans select-none bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Static Full-Screen Background Wallpaper */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {!wallpaperFailed && (
          <img
            src={wallpaperSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={handleWallpaperError}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-100"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/15 via-transparent to-slate-950/40" />
      </div>

      {/* Dark Translucent Top Navbar */}
      <nav className="relative z-10 bg-slate-950/35 backdrop-blur-md border-b border-white/10 px-5 sm:px-8 py-3.5 shrink-0">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Top-Left Brand Logo */}
          <div className="flex items-center gap-2 text-white select-none">
            <Wifi className="w-4 h-4 text-cyan-300 shrink-0" />
            <span className="font-mono font-extrabold text-[18.75px] border-0 tracking-tight text-white">
              The Achievers
            </span>
          </div>

          {/* Top-Right Back Button (when Auth Card is open) */}
          <div className="flex items-center">
            <AnimatePresence>
              {isAuthOpen && !user && (
                <motion.button
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.22 }}
                  type="button"
                  onClick={() => setIsAuthOpen(false)}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </nav>

      {/* Center Stage: Persistent Translucent Frosted Modal with Decorative Floating Icons */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 w-full overflow-y-auto overflow-x-hidden">
        {/* Decorative Foreground Icons Around Stage (Desktop / Tablet) */}
        <div className="pointer-events-none absolute inset-0 max-w-7xl mx-auto hidden lg:block">
          {/* Top-Left: Team Chat / People Chat Decoration */}
          <div className="absolute top-10 left-8 flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-950/40 backdrop-blur-md border border-white/20 text-white shadow-xl">
            <div className="relative p-2.5 rounded-xl bg-blue-500/30 border border-blue-300/30">
              <Users className="w-5 h-5 text-cyan-200" />
              <MessageCircle className="w-3.5 h-3.5 text-white fill-blue-500 absolute -top-1 -right-1" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold tracking-tight">Ngobrol Tim</div>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-300 font-semibold mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Anggota Terhubung</span>
              </div>
            </div>
          </div>

          {/* Top-Right: WiFi & Network Signal Decoration */}
          <div className="absolute top-12 right-10 flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-950/40 backdrop-blur-md border border-white/20 text-white shadow-xl">
            <div className="p-2.5 rounded-xl bg-cyan-500/25 border border-cyan-300/30">
              <Wifi className="w-5 h-5 text-cyan-300" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold tracking-tight">Fiber Optic</div>
              <div className="flex items-end gap-1 mt-1 h-3">
                <span className="w-1 h-1.5 rounded-xs bg-cyan-400" />
                <span className="w-1 h-2 rounded-xs bg-cyan-400" />
                <span className="w-1 h-2.5 rounded-xs bg-cyan-300" />
                <span className="w-1 h-3 rounded-xs bg-emerald-400" />
              </div>
            </div>
          </div>

          {/* Bottom-Left: Revenue Chart Decoration */}
          <div className="absolute bottom-12 left-10 flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-950/40 backdrop-blur-md border border-white/20 text-white shadow-xl">
            <div className="p-2.5 rounded-xl bg-emerald-500/25 border border-emerald-300/30">
              <BarChart3 className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1 text-xs font-bold tracking-tight">
                <span>Grafik Revenue</span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
              </div>
              <div className="flex items-end gap-1 mt-1 h-3.5">
                <span className="w-1.5 h-1.5 rounded-xs bg-blue-300/80" />
                <span className="w-1.5 h-2.5 rounded-xs bg-blue-400/90" />
                <span className="w-1.5 h-2 rounded-xs bg-indigo-400/90" />
                <span className="w-1.5 h-3.5 rounded-xs bg-emerald-400" />
              </div>
            </div>
          </div>

          {/* Bottom-Right: Absensi & Monitoring Decoration */}
          <div className="absolute bottom-10 right-8 flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-950/40 backdrop-blur-md border border-white/20 text-white shadow-xl">
            <div className="p-2.5 rounded-xl bg-indigo-500/25 border border-indigo-300/30">
              <Clock className="w-5 h-5 text-indigo-200" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold tracking-tight">Absensi &amp; Target</div>
              <div className="text-[10px] text-white/75 font-semibold mt-0.5">
                Real-Time Tracking
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-white/35 dark:bg-slate-950/35 backdrop-blur-md border border-white/40 dark:border-white/15 shadow-[0_24px_60px_-15px_rgba(2,6,23,0.45)] overflow-hidden transition-all duration-300">
          <AnimatePresence mode="wait" initial={false}>
            {!isAuthOpen || user ? (
              <motion.div
                key="cockpit-hero-card"
                initial={{ opacity: 0, x: -56 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -56 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="px-6 py-10 sm:px-10 sm:py-12 space-y-6 text-center"
              >
                {/* Top Badges */}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-50/90 dark:bg-blue-950/75 text-blue-700 dark:text-blue-200 text-xs font-bold border border-blue-200/80 dark:border-blue-800/70 shadow-xs">
                    <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>The Achievers V.1.0</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/75 text-emerald-700 dark:text-emerald-200 text-xs font-bold border border-emerald-200/80 dark:border-emerald-800/70 shadow-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Akurasi Est Komisi 90% Sesuai</span>
                  </div>
                </div>

                {/* Title */}
                <div className="space-y-3">
                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-tight text-balance drop-shadow-xs">
                    Cockpit Sales
                  </h1>
                  <p className="max-w-xl mx-auto text-slate-900 dark:text-slate-100 text-sm sm:text-base font-semibold leading-relaxed text-balance">
                    Sistem follow up customer &amp; monitoring control revenue secara akurat dan transparan.
                  </p>
                </div>

                {/* Call to Action Button */}
                <div className="pt-2 flex items-center justify-center">
                  {user ? (
                    <button
                      onClick={onEnterApp}
                      className="w-full sm:w-auto py-3.5 px-7 font-bold text-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer rounded-2xl shadow-lg hover:-translate-y-0.5 whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white border border-blue-500 shadow-blue-600/30"
                    >
                      <span>Masuk Dashboard</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  ) : (
                    <button
                      onClick={() => setIsAuthOpen(true)}
                      className="w-full sm:w-auto py-3.5 px-7 font-bold text-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer rounded-2xl shadow-lg hover:-translate-y-0.5 whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white border border-blue-500 shadow-blue-600/30"
                    >
                      <LogIn className="w-4 h-4 shrink-0" />
                      <span>Login / Daftar Akun</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="cockpit-auth-card"
                initial={{ opacity: 0, x: 56 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 56 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                {/* Top animated modern WiFi fiber-optic beam */}
                <div className="relative h-1 w-full bg-white/20 dark:bg-white/10 overflow-hidden">
                  <motion.div
                    animate={{ x: ['-100%', '220%'] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-full w-1/2 bg-gradient-to-r from-transparent via-cyan-300 via-blue-500 to-transparent"
                  />
                </div>

                <div className="max-w-lg mx-auto w-full pb-2">
                  <AuthModal
                    variant="inline"
                    isOpen={isAuthOpen}
                    onClose={() => setIsAuthOpen(false)}
                    onSuccess={() => {
                      if (onAuthSuccess) onAuthSuccess();
                      else onEnterApp();
                    }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/15 py-3.5 px-6 text-center text-xs font-semibold shrink-0 transition-colors text-white/85 bg-slate-950/25 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span>Support for Oxygen</span>
          <span>&copy; {new Date().getFullYear()} | Beta Version</span>
        </div>
      </footer>
    </div>
  );
};
