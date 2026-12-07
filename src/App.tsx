import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Customer, CustomerWithCalculations, BillingPeriod, CustomerStatus, AppTheme } from './types/customer';
import { calculateAllCustomerMetrics } from './helpers/commissionCalculator';
import { getCurrentTier } from './helpers/tierCalculator';

import { Navbar } from './components/Navbar';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { StatsCard } from './components/StatsCard';
import { TierCard } from './components/TierCard';
import { RevenueChart } from './components/RevenueChart';
import { RevenueTable } from './components/RevenueTable';
import { CustomerFormModal } from './components/CustomerFormModal';
import { CustomerDetailModal } from './components/CustomerDetailModal';
import { QuickAddModal } from './components/QuickAddModal';
import { AuthModal } from './components/AuthModal';
import { SupabaseSqlModal } from './components/SupabaseSqlModal';
import { LandingPage } from './components/LandingPage';
import { MonthlyReportView } from './components/MonthlyReportView';
import { TargetSaCard } from './components/TargetSaCard';
import { SettingsView } from './components/SettingsView';
import { LeadsView } from './components/LeadsView';
import { FollowUpView } from './components/FollowUpView';
import { FollowUpReminderWidget } from './components/FollowUpReminderWidget';
import { DashboardWelcomeCard } from './components/DashboardWelcomeCard';
import { AbsensiView } from './components/AbsensiView';
import { ChatView } from './components/ChatView';
import { FATView } from './components/FATView';
import { LeaderboardCard } from './components/LeaderboardCard';

import { Lead, FollowUpSchedule, LeadSurveyStatus, LeadSource } from './types/crm';
import { AttendanceRecord } from './types/attendance';
import { ChatUserProfile, ChatMessage, ChatMessageType } from './types/chat';
import { INITIAL_LEADS, INITIAL_FOLLOW_UPS } from './data/initialCrmData';

import { getPackageById, MASTER_PACKAGES } from './data/packages';
import { parseTanggalPasang } from './helpers/dateFormatter';
import {
  DEFAULT_PAID_CALLS_AGENT,
  DEFAULT_PAID_CALLS_TAB,
  fetchAllPaidCallsAgents,
  fetchPaidCallsAgentSa,
  PaidCallsAgentSaData,
} from './helpers/paidCallsSheetParser';
import { AlertTriangle, BellRing, X, Megaphone, CheckCircle2 } from 'lucide-react';
import { supabase, initialUrlHasRecovery, getRecoveryMethodTimestamp } from './lib/supabase';

