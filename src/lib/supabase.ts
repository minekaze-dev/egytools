import { createClient } from '@supabase/supabase-js';

export const initialUrlHasRecovery =
  typeof window !== 'undefined' &&
  (window.location.hash.includes('type=recovery') ||
    new URLSearchParams(window.location.search).get('type') === 'recovery');

export const getRecoveryMethodTimestamp = (accessToken?: string): string | null => {
  if (!accessToken) return null;
  try {
    const parts = accessToken.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded));
    if (Array.isArray(payload?.amr)) {
      const rec = payload.amr.find((item: any) => item?.method === 'recovery');
      if (rec) {
        return String(rec.timestamp ?? 'recovery');
      }
    }
  } catch {
    // Ignore malformed JWT
  }
  return null;
};

const meta = import.meta as any;
const SUPABASE_URL = meta.env?.VITE_SUPABASE_URL || 'https://xlaanrhjojnijmqfjsir.supabase.co';
const SUPABASE_ANON_KEY = meta.env?.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhsYWFucmhqb2puaWptcWZqc2lyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUxMzk1MTcsImV4cCI6MjEwMDcxNTUxN30.wyi7EbH4k5knPAqiy-RVK1qYKWh89dcO_7PUHARUgvM';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
