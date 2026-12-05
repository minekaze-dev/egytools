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
            {/* Item 1: Dashboard (Grafik & Statistik) - Biru */}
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
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/20 font-semibold'
                  : 'text-blue-950 dark:text-blue-200 bg-blue-100 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800/80 hover:bg-blue-200 dark:hover:bg-blue-900/60 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <BarChart3
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'revenue_analytics' || activeTab === 'revenue'
                      ? 'text-white'
                      : 'text-blue-600 dark:text-blue-400'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Dashboard</div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      activeTab === 'revenue_analytics' || activeTab === 'revenue'
                        ? 'text-blue-100'
                        : 'text-blue-800 dark:text-blue-400/90 font-medium'
                    }`}
                  >
                    Grafik &amp; Statistik
                  </div>
                </div>
              </div>
            </button>

            {/* Item 1b: Absensi (Check In & Jam Kerja) - Merah */}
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
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/20 font-semibold'
                  : 'text-rose-950 dark:text-rose-200 bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800/80 hover:bg-rose-200 dark:hover:bg-rose-900/60 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <Timer
                    className={`w-4 h-4 transition-colors ${
                      activeTab === 'absensi'
                        ? 'text-white'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  />
                  {isCheckedIn && isCollapsed && (
                    <span className="hidden lg:block absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0B132B]" />
                  )}
                </div>
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Absensi</div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      activeTab === 'absensi' ? 'text-rose-100' : 'text-rose-800 dark:text-rose-400/90 font-medium'
                    }`}
                  >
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
                      ? 'bg-white/20 border-white/30 text-white'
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
                      ? 'bg-white/20 border-white/30 text-white'
                      : 'bg-rose-200 border-rose-300 text-rose-900'
                  }`}
                >
                  Clock
                </span>
              )}
            </button>

            {/* Item 2: Leads (Calon Pelanggan) - Oren / Orange */}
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
                    ? 'bg-orange-600 text-white border-orange-600 shadow-sm shadow-orange-600/20 font-semibold'
                    : 'text-orange-950 dark:text-orange-200 bg-orange-100 dark:bg-orange-950/60 border-orange-300 dark:border-orange-800/80 hover:bg-orange-200 dark:hover:bg-orange-900/60 font-semibold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Users
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      activeTab === 'leads'
                        ? 'text-white'
                        : 'text-orange-600 dark:text-orange-400'
                    }`}
                  />
                  <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                    <div className="text-sm font-bold leading-tight truncate">Leads</div>
                    <div
                      className={`text-xs mt-0.5 truncate ${
                        activeTab === 'leads' ? 'text-orange-100' : 'text-orange-800 dark:text-orange-400/90 font-medium'
                      }`}
                    >
                      Calon Pelanggan
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs px-2 py-0.5 rounded-lg font-bold border ${
                    isCollapsed ? 'lg:hidden' : ''
                  } ${
                    activeTab === 'leads'
                      ? 'bg-white/20 border-white/30 text-white'
                      : 'bg-orange-200 border-orange-300 text-orange-950'
                  }`}
                >
                  {leadsCount}
                </span>
              </button>
            )}

            {/* Item 2.5: FAT (Oxylite & Stream) - Ungu / Violet */}
            <button
              onClick={() => {
                onSelectTab('fat');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title="FAT - Oxylite & Stream"
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'fat'
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-600/20 font-semibold'
                  : 'text-violet-950 dark:text-violet-200 bg-violet-100 dark:bg-violet-950/60 border-violet-300 dark:border-violet-800/80 hover:bg-violet-200 dark:hover:bg-violet-900/60 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Radio
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'fat'
                      ? 'text-white'
                      : 'text-violet-600 dark:text-violet-400'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">FAT</div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      activeTab === 'fat' ? 'text-violet-100' : 'text-violet-800 dark:text-violet-400/90 font-medium'
                    }`}
                  >
                    Oxylite &amp; Stream
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold border ${
                  isCollapsed ? 'lg:hidden' : ''
                } ${
                  activeTab === 'fat'
                    ? 'bg-white/20 border-white/30 text-white'
                    : 'bg-violet-200 border-violet-300 text-violet-950'
                }`}
              >
                Soon
              </span>
            </button>

            {/* Item 3: Follow Up (Reminder & Kontak CS) - Oren */}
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
                    ? 'bg-orange-600 text-white border-orange-600 shadow-sm shadow-orange-600/20 font-semibold'
                    : 'text-orange-950 dark:text-orange-200 bg-orange-100 dark:bg-orange-950/60 border-orange-300 dark:border-orange-800/80 hover:bg-orange-200 dark:hover:bg-orange-900/60 font-semibold'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Clock
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      activeTab === 'follow_up'
                        ? 'text-white'
                        : 'text-orange-600 dark:text-orange-400'
                    }`}
                  />
                  <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                    <div className="text-sm font-bold leading-tight truncate">Follow Up</div>
                    <div
                      className={`text-xs mt-0.5 truncate ${
                        activeTab === 'follow_up'
                          ? 'text-orange-100'
                          : 'text-orange-800 dark:text-orange-400/90 font-medium'
                      }`}
                    >
                      Reminder &amp; WA CS
                    </div>
                  </div>
                </div>
              </button>
            )}

            {/* Item 4: Revenue (Tabel Revenue) - Hijau / Green */}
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
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/20 font-semibold'
                  : 'text-emerald-950 dark:text-emerald-200 bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800/80 hover:bg-emerald-200 dark:hover:bg-emerald-900/60 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Table
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'revenue_table'
                      ? 'text-white'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Revenue</div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      activeTab === 'revenue_table'
                        ? 'text-emerald-100'
                        : 'text-emerald-800 dark:text-emerald-400/90 font-medium'
                    }`}
                  >
                    Tabel Revenue
                  </div>
                </div>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-lg font-bold border ${
                  isCollapsed ? 'lg:hidden' : ''
                } ${
                  activeTab === 'revenue_table'
                    ? 'bg-white/20 border-white/30 text-white'
                    : 'bg-emerald-200 border-emerald-300 text-emerald-950'
                }`}
              >
                {stats.totalClosing}
              </span>
            </button>

            {/* Item 5: Laporan Bulanan (Laporan) - Biru */}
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
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-600/20 font-semibold'
                  : 'text-blue-950 dark:text-blue-200 bg-blue-100 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800/80 hover:bg-blue-200 dark:hover:bg-blue-900/60 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'reports'
                      ? 'text-white'
                      : 'text-blue-600 dark:text-blue-400'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Laporan</div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      activeTab === 'reports' ? 'text-blue-100' : 'text-blue-800 dark:text-blue-400/90 font-medium'
                    }`}
                  >
                    Rekap Revenue &amp; SA
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold border ${
                  isCollapsed ? 'lg:hidden' : ''
                } ${
                  activeTab === 'reports'
                    ? 'bg-white/20 border-white/30 text-white'
                    : 'bg-blue-200 border-blue-300 text-blue-950'
                }`}
              >
                Laporan
              </span>
            </button>

            {/* Item 5b: Obrolan - Merah */}
            <button
              onClick={() => {
                onSelectTab('chat');
                if (window.innerWidth < 1024) onToggleOpen();
              }}
              title={
                chatUnreadCount > 0
                  ? `Obrolan (${chatUnreadCount} belum dibaca)`
                  : `Obrolan - Chat Sama Anggota Lain`
              }
              className={`w-full text-left rounded-xl flex items-center transition-all duration-150 group cursor-pointer border ${
                isCollapsed
                  ? 'px-3.5 py-3 lg:px-0 lg:py-3.5 justify-between lg:justify-center'
                  : 'px-3.5 py-3 justify-between'
              } ${
                activeTab === 'chat'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/20 font-semibold'
                  : 'text-rose-950 dark:text-rose-200 bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800/80 hover:bg-rose-200 dark:hover:bg-rose-900/60 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <MessageCircle
                    className={`w-4 h-4 transition-colors ${
                      activeTab === 'chat'
                        ? 'text-white'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  />
                  {isCollapsed && chatUnreadCount > 0 && (
                    <span className="hidden lg:block absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0B132B]" />
                  )}
                  {isCollapsed && chatUnreadCount === 0 && chatOnlineCount > 0 && (
                    <span className="hidden lg:block absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0B132B]" />
                  )}
                </div>
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Obrolan</div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      activeTab === 'chat' ? 'text-rose-100' : 'text-rose-800 dark:text-rose-400/90 font-medium'
                    }`}
                  >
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
                      ? 'bg-white/20 border-white/30 text-white'
                      : 'bg-rose-600 border-rose-600 text-white shadow-xs'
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
                      ? 'bg-white/20 border-white/30 text-white'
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
                      ? 'bg-white/20 border-white/30 text-white'
                      : 'bg-rose-200 border-rose-300 text-rose-950'
                  }`}
                >
                  Tim
                </span>
              )}
            </button>

            {/* Item 6: Settings (Pengaturan) - Abu-abu / Slate */}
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
                  ? 'bg-slate-700 text-white border-slate-700 shadow-sm shadow-slate-700/20 font-semibold'
                  : 'text-slate-900 dark:text-slate-200 bg-slate-200 dark:bg-slate-800/60 border-slate-300 dark:border-slate-700 hover:bg-slate-300 dark:hover:bg-slate-800 font-semibold'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Settings
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    activeTab === 'settings'
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                />
                <div className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                  <div className="text-sm font-bold leading-tight truncate">Pengaturan</div>
                  <div
                    className={`text-xs mt-0.5 truncate ${
                      activeTab === 'settings' ? 'text-slate-100' : 'text-slate-700 dark:text-slate-400/90 font-medium'
                    }`}
                  >
                    Profil &amp; Target SA
                  </div>
                </div>
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold border ${
                  isCollapsed ? 'lg:hidden' : ''
                } ${
                  activeTab === 'settings'
                    ? 'bg-white/20 border-white/30 text-white'
                    : 'bg-slate-300 border-slate-400 text-slate-900'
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
              className={`w-full py-2.5 rounded-xl text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 border border-rose-200/80 dark:border-rose-900/70 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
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
