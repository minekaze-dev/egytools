import React, { useState } from 'react';
import { Sun, Moon, ChevronDown, Menu, LogIn, Pencil, Calendar } from 'lucide-react';
import { EditProfileModal } from './EditProfileModal';
import { AppTheme } from '../types/customer';

const MONTH_NAMES = [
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

interface NavbarProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  theme?: AppTheme;
  onSelectTheme?: (theme: AppTheme) => void;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  selectedYear: string;
  onChangeYear: (year: string) => void;
  searchQuery: string;
  onChangeSearch: (query: string) => void;
  onToggleSidebar?: () => void;
  user: any;
  onUpdateUser?: (updatedUser: any) => void;
  isLanding?: boolean;
  onOpenAuth: () => void;
  onOpenSqlModal?: () => void;
  onOpenLanding?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  darkMode,
  onToggleDarkMode,
  theme = darkMode ? 'dark' : 'light',
  onSelectTheme,
  selectedMonth,
  onChangeMonth,
  selectedYear,
  onChangeYear,
  onToggleSidebar,
  user,
  onUpdateUser,
  onOpenAuth,
}) => {
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [guestName, setGuestName] = useState<string>(() => {
    return localStorage.getItem('isp_crm_guest_name') || 'Guest';
  });

  const userDisplayName = user
    ? (user.user_metadata?.full_name || localStorage.getItem('isp_crm_user_name') || user.email?.split('@')[0] || 'User')
    : guestName;

  const handleEditSuccess = (updatedUser?: any, newName?: string) => {
    if (updatedUser && onUpdateUser) {
      onUpdateUser(updatedUser);
    }
    if (newName) {
      if (!user) {
        setGuestName(newName);
      } else {
        localStorage.setItem('isp_crm_user_name', newName);
      }
    }
  };

  return (
    <header className="sticky top-0 z-30 min-h-16 flex items-center bg-gradient-to-r from-[#1E3A8A] via-[#2563EB] to-[#60A5FA] lg:from-[#2563EB] lg:via-[#3B82F6] lg:to-[#7DD3FC] dark:from-[#0F2557] dark:via-[#1D4ED8] dark:to-[#38BDF8] lg:dark:from-[#1D4ED8] lg:dark:via-[#2563EB] lg:dark:to-[#38BDF8] border-b border-blue-700/20 dark:border-sky-400/20 shadow-xs px-4 sm:px-6 py-2.5 transition-colors">
      <div className="w-full flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        {/* Left: Sidebar Toggle */}
        <div className="flex items-center gap-3.5">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="p-2 rounded-xl border border-white/25 bg-white/15 text-white hover:bg-white/25 transition-colors lg:hidden cursor-pointer"
              title="Buka Sidebar Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Right: Month, Year, Storage Badge, Auth, Theme */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end text-xs sm:text-sm">
          {/* Month Selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white dark:bg-slate-900/85 dark:hover:bg-slate-900 border border-white/70 dark:border-white/15 shadow-xs text-xs font-semibold text-slate-700 dark:text-slate-100 transition-colors">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
            <select
              value={selectedMonth}
              onChange={(e) => onChangeMonth(e.target.value)}
              className="bg-transparent focus:outline-hidden cursor-pointer font-semibold"
              title="Filter Bulan Aktif"
            >
              <option value="ALL" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">Semua Bulan</option>
              {MONTH_NAMES.map((m, idx) => (
                <option key={idx} value={idx.toString()} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Year Selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white dark:bg-slate-900/85 dark:hover:bg-slate-900 border border-white/70 dark:border-white/15 shadow-xs text-xs font-semibold text-slate-700 dark:text-slate-100 transition-colors">
            <select
              value={selectedYear}
              onChange={(e) => onChangeYear(e.target.value)}
              className="bg-transparent focus:outline-hidden cursor-pointer font-semibold"
              title="Filter Tahun Aktif"
            >
              <option value="ALL" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">Semua Tahun</option>
              <option value="2026" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">2026</option>
              <option value="2025" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">2025</option>
              <option value="2024" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">2024</option>
            </select>
          </div>

          {/* Auth Button */}
          {!user && (
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-bold text-xs sm:text-sm transition-all border border-white/80 shadow-xs cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Login / Register</span>
              </button>
            </div>
          )}

          {/* Theme Selector Popover (Light, Dark) */}
          <div className="relative">
            <button
              onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
              title={`Tema Saat Ini: ${darkMode ? 'Mode Gelap' : 'Mode Terang'}. Klik untuk ganti.`}
              className="h-9 px-3 flex items-center gap-1.5 rounded-xl border transition-all cursor-pointer bg-white/90 hover:bg-white dark:bg-slate-900/85 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-100 border-white/70 dark:border-white/15 shadow-xs"
            >
              {darkMode ? (
                <>
                  <Moon className="w-4 h-4 text-sky-400" />
                  <span className="hidden sm:inline text-xs font-semibold">Gelap</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span className="hidden sm:inline text-xs font-semibold">Terang</span>
                </>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 opacity-80" />
            </button>

            {isThemeMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsThemeMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-700/80 shadow-2xl z-50 p-1.5 text-xs font-semibold space-y-1">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                    Pilihan Tema
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (onSelectTheme) onSelectTheme('light');
                      else onToggleDarkMode();
                      setIsThemeMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                      theme === 'light'
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Mode Terang</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onSelectTheme) onSelectTheme('dark');
                      else onToggleDarkMode();
                      setIsThemeMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                      darkMode
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Moon className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Mode Gelap</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Edit Profile / Name Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        currentName={userDisplayName}
        user={user}
        onSuccess={handleEditSuccess}
      />
    </header>
  );
};
