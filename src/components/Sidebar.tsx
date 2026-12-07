import React, { useState } from 'react';
import {
  BarChart3,
  Table,
  ShieldCheck,
  X,
  FileText,
  Settings,
  Users,
  Clock,
  LogOut,
  Timer,
  PanelLeftClose,
  PanelLeftOpen,
  MessageCircle,
  Radio,
} from 'lucide-react';
import { GlobalStats } from '../types/customer';

export type ActiveTab =
  | 'revenue'
  | 'revenue_analytics'
  | 'absensi'
  | 'leads'
  | 'follow_up'
  | 'revenue_table'
  | 'reports'
  | 'chat'
  | 'settings'
  | 'fat';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  stats: GlobalStats;
  leadsCount?: number;
  chatUnreadCount?: number;
  chatOnlineCount?: number;
  onOpenLanding?: () => void;
  showLeadsMenu?: boolean;
  showFollowUpMenu?: boolean;
  user?: any;
  onLogout?: () => void;
  isCheckedIn?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpen,
  onToggleOpen,
  stats,
  leadsCount = 0,
  chatUnreadCount = 0,
  chatOnlineCount = 0,
  onOpenLanding,
  showLeadsMenu = false,
  showFollowUpMenu = false,
  user,
  onLogout,
  isCheckedIn = false,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('isp_crm_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('isp_crm_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onToggleOpen}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-white dark:bg-[#0B132B] border-r border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between transition-all duration-300 ease-in-out shrink-0 ${
          isCollapsed ? 'w-72 lg:w-[76px]' : 'w-72'
        } ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Top Header / Branding */}
        <div>
          <div
            className={`h-16 flex items-center border-b border-slate-200/70 dark:border-slate-800/70 ${
              isCollapsed ? 'px-5 lg:px-0 justify-between lg:justify-center' : 'px-5 justify-between'
            }`}
          >
            <div className={`flex items-center gap-2 select-none ${isCollapsed ? 'lg:hidden' : ''}`}>
              <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white uppercase leading-none">
                THE{' '}
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 dark:from-indigo-400 dark:via-violet-400 dark:to-cyan-400 bg-clip-text text-transparent font-extrabold">
                  ACHIEVERS
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold tracking-wider bg-blue-50 dark:bg-indigo-950/60 text-blue-600 dark:text-indigo-300 border border-blue-200/70 dark:border-indigo-700/50">
                v1.0
              </span>
            </div>

            {/* Desktop Collapse / Expand Button */}
            <button
              type="button"
              onClick={handleToggleCollapse}
              className="hidden lg:inline-flex p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 border border-slate-200/80 dark:border-slate-700/80 cursor-pointer transition-colors"
              title={isCollapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            {/* Mobile close button */}
            <button
              onClick={onToggleOpen}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <nav className={`space-y-2 ${isCollapsed ? 'p-3.5 lg:p-2.5' : 'p-3.5'}`}>
            {/* Item 1: Dashboard (Grafik & Statistik) - Biru Pastel Lembut */}
            <button
              onClick={() => {
                onSelectTab('revenue_analytics');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title="Dashboard - Grafik & Statistik"
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'revenue_analytics' || activeTab === 'revenue'
                  ? 'bg-[#3B6CE0] text-white border-[#2E5BCA] ring-2 ring-[#4B7BE5]/40 shadow-md shadow-[#3B6CE0]/25 font-bold'
                  : 'text-white bg-[#5B87E8] border-[#4A76DB] hover:bg-[#4B7BE5] font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <BarChart3
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'revenue_analytics' || activeTab === 'revenue'
                      ? 'text-white'
                      : 'text-blue-100'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Dashboard</div>
                  <div className="text-xs mt-0.5 truncate text-blue-50/90 font-medium">
                    Grafik &amp; Statistik
                  </div>
                </div>
              </div>
            </button>

            {/* Item 1b: Absensi (Check In & Jam Kerja) - Merah Cerah seperti Total SA Active */}
            <button
              onClick={() => {
                onSelectTab('absensi');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title={isCheckedIn ? 'Absensi - Sedang Aktif' : 'Absensi - Check In & Jam Kerja'}
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'absensi'
                  ? 'bg-gradient-to-r from-red-500 to-rose-600 text-white border-red-400 ring-2 ring-red-500/40 shadow-md shadow-red-600/30 font-bold'
                  : 'text-white bg-gradient-to-r from-red-600 to-rose-700 border-red-500/50 hover:from-red-500 hover:to-rose-600 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <Timer
                    className={`w-4 h-4 transition-colors ${
                      activeTab === 'absensi'
                        ? 'text-white'
                        : 'text-red-100'
                    }`}
                  />
                  {isCheckedIn && isCollapsed && (
                    <span className="hidden lg:block absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0B132B]" />
                  )}
                </div>
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Absensi</div>
                  <div className="text-xs mt-0.5 truncate text-red-50/90 font-medium">
                    Check In &amp; Jam Kerja
                  </div>
                </div>
              </div>
              {isCheckedIn ? (
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-lg font-bold border ${
                    isCollapsed ? 'lg:hidden' : ''
                  } ${
                    activeTab === 'absensi'
                      ? 'bg-white/25 border-white/40 text-white'
                      : 'bg-emerald-100 border-emerald-300 text-emerald-800'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Aktif
                </span>
              ) : (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold border ${
                    isCollapsed ? 'lg:hidden' : ''
                  } ${
                    activeTab === 'absensi'
                      ? 'bg-white/25 border-white/40 text-white'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  Clock
                </span>
              )}
            </button>

            {/* Item 2: Leads (Calon Pelanggan) - Oren Pastel Lembut */}
            {showLeadsMenu && (
              <button
                onClick={() => {
                  onSelectTab('leads');
                  if (window.innerWidth < 1024) onToggleOpen();
                }}
                title={`Leads (${leadsCount}) - Calon Pelanggan`}
                className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                  isCollapsed
                    ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                    : 'px-3.5 py-3 justify-between'
                } ${
                  activeTab === 'leads'
                    ? 'bg-[#E26E2B] text-white border-[#CE5E1D] ring-2 ring-[#F08446]/40 shadow-md shadow-[#E26E2B]/25 font-bold'
                    : 'text-white bg-[#F0864B] border-[#E37538] hover:bg-[#E87A3C] font-semibold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Users
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      activeTab === 'leads'
                        ? 'text-white'
                        : 'text-orange-50'
                    }`}
                  />
                  <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                    <div className="text-sm font-bold leading-tight truncate">Leads</div>
                    <div className="text-xs mt-0.5 truncate text-orange-50/90 font-medium">
                      Calon Pelanggan
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded-lg font-bold border ${
                    isCollapsed ? 'lg:hidden' : ''
                  } ${
                    activeTab === 'leads'
                      ? 'bg-white/25 border-white/40 text-white'
                      : 'bg-[#FFF3E6] border-[#F7D3B0] text-[#9A3412]'
                  }`}
                >
                  {leadsCount}
                </span>
              </button>
            )}

            {/* Item 2.5: FAT (Oxylite 1 & Oxylite 2) - Ungu Pastel Lembut */}
            <button
              onClick={() => {
                onSelectTab('fat');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title="FAT - Oxylite 1 & Oxylite 2"
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'fat'
                  ? 'bg-[#7351D8] text-white border-[#613FC6] ring-2 ring-[#8869E6]/40 shadow-md shadow-[#7351D8]/25 font-bold'
                  : 'text-white bg-[#8A6CE6] border-[#7859D9] hover:bg-[#7E5EDE] font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Radio
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'fat'
                      ? 'text-white'
                      : 'text-violet-100'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">FAT</div>
                  <div className="text-xs mt-0.5 truncate text-violet-50/90 font-medium">
                    Oxylite 1 &amp; Oxylite 2
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold border ${
                  isCollapsed ? 'lg:hidden' : ''
                } ${
                  activeTab === 'fat'
                    ? 'bg-white/25 border-white/40 text-white'
                    : 'bg-[#F3EEFF] border-[#D9C9FA] text-[#4C1D95]'
                }`}
              >
                FAT
              </span>
            </button>

            {/* Item 3: Follow Up (Reminder & Kontak CS) - Oren Pastel Lembut */}
            {showFollowUpMenu && (
              <button
                onClick={() => {
                  onSelectTab('follow_up');
                  if (window.innerWidth < 1024) onToggleOpen();
                }}
                title="Follow Up - Reminder & WA CS"
                className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                  isCollapsed
                    ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                    : 'px-3.5 py-3 justify-between'
                } ${
                  activeTab === 'follow_up'
                    ? 'bg-[#E26E2B] text-white border-[#CE5E1D] ring-2 ring-[#F08446]/40 shadow-md shadow-[#E26E2B]/25 font-bold'
                    : 'text-white bg-[#F0864B] border-[#E37538] hover:bg-[#E87A3C] font-semibold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Clock
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      activeTab === 'follow_up'
                        ? 'text-white'
                        : 'text-orange-50'
                    }`}
                  />
                  <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                    <div className="text-sm font-bold leading-tight truncate">Follow Up</div>
                    <div className="text-xs mt-0.5 truncate text-orange-50/90 font-medium">
                      Reminder &amp; WA CS
                    </div>
                  </div>
                </div>
              </button>
            )}

            {/* Item 4: Revenue (Tabel Revenue) - Hijau Pastel Lembut */}
            <button
              onClick={() => {
                onSelectTab('revenue_table');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title={`Revenue (${stats.totalClosing}) - Tabel Revenue`}
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'revenue_table'
                  ? 'bg-[#2E8B64] text-white border-[#227753] ring-2 ring-[#45A47C]/40 shadow-md shadow-[#2E8B64]/25 font-bold'
                  : 'text-white bg-[#44A37B] border-[#35926B] hover:bg-[#39966F] font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Table
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'revenue_table'
                      ? 'text-white'
                      : 'text-emerald-100'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Revenue</div>
                  <div className="text-xs mt-0.5 truncate text-emerald-50/90 font-medium">
                    Tabel Revenue
                  </div>
                </div>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-lg font-bold border ${
                  isCollapsed ? 'lg:hidden' : ''
                } ${
                  activeTab === 'revenue_table'
                    ? 'bg-white/25 border-white/40 text-white'
                    : 'bg-[#E8FBF2] border-[#B6EBD3] text-[#065F46]'
                }`}
              >
                {stats.totalClosing}
              </span>
            </button>

            {/* Item 5: Laporan Bulanan (Laporan) - Biru Pastel Lembut */}
            <button
              onClick={() => {
                onSelectTab('reports');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title="Laporan - Rekap Revenue & SA"
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'reports'
                  ? 'bg-[#3B6CE0] text-white border-[#2E5BCA] ring-2 ring-[#4B7BE5]/40 shadow-md shadow-[#3B6CE0]/25 font-bold'
                  : 'text-white bg-[#5B87E8] border-[#4A76DB] hover:bg-[#4B7BE5] font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'reports'
                      ? 'text-white'
                      : 'text-blue-100'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Laporan</div>
                  <div className="text-xs mt-0.5 truncate text-blue-50/90 font-medium">
                    Rekap Revenue &amp; SA
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold border ${
                  isCollapsed ? 'lg:hidden' : ''
                } ${
                  activeTab === 'reports'
                    ? 'bg-white/25 border-white/40 text-white'
                    : 'bg-[#EDF4FF] border-[#C3DAFE] text-[#1E40AF]'
                }`}
              >
                Laporan
              </span>
            </button>

            {/* Item 5b: Obrolan - Merah Cerah seperti Total SA Active */}
            <button
              onClick={() => {
                onSelectTab('chat');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title={
                chatUnreadCount > 0
                  ? `Obrolan (${chatUnreadCount} belum dibaca)`
                  : `Obrolan - Chat Sama Anggota`
              }
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'chat'
                  ? 'bg-gradient-to-r from-red-500 to-rose-600 text-white border-red-400 ring-2 ring-red-500/40 shadow-md shadow-red-600/30 font-bold'
                  : 'text-white bg-gradient-to-r from-red-600 to-rose-700 border-red-500/50 hover:from-red-500 hover:to-rose-600 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <MessageCircle
                    className={`w-4 h-4 transition-colors ${
                      activeTab === 'chat'
                        ? 'text-white'
                        : 'text-red-100'
                    }`}
                  />
                  {isCollapsed && chatUnreadCount > 0 && (
                    <span className="hidden lg:block absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-[#0B132B]" />
                  )}
                  {isCollapsed && chatUnreadCount === 0 && chatOnlineCount > 0 && (
                    <span className="hidden lg:block absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0B132B]" />
                  )}
                </div>
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Obrolan</div>
                  <div className="text-xs mt-0.5 truncate text-red-50/90 font-medium">
                    Chat Sama Anggota Lain
                  </div>
                </div>
              </div>
              {chatUnreadCount > 0 ? (
                <span
                  className={`text-xs px-2 py-0.5 rounded-lg font-bold border ${
                    isCollapsed ? 'lg:hidden' : ''
                  } ${
                    activeTab === 'chat'
                      ? 'bg-white/25 border-white/40 text-white'
                      : 'bg-red-800 border-red-700 text-white shadow-xs'
                  }`}
                >
                  {chatUnreadCount}
                </span>
              ) : chatOnlineCount > 0 ? (
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-lg font-bold border ${
                    isCollapsed ? 'lg:hidden' : ''
                  } ${
                    activeTab === 'chat'
                      ? 'bg-white/25 border-white/40 text-white'
                      : 'bg-emerald-100 border-emerald-300 text-emerald-800'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {chatOnlineCount}
                </span>
              ) : (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold border ${
                    isCollapsed ? 'lg:hidden' : ''
                  } ${
                    activeTab === 'chat'
                      ? 'bg-white/25 border-white/40 text-white'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  Tim
                </span>
              )}
            </button>

            {/* Item 6: Settings (Pengaturan) - Abu-abu Pastel Lembut */}
            <button
              onClick={() => {
                onSelectTab('settings');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title="Pengaturan - Profil & Target SA"
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'settings'
                  ? 'bg-[#4E5F75] text-white border-[#3E4E63] ring-2 ring-[#64768D]/40 shadow-sm shadow-[#4E5F75]/20 font-bold'
                  : 'text-white bg-[#64768C] border-[#54657B] hover:bg-[#586A80] font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Settings
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'settings'
                      ? 'text-white'
                      : 'text-slate-100'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Pengaturan</div>
                  <div className="text-xs mt-0.5 truncate text-slate-100/90 font-medium">
                    Profil &amp; Target SA
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold border ${
                  isCollapsed ? 'lg:hidden' : ''
                } ${
                  activeTab === 'settings'
                    ? 'bg-white/25 border-white/40 text-white'
                    : 'bg-[#F1F5F9] border-[#CBD5E1] text-[#334155]'
                }`}
              >
                Atur
              </span>
            </button>
          </nav>
        </div>

        {/* Footer info inside sidebar */}
        <div
          className={`border-t border-slate-200/70 dark:border-slate-800/70 text-xs text-slate-500 dark:text-slate-400 space-y-2.5 ${
            isCollapsed ? 'p-4 lg:p-2.5' : 'p-4'
          }`}
        >
          {user && onLogout && (
            <button
              onClick={() => {
                onLogout();
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              className={`w-full py-2.5 rounded-xl text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/70 border border-red-200/80 dark:border-red-900/70 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                isCollapsed ? 'px-3 lg:px-0' : 'px-3'
              }`}
              title="Keluar / Logout"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className={isCollapsed ? 'lg:hidden' : ''}>Logout</span>
            </button>
          )}
          <div
            className={`flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1 ${
              isCollapsed ? 'lg:hidden' : ''
            }`}
          >
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <ShieldCheck className="w-4 h-4 text-blue-500" />
              The Achievers v1.0
            </span>
            <span>&copy; 2026</span>
          </div>
        </div>
      </aside>
    </>
  );
};