export default function App() {
  // 0. Navigation & Auth State
  const [activeTab, setActiveTab] = useState<ActiveTab>('revenue_analytics');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLandingPage, setIsLandingPage] = useState<boolean>(true);
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    return initialUrlHasRecovery || sessionStorage.getItem('isp_crm_password_recovery') === 'true';
  });
  const loadedUserIdRef = useRef<string | null | undefined>(undefined);
  const activeRecoveryTsRef = useRef<string | null>(null);

  // Modals for Auth & SQL
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSqlModalOpen, setIsSqlModalOpen] = useState(false);

  // Monthly Target SA state
  const [monthlyTargetSa, setMonthlyTargetSa] = useState<number>(() => {
    const saved = localStorage.getItem('isp_crm_monthly_target_sa');
    return saved ? parseInt(saved, 10) || 15 : 15;
  });

  // Total SA Active from "The Achiever" sheet (tab "paid & calls" - Rifki Maulana)
  const [paidCallsSaData, setPaidCallsSaData] = useState<PaidCallsAgentSaData | null>(() => {
    try {
      const cached = localStorage.getItem('isp_crm_paid_calls_sa_rifki_v2');
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
    return {
      agentName: DEFAULT_PAID_CALLS_AGENT,
      saActive: 8,
      targetSa: 50,
      shortSa: 42,
      percentage: '16%',
      runRate: 39,
      hutangSa: -31,
      reportDate: '07 Desember 2026',
      sourceTab: DEFAULT_PAID_CALLS_TAB,
    };
  });
  const [isSyncingPaidCallsSa, setIsSyncingPaidCallsSa] = useState(false);
  const [paidCallsAllAgents, setPaidCallsAllAgents] = useState<PaidCallsAgentSaData[]>(() => {
    try {
      const cached = localStorage.getItem('isp_crm_paid_calls_all_agents_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      { agentName: 'Shalsadilah', saActive: 15, targetSa: 42, shortSa: 27, percentage: '36%', runRate: 42, hutangSa: -27, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Nisa Yuanita', saActive: 13, targetSa: 50, shortSa: 37, percentage: '26%', runRate: 50, hutangSa: -37, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Muhammad Chandra Andika Rifky', saActive: 12, targetSa: 55, shortSa: 43, percentage: '22%', runRate: 55, hutangSa: -43, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Dairi Tumanggor', saActive: 11, targetSa: 50, shortSa: 39, percentage: '22%', runRate: 50, hutangSa: -39, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Irina Andriani', saActive: 11, targetSa: 50, shortSa: 39, percentage: '22%', runRate: 50, hutangSa: -39, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Defa Delvianthy', saActive: 10, targetSa: 50, shortSa: 40, percentage: '20%', runRate: 48, hutangSa: -38, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Agung Dwi Jayanto', saActive: 9, targetSa: 50, shortSa: 41, percentage: '18%', runRate: 44, hutangSa: -35, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Domminique Jennifer Regita Wattimena', saActive: 8, targetSa: 50, shortSa: 42, percentage: '16%', runRate: 39, hutangSa: -31, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Ikhsan Fajri', saActive: 8, targetSa: 50, shortSa: 42, percentage: '16%', runRate: 39, hutangSa: -31, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
      { agentName: 'Rifki Maulana', saActive: 8, targetSa: 50, shortSa: 42, percentage: '16%', runRate: 39, hutangSa: -31, reportDate: '07 Desember 2026', sourceTab: DEFAULT_PAID_CALLS_TAB },
    ];
  });
  const [, setLeaderboardDbSaByUserId] = useState<Record<string, number>>({});
  const [, setIsSyncingLeaderboard] = useState(false);

  const handleRefreshPaidCallsSa = useCallback(async () => {
    setIsSyncingPaidCallsSa(true);
    try {
      const customUrl = localStorage.getItem('isp_crm_paid_calls_sheet_url') || undefined;
      const [result, allAgents] = await Promise.all([
        fetchPaidCallsAgentSa(
          DEFAULT_PAID_CALLS_AGENT,
          customUrl,
          DEFAULT_PAID_CALLS_TAB
        ),
        fetchAllPaidCallsAgents(customUrl, DEFAULT_PAID_CALLS_TAB),
      ]);
      if (allAgents.length > 0) {
        setPaidCallsAllAgents(allAgents);
        try {
          localStorage.setItem('isp_crm_paid_calls_all_agents_v2', JSON.stringify(allAgents));
        } catch {
          // ignore
        }
      }
      if (result) {
        setPaidCallsSaData(result);
        try {
          localStorage.setItem('isp_crm_paid_calls_sa_rifki_v2', JSON.stringify(result));
        } catch {
          // ignore
        }
      }
    } catch (err) {
      console.error('Failed syncing paid & calls SA data:', err);
    } finally {
      setIsSyncingPaidCallsSa(false);
    }
  }, []);

  useEffect(() => {
    handleRefreshPaidCallsSa();
  }, [handleRefreshPaidCallsSa]);

  // Date prefill for customer form when creating skipped months
  const [defaultTanggalPasang, setDefaultTanggalPasang] = useState<string>('');

  // 1. Theme (light, dark) & UI Style state
  const [theme, setTheme] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('isp_crm_theme');
    if (saved === 'dark' || saved === 'space') return 'dark';
    return 'light';
  });

  const darkMode = theme === 'dark' || theme === 'space';

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const [uiStyle, setUiStyle] = useState<'klasik' | 'modern'>(() => {
    const migrated = localStorage.getItem('isp_crm_ui_style_v2');
    if (!migrated) {
      localStorage.setItem('isp_crm_ui_style_v2', '1');
      localStorage.setItem('isp_crm_ui_style', 'modern');
      return 'modern';
    }
    const saved = localStorage.getItem('isp_crm_ui_style');
    return saved === 'klasik' ? 'klasik' : 'modern';
  });

  const [showLeadsMenu, setShowLeadsMenu] = useState<boolean>(() => {
    const migrated = localStorage.getItem('isp_crm_show_leads_menu_v2');
    if (!migrated) {
      localStorage.setItem('isp_crm_show_leads_menu_v2', '1');
      localStorage.setItem('isp_crm_show_leads_menu', 'true');
      return true;
    }
    const saved = localStorage.getItem('isp_crm_show_leads_menu');
    return saved !== null ? saved === 'true' : true;
  });

  const [showFollowUpMenu, setShowFollowUpMenu] = useState<boolean>(() => {
    const saved = localStorage.getItem('isp_crm_show_followup_menu');
    return saved !== null ? saved === 'true' : false;
  });

  useEffect(() => {
    const isLeadsAllowed = !!user && showLeadsMenu;
    const isFollowUpAllowed = !!user && showFollowUpMenu;

    if (activeTab === 'leads' && !isLeadsAllowed) {
      setActiveTab('revenue_table');
    }
    if (activeTab === 'follow_up' && !isFollowUpAllowed) {
      setActiveTab('revenue_table');
    }
  }, [activeTab, showLeadsMenu, showFollowUpMenu, user]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-space');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'space') {
      root.classList.add('dark', 'theme-space');
    }
    localStorage.setItem('isp_crm_theme', theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (uiStyle === 'modern') {
      root.classList.add('ui-modern');
      root.classList.remove('ui-klasik');
      localStorage.setItem('isp_crm_ui_style', 'modern');
    } else {
      root.classList.remove('ui-modern');
      root.classList.add('ui-klasik');
      localStorage.setItem('isp_crm_ui_style', 'klasik');
    }
  }, [uiStyle]);

  // 2. Customers state (Empty by default for Guest)
  const [customers, setCustomers] = useState<Customer[]>([]);

  // 2b. Leads state (Empty by default for Guest)
  const [leads, setLeads] = useState<Lead[]>([]);

  // 2c. Follow Up state (Empty by default for Guest)
  const [followUps, setFollowUps] = useState<FollowUpSchedule[]>([]);

  // 2d. Absensi (Attendance) state persisted per user or guest
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem('isp_crm_absensi_guest');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const storageKey = user ? `isp_crm_absensi_${user.id}` : 'isp_crm_absensi_guest';
    try {
      const saved = localStorage.getItem(storageKey);
      setAttendanceLogs(saved ? JSON.parse(saved) : []);
    } catch {
      setAttendanceLogs([]);
    }
  }, [user?.id]);

  // Sync state changes to localStorage for logged in user backup or guest
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(`isp_crm_customers_${user.id}`, JSON.stringify(customers));
      } else {
        localStorage.setItem(`isp_crm_customers_guest`, JSON.stringify(customers));
      }
    } catch (e) {}
  }, [customers, user]);

  useEffect(() => {
    if (!user) return;
    try {
      localStorage.setItem(`isp_crm_leads_${user.id}`, JSON.stringify(leads));
    } catch (e) {}
  }, [leads, user]);

  useEffect(() => {
    if (!user) return;
    try {
      localStorage.setItem(`isp_crm_followups_${user.id}`, JSON.stringify(followUps));
    } catch (e) {}
  }, [followUps, user]);

  // 2e. Team Chat state (registered users, messages, live online presence & PING! alerts)
  const [chatUsers, setChatUsers] = useState<ChatUserProfile[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [selectedChatPeerId, setSelectedChatPeerId] = useState<string | null>(null);
  const [chatNeedsSqlSetup, setChatNeedsSqlSetup] = useState<boolean>(false);
  const [incomingPingAlert, setIncomingPingAlert] = useState<{
    senderId: string;
    senderName: string;
    messageId: string;
  } | null>(null);
  const [incomingNeedDataAlert, setIncomingNeedDataAlert] = useState<{
    requestId: string;
    senderId: string;
    senderName: string;
    message: string;
    createdAt: string;
  } | null>(null);
  const [isSendingNeedData, setIsSendingNeedData] = useState<boolean>(false);
  const [needDataSentSuccess, setNeedDataSentSuccess] = useState<boolean>(false);
  const [needDataToast, setNeedDataToast] = useState<string | null>(null);
  const chatChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const seenPingIdsRef = useRef<Set<string>>(new Set());
  const seenNeedDataIdsRef = useRef<Set<string>>(new Set());

  const playPingTone = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const nowTime = ctx.currentTime;
      [880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, nowTime + idx * 0.11);
        gain.gain.setValueAtTime(0.001, nowTime + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.16, nowTime + idx * 0.11 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, nowTime + idx * 0.11 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(nowTime + idx * 0.11);
        osc.stop(nowTime + idx * 0.11 + 0.19);
      });
    } catch {
      // Ignore audio context block if user hasn't interacted yet
    }
  }, []);

  const mergeChatMessages = useCallback((incoming: ChatMessage[]) => {
    if (incoming.length === 0) return;
    setChatMessages((prev) => {
      const map = new Map<string, ChatMessage>();
      prev.forEach((m) => map.set(m.id, m));
      incoming.forEach((m) => {
        const existing = map.get(m.id);
        if (!existing) {
          map.set(m.id, m);
        } else {
          const nextDeleted = Boolean(existing.isDeleted || m.isDeleted);
          map.set(m.id, {
            ...existing,
            ...m,
            message: nextDeleted
              ? 'Pesan telah ditarik'
              : m.isEdited || !existing.isEdited
              ? m.message
              : existing.message,
            mediaUrls: nextDeleted
              ? []
              : m.mediaUrls && m.mediaUrls.length > 0
              ? m.mediaUrls
              : existing.mediaUrls,
            isEdited: Boolean(existing.isEdited || m.isEdited),
            editedAt: m.editedAt || existing.editedAt,
            isDeleted: nextDeleted,
            deletedAt: m.deletedAt || existing.deletedAt,
            isRead: existing.isRead || m.isRead,
            readAt: m.readAt || existing.readAt,
          });
        }
      });
      return Array.from(map.values()).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });
  }, []);

  const mergeChatUsers = useCallback((incoming: ChatUserProfile[]) => {
    if (incoming.length === 0) return;
    setChatUsers((prev) => {
      const map = new Map<string, ChatUserProfile>();
      prev.forEach((u) => map.set(u.id, u));
      incoming.forEach((u) => {
        const existing = map.get(u.id);
        map.set(u.id, {
          ...existing,
          ...u,
          fullName: u.fullName || existing?.fullName || u.email?.split('@')[0] || 'User',
          email: u.email || existing?.email,
          lastSeenAt: u.lastSeenAt || existing?.lastSeenAt,
        });
      });
      return Array.from(map.values());
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    try {
      localStorage.setItem(`isp_crm_chat_messages_${user.id}`, JSON.stringify(chatMessages));
    } catch {}
  }, [chatMessages, user]);

  useEffect(() => {
    if (chatUsers.length === 0) return;
    try {
      localStorage.setItem('isp_crm_chat_users', JSON.stringify(chatUsers));
    } catch {}
  }, [chatUsers]);

  const fetchChatData = useCallback(async (userId: string) => {
    let missingSchema = false;

    // 1. Load cached local users & messages first
    try {
      const cachedUsersRaw = localStorage.getItem('isp_crm_chat_users');
      if (cachedUsersRaw) {
        const parsed = JSON.parse(cachedUsersRaw);
        if (Array.isArray(parsed)) mergeChatUsers(parsed);
      }
      const cachedMsgsRaw = localStorage.getItem(`isp_crm_chat_messages_${userId}`);
      if (cachedMsgsRaw) {
        const parsedMsgs = JSON.parse(cachedMsgsRaw);
        if (Array.isArray(parsedMsgs)) mergeChatMessages(parsedMsgs);
      }
    } catch {}

    // 2. Fetch registered profiles from database
    try {
      const { data: profilesData, error: profErr } = await supabase
        .from('profiles')
        .select('id, full_name, email, last_seen_at, updated_at');

      if (!profErr && Array.isArray(profilesData)) {
        const formattedUsers: ChatUserProfile[] = profilesData
          .filter((p: any) => !!p.id)
          .map((p: any) => ({
            id: p.id,
            fullName: p.full_name || p.email?.split('@')[0] || 'User',
            email: p.email || undefined,
            lastSeenAt: p.last_seen_at || p.updated_at || undefined,
          }));
        mergeChatUsers(formattedUsers);
      } else if (profErr) {
        if (
          profErr.message?.includes('email') ||
          profErr.message?.includes('last_seen_at') ||
          profErr.message?.includes('column')
        ) {
          missingSchema = true;
          const { data: basicProfiles } = await supabase
            .from('profiles')
            .select('id, full_name, updated_at');
          if (Array.isArray(basicProfiles)) {
            mergeChatUsers(
              basicProfiles
                .filter((p: any) => !!p.id)
                .map((p: any) => ({
                  id: p.id,
                  fullName: p.full_name || 'User',
                  lastSeenAt: p.updated_at || undefined,
                }))
            );
          }
        }
      }
    } catch {}

    // 3. Fetch chat messages from database
    try {
      const { data: msgsData, error: msgsErr } = await supabase
        .from('chat_messages')
        .select('*')
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .order('created_at', { ascending: true });

      if (!msgsErr && Array.isArray(msgsData)) {
        const formattedMsgs: ChatMessage[] = msgsData.map((r: any) => ({
          id: r.id,
          senderId: r.sender_id,
          senderName: r.sender_name || 'User',
          receiverId: r.receiver_id,
          message: r.message || '',
          messageType: (r.message_type === 'ping' ? 'ping' : r.message_type === 'media' ? 'media' : 'text') as ChatMessageType,
          mediaUrls: Array.isArray(r.media_urls) ? r.media_urls : [],
          isEdited: Boolean(r.is_edited),
          editedAt: r.edited_at || null,
          isDeleted: Boolean(r.is_deleted) || r.message === 'Pesan telah ditarik',
          deletedAt: r.deleted_at || null,
          isRead: Boolean(r.is_read),
          readAt: r.read_at || null,
          createdAt: r.created_at || new Date().toISOString(),
        }));
        mergeChatMessages(formattedMsgs);

        // Surface latest unread [BUTUH DATA] request from another teammate if not dismissed yet
        const latestUnreadNeedData = [...formattedMsgs]
          .reverse()
          .find(
            (m) =>
              m.receiverId === userId &&
              m.senderId !== userId &&
              !m.isRead &&
              !m.isDeleted &&
              m.message.startsWith('[BUTUH DATA]')
          );
        if (latestUnreadNeedData) {
          const baseId = latestUnreadNeedData.id.includes('__')
            ? latestUnreadNeedData.id.split('__')[0]
            : latestUnreadNeedData.id;
          if (!seenNeedDataIdsRef.current.has(baseId)) {
            seenNeedDataIdsRef.current.add(baseId);
            setIncomingNeedDataAlert({
              requestId: baseId,
              senderId: latestUnreadNeedData.senderId,
              senderName: latestUnreadNeedData.senderName,
              message: latestUnreadNeedData.message.replace(/^\[BUTUH DATA\]\s*/i, ''),
              createdAt: latestUnreadNeedData.createdAt,
            });
          }
        }
      } else if (msgsErr) {
        if (
          msgsErr.code === '42P01' ||
          msgsErr.message?.includes('chat_messages') ||
          msgsErr.message?.includes('does not exist') ||
          msgsErr.message?.includes('schema cache')
        ) {
          missingSchema = true;
        }
      }
    } catch {}

    setChatNeedsSqlSetup(missingSchema);
  }, [mergeChatMessages, mergeChatUsers]);

  const handleRefreshLeaderboard = useCallback(async () => {
    setIsSyncingLeaderboard(true);
    try {
      // 1. Fetch all registered users from Supabase profiles table
      const { data: profilesData, error: profErr } = await supabase
        .from('profiles')
        .select('id, full_name, email, last_seen_at, updated_at');

      if (!profErr && Array.isArray(profilesData)) {
        const formattedUsers: ChatUserProfile[] = profilesData
          .filter((p: any) => !!p.id)
          .map((p: any) => ({
            id: p.id,
            fullName: p.full_name || p.email?.split('@')[0] || 'User',
            email: p.email || undefined,
            lastSeenAt: p.last_seen_at || p.updated_at || undefined,
          }));
        mergeChatUsers(formattedUsers);
      } else if (profErr) {
        const { data: basicProfiles } = await supabase
          .from('profiles')
          .select('id, full_name, updated_at');
        if (Array.isArray(basicProfiles)) {
          mergeChatUsers(
            basicProfiles
              .filter((p: any) => !!p.id)
              .map((p: any) => ({
                id: p.id,
                fullName: p.full_name || 'User',
                lastSeenAt: p.updated_at || undefined,
              }))
          );
        }
      }

      // 2. Fetch active customers per user_id from Supabase customers table
      const { data: allCustRows, error: custErr } = await supabase
        .from('customers')
        .select('user_id, status');

      if (!custErr && Array.isArray(allCustRows)) {
        const counts: Record<string, number> = {};
        allCustRows.forEach((row: any) => {
          if (row.user_id && (row.status === 'Aktif' || !row.status)) {
            counts[row.user_id] = (counts[row.user_id] || 0) + 1;
          }
        });
        setLeaderboardDbSaByUserId(counts);
      }

      // 3. Refresh daily SA sheet data for all agents
      await handleRefreshPaidCallsSa();
    } catch (err) {
      console.error('Failed refreshing leaderboard:', err);
    } finally {
      setIsSyncingLeaderboard(false);
    }
  }, [mergeChatUsers, handleRefreshPaidCallsSa]);

  useEffect(() => {
    if (user?.id) {
      handleRefreshLeaderboard();
    }
  }, [user?.id, handleRefreshLeaderboard]);

  // Supabase Auth Listener & Realtime Data Loader
  useEffect(() => {
    let isMounted = true;

    const loadDataForUser = async (currentUser: any) => {
      setIsLoading(true);
      if (currentUser) {
        // Load from Supabase Database with localStorage fallback
        try {
          // Fetch customers
          const { data: custData, error: custError } = await supabase
            .from('customers')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('createdAt', { ascending: false });

          if (!custError && custData !== null && isMounted) {
            const formattedCust: Customer[] = custData.map((r: any) => ({
              id: r.id,
              namaPelanggan: r.namaPelanggan || r.nama_pelanggan || 'Pelanggan Tanpa Nama',
              nomorInternet: r.nomorInternet || r.nomor_internet || '',
              nomorHP: r.nomorHP || r.nomor_hp || '',
              area: r.area || '-',
              sales: r.sales || '',
              packageId: r.packageId || r.package_id || 'p1',
              packageName: r.packageName || r.package_name || 'Stream 100 Mbps',
              packagePrice: Number(r.packagePrice ?? r.package_price ?? 242000),
              periode: (r.periode || 'Bulanan') as BillingPeriod,
              tanggalPasang: r.tanggalPasang || r.tanggal_pasang || (r.createdAt ? r.createdAt.split('T')[0] : new Date().toISOString().split('T')[0]),
              status: (r.status || 'Aktif') as CustomerStatus,
              catatan: r.catatan || '',
              createdAt: r.createdAt || r.created_at || new Date().toISOString(),
            }));
            setCustomers(formattedCust);
            localStorage.setItem('isp_crm_customers', JSON.stringify(formattedCust));
          } else if (custError) {
            try {
              const localCust = localStorage.getItem('isp_crm_customers');
              if (localCust && isMounted) {
                setCustomers(JSON.parse(localCust));
              }
            } catch (e) {}
          }

          // Fetch leads
          const { data: leadsData, error: leadsError } = await supabase
            .from('leads')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('createdAt', { ascending: false });

          if (!leadsError && leadsData !== null && isMounted) {
            const localMediaMap = new Map<string, string[]>();
            try {
              const localLeadsRaw =
                localStorage.getItem(`isp_crm_leads_${currentUser.id}`) ||
                localStorage.getItem('isp_crm_leads');
              if (localLeadsRaw) {
                const parsedLocal = JSON.parse(localLeadsRaw);
                if (Array.isArray(parsedLocal)) {
                  parsedLocal.forEach((item: any) => {
                    if (item?.id && Array.isArray(item.mediaImages) && item.mediaImages.length > 0) {
                      localMediaMap.set(item.id, item.mediaImages.slice(0, 3));
                    }
                  });
                }
              }
            } catch {}

            const formattedLeads: Lead[] = leadsData.map((r: any) => {
              const remoteMedia = Array.isArray(r.mediaImages)
                ? r.mediaImages
                : Array.isArray(r.media_images)
                ? r.media_images
                : null;
              return {
                id: r.id,
                namaCalonPelanggan: r.namaCalonPelanggan || r.namaLead || 'Lead Tanpa Nama',
                nomorHP: r.nomorHP || '',
                alamat: r.alamat || r.alamatAlur || '',
                area: r.area || '-',
                paketDiminati: r.paketDiminati || '',
                statusSurvei: (r.statusSurvei || r.status || 'Prospek Baru') as LeadSurveyStatus,
                assignedSales: r.assignedSales || r.sales || '',
                assignedCS: r.assignedCS || '',
                sumberLead: (r.sumberLead || 'Lainnya') as LeadSource,
                tanggalKontak: r.tanggalKontak || (r.createdAt ? r.createdAt.split('T')[0] : new Date().toISOString().split('T')[0]),
                catatan: r.catatan || '',
                keterangan: r.keterangan || r.catatan || '',
                mediaImages: remoteMedia ? remoteMedia.slice(0, 3) : (localMediaMap.get(r.id) || []),
                createdAt: r.createdAt || new Date().toISOString(),
                convertedCustomerId: r.convertedCustomerId || undefined,
              };
            });
            setLeads(formattedLeads);
          } else if (leadsError) {
            console.error('Error fetching leads from Supabase:', leadsError);
            try {
              const localLeads =
                localStorage.getItem(`isp_crm_leads_${currentUser.id}`) ||
                localStorage.getItem('isp_crm_leads');
              if (localLeads && isMounted) {
                setLeads(JSON.parse(localLeads));
              }
            } catch (e) {}
          }

          // Fetch follow_up_schedules
          const { data: fuData, error: fuError } = await supabase
            .from('follow_up_schedules')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('createdAt', { ascending: false });

          if (!fuError && fuData !== null && isMounted) {
            const formattedFu: FollowUpSchedule[] = fuData.map((r: any) => ({
              ...r,
              keterangan: r.keterangan || r.catatanHasil || '',
              jumlahFollowUp: r.jumlahFollowUp ?? r.jumlah_follow_up ?? 1,
            }));
            setFollowUps(formattedFu);
          } else if (fuError) {
            try {
              const localFu = localStorage.getItem('isp_crm_followups');
              if (localFu && isMounted) {
                setFollowUps(JSON.parse(localFu));
              }
            } catch (e) {}
          }

          // Fetch & sync profile settings (target SA, full_name, email, last_seen_at)
          try {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name, monthly_target_sa')
              .eq('id', currentUser.id)
              .maybeSingle();

            if (profile && isMounted) {
              if (profile.monthly_target_sa) {
                setMonthlyTargetSa(profile.monthly_target_sa);
                localStorage.setItem('isp_crm_monthly_target_sa', profile.monthly_target_sa.toString());
              }
              if (profile.full_name) {
                localStorage.setItem('isp_crm_user_name', profile.full_name);
              }
            }

            const syncedName =
              profile?.full_name ||
              currentUser.user_metadata?.full_name ||
              currentUser.email?.split('@')[0] ||
              'User';
            const nowIso = new Date().toISOString();
            const { error: upsertErr } = await supabase.from('profiles').upsert({
              id: currentUser.id,
              full_name: syncedName,
              email: currentUser.email || '',
              last_seen_at: nowIso,
              updated_at: nowIso,
            });
            if (upsertErr) {
              await supabase.from('profiles').upsert({
                id: currentUser.id,
                full_name: syncedName,
                updated_at: nowIso,
              });
            }
          } catch (pe) {
            console.error('Error fetching user profile:', pe);
          }

          if (isMounted) {
            fetchChatData(currentUser.id);
          }

          // Fetch attendance_logs from database with localStorage merge/fallback
          try {
            const { data: attData, error: attErr } = await supabase
              .from('attendance_logs')
              .select('*')
              .eq('user_id', currentUser.id)
              .order('check_in_iso', { ascending: false });

            if (!attErr && Array.isArray(attData) && isMounted) {
              const dbLogs: AttendanceRecord[] = attData.map((r: any) => ({
                id: r.id,
                dateKey: r.date_key,
                dayName: r.day_name,
                dateFormatted: r.date_formatted,
                checkInIso: r.check_in_iso,
                checkInTime: r.check_in_time,
                checkOutIso: r.check_out_iso || null,
                checkOutTime: r.check_out_time || null,
                durationSeconds: r.duration_seconds ?? undefined,
                status: (r.status === 'checked_out' ? 'checked_out' : 'checked_in') as 'checked_in' | 'checked_out',
              }));

              const storageKey = `isp_crm_absensi_${currentUser.id}`;
              let merged = dbLogs;
              try {
                const localRaw = localStorage.getItem(storageKey);
                if (localRaw) {
                  const localParsed = JSON.parse(localRaw);
                  if (Array.isArray(localParsed)) {
                    const dbIds = new Set(dbLogs.map((item) => item.id));
                    const unsyncedLocal = localParsed.filter((item: any) => item?.id && !dbIds.has(item.id));
                    merged = [...dbLogs, ...unsyncedLocal].sort(
                      (a, b) => new Date(b.checkInIso).getTime() - new Date(a.checkInIso).getTime()
                    );
                  }
                }
                localStorage.setItem(storageKey, JSON.stringify(merged));
              } catch {}
              setAttendanceLogs(merged);
            }
          } catch {}

          // Module visibility preferences: Menu Leads active (true) by default, Follow Up CS non-active (false) by default
          const userLeadsMigratedKey = `isp_crm_show_leads_menu_v2_${currentUser.id}`;
          const savedUserLeads = localStorage.getItem(`isp_crm_show_leads_menu_${currentUser.id}`);
          const savedUserFollowUp = localStorage.getItem(`isp_crm_show_followup_menu_${currentUser.id}`);

          let userLeadsPref = true;
          let userFollowUpPref = false;

          if (!localStorage.getItem(userLeadsMigratedKey)) {
            localStorage.setItem(userLeadsMigratedKey, '1');
            userLeadsPref = true;
            localStorage.setItem(`isp_crm_show_leads_menu_${currentUser.id}`, 'true');
          } else if (savedUserLeads !== null) {
            userLeadsPref = savedUserLeads === 'true';
          } else if (currentUser.user_metadata?.show_leads_menu !== undefined) {
            userLeadsPref = currentUser.user_metadata.show_leads_menu === true;
          } else {
            userLeadsPref = true;
            localStorage.setItem(`isp_crm_show_leads_menu_${currentUser.id}`, 'true');
          }

          if (savedUserFollowUp !== null) {
            userFollowUpPref = savedUserFollowUp === 'true';
          } else if (currentUser.user_metadata?.show_followup_menu !== undefined) {
            userFollowUpPref = currentUser.user_metadata.show_followup_menu === true;
          } else {
            // Default Follow Up CS non-aktif
            userFollowUpPref = false;
            localStorage.setItem(`isp_crm_show_followup_menu_${currentUser.id}`, 'false');
          }

          if (isMounted) {
            setShowLeadsMenu(userLeadsPref);
            setShowFollowUpMenu(userFollowUpPref);
            localStorage.setItem('isp_crm_show_leads_menu', userLeadsPref.toString());
            localStorage.setItem('isp_crm_show_followup_menu', userFollowUpPref.toString());
          }
        } catch (e) {
          console.error('Error fetching Supabase data:', e);
        }
      } else {
        // Guest mode -> Load guest revenue customers if available, empty leads & followUps
        if (isMounted) {
          try {
            const localCust = localStorage.getItem('isp_crm_customers_guest') || localStorage.getItem('isp_crm_customers');
            setCustomers(localCust ? JSON.parse(localCust) : []);
          } catch (e) {
            setCustomers([]);
          }
          setLeads([]);
          setFollowUps([]);
        }
      }
      if (isMounted) setIsLoading(false);
    };

    const hasPendingAuthExchange = () =>
      initialUrlHasRecovery ||
      window.location.hash.includes('access_token=') ||
      new URLSearchParams(window.location.search).has('code');

    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isMounted) {
        const sessionUser = session?.user || null;
        const sessionUserId = sessionUser?.id || null;
        setUser(sessionUser);

        const recoveryTs = getRecoveryMethodTimestamp(session?.access_token);
        const completedTs = sessionStorage.getItem('isp_crm_recovery_completed_ts');
        const isAmrRecovery = Boolean(recoveryTs && recoveryTs !== completedTs);
        const isStoredRecovery = sessionStorage.getItem('isp_crm_password_recovery') === 'true';

        if (recoveryTs) {
          activeRecoveryTsRef.current = recoveryTs;
        }

        if (sessionUser && (initialUrlHasRecovery || isAmrRecovery || isStoredRecovery)) {
          setIsPasswordRecovery(true);
          sessionStorage.setItem('isp_crm_password_recovery', 'true');
          setIsLandingPage(false);
          setActiveTab('settings');
          if (window.location.hash.includes('type=recovery') || window.location.search.includes('type=recovery')) {
            window.history.replaceState(null, '', window.location.pathname);
          }
        } else if (!sessionUser && !hasPendingAuthExchange()) {
          setIsPasswordRecovery(false);
          sessionStorage.removeItem('isp_crm_password_recovery');
        }

        if (loadedUserIdRef.current !== sessionUserId) {
          loadedUserIdRef.current = sessionUserId;
          loadDataForUser(sessionUser);
        }
      }
    });

    // Subscribe to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (isMounted) {
        const newUser = session?.user || null;
        const newUserId = newUser?.id || null;
        const recoveryTs = getRecoveryMethodTimestamp(session?.access_token);
        const completedTs = sessionStorage.getItem('isp_crm_recovery_completed_ts');

        if (recoveryTs) {
          activeRecoveryTsRef.current = recoveryTs;
        }

        if (event === 'PASSWORD_RECOVERY') {
          sessionStorage.removeItem('isp_crm_recovery_completed_ts');
          setIsPasswordRecovery(true);
          sessionStorage.setItem('isp_crm_password_recovery', 'true');
          setIsLandingPage(false);
          setActiveTab('settings');
          if (window.location.hash.includes('type=recovery') || window.location.search.includes('type=recovery')) {
            window.history.replaceState(null, '', window.location.pathname);
          }
        } else if (newUser && recoveryTs && recoveryTs !== completedTs) {
          setIsPasswordRecovery(true);
          sessionStorage.setItem('isp_crm_password_recovery', 'true');
          setIsLandingPage(false);
          setActiveTab('settings');
        } else if (!newUser && !hasPendingAuthExchange()) {
          setIsPasswordRecovery(false);
          sessionStorage.removeItem('isp_crm_password_recovery');
        }

        setUser(newUser);

        if (loadedUserIdRef.current !== newUserId) {
          loadedUserIdRef.current = newUserId;
          loadDataForUser(newUser);
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Helper: Indonesia WIB (Asia/Jakarta) date/time formatting for Absensi
  const getWibAttendanceParts = (d: Date) => {
    const p2 = (n: number) => String(n).padStart(2, '0');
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
      const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
      ];
      return {
        dateKey: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`,
        dayName: days[d.getDay()],
        dateFormatted: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
        timeFormatted: `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`,
      };
    }
  };

  // Absensi (Check In / Check Out) Handlers synced to Database
  const handleCheckIn = async () => {
    if (attendanceLogs.some((r) => r.status === 'checked_in')) return;
    const nowDate = new Date();
    const wib = getWibAttendanceParts(nowDate);
    const newRecord: AttendanceRecord = {
      id: `ABS-${Date.now()}`,
      dateKey: wib.dateKey,
      dayName: wib.dayName,
      dateFormatted: wib.dateFormatted,
      checkInIso: nowDate.toISOString(),
      checkInTime: wib.timeFormatted,
      checkOutIso: null,
      checkOutTime: null,
      status: 'checked_in',
    };
    const nextLogs = [newRecord, ...attendanceLogs];
    setAttendanceLogs(nextLogs);
    const storageKey = user ? `isp_crm_absensi_${user.id}` : 'isp_crm_absensi_guest';
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextLogs));
    } catch {}

    if (user) {
      try {
        await supabase.from('attendance_logs').upsert({
          id: newRecord.id,
          user_id: user.id,
          date_key: newRecord.dateKey,
          day_name: newRecord.dayName,
          date_formatted: newRecord.dateFormatted,
          check_in_iso: newRecord.checkInIso,
          check_in_time: newRecord.checkInTime,
          check_out_iso: null,
          check_out_time: null,
          duration_seconds: null,
          status: 'checked_in',
        });
      } catch {}
    }
  };

  const handleCheckOut = async () => {
    const nowDate = new Date();
    const wib = getWibAttendanceParts(nowDate);
    const checkOutIso = nowDate.toISOString();
    const checkOutTime = wib.timeFormatted;
    const updatedRecords: AttendanceRecord[] = [];

    const nextLogs = attendanceLogs.map((rec) => {
      if (rec.status !== 'checked_in') return rec;
      const durationSeconds = Math.max(
        0,
        Math.floor((nowDate.getTime() - new Date(rec.checkInIso).getTime()) / 1000)
      );
      const updatedRec: AttendanceRecord = {
        ...rec,
        checkOutIso,
        checkOutTime,
        durationSeconds,
        status: 'checked_out',
      };
      updatedRecords.push(updatedRec);
      return updatedRec;
    });
    setAttendanceLogs(nextLogs);
    const storageKey = user ? `isp_crm_absensi_${user.id}` : 'isp_crm_absensi_guest';
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextLogs));
    } catch {}

    if (user && updatedRecords.length > 0) {
      for (const rec of updatedRecords) {
        try {
          await supabase.from('attendance_logs').upsert({
            id: rec.id,
            user_id: user.id,
            date_key: rec.dateKey,
            day_name: rec.dayName,
            date_formatted: rec.dateFormatted,
            check_in_iso: rec.checkInIso,
            check_in_time: rec.checkInTime,
            check_out_iso: rec.checkOutIso || null,
            check_out_time: rec.checkOutTime || null,
            duration_seconds: rec.durationSeconds ?? 0,
            status: 'checked_out',
          });
        } catch {}
      }
    }
  };

  const handleDeleteAttendance = async (id: string) => {
    const nextLogs = attendanceLogs.filter((rec) => rec.id !== id);
    setAttendanceLogs(nextLogs);
    const storageKey = user ? `isp_crm_absensi_${user.id}` : 'isp_crm_absensi_guest';
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextLogs));
    } catch {}

    if (user) {
      try {
        await supabase
          .from('attendance_logs')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id);
      } catch {}
    }
  };

  const activeAttendance = useMemo(
    () => attendanceLogs.find((r) => r.status === 'checked_in') || null,
    [attendanceLogs]
  );

  const currentUserDisplayName = user
    ? user.user_metadata?.full_name || localStorage.getItem('isp_crm_user_name') || user.email?.split('@')[0] || 'User'
    : localStorage.getItem('isp_crm_guest_name') || 'Guest';

  // Realtime WebSocket Channel for Team Chat, Online Presence, Read Receipts, and BBM PING!
  useEffect(() => {
    if (!user?.id) {
      setOnlineUserIds([]);
      if (chatChannelRef.current) {
        supabase.removeChannel(chatChannelRef.current);
        chatChannelRef.current = null;
      }
      return;
    }

    const triggerIncomingPing = (msg: ChatMessage) => {
      if (
        msg.receiverId === user.id &&
        msg.senderId !== user.id &&
        msg.messageType === 'ping' &&
        !msg.isRead &&
        !seenPingIdsRef.current.has(msg.id)
      ) {
        seenPingIdsRef.current.add(msg.id);
        playPingTone();
        setIncomingPingAlert({
          senderId: msg.senderId,
          senderName: msg.senderName || 'Rekan Tim',
          messageId: msg.id,
        });
      }
    };

    const triggerIncomingNeedData = (payload: {
      requestId: string;
      senderId: string;
      senderName: string;
      message: string;
      createdAt: string;
    }) => {
      if (!payload || payload.senderId === user.id) return;
      const baseId = payload.requestId.includes('__')
        ? payload.requestId.split('__')[0]
        : payload.requestId;
      if (seenNeedDataIdsRef.current.has(baseId)) return;
      seenNeedDataIdsRef.current.add(baseId);
      playPingTone();
      setIncomingNeedDataAlert({
        requestId: baseId,
        senderId: payload.senderId,
        senderName: payload.senderName || 'Rekan Tim',
        message: payload.message.replace(/^\[BUTUH DATA\]\s*/i, ''),
        createdAt: payload.createdAt || new Date().toISOString(),
      });
    };

    const channel = supabase.channel('the-achievers-team-chat', {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState() as Record<string, any[]>;
        const activeIds: string[] = [];
        const presenceUsers: ChatUserProfile[] = [];

        Object.entries(state).forEach(([key, metas]) => {
          if (key) activeIds.push(key);
          const meta = Array.isArray(metas) && metas.length > 0 ? metas[0] : null;
          if (meta?.id) {
            presenceUsers.push({
              id: meta.id,
              fullName: meta.fullName || meta.email?.split('@')[0] || 'User',
              email: meta.email,
              lastSeenAt: meta.onlineAt,
            });
          }
        });

        setOnlineUserIds(activeIds);
        if (presenceUsers.length > 0) {
          mergeChatUsers(presenceUsers);
        }
      })
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const r: any = payload.new;
          if (!r || (r.sender_id !== user.id && r.receiver_id !== user.id)) return;
          const mapped: ChatMessage = {
            id: r.id,
            senderId: r.sender_id,
            senderName: r.sender_name || 'User',
            receiverId: r.receiver_id,
            message: r.message || '',
            messageType: r.message_type === 'ping' ? 'ping' : r.message_type === 'media' ? 'media' : 'text',
            mediaUrls: Array.isArray(r.media_urls) ? r.media_urls : [],
            isEdited: Boolean(r.is_edited),
            editedAt: r.edited_at || null,
            isDeleted: Boolean(r.is_deleted) || r.message === 'Pesan telah ditarik',
            deletedAt: r.deleted_at || null,
            isRead: Boolean(r.is_read),
            readAt: r.read_at || null,
            createdAt: r.created_at || new Date().toISOString(),
          };
          mergeChatMessages([mapped]);
          triggerIncomingPing(mapped);
          if (
            mapped.receiverId === user.id &&
            mapped.senderId !== user.id &&
            !mapped.isRead &&
            mapped.message.startsWith('[BUTUH DATA]')
          ) {
            triggerIncomingNeedData({
              requestId: mapped.id,
              senderId: mapped.senderId,
              senderName: mapped.senderName,
              message: mapped.message,
              createdAt: mapped.createdAt,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const r: any = payload.new;
          if (!r || (r.sender_id !== user.id && r.receiver_id !== user.id)) return;
          const nextDeleted = Boolean(r.is_deleted) || r.message === 'Pesan telah ditarik';
          setChatMessages((prev) =>
            prev.map((m) =>
              m.id === r.id
                ? {
                    ...m,
                    message: r.message ?? m.message,
                    mediaUrls: nextDeleted
                      ? []
                      : Array.isArray(r.media_urls)
                      ? r.media_urls
                      : m.mediaUrls,
                    isEdited: Boolean(r.is_edited || m.isEdited),
                    editedAt: r.edited_at || m.editedAt,
                    isDeleted: nextDeleted,
                    deletedAt: r.deleted_at || m.deletedAt,
                    isRead: Boolean(r.is_read || m.isRead),
                    readAt: r.read_at || m.readAt,
                  }
                : m
            )
          );
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        (payload) => {
          const p: any = payload.new;
          if (!p?.id) return;
          mergeChatUsers([
            {
              id: p.id,
              fullName: p.full_name || p.email?.split('@')[0] || 'User',
              email: p.email,
              lastSeenAt: p.last_seen_at || p.updated_at,
            },
          ]);
        }
      )
      .on('broadcast', { event: 'chat:message' }, ({ payload }) => {
        const msg = payload as ChatMessage | undefined;
        if (!msg || (msg.senderId !== user.id && msg.receiverId !== user.id)) return;
        mergeChatMessages([msg]);
        triggerIncomingPing(msg);
        if (
          msg.receiverId === user.id &&
          msg.senderId !== user.id &&
          !msg.isRead &&
          msg.message.startsWith('[BUTUH DATA]')
        ) {
          triggerIncomingNeedData({
            requestId: msg.id,
            senderId: msg.senderId,
            senderName: msg.senderName,
            message: msg.message,
            createdAt: msg.createdAt,
          });
        }
      })
      .on('broadcast', { event: 'team:need_data' }, ({ payload }) => {
        const data = payload as
          | {
              requestId: string;
              senderId: string;
              senderName: string;
              message: string;
              createdAt: string;
            }
          | undefined;
        if (!data) return;
        triggerIncomingNeedData(data);
      })
      .on('broadcast', { event: 'chat:update' }, ({ payload }) => {
        const updated = payload as ChatMessage | undefined;
        if (!updated || (updated.senderId !== user.id && updated.receiverId !== user.id)) return;
        mergeChatMessages([updated]);
      })
      .on('broadcast', { event: 'chat:read' }, ({ payload }) => {
        const data = payload as { readerId: string; peerId: string; readAt: string } | undefined;
        if (!data) return;
        if (data.peerId === user.id || data.readerId === user.id) {
          setChatMessages((prev) =>
            prev.map((m) =>
              m.senderId === data.peerId && m.receiverId === data.readerId && !m.isRead
                ? { ...m, isRead: true, readAt: data.readAt }
                : m
            )
          );
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          try {
            await channel.track({
              id: user.id,
              fullName: currentUserDisplayName,
              email: user.email || '',
              onlineAt: new Date().toISOString(),
            });
          } catch {}
        }
      });

    chatChannelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      chatChannelRef.current = null;
    };
  }, [user?.id, user?.email, currentUserDisplayName, mergeChatMessages, mergeChatUsers, playPingTone]);

  // Send Chat Message, Media, or BBM-style PING!
  const handleSendChatMessage = useCallback(
    async (
      receiverId: string,
      text: string,
      type: ChatMessageType = 'text',
      mediaUrls: string[] = []
    ) => {
      if (!user) return;
      const nowIso = new Date().toISOString();
      const cleanMedia = Array.isArray(mediaUrls) ? mediaUrls.slice(0, 3) : [];
      const newMsg: ChatMessage = {
        id: `MSG-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        senderId: user.id,
        senderName: currentUserDisplayName,
        receiverId,
        message: text,
        messageType: cleanMedia.length > 0 ? 'media' : type,
        mediaUrls: cleanMedia,
        isEdited: false,
        editedAt: null,
        isDeleted: false,
        deletedAt: null,
        isRead: false,
        readAt: null,
        createdAt: nowIso,
      };

      mergeChatMessages([newMsg]);

      try {
        await chatChannelRef.current?.send({
          type: 'broadcast',
          event: 'chat:message',
          payload: newMsg,
        });
      } catch {}

      try {
        const { error } = await supabase.from('chat_messages').insert({
          id: newMsg.id,
          sender_id: newMsg.senderId,
          sender_name: newMsg.senderName,
          receiver_id: newMsg.receiverId,
          message: newMsg.message,
          message_type: newMsg.messageType,
          media_urls: cleanMedia,
          is_edited: false,
          is_deleted: false,
          is_read: false,
          created_at: newMsg.createdAt,
        });

        if (error) {
          // Fallback if media_urls/is_edited/is_deleted columns haven't been added yet
          if (error.message?.includes('column')) {
            await supabase.from('chat_messages').insert({
              id: newMsg.id,
              sender_id: newMsg.senderId,
              sender_name: newMsg.senderName,
              receiver_id: newMsg.receiverId,
              message: newMsg.message,
              message_type: newMsg.messageType === 'ping' ? 'ping' : 'text',
              is_read: false,
              created_at: newMsg.createdAt,
            });
          } else if (
            error.code === '42P01' ||
            error.message?.includes('chat_messages') ||
            error.message?.includes('does not exist') ||
            error.message?.includes('schema cache')
          ) {
            setChatNeedsSqlSetup(true);
          }
        }
      } catch {}
    },
    [user, currentUserDisplayName, mergeChatMessages]
  );

  // Broadcast "Butuh Data" notification to all other team members (realtime + persistent chat inbox)
  const handleBroadcastNeedData = useCallback(async () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }
    if (isSendingNeedData) return;

    setIsSendingNeedData(true);
    try {
      const nowIso = new Date().toISOString();
      const requestId = `NEED-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const bodyText = `Halo guys, butuh data nih, ada yang punya SO?`;
      const fullMessage = `[BUTUH DATA] ${bodyText}`;

      // 1. Broadcast realtime event immediately to all online teammates
      try {
        await chatChannelRef.current?.send({
          type: 'broadcast',
          event: 'team:need_data',
          payload: {
            requestId,
            senderId: user.id,
            senderName: currentUserDisplayName,
            message: bodyText,
            createdAt: nowIso,
          },
        });
      } catch {}

      // 2. Collect all other registered team members (Supabase profiles + cached chatUsers)
      const peerMap = new Map<string, ChatUserProfile>();
      chatUsers.forEach((u) => {
        if (u.id && u.id !== user.id) peerMap.set(u.id, u);
      });

      try {
        const { data: profilesData, error: profErr } = await supabase
          .from('profiles')
          .select('id, full_name, email, last_seen_at, updated_at');
        if (!profErr && Array.isArray(profilesData)) {
          const fetchedUsers: ChatUserProfile[] = profilesData
            .filter((p: any) => !!p.id)
            .map((p: any) => ({
              id: p.id,
              fullName: p.full_name || p.email?.split('@')[0] || 'User',
              email: p.email || undefined,
              lastSeenAt: p.last_seen_at || p.updated_at || undefined,
            }));
          mergeChatUsers(fetchedUsers);
          fetchedUsers.forEach((u) => {
            if (u.id !== user.id) peerMap.set(u.id, u);
          });
        }
      } catch {}

      const peers = Array.from(peerMap.values());

      // 3. Persist & deliver notification to each teammate's inbox so offline teammates also receive it
      if (peers.length > 0) {
        const newMessages: ChatMessage[] = peers.map((peer) => ({
          id: `${requestId}__${peer.id}`,
          senderId: user.id,
          senderName: currentUserDisplayName,
          receiverId: peer.id,
          message: fullMessage,
          messageType: 'text',
          mediaUrls: [],
          isEdited: false,
          editedAt: null,
          isDeleted: false,
          deletedAt: null,
          isRead: false,
          readAt: null,
          createdAt: nowIso,
        }));

        mergeChatMessages(newMessages);

        await Promise.all(
          newMessages.map(async (msg) => {
            try {
              await chatChannelRef.current?.send({
                type: 'broadcast',
                event: 'chat:message',
                payload: msg,
              });
            } catch {}

            try {
              const { error } = await supabase.from('chat_messages').insert({
                id: msg.id,
                sender_id: msg.senderId,
                sender_name: msg.senderName,
                receiver_id: msg.receiverId,
                message: msg.message,
                message_type: 'text',
                media_urls: [],
                is_edited: false,
                is_deleted: false,
                is_read: false,
                created_at: msg.createdAt,
              });
              if (error && error.message?.includes('column')) {
                await supabase.from('chat_messages').insert({
                  id: msg.id,
                  sender_id: msg.senderId,
                  sender_name: msg.senderName,
                  receiver_id: msg.receiverId,
                  message: msg.message,
                  message_type: 'text',
                  is_read: false,
                  created_at: msg.createdAt,
                });
              }
            } catch {}
          })
        );
      }

      setNeedDataSentSuccess(true);
      setNeedDataToast(
        peers.length > 0
          ? `Notifikasi "Butuh Data" berhasil dikirim ke ${peers.length} anggota tim lainnya.`
          : 'Notifikasi "Butuh Data" telah disiarkan ke seluruh anggota tim.'
      );
      window.setTimeout(() => setNeedDataSentSuccess(false), 3500);
      window.setTimeout(() => setNeedDataToast(null), 5000);
    } catch (err) {
      console.error('Failed broadcasting Butuh Data notification:', err);
    } finally {
      setIsSendingNeedData(false);
    }
  }, [user, isSendingNeedData, currentUserDisplayName, chatUsers, mergeChatUsers, mergeChatMessages]);

  // Edit own chat message within 10 minutes
  const handleEditChatMessage = useCallback(
    async (messageId: string, newText: string) => {
      if (!user) return;
      const target = chatMessages.find((m) => m.id === messageId);
      if (!target || target.senderId !== user.id || target.isDeleted) return;
      if (Date.now() - new Date(target.createdAt).getTime() >= 10 * 60 * 1000) return;

      const nowIso = new Date().toISOString();
      const updatedMsg: ChatMessage = {
        ...target,
        message: newText,
        isEdited: true,
        editedAt: nowIso,
      };
      mergeChatMessages([updatedMsg]);

      try {
        await chatChannelRef.current?.send({
          type: 'broadcast',
          event: 'chat:update',
          payload: updatedMsg,
        });
      } catch {}

      try {
        const { error } = await supabase
          .from('chat_messages')
          .update({
            message: newText,
            is_edited: true,
            edited_at: nowIso,
          })
          .eq('id', messageId)
          .eq('sender_id', user.id);

        if (error && error.message?.includes('column')) {
          await supabase
            .from('chat_messages')
            .update({ message: newText })
            .eq('id', messageId)
            .eq('sender_id', user.id);
        }
      } catch {}
    },
    [user, chatMessages, mergeChatMessages]
  );

  // Recall ("Tarik") own chat message within 10 minutes
  const handleRecallChatMessage = useCallback(
    async (messageId: string) => {
      if (!user) return;
      const target = chatMessages.find((m) => m.id === messageId);
      if (!target || target.senderId !== user.id || target.isDeleted) return;
      if (Date.now() - new Date(target.createdAt).getTime() >= 10 * 60 * 1000) return;

      const nowIso = new Date().toISOString();
      const updatedMsg: ChatMessage = {
        ...target,
        message: 'Pesan telah ditarik',
        messageType: 'text',
        mediaUrls: [],
        isDeleted: true,
        deletedAt: nowIso,
      };
      mergeChatMessages([updatedMsg]);

      try {
        await chatChannelRef.current?.send({
          type: 'broadcast',
          event: 'chat:update',
          payload: updatedMsg,
        });
      } catch {}

      try {
        const { error } = await supabase
          .from('chat_messages')
          .update({
            message: 'Pesan telah ditarik',
            message_type: 'text',
            media_urls: [],
            is_deleted: true,
            deleted_at: nowIso,
          })
          .eq('id', messageId)
          .eq('sender_id', user.id);

        if (error && error.message?.includes('column')) {
          await supabase
            .from('chat_messages')
            .update({ message: 'Pesan telah ditarik' })
            .eq('id', messageId)
            .eq('sender_id', user.id);
        }
      } catch {}
    },
    [user, chatMessages, mergeChatMessages]
  );

  // Mark conversation as read in DB & broadcast read receipt
  const handleMarkChatConversationRead = useCallback(
    async (peerId: string) => {
      if (!user) return;
      const hasUnread = chatMessages.some(
        (m) => m.senderId === peerId && m.receiverId === user.id && !m.isRead
      );
      if (!hasUnread) return;

      const nowIso = new Date().toISOString();
      setChatMessages((prev) =>
        prev.map((m) =>
          m.senderId === peerId && m.receiverId === user.id && !m.isRead
            ? { ...m, isRead: true, readAt: nowIso }
            : m
        )
      );

      try {
        await chatChannelRef.current?.send({
          type: 'broadcast',
          event: 'chat:read',
          payload: { readerId: user.id, peerId, readAt: nowIso },
        });
      } catch {}

      try {
        await supabase
          .from('chat_messages')
          .update({ is_read: true, read_at: nowIso })
          .eq('sender_id', peerId)
          .eq('receiver_id', user.id)
          .eq('is_read', false);
      } catch {}
    },
    [user, chatMessages]
  );

  const chatUnreadCount = useMemo(() => {
    if (!user) return 0;
    return chatMessages.filter((m) => m.receiverId === user.id && !m.isRead).length;
  }, [chatMessages, user]);

  const chatOnlinePeersCount = useMemo(() => {
    if (!user) return 0;
    return onlineUserIds.filter((id) => id !== user.id).length;
  }, [onlineUserIds, user]);

  // Logout Handler & Strict Session Invalidation
  const handleLogout = async () => {
    await supabase.auth.signOut();
    loadedUserIdRef.current = null;
    setUser(null);
    setCustomers([]);
    setLeads([]);
    setFollowUps([]);
    setChatUsers([]);
    setChatMessages([]);
    setOnlineUserIds([]);
    setSelectedChatPeerId(null);
    setIncomingPingAlert(null);
    setChatNeedsSqlSetup(false);
    setShowLeadsMenu(false);
    setShowFollowUpMenu(false);
    setIsPasswordRecovery(false);
    sessionStorage.removeItem('isp_crm_password_recovery');
    localStorage.removeItem('isp_crm_customers');
    localStorage.removeItem('isp_crm_leads');
    localStorage.removeItem('isp_crm_followups');
    setIsLandingPage(true);
    // Overwrite browser history state to prevent viewing cached data via browser Back button
    window.history.replaceState(null, '', window.location.href);
  };

  // Prevent back-button data leak after logout
  useEffect(() => {
    const checkSessionAndClear = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        loadedUserIdRef.current = null;
        setUser(null);
        setCustomers([]);
        setShowLeadsMenu(false);
        setShowFollowUpMenu(false);
        setIsPasswordRecovery(false);
        sessionStorage.removeItem('isp_crm_password_recovery');
        localStorage.removeItem('isp_crm_customers');
        setIsLandingPage(true);
      }
    };

    const handlePopState = () => {
      checkSessionAndClear();
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pageshow', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pageshow', handlePopState);
    };
  }, []);

  // Keep localStorage in sync with current state
  useEffect(() => {
    if (customers.length > 0) {
      localStorage.setItem(user ? 'isp_crm_customers' : 'isp_crm_customers_guest', JSON.stringify(customers));
    }
  }, [customers, user]);

  useEffect(() => {
    if (leads.length > 0) {
      localStorage.setItem('isp_crm_leads', JSON.stringify(leads));
    }
  }, [leads]);

  useEffect(() => {
    if (followUps.length > 0) {
      localStorage.setItem('isp_crm_followups', JSON.stringify(followUps));
    }
  }, [followUps]);

  // Helper function to sync DB mutation to Supabase if logged in
  const syncToSupabase = async (customer: Customer, isDelete = false) => {
    if (!user) return;
    try {
      if (isDelete) {
        const { error } = await supabase
          .from('customers')
          .delete()
          .eq('id', customer.id)
          .eq('user_id', user.id);
        if (error) console.error('Supabase customer delete error:', error);
      } else {
        // Attempt 1: Full payload containing camelCase properties
        const fullPayload = {
          id: customer.id,
          user_id: user.id,
          namaPelanggan: customer.namaPelanggan || '',
          nomorInternet: customer.nomorInternet || '',
          nomorHP: customer.nomorHP || '',
          area: customer.area || '-',
          sales: customer.sales || '',
          packageId: customer.packageId || 'p1',
          packageName: customer.packageName || 'Stream 100 Mbps',
          packagePrice: customer.packagePrice || 242000,
          periode: customer.periode || 'Bulanan',
          tanggalPasang: customer.tanggalPasang || '',
          status: customer.status || 'Aktif',
          catatan: customer.catatan || '',
          createdAt: customer.createdAt || new Date().toISOString(),
        };

        const { error: fullErr } = await supabase.from('customers').upsert(fullPayload);

        if (fullErr) {
          console.warn('Full customer upsert failed, trying snake_case payload:', fullErr.message);
          // Attempt 2: Snake case / SQL column aliases payload
          const snakePayload = {
            id: customer.id,
            user_id: user.id,
            nama_pelanggan: customer.namaPelanggan || '',
            nomor_internet: customer.nomorInternet || '',
            nomor_hp: customer.nomorHP || '',
            area: customer.area || '-',
            sales: customer.sales || '',
            package_id: customer.packageId || 'p1',
            package_name: customer.packageName || 'Stream 100 Mbps',
            package_price: customer.packagePrice || 242000,
            periode: customer.periode || 'Bulanan',
            tanggal_pasang: customer.tanggalPasang || '',
            status: customer.status || 'Aktif',
            catatan: customer.catatan || '',
            created_at: customer.createdAt || new Date().toISOString(),
          };

          const { error: snakeErr } = await supabase.from('customers').upsert(snakePayload);

          if (snakeErr) {
            console.warn('Snake case customer upsert failed, trying minimal payload:', snakeErr.message);
            // Attempt 3: Minimal essential payload
            const minimalPayload = {
              id: customer.id,
              user_id: user.id,
              namaPelanggan: customer.namaPelanggan || '',
              nomorInternet: customer.nomorInternet || '',
              nomorHP: customer.nomorHP || '',
              tanggalPasang: customer.tanggalPasang || '',
              status: customer.status || 'Aktif',
              createdAt: customer.createdAt || new Date().toISOString(),
            };
            const { error: minErr } = await supabase.from('customers').upsert(minimalPayload);
            if (minErr) {
              console.error('All customer upsert attempts failed in Supabase:', minErr);
            }
          }
        }
      }
    } catch (err) {
      console.error('Supabase customer sync exception:', err);
    }
  };

  const syncLeadToSupabase = async (lead: Lead, isDelete = false) => {
    if (!user) return;
    try {
      if (isDelete) {
        const { error } = await supabase
          .from('leads')
          .delete()
          .eq('id', lead.id)
          .eq('user_id', user.id);
        if (error) console.error('Supabase lead delete error:', error);
      } else {
        // Attempt 1: Full payload containing both frontend names and legacy SQL column aliases
        const fullPayload = {
          id: lead.id,
          user_id: user.id,
          namaCalonPelanggan: lead.namaCalonPelanggan || '',
          namaLead: lead.namaCalonPelanggan || '',
          nomorHP: lead.nomorHP || '',
          alamat: lead.alamat || '',
          alamatAlur: lead.alamat || '',
          area: lead.area || '-',
          paketDiminati: lead.paketDiminati || '',
          statusSurvei: lead.statusSurvei || 'Prospek Baru',
          assignedSales: lead.assignedSales || '',
          assignedCS: lead.assignedCS || '',
          sumberLead: lead.sumberLead || '',
          tanggalKontak: lead.tanggalKontak || '',
          catatan: lead.catatan || '',
          keterangan: lead.keterangan || lead.catatan || '',
          mediaImages: (lead.mediaImages || []).slice(0, 3),
          convertedCustomerId: lead.convertedCustomerId || null,
          createdAt: lead.createdAt || new Date().toISOString(),
        };

        const { error: fullErr } = await supabase.from('leads').upsert(fullPayload);

        if (fullErr) {
          console.warn('Full lead upsert failed, trying SQL script schema payload:', fullErr.message);
          // Attempt 2: Fallback payload using only columns defined in the base SQL script
          const fallbackPayload = {
            id: lead.id,
            user_id: user.id,
            namaLead: lead.namaCalonPelanggan || '',
            nomorHP: lead.nomorHP || '',
            alamatAlur: lead.alamat || '',
            area: lead.area || '-',
            sumberLead: lead.sumberLead || '',
            statusSurvei: lead.statusSurvei || 'Prospek Baru',
            assignedCS: lead.assignedCS || '',
            convertedCustomerId: lead.convertedCustomerId || null,
            catatan: lead.catatan || '',
            keterangan: lead.keterangan || lead.catatan || '',
            createdAt: lead.createdAt || new Date().toISOString(),
          };

          const { error: fbErr } = await supabase.from('leads').upsert(fallbackPayload);
          if (fbErr) {
            console.warn('Fallback lead upsert failed, trying frontend interface schema payload:', fbErr.message);
            // Attempt 3: Payload using frontend interface property names
            const frontendPayload = {
              id: lead.id,
              user_id: user.id,
              namaCalonPelanggan: lead.namaCalonPelanggan || '',
              nomorHP: lead.nomorHP || '',
              alamat: lead.alamat || '',
              area: lead.area || '-',
              sumberLead: lead.sumberLead || '',
              statusSurvei: lead.statusSurvei || 'Prospek Baru',
              assignedSales: lead.assignedSales || '',
              assignedCS: lead.assignedCS || '',
              paketDiminati: lead.paketDiminati || '',
              tanggalKontak: lead.tanggalKontak || '',
              catatan: lead.catatan || '',
              keterangan: lead.keterangan || lead.catatan || '',
              createdAt: lead.createdAt || new Date().toISOString(),
            };
            const { error: feErr } = await supabase.from('leads').upsert(frontendPayload);
            if (feErr) {
              console.error('All lead upsert attempts failed in Supabase:', feErr);
            }
          }
        }
      }
    } catch (err) {
      console.error('Supabase lead sync exception:', err);
    }
  };

  const syncFuToSupabase = async (fu: FollowUpSchedule, isDelete = false) => {
    if (!user) return;
    try {
      if (isDelete) {
        const { error } = await supabase
          .from('follow_up_schedules')
          .delete()
          .eq('id', fu.id)
          .eq('user_id', user.id);
        if (error) console.error('Supabase FU delete error:', error);
      } else {
        const { error } = await supabase
          .from('follow_up_schedules')
          .upsert({
            ...fu,
            jumlah_follow_up: fu.jumlahFollowUp || fu.jumlah_follow_up || 1,
            jumlahFollowUp: fu.jumlahFollowUp || fu.jumlah_follow_up || 1,
            user_id: user.id,
          });
        if (error) console.error('Supabase FU upsert error:', error);
      }
    } catch (err) {
      console.error('Supabase FU sync exception:', err);
    }
  };

  // Settings Save Handler (User name, Monthly Target SA, UI Style, Theme & Module Toggles)
  const handleSaveSettings = async (
    newName: string, 
    newTargetSa: number, 
    newUiStyle?: 'klasik' | 'modern',
    newShowLeads?: boolean,
    newShowFollowUp?: boolean,
    newTheme?: AppTheme
  ) => {
    if (newTheme) {
      setTheme(newTheme);
    }
    if (newUiStyle) {
      setUiStyle(newUiStyle);
    }
    setMonthlyTargetSa(newTargetSa);
    localStorage.setItem('isp_crm_monthly_target_sa', newTargetSa.toString());

    if (newShowLeads !== undefined) {
      setShowLeadsMenu(newShowLeads);
      localStorage.setItem('isp_crm_show_leads_menu', newShowLeads.toString());
      if (user) {
        localStorage.setItem(`isp_crm_show_leads_menu_${user.id}`, newShowLeads.toString());
      }
    }

    if (newShowFollowUp !== undefined) {
      setShowFollowUpMenu(newShowFollowUp);
      localStorage.setItem('isp_crm_show_followup_menu', newShowFollowUp.toString());
      if (user) {
        localStorage.setItem(`isp_crm_show_followup_menu_${user.id}`, newShowFollowUp.toString());
      }
    }

    if (user) {
      // Update Supabase Auth user metadata
      const { data, error } = await supabase.auth.updateUser({
        data: { 
          full_name: newName,
          show_leads_menu: newShowLeads,
          show_followup_menu: newShowFollowUp,
        },
      });
      if (error) {
        console.error('Error updating auth metadata:', error);
      } else if (data.user) {
        setUser(data.user);
      }

      // Upsert into profiles table
      try {
        await supabase.from('profiles').upsert({
          id: user.id,
          full_name: newName,
          monthly_target_sa: newTargetSa,
          updated_at: new Date().toISOString(),
        });
      } catch (pe) {
        console.error('Error saving profile to Supabase:', pe);
      }

      localStorage.setItem('isp_crm_user_name', newName);
    } else {
      localStorage.setItem('isp_crm_guest_name', newName);
    }
  };

  // 4. Navbar Filter States (Default to Current Month & Year)
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<string>(() => now.getMonth().toString());
  const [selectedYear, setSelectedYear] = useState<string>(() => now.getFullYear().toString());
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 5. Modals State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<CustomerWithCalculations | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<string | null>(null);

  // Filter Customers according to Month, Year, and Navbar Search Query
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (selectedMonth !== 'ALL' && c.tanggalPasang) {
        const parsed = parseTanggalPasang(c.tanggalPasang);
        if (!parsed || parsed.monthIndex.toString() !== selectedMonth) return false;
      }
      if (selectedYear !== 'ALL' && c.tanggalPasang) {
        const parsed = parseTanggalPasang(c.tanggalPasang);
        if (!parsed || parsed.year.toString() !== selectedYear) return false;
      }
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchesName = c.namaPelanggan.toLowerCase().includes(q);
        const matchesID = c.nomorInternet.toLowerCase().includes(q);
        const matchesArea = c.area.toLowerCase().includes(q);
        const matchesSales = c.sales.toLowerCase().includes(q);
        const matchesPkg = c.packageName.toLowerCase().includes(q);
        if (!matchesName && !matchesID && !matchesArea && !matchesSales && !matchesPkg) {
          return false;
        }
      }
      return true;
    });
  }, [customers, selectedMonth, selectedYear, searchQuery]);

  // Realtime Calculation Engine
  const { customersWithCalculations, stats } = useMemo(() => {
    return calculateAllCustomerMetrics(filteredCustomers);
  }, [filteredCustomers]);

  // Effective dashboard stats using Rifki Maulana Total SA Active from tab "paid & calls"
  const dashboardStats = useMemo(() => {
    if (paidCallsSaData) {
      return {
        ...stats,
        totalClosing: paidCallsSaData.saActive,
      };
    }
    return stats;
  }, [stats, paidCallsSaData]);

  // ----------------------------------------------------
  // CROSS-TABLE REALTIME SYNC ENGINE
  // ----------------------------------------------------
  const cleanHP = (num?: string) => {
    if (!num) return '';
    const cleaned = num.replace(/\D/g, '');
    if (cleaned.startsWith('0')) return '62' + cleaned.slice(1);
    return cleaned;
  };

  const isPhoneMatch = (hp1?: string, hp2?: string) => {
    const p1 = cleanHP(hp1);
    const p2 = cleanHP(hp2);
    if (!p1 || !p2 || p1.length < 6 || p2.length < 6) return false;
    return p1 === p2 || p1.endsWith(p2) || p2.endsWith(p1);
  };

  const syncFromCustomerUpdate = (targetCustomer: Customer, updates: Partial<Customer>) => {
    // 1. Sync to Leads
    setLeads((prev) => {
      let hasChanges = false;
      const nextLeads = prev.map((lead) => {
        const matchesId = lead.convertedCustomerId && lead.convertedCustomerId === targetCustomer.id;
        const matchesPhone = isPhoneMatch(lead.nomorHP, targetCustomer.nomorHP) ||
          (updates.nomorHP && isPhoneMatch(lead.nomorHP, updates.nomorHP));

        if (!matchesId && !matchesPhone) return lead;

        const leadUpdates: Partial<Lead> = {};

        if (updates.namaPelanggan !== undefined && updates.namaPelanggan !== lead.namaCalonPelanggan) {
          leadUpdates.namaCalonPelanggan = updates.namaPelanggan;
        }
        if (updates.nomorHP !== undefined && updates.nomorHP !== lead.nomorHP) {
          leadUpdates.nomorHP = updates.nomorHP;
        }
        if (updates.status !== undefined) {
          if (updates.status === 'Aktif' && lead.statusSurvei !== 'Aktif' && lead.statusSurvei !== 'Closing') {
            leadUpdates.statusSurvei = 'Aktif';
          } else if (updates.status === 'Refund' && lead.statusSurvei !== 'Refund') {
            leadUpdates.statusSurvei = 'Refund';
          } else if (updates.status === 'Dismantle' && lead.statusSurvei !== 'Batal') {
            leadUpdates.statusSurvei = 'Batal';
          }
        }

        if (Object.keys(leadUpdates).length > 0) {
          hasChanges = true;
          const updatedLead = { ...lead, ...leadUpdates };
          syncLeadToSupabase(updatedLead);
          return updatedLead;
        }
        return lead;
      });
      return hasChanges ? nextLeads : prev;
    });

    // 2. Sync to FollowUpSchedules
    setFollowUps((prev) => {
      let hasChanges = false;
      const nextFu = prev.map((fu) => {
        const matchesId = fu.referenceId && fu.referenceId === targetCustomer.id;
        const matchesInternet = fu.nomorInternet && targetCustomer.nomorInternet && fu.nomorInternet === targetCustomer.nomorInternet;
        const matchesPhone = isPhoneMatch(fu.nomorHP, targetCustomer.nomorHP) ||
          (updates.nomorHP && isPhoneMatch(fu.nomorHP, updates.nomorHP));

        if (!matchesId && !matchesInternet && !matchesPhone) return fu;

        const fuUpdates: Partial<FollowUpSchedule> = {};

        if (updates.namaPelanggan !== undefined && updates.namaPelanggan !== fu.namaCustomer) {
          fuUpdates.namaCustomer = updates.namaPelanggan;
        }
        if (updates.nomorHP !== undefined && updates.nomorHP !== fu.nomorHP) {
          fuUpdates.nomorHP = updates.nomorHP;
        }
        if (updates.nomorInternet !== undefined && updates.nomorInternet !== fu.nomorInternet) {
          fuUpdates.nomorInternet = updates.nomorInternet;
        }
        if (updates.status !== undefined) {
          if (updates.status === 'Aktif' && fu.status !== 'Closing' && fu.status !== 'Selesai' && fu.status !== 'Aktif') {
            fuUpdates.status = 'Aktif';
          } else if (updates.status === 'Refund' && fu.status !== 'Refund') {
            fuUpdates.status = 'Refund';
          } else if (updates.status === 'Dismantle' && fu.status !== 'Batal') {
            fuUpdates.status = 'Batal';
          }
        }

        if (Object.keys(fuUpdates).length > 0) {
          hasChanges = true;
          const updatedFu = { ...fu, ...fuUpdates };
          syncFuToSupabase(updatedFu);
          return updatedFu;
        }
        return fu;
      });
      return hasChanges ? nextFu : prev;
    });
  };

  const syncFromLeadUpdate = (targetLead: Lead, updates: Partial<Lead>) => {
    // 1. Sync to Customers
    setCustomers((prev) => {
      let hasChanges = false;
      const nextCustomers = prev.map((cust) => {
        const matchesId = targetLead.convertedCustomerId && cust.id === targetLead.convertedCustomerId;
        const matchesPhone = isPhoneMatch(cust.nomorHP, targetLead.nomorHP) ||
          (updates.nomorHP && isPhoneMatch(cust.nomorHP, updates.nomorHP));

        if (!matchesId && !matchesPhone) return cust;

        const custUpdates: Partial<Customer> = {};

        if (updates.namaCalonPelanggan !== undefined && updates.namaCalonPelanggan !== cust.namaPelanggan) {
          custUpdates.namaPelanggan = updates.namaCalonPelanggan;
        }
        if (updates.nomorHP !== undefined && updates.nomorHP !== cust.nomorHP) {
          custUpdates.nomorHP = updates.nomorHP;
        }
        if (updates.statusSurvei !== undefined) {
          if ((updates.statusSurvei === 'Aktif' || updates.statusSurvei === 'Closing') && cust.status !== 'Aktif') {
            custUpdates.status = 'Aktif';
          } else if (updates.statusSurvei === 'Refund' && cust.status !== 'Refund') {
            custUpdates.status = 'Refund';
          } else if (updates.statusSurvei === 'Batal' && cust.status !== 'Dismantle') {
            custUpdates.status = 'Dismantle';
          }
        }

        if (Object.keys(custUpdates).length > 0) {
          hasChanges = true;
          const updatedCust = { ...cust, ...custUpdates };
          syncToSupabase(updatedCust);
          return updatedCust;
        }
        return cust;
      });
      return hasChanges ? nextCustomers : prev;
    });

    // 2. Sync to FollowUpSchedules
    setFollowUps((prev) => {
      let hasChanges = false;
      const nextFu = prev.map((fu) => {
        const matchesRef = fu.referenceId && (fu.referenceId === targetLead.id || fu.referenceId === targetLead.convertedCustomerId);
        const matchesPhone = isPhoneMatch(fu.nomorHP, targetLead.nomorHP) ||
          (updates.nomorHP && isPhoneMatch(fu.nomorHP, updates.nomorHP));

        if (!matchesRef && !matchesPhone) return fu;

        const fuUpdates: Partial<FollowUpSchedule> = {};

        if (updates.namaCalonPelanggan !== undefined && updates.namaCalonPelanggan !== fu.namaCustomer) {
          fuUpdates.namaCustomer = updates.namaCalonPelanggan;
        }
        if (updates.nomorHP !== undefined && updates.nomorHP !== fu.nomorHP) {
          fuUpdates.nomorHP = updates.nomorHP;
        }
        if (updates.statusSurvei !== undefined) {
          if ((updates.statusSurvei === 'Aktif' || updates.statusSurvei === 'Closing') && fu.status !== 'Closing' && fu.status !== 'Selesai' && fu.status !== 'Aktif') {
            fuUpdates.status = 'Aktif';
          } else if (updates.statusSurvei === 'Batal' && fu.status !== 'Batal') {
            fuUpdates.status = 'Batal';
          }
        }

        if (Object.keys(fuUpdates).length > 0) {
          hasChanges = true;
          const updatedFu = { ...fu, ...fuUpdates };
          syncFuToSupabase(updatedFu);
          return updatedFu;
        }
        return fu;
      });
      return hasChanges ? nextFu : prev;
    });
  };

  const syncFromFuUpdate = (targetFu: FollowUpSchedule, updates: Partial<FollowUpSchedule>) => {
    // 1. Sync to Customers
    setCustomers((prev) => {
      let hasChanges = false;
      const nextCustomers = prev.map((cust) => {
        const matchesRef = targetFu.referenceId && cust.id === targetFu.referenceId;
        const matchesInternet = targetFu.nomorInternet && cust.nomorInternet && cust.nomorInternet === targetFu.nomorInternet;
        const matchesPhone = isPhoneMatch(cust.nomorHP, targetFu.nomorHP) ||
          (updates.nomorHP && isPhoneMatch(cust.nomorHP, updates.nomorHP));

        if (!matchesRef && !matchesInternet && !matchesPhone) return cust;

        const custUpdates: Partial<Customer> = {};

        if (updates.namaCustomer !== undefined && updates.namaCustomer !== cust.namaPelanggan) {
          custUpdates.namaPelanggan = updates.namaCustomer;
        }
        if (updates.nomorHP !== undefined && updates.nomorHP !== cust.nomorHP) {
          custUpdates.nomorHP = updates.nomorHP;
        }
        if (updates.nomorInternet !== undefined && updates.nomorInternet !== cust.nomorInternet) {
          custUpdates.nomorInternet = updates.nomorInternet;
        }
        if (updates.status !== undefined) {
          if ((updates.status === 'Closing' || updates.status === 'Aktif') && cust.status !== 'Aktif') {
            custUpdates.status = 'Aktif';
          } else if (updates.status === 'Refund' && cust.status !== 'Refund') {
            custUpdates.status = 'Refund';
          } else if (updates.status === 'Batal' && cust.status !== 'Dismantle') {
            custUpdates.status = 'Dismantle';
          }
        }

        if (Object.keys(custUpdates).length > 0) {
          hasChanges = true;
          const updatedCust = { ...cust, ...custUpdates };
          syncToSupabase(updatedCust);
          return updatedCust;
        }
        return cust;
      });
      return hasChanges ? nextCustomers : prev;
    });

    // 2. Sync to Leads
    setLeads((prev) => {
      let hasChanges = false;
      const nextLeads = prev.map((lead) => {
        const matchesRef = targetFu.referenceId && (lead.id === targetFu.referenceId || lead.convertedCustomerId === targetFu.referenceId);
        const matchesPhone = isPhoneMatch(lead.nomorHP, targetFu.nomorHP) ||
          (updates.nomorHP && isPhoneMatch(lead.nomorHP, updates.nomorHP));

        if (!matchesRef && !matchesPhone) return lead;

        const leadUpdates: Partial<Lead> = {};

        if (updates.namaCustomer !== undefined && updates.namaCustomer !== lead.namaCalonPelanggan) {
          leadUpdates.namaCalonPelanggan = updates.namaCustomer;
        }
        if (updates.nomorHP !== undefined && updates.nomorHP !== lead.nomorHP) {
          leadUpdates.nomorHP = updates.nomorHP;
        }
        if (updates.status !== undefined) {
          if ((updates.status === 'Closing' || updates.status === 'Aktif') && lead.statusSurvei !== 'Aktif' && lead.statusSurvei !== 'Closing') {
            leadUpdates.statusSurvei = 'Aktif';
          } else if (updates.status === 'Batal' && lead.statusSurvei !== 'Batal') {
            leadUpdates.statusSurvei = 'Batal';
          }
        }

        if (Object.keys(leadUpdates).length > 0) {
          hasChanges = true;
          const updatedLead = { ...lead, ...leadUpdates };
          syncLeadToSupabase(updatedLead);
          return updatedLead;
        }
        return lead;
      });
      return hasChanges ? nextLeads : prev;
    });
  };

  // Handler: Add / Edit Customer
  const handleFormSubmit = (
    data: Omit<Customer, 'id' | 'createdAt' | 'packageName' | 'packagePrice'>
  ) => {
    const pkg = getPackageById(data.packageId);
    const packageName = pkg ? pkg.name : 'Stream 100 Mbps';
    const packagePrice = pkg ? pkg.price : 242000;

    if (editingCustomer) {
      const updatedCustomer: Customer = {
        ...editingCustomer,
        ...data,
        packageName,
        packagePrice,
      };
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === editingCustomer.id ? updatedCustomer : c
        )
      );
      syncToSupabase(updatedCustomer);
      syncFromCustomerUpdate(updatedCustomer, data);
    } else {
      const newCustomer: Customer = {
        ...data,
        id: `CUST-${Date.now().toString().slice(-4)}`,
        packageName,
        packagePrice,
        createdAt: new Date().toISOString(),
      };
      setCustomers((prev) => [newCustomer, ...prev]);
      syncToSupabase(newCustomer);
    }

    setEditingCustomer(null);
  };

  // Handler: Quick Add Batch Customer
  const handleQuickAddBatch = (
    batch: Omit<Customer, 'id' | 'createdAt' | 'packageName' | 'packagePrice'>[]
  ) => {
    const newCustomersList: Customer[] = batch.map((data, idx) => {
      const pkg = getPackageById(data.packageId);
      const packageName = pkg ? pkg.name : 'Stream 100 Mbps';
      const packagePrice = pkg ? pkg.price : 242000;

      return {
        ...data,
        id: `CUST-Q${Date.now().toString().slice(-4)}${idx + 1}`,
        packageName,
        packagePrice,
        createdAt: new Date().toISOString(),
      };
    });

    setCustomers((prev) => [...newCustomersList, ...prev]);
    newCustomersList.forEach((c) => syncToSupabase(c));
  };

  // Handler: Delete Customer
  const confirmDeleteCustomer = () => {
    if (deletingCustomer) {
      const target = customers.find((c) => c.id === deletingCustomer);
      setCustomers((prev) => prev.filter((c) => c.id !== deletingCustomer));
      if (target) {
        syncToSupabase(target, true);
      }
      setDeletingCustomer(null);
    }
  };

  // ----------------------------------------------------
  // LEADS HANDLERS
  // ----------------------------------------------------
  const handleAddLead = (leadData: Omit<Lead, 'id' | 'createdAt'>) => {
    const newLead: Lead = {
      ...leadData,
      id: `lead-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
    };
    setLeads((prev) => [newLead, ...prev]);
    syncLeadToSupabase(newLead);
  };

  const handleBulkAddLeads = (newLeadsData: Omit<Lead, 'id' | 'createdAt'>[]) => {
    const baseTime = Date.now();
    const total = newLeadsData.length;
    const createdLeads: Lead[] = newLeadsData.map((leadData, idx) => ({
      ...leadData,
      id: `lead-${baseTime}-${idx}`,
      createdAt: new Date(baseTime + (total - idx) * 10).toISOString(),
    }));
    setLeads((prev) => [...createdLeads, ...prev]);
    createdLeads.forEach((lead) => syncLeadToSupabase(lead));
  };

  const handleUpdateLead = (id: string, updates: Partial<Lead>) => {
    let updatedLeadRecord: Lead | null = null;
    setLeads((prev) => {
      const updatedList = prev.map((l) => {
        if (l.id === id) {
          const updated = { ...l, ...updates };
          updatedLeadRecord = updated;
          syncLeadToSupabase(updated);
          return updated;
        }
        return l;
      });
      return updatedList;
    });

    if (updatedLeadRecord) {
      syncFromLeadUpdate(updatedLeadRecord, updates);
    }
  };

  const handleDeleteLead = (id: string) => {
    const target = leads.find((l) => l.id === id);
    setLeads((prev) => prev.filter((l) => l.id !== id));
    if (target) {
      syncLeadToSupabase(target, true);
    }
  };

  const handleBulkDeleteLeads = (ids: string[]) => {
    const targets = leads.filter((l) => ids.includes(l.id));
    setLeads((prev) => prev.filter((l) => !ids.includes(l.id)));
    targets.forEach((target) => syncLeadToSupabase(target, true));
  };

  const handleConvertToClosing = (
    lead: Lead,
    convertDetails: {
      packageId: string;
      packageName: string;
      packagePrice: number;
      periode: any;
      tanggalPasang: string;
      nomorInternet: string;
      catatan?: string;
    }
  ) => {
    // 1. Create new customer record for Revenue
    const newCust: Customer = {
      id: `CUST-${Date.now().toString().slice(-4)}`,
      namaPelanggan: lead.namaCalonPelanggan,
      nomorInternet: convertDetails.nomorInternet,
      nomorHP: lead.nomorHP,
      area: lead.area,
      sales: lead.assignedSales,
      packageId: convertDetails.packageId,
      packageName: convertDetails.packageName,
      packagePrice: convertDetails.packagePrice,
      periode: convertDetails.periode,
      tanggalPasang: convertDetails.tanggalPasang,
      status: 'Aktif',
      catatan: convertDetails.catatan || `Closing dari Lead (${lead.sumberLead})`,
      createdAt: new Date().toISOString(),
    };

    setCustomers((prev) => [newCust, ...prev]);
    syncToSupabase(newCust);

    // 2. Mark lead status as Closing
    const updatedLead: Lead = {
      ...lead,
      statusSurvei: 'Closing',
      convertedCustomerId: newCust.id,
    };
    setLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? updatedLead : l))
    );
    syncLeadToSupabase(updatedLead);

    // 3. Auto-add Follow Up schedule for H+3 installation check
    const pasangDate = new Date(convertDetails.tanggalPasang);
    pasangDate.setDate(pasangDate.getDate() + 3);
    const fuDateStr = pasangDate.toISOString().split('T')[0];

    const newFu: FollowUpSchedule = {
      id: `fu-${Date.now().toString().slice(-5)}`,
      namaCustomer: lead.namaCalonPelanggan || 'Customer',
      nomorHP: lead.nomorHP,
      tipeFollowUp: 'Diskusi',
      tanggalFollowUp: fuDateStr,
      waktuFollowUp: '10:00',
      status: 'Menunggu',
      customerType: 'Pelanggan Aktif',
      referenceId: newCust.id,
      catatanHasil: 'Cek kualitas koneksi & kepuasan H+3 pasang.',
      createdAt: new Date().toISOString(),
    };

    setFollowUps((prev) => [newFu, ...prev]);
    syncFuToSupabase(newFu);

    // 4. Switch to Revenue Table view
    setActiveTab('revenue_table');
  };

  // ----------------------------------------------------
  // FOLLOW UP HANDLERS
  // ----------------------------------------------------
  const handleAddFollowUp = (scheduleData: Omit<FollowUpSchedule, 'id' | 'createdAt'>) => {
    const newFu: FollowUpSchedule = {
      status: 'Menunggu',
      packageName: '-',
      packagePrice: 0,
      packageId: 'none',
      ...scheduleData,
      id: `fu-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
    };
    setFollowUps((prev) => [newFu, ...prev]);
    syncFuToSupabase(newFu);
  };

  const handleUpdateFollowUp = (id: string, updates: Partial<FollowUpSchedule>) => {
    let updatedFuRecord: FollowUpSchedule | null = null;
    setFollowUps((prev) => {
      const updatedList = prev.map((s) => {
        if (s.id === id) {
          const updated = { ...s, ...updates };
          if (updates.status === 'Selesai' && s.status !== 'Selesai') {
            if (updates.jumlahFollowUp === undefined) {
              updated.jumlahFollowUp = (s.jumlahFollowUp || 1) + 1;
            }
          }
          updatedFuRecord = updated;
          syncFuToSupabase(updated);
          return updated;
        }
        return s;
      });
      return updatedList;
    });

    if (updatedFuRecord) {
      syncFromFuUpdate(updatedFuRecord, updates);
    }
  };

  const handleDeleteFollowUp = (id: string) => {
    const target = followUps.find((s) => s.id === id);
    setFollowUps((prev) => prev.filter((s) => s.id !== id));
    if (target) {
      syncFuToSupabase(target, true);
    }
  };

  const handleBulkDeleteFollowUps = (ids: string[]) => {
    const targets = followUps.filter((s) => ids.includes(s.id));
    setFollowUps((prev) => prev.filter((s) => !ids.includes(s.id)));
    targets.forEach((target) => syncFuToSupabase(target, true));
  };

  const handleFollowUpConvertToClosing = (s: FollowUpSchedule) => {
    // If customer already created for this referenceId, prevent double insert
    if (s.referenceId && customers.some(c => c.id === s.referenceId)) {
      return;
    }

    const pkg = MASTER_PACKAGES.find((p) => p.id === s.packageId) || MASTER_PACKAGES[0];
    const packageId = s.packageId || pkg.id;
    const packageName = s.packageName || pkg.name;
    const packagePrice = s.packagePrice || pkg.price;
    const periode = s.periode || 'Bulanan';
    const nomorInternet = s.nomorInternet || `88${Math.floor(10000000 + Math.random() * 90000000)}`;

    const newCust: Customer = {
      id: `CUST-${Date.now().toString().slice(-4)}`,
      namaPelanggan: s.namaCustomer || 'Customer',
      nomorInternet,
      nomorHP: s.nomorHP,
      area: 'General Area',
      sales: s.assignedCS || 'CS Sales',
      packageId,
      packageName,
      packagePrice,
      periode,
      tanggalPasang: s.tanggalFollowUp || new Date().toISOString().split('T')[0],
      status: 'Aktif',
      catatan: `Closing Otomatis dari Menu Follow Up (${s.tipeFollowUp})`,
      createdAt: new Date().toISOString(),
    };

    setCustomers((prev) => [newCust, ...prev]);
    syncToSupabase(newCust);

    // Update Follow Up status & reference
    const updatedFu: FollowUpSchedule = {
      ...s,
      status: 'Closing',
      referenceId: newCust.id,
      nomorInternet,
    };
    setFollowUps((prev) =>
      prev.map((item) => (item.id === s.id ? updatedFu : item))
    );
    syncFuToSupabase(updatedFu);

    // If linked to a lead, update lead status too
    if (s.referenceId) {
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id === s.referenceId) {
            const updatedLead = { ...l, statusSurvei: 'Closing' as const, convertedCustomerId: newCust.id };
            syncLeadToSupabase(updatedLead);
            return updatedLead;
          }
          return l;
        })
      );
    }
  };

  if (isLandingPage) {
    return (
      <>
        <LandingPage
          onEnterApp={() => setIsLandingPage(false)}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onAuthSuccess={() => {
            setIsPasswordRecovery(false);
            sessionStorage.removeItem('isp_crm_password_recovery');
            setActiveTab('revenue_analytics');
            setIsLandingPage(false);
          }}
          user={user}
          darkMode={darkMode}
          theme={theme}
          onSelectTheme={setTheme}
          onToggleDarkMode={handleToggleTheme}
          uiStyle={uiStyle}
        />
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={() => {
            setIsPasswordRecovery(false);
            sessionStorage.removeItem('isp_crm_password_recovery');
            setIsLandingPage(false);
          }}
        />
        <SupabaseSqlModal
          isOpen={isSqlModalOpen}
          onClose={() => setIsSqlModalOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#020617] text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-blue-500 selection:text-white flex flex-row transition-colors duration-200">
      {/* Sidebar Menu */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={isSidebarOpen}
        onToggleOpen={() => setIsSidebarOpen(!isSidebarOpen)}
        stats={stats}
        leadsCount={leads.length}
        chatUnreadCount={chatUnreadCount}
        chatOnlineCount={chatOnlinePeersCount}
        onOpenLanding={() => setIsLandingPage(true)}
        showLeadsMenu={!!user && showLeadsMenu}
        showFollowUpMenu={!!user && showFollowUpMenu}
        user={user}
        onLogout={handleLogout}
        isCheckedIn={!!activeAttendance}
      />

      {/* Main Content Body */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navbar Header */}
        <Navbar
          darkMode={darkMode}
          theme={theme}
          onSelectTheme={setTheme}
          onToggleDarkMode={handleToggleTheme}
          selectedMonth={selectedMonth}
          onChangeMonth={setSelectedMonth}
          selectedYear={selectedYear}
          onChangeYear={setSelectedYear}
          searchQuery={searchQuery}
          onChangeSearch={setSearchQuery}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          user={user}
          onUpdateUser={(updatedUser) => setUser(updatedUser)}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onOpenSqlModal={() => setIsSqlModalOpen(true)}
          onOpenLanding={() => setIsLandingPage(true)}
        />

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <main className="flex-1 overflow-y-auto flex flex-col">
            <div className="p-3 sm:p-5 space-y-4 max-w-[1600px] w-full mx-auto">
              {/* TAB 1: REVENUE SUB-VIEWS */}
              {(activeTab === 'revenue' || activeTab === 'revenue_analytics' || activeTab === 'revenue_table') && (
                <div className="space-y-4">
                  {/* VIEW 1: Statistik Ringkasan */}
                  {(activeTab === 'revenue' || activeTab === 'revenue_analytics') && (
                    <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-500">
                      <DashboardWelcomeCard
                        userName={currentUserDisplayName}
                        activeAttendance={activeAttendance}
                        activeTierLevel={getCurrentTier(dashboardStats.totalClosing, dashboardStats.totalMonthlyNetRevenue).level}
                        stats={dashboardStats}
                        paidCallsSaData={paidCallsSaData}
                        onRefreshSaFromSheet={handleRefreshPaidCallsSa}
                        isRefreshingSa={isSyncingPaidCallsSa}
                        onOpenAbsensi={() => setActiveTab('absensi')}
                        onBroadcastNeedData={handleBroadcastNeedData}
                        isSendingNeedData={isSendingNeedData}
                        needDataSentSuccess={needDataSentSuccess}
                      />

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
                        <div className="lg:col-span-1">
                          <LeaderboardCard
                            sheetAgents={paidCallsAllAgents}
                            highlightAgentName={DEFAULT_PAID_CALLS_AGENT}
                            onRefresh={handleRefreshPaidCallsSa}
                            isRefreshing={isSyncingPaidCallsSa}
                          />
                        </div>
                        <div className="lg:col-span-1">
                          <RevenueChart customers={calculateAllCustomerMetrics(customers).customersWithCalculations} />
                        </div>
                        <div className="lg:col-span-1 flex flex-col gap-3">
                          <StatsCard stats={dashboardStats} targetSa={paidCallsSaData?.targetSa || monthlyTargetSa} />
                          <TargetSaCard
                            currentActiveSa={dashboardStats.totalClosing}
                            targetSa={paidCallsSaData?.targetSa || monthlyTargetSa}
                            onOpenSettings={() => setActiveTab('settings')}
                          />
                        </div>
                      </div>

                      {/* Widget Reminder Follow Up CS Harian & Quick Leads (Hanya tampil jika menu Follow Up CS aktif) */}
                      {!!user && showFollowUpMenu && (
                        <FollowUpReminderWidget
                          schedules={followUps}
                          leads={leads}
                          onNavigateTab={setActiveTab}
                          onUpdateScheduleStatus={(id, status) => handleUpdateFollowUp(id, { status })}
                        />
                      )}
                    </div>
                  )}

                  {/* VIEW 2: Revenue Ledger Table */}
                  {activeTab === 'revenue_table' && (
                    <div className="animate-in slide-in-from-bottom-4 duration-500">
                      <RevenueTable
                        data={calculateAllCustomerMetrics(customers).customersWithCalculations}
                        onView={(cust) => setViewingCustomer(cust)}
                        onEdit={(cust) => {
                          setEditingCustomer(cust);
                          setIsFormOpen(true);
                        }}
                        onDelete={(id) => setDeletingCustomer(id)}
                        onAddClick={() => {
                          setEditingCustomer(null);
                          const mNum = selectedMonth !== 'ALL' ? Number(selectedMonth) : new Date().getMonth();
                          const yNum = selectedYear !== 'ALL' ? selectedYear : new Date().getFullYear().toString();
                          const mStr = String(mNum + 1).padStart(2, '0');
                          setDefaultTanggalPasang(`${yNum}-${mStr}-01`);
                          setIsFormOpen(true);
                        }}
                        onAddClickWithDate={(dateIso) => {
                          setEditingCustomer(null);
                          setDefaultTanggalPasang(dateIso);
                          setIsFormOpen(true);
                        }}
                        onQuickAddClick={() => setIsQuickAddOpen(true)}
                        selectedMonthExternal={selectedMonth}
                        selectedYearExternal={selectedYear}
                        isLoggedIn={!!user}
                        onOpenAuth={() => setIsAuthModalOpen(true)}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* TAB 1b: ABSENSI KERJA VIEW */}
              {activeTab === 'absensi' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 flex-1">
                  <AbsensiView
                    userName={currentUserDisplayName}
                    records={attendanceLogs}
                    onCheckIn={handleCheckIn}
                    onCheckOut={handleCheckOut}
                    onDeleteRecord={handleDeleteAttendance}
                  />
                </div>
              )}

              {/* TAB 2: LEADS MANAGEMENT VIEW */}
              {activeTab === 'leads' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 flex-1">
                  <LeadsView
                    leads={leads}
                    schedules={followUps}
                    currentUserName={user?.user_metadata?.full_name || user?.email?.split('@')[0] || localStorage.getItem('isp_crm_user_name') || localStorage.getItem('isp_crm_guest_name') || 'The Achievers'}
                    onAddLead={handleAddLead}
                    onBulkAddLeads={handleBulkAddLeads}
                    onUpdateLead={handleUpdateLead}
                    onDeleteLead={handleDeleteLead}
                    onBulkDeleteLeads={handleBulkDeleteLeads}
                    onConvertToClosing={handleConvertToClosing}
                    onScheduleFollowUp={handleAddFollowUp}
                  />
                </div>
              )}

              {/* TAB 2b: FAT (Oxylite & Stream) VIEW */}
              {activeTab === 'fat' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 flex-1">
                  <FATView />
                </div>
              )}

              {/* TAB 3: FOLLOW UP CS REMINDER VIEW */}
              {activeTab === 'follow_up' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 flex-1">
                  <FollowUpView
                    schedules={followUps}
                    onAddSchedule={handleAddFollowUp}
                    onUpdateSchedule={handleUpdateFollowUp}
                    onDeleteSchedule={handleDeleteFollowUp}
                    onBulkDeleteSchedules={handleBulkDeleteFollowUps}
                    onConvertToClosing={handleFollowUpConvertToClosing}
                  />
                </div>
              )}

              {/* TAB 4: MONTHLY REVENUE & SA REPORT */}
              {activeTab === 'reports' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 flex-1">
                  <MonthlyReportView
                    customers={customers}
                    isLoggedIn={!!user}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                    selectedMonthExternal={selectedMonth}
                    selectedYearExternal={selectedYear}
                    onSelectMonthYear={(monthIndex, year) => {
                      setSelectedMonth(monthIndex);
                      setSelectedYear(year);
                      setActiveTab('revenue_table');
                    }}
                  />
                </div>
              )}

              {/* TAB 4b: TEAM CHAT & PING! */}
              {activeTab === 'chat' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 flex-1">
                  <ChatView
                    currentUser={
                      user
                        ? {
                            id: user.id,
                            fullName: currentUserDisplayName,
                            email: user.email,
                          }
                        : null
                    }
                    users={chatUsers}
                    messages={chatMessages}
                    onlineUserIds={onlineUserIds}
                    selectedPeerId={selectedChatPeerId}
                    onSelectPeer={setSelectedChatPeerId}
                    onSendMessage={handleSendChatMessage}
                    onEditMessage={handleEditChatMessage}
                    onRecallMessage={handleRecallChatMessage}
                    onMarkConversationRead={handleMarkChatConversationRead}
                    onRefreshUsers={() => user?.id && fetchChatData(user.id)}
                    needsSqlSetup={chatNeedsSqlSetup}
                    onOpenSqlModal={() => setIsSqlModalOpen(true)}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                  />
                </div>
              )}

              {/* TAB 3: SYSTEM SETTINGS VIEW */}
              {activeTab === 'settings' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 flex-1">
                  <SettingsView
                    user={user}
                    currentName={user?.user_metadata?.full_name || localStorage.getItem('isp_crm_user_name') || localStorage.getItem('isp_crm_guest_name') || 'User'}
                    monthlyTargetSa={monthlyTargetSa}
                    uiStyle={uiStyle}
                    theme={theme}
                    onChangeTheme={setTheme}
                    showLeadsMenu={showLeadsMenu}
                    showFollowUpMenu={showFollowUpMenu}
                    onSaveSettings={handleSaveSettings}
                    onOpenSqlModal={() => setIsSqlModalOpen(true)}
                    isPasswordRecovery={isPasswordRecovery}
                    onPasswordRecoveryComplete={() => {
                      sessionStorage.setItem(
                        'isp_crm_recovery_completed_ts',
                        activeRecoveryTsRef.current || 'recovery'
                      );
                      setIsPasswordRecovery(false);
                      sessionStorage.removeItem('isp_crm_password_recovery');
                    }}
                  />
                </div>
              )}
            </div>
          </main>
        )}
      </div>

      {/* REVENUE MODALS */}
      <CustomerFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingCustomer(null);
          setDefaultTanggalPasang('');
        }}
        onSubmit={handleFormSubmit}
        initialData={editingCustomer}
        defaultTanggalPasang={defaultTanggalPasang}
      />

      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        onSubmitBatch={handleQuickAddBatch}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
      />

      <CustomerDetailModal
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
      />

      {/* AUTH & SUPABASE SQL MODALS */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setIsPasswordRecovery(false);
          sessionStorage.removeItem('isp_crm_password_recovery');
        }}
      />

      <SupabaseSqlModal
        isOpen={isSqlModalOpen}
        onClose={() => setIsSqlModalOpen(false)}
      />

      {/* Incoming "Butuh Data" Team Notification Banner */}
      {incomingNeedDataAlert && (
        <div
          className={`fixed ${
            incomingPingAlert ? 'top-48' : 'top-20'
          } right-4 z-50 max-w-sm w-full bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl p-4 shadow-2xl border border-amber-300/70 animate-in slide-in-from-top-3 duration-200`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-white/20 shrink-0 animate-pulse">
                <Megaphone className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-xs font-extrabold tracking-wider uppercase">
                  Butuh Data &bull; {incomingNeedDataAlert.senderName}
                </div>
                <p className="text-[11px] text-amber-50 mt-1 leading-relaxed">
                  {incomingNeedDataAlert.message}
                </p>
                <div className="flex items-center gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChatPeerId(incomingNeedDataAlert.senderId);
                      setActiveTab('chat');
                      setIncomingNeedDataAlert(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white text-orange-700 font-bold text-[11px] hover:bg-amber-50 transition-colors cursor-pointer"
                  >
                    Bantu Kirim Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncomingNeedDataAlert(null)}
                    className="px-2.5 py-1.5 rounded-lg bg-orange-800/60 hover:bg-orange-900/80 text-white font-semibold text-[11px] transition-colors cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIncomingNeedDataAlert(null)}
              className="p-1 rounded-lg hover:bg-white/20 text-white/85 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Sender Confirmation Toast for "Butuh Data" Broadcast */}
      {needDataToast && (
        <div className="fixed bottom-5 right-4 z-50 max-w-sm w-full bg-emerald-600 text-white rounded-2xl px-4 py-3 shadow-2xl border border-emerald-400/70 flex items-center justify-between gap-3 animate-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-100 shrink-0" />
            <p className="text-xs font-semibold leading-snug">{needDataToast}</p>
          </div>
          <button
            type="button"
            onClick={() => setNeedDataToast(null)}
            className="p-1 rounded-lg hover:bg-white/20 text-white/85 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Incoming BBM-style PING! Banner */}
      {incomingPingAlert && (
        <div className="fixed top-20 right-4 z-50 max-w-xs w-full bg-rose-600 text-white rounded-2xl p-3.5 shadow-2xl border border-rose-400/70 animate-in slide-in-from-top-3 duration-200">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <div className="p-2 rounded-xl bg-white/20 shrink-0 animate-bounce">
                <BellRing className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-xs font-extrabold tracking-wider uppercase">
                  PING!!! dari {incomingPingAlert.senderName}
                </div>
                <p className="text-[11px] text-rose-100 mt-0.5">
                  Rekan Anda memanggil cepat di Chat Tim.
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChatPeerId(incomingPingAlert.senderId);
                      setActiveTab('chat');
                      setIncomingPingAlert(null);
                    }}
                    className="px-3 py-1 rounded-lg bg-white text-rose-700 font-bold text-[11px] hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    Balas Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncomingPingAlert(null)}
                    className="px-2.5 py-1 rounded-lg bg-rose-700/80 hover:bg-rose-800 text-white font-semibold text-[11px] transition-colors cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIncomingPingAlert(null)}
              className="p-1 rounded-lg hover:bg-white/20 text-white/80 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Delete Customer Confirmation */}
      {deletingCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 max-w-sm w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/50 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Konfirmasi Hapus Pelanggan
                </h4>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  Apakah Anda yakin ingin menghapus data pelanggan ini? Data komisi akan dikalkulasi ulang.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setDeletingCustomer(null)}
                className="px-3.5 py-2 font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={confirmDeleteCustomer}
                className="px-4 py-2 font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
