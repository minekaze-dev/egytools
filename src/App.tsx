import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Customer, CustomerWithCalculations, BillingPeriod, CustomerStatus, AppTheme } from './types/customer';
import { calculateAllCustomerMetrics } from './helpers/commissionCalculator';
import { getCurrentTier } from './helpers/tierCalculator';

import { Navbar } from './components/Navbar';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { StatsCard } from './components/StatsCard';
import { TierCard } from './components/TierCard';
import { RevenueChart } from './components/RevenueChart';
import { TierRulesCard } from './components/TierRulesCard';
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

import { Lead, FollowUpSchedule, LeadSurveyStatus, LeadSource } from './types/crm';
import { INITIAL_LEADS, INITIAL_FOLLOW_UPS } from './data/initialCrmData';

import { getPackageById, MASTER_PACKAGES } from './data/packages';
import { parseTanggalPasang } from './helpers/dateFormatter';
import { AlertTriangle } from 'lucide-react';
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

  // Date prefill for customer form when creating skipped months
  const [defaultTanggalPasang, setDefaultTanggalPasang] = useState<string>('');

  // 1. Theme (light, dark, space) & UI Style state
  const [theme, setTheme] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('isp_crm_theme');
    if (saved === 'space') return 'space';
    if (saved === 'dark') return 'dark';
    if (saved === 'light') return 'light';
    return 'light';
  });

  const darkMode = theme === 'dark' || theme === 'space';

  const handleToggleTheme = () => {
    setTheme((prev) => {
      if (prev === 'light') return 'dark';
      if (prev === 'dark') return 'space';
      return 'light';
    });
  };

  const [uiStyle, setUiStyle] = useState<'klasik' | 'modern'>(() => {
    const saved = localStorage.getItem('isp_crm_ui_style');
    return saved === 'modern' ? 'modern' : 'klasik';
  });

  const [showLeadsMenu, setShowLeadsMenu] = useState<boolean>(() => {
    const saved = localStorage.getItem('isp_crm_show_leads_menu');
    return saved !== null ? saved === 'true' : false;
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
      localStorage.setItem('isp_crm_ui_style', 'modern');
    } else {
      root.classList.remove('ui-modern');
      localStorage.setItem('isp_crm_ui_style', 'klasik');
    }
  }, [uiStyle]);

  // 2. Customers state (Empty by default for Guest)
  const [customers, setCustomers] = useState<Customer[]>([]);

  // 2b. Leads state (Empty by default for Guest)
  const [leads, setLeads] = useState<Lead[]>([]);

  // 2c. Follow Up state (Empty by default for Guest)
  const [followUps, setFollowUps] = useState<FollowUpSchedule[]>([]);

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
            const formattedLeads: Lead[] = leadsData.map((r: any) => ({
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
              createdAt: r.createdAt || new Date().toISOString(),
              convertedCustomerId: r.convertedCustomerId || undefined,
            }));
            setLeads(formattedLeads);
          } else if (leadsError) {
            console.error('Error fetching leads from Supabase:', leadsError);
            try {
              const localLeads = localStorage.getItem('isp_crm_leads');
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

          // Fetch profile settings (target SA & full_name)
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
          } catch (pe) {
            console.error('Error fetching user profile:', pe);
          }

          // Module visibility preferences: Default to false (inactive) after first time login
          const savedUserLeads = localStorage.getItem(`isp_crm_show_leads_menu_${currentUser.id}`);
          const savedUserFollowUp = localStorage.getItem(`isp_crm_show_followup_menu_${currentUser.id}`);

          let userLeadsPref = false;
          let userFollowUpPref = false;

          if (savedUserLeads !== null) {
            userLeadsPref = savedUserLeads === 'true';
          } else if (currentUser.user_metadata?.show_leads_menu !== undefined) {
            userLeadsPref = currentUser.user_metadata.show_leads_menu === true;
          } else {
            // First time login default is false (non aktif)
            userLeadsPref = false;
            localStorage.setItem(`isp_crm_show_leads_menu_${currentUser.id}`, 'false');
          }

          if (savedUserFollowUp !== null) {
            userFollowUpPref = savedUserFollowUp === 'true';
          } else if (currentUser.user_metadata?.show_followup_menu !== undefined) {
            userFollowUpPref = currentUser.user_metadata.show_followup_menu === true;
          } else {
            // First time login default is false (non aktif)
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

  // Logout Handler & Strict Session Invalidation
  const handleLogout = async () => {
    await supabase.auth.signOut();
    loadedUserIdRef.current = null;
    setUser(null);
    setCustomers([]);
    setLeads([]);
    setFollowUps([]);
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
        onOpenLanding={() => setIsLandingPage(true)}
        showLeadsMenu={!!user && showLeadsMenu}
        showFollowUpMenu={!!user && showFollowUpMenu}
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
          onLogout={handleLogout}
        />

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <main className="flex-1 overflow-y-auto flex flex-col">
            <div className="p-2 sm:p-3 space-y-2.5 max-w-[1600px] w-full mx-auto">
              {/* TAB 1: REVENUE SUB-VIEWS */}
              {(activeTab === 'revenue' || activeTab === 'revenue_analytics' || activeTab === 'revenue_table') && (
                <div className="space-y-2.5">
                  {/* VIEW 1: Statistik Ringkasan */}
                  {(activeTab === 'revenue' || activeTab === 'revenue_analytics') && (
                    <div className="space-y-2.5 animate-in slide-in-from-bottom-2 duration-500">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
                        <div className="lg:col-span-2 space-y-2.5">
                          <StatsCard stats={stats} />
                          <TierRulesCard activeTierLevel={getCurrentTier(stats.totalClosing, stats.totalMonthlyNetRevenue).level} />
                        </div>
                        <div className="lg:col-span-1">
                          <TargetSaCard
                            currentActiveSa={stats.totalClosing}
                            targetSa={monthlyTargetSa}
                            onOpenSettings={() => setActiveTab('settings')}
                          />
                        </div>
                      </div>

                      {/* Widget Reminder Follow Up CS Harian & Quick Leads */}
                      {(showFollowUpMenu || showLeadsMenu) && (
                        <FollowUpReminderWidget
                          schedules={followUps}
                          leads={leads}
                          onNavigateTab={setActiveTab}
                          onUpdateScheduleStatus={(id, status) => handleUpdateFollowUp(id, { status })}
                        />
                      )}

                      <RevenueChart customers={calculateAllCustomerMetrics(customers).customersWithCalculations} />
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

              {/* TAB 2: LEADS MANAGEMENT VIEW */}
              {activeTab === 'leads' && (
                <div className="animate-in slide-in-from-bottom-4 duration-500 flex-1">
                  <LeadsView
                    leads={leads}
                    schedules={followUps}
                    currentUserName={user?.user_metadata?.full_name || user?.email?.split('@')[0] || localStorage.getItem('isp_crm_user_name') || localStorage.getItem('isp_crm_guest_name') || 'MoraCockpit'}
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

      {/* Delete Customer Confirmation */}
      {deletingCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-[12px] p-5 max-w-sm w-full shadow-xl space-y-4 text-[12px]">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-[14px] text-slate-900 dark:text-slate-100">
                  Konfirmasi Hapus Pelanggan
                </h4>
                <p className="text-slate-500 dark:text-slate-400">
                  Apakah Anda yakin ingin menghapus data pelanggan ini? Data komisi akan dikalkulasi ulang.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setDeletingCustomer(null)}
                className="px-3 py-1.5 font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg"
              >
                Batal
              </button>
              <button
                onClick={confirmDeleteCustomer}
                className="px-3.5 py-1.5 font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-xs"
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
