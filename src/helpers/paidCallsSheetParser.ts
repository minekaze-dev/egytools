export interface PaidCallsAgentSaData {
  agentName: string;
  saActive: number;
  targetSa: number;
  shortSa: number;
  percentage: string;
  runRate: number;
  hutangSa: number;
  reportDate: string;
  sourceTab: string;
}

export const DEFAULT_PAID_CALLS_AGENT = 'Rifki Maulana';
export const DEFAULT_PAID_CALLS_TAB = 'paid & calls';
export const ATTACHED_PAID_CALLS_CSV_PATH = '/assets/aistudio/The_Achiever_4c9dc785';

const parseCSVLine = (rowText: string): string[] => {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < rowText.length; i++) {
    const c = rowText[i];
    if (c === '"') {
      if (inQuotes && rowText[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  result.push(cur.trim());
  return result;
};

const normalizeName = (name: string): string =>
  name.toLowerCase().replace(/\s+/g, ' ').trim();

const parseSafeInt = (val: string | undefined, fallback = 0): number => {
  if (!val) return fallback;
  const cleaned = val.replace(/[^0-9-]/g, '');
  const n = parseInt(cleaned, 10);
  return Number.isNaN(n) ? fallback : n;
};

/**
 * Parses CSV data from the "paid & calls" tab of "The Achiever" sheet
 * and extracts Total SA Active and performance metrics for the specified agent.
 */
export const parsePaidCallsSheetForAgent = (
  csvText: string,
  targetAgentName: string = DEFAULT_PAID_CALLS_AGENT
): PaidCallsAgentSaData | null => {
  const lines = csvText.split(/\r?\n/);
  const rows = lines.map((line) => parseCSVLine(line));
  const normalizedTarget = normalizeName(targetAgentName);

  // Extract latest report date if present (e.g. "TANGGAL 07 Desember 2026" or "Performance The Achiever per 07 Desember 2026")
  let detectedDate = '';
  for (const cols of rows) {
    for (const cell of cols) {
      const perfMatch = cell.match(/per\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i);
      if (perfMatch && perfMatch[1]) {
        detectedDate = perfMatch[1].trim();
        break;
      }
      const tglMatch = cell.match(/TANGGAL\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i);
      if (tglMatch && tglMatch[1] && !detectedDate) {
        detectedDate = tglMatch[1].trim();
      }
    }
  }

  // 1. Primary source: Performance table ("NAMA", "SA", "TARGET", "SHORT", "%", "RUN RATE", "HUTANG SA")
  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i];
    const col0 = (cols[0] || '').toUpperCase().trim();
    const col1 = (cols[1] || '').toUpperCase().trim();
    const col2 = (cols[2] || '').toUpperCase().trim();

    if (col0 === 'NAMA' && col1 === 'SA' && col2 === 'TARGET') {
      // Search rows immediately below this header until blank row or team summary
      for (let j = i + 1; j < rows.length; j++) {
        const r = rows[j];
        const rowName = (r[0] || '').trim();
        if (!rowName) break;

        if (normalizeName(rowName) === normalizedTarget) {
          const saActive = parseSafeInt(r[1], 0);
          const targetSa = parseSafeInt(r[2], 50);
          const shortSa = parseSafeInt(r[3], Math.max(0, targetSa - saActive));
          const percentage = (r[4] || '').trim() || `${targetSa > 0 ? Math.round((saActive / targetSa) * 100) : 0}%`;
          const runRate = parseSafeInt(r[5], 0);
          const hutangSa = parseSafeInt(r[6], 0);

          return {
            agentName: rowName,
            saActive,
            targetSa,
            shortSa,
            percentage,
            runRate,
            hutangSa,
            reportDate: detectedDate,
            sourceTab: DEFAULT_PAID_CALLS_TAB,
          };
        }
      }
    }
  }

  // 2. Fallback source: Active daily tracking table ("INPUT SA DISINI" & "KOMIT AKHIR BULAN")
  for (let i = rows.length - 1; i >= 0; i--) {
    const cols = rows[i].map((c) => c.toUpperCase().trim());
    const inputSaIdx = cols.findIndex((c) => c.includes('INPUT SA DISINI'));
    const komitAkhirIdx = cols.findIndex((c) => c.includes('KOMIT AKHIR BULAN'));

    if (inputSaIdx >= 0 && komitAkhirIdx >= 0) {
      for (let j = i + 1; j < rows.length; j++) {
        const r = rows[j];
        const rowName = (r[0] || '').trim();
        if (!rowName || rowName.toUpperCase() === 'JUMLAH') {
          if (rowName.toUpperCase() === 'JUMLAH') break;
          continue;
        }
        if (normalizeName(rowName) === normalizedTarget) {
          const saActive = parseSafeInt(r[inputSaIdx], 0);
          const targetSa = parseSafeInt(r[komitAkhirIdx], 50);
          return {
            agentName: rowName,
            saActive,
            targetSa,
            shortSa: Math.max(0, targetSa - saActive),
            percentage: `${targetSa > 0 ? Math.round((saActive / targetSa) * 100) : 0}%`,
            runRate: 0,
            hutangSa: 0,
            reportDate: detectedDate,
            sourceTab: DEFAULT_PAID_CALLS_TAB,
          };
        }
      }
    }
  }

  return null;
};

/**
 * Fetches and parses the latest SA Active data for the target agent.
 * Uses a custom Google Sheet URL (tab "paid & calls") if configured, otherwise loads the attached sheet CSV.
 */
export const fetchPaidCallsAgentSa = async (
  agentName: string = DEFAULT_PAID_CALLS_AGENT,
  customSheetUrl?: string,
  tabName: string = DEFAULT_PAID_CALLS_TAB
): Promise<PaidCallsAgentSaData | null> => {
  // If user configured a Google Sheet URL for "The Achiever", try fetching live from tab "paid & calls"
  if (customSheetUrl && customSheetUrl.trim()) {
    const match = customSheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      try {
        const gvizUrl = `https://docs.google.com/spreadsheets/d/${match[1]}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(
          tabName
        )}`;
        const res = await fetch(gvizUrl, { cache: 'no-store' });
        if (res.ok) {
          const csv = await res.text();
          const parsed = parsePaidCallsSheetForAgent(csv, agentName);
          if (parsed) return parsed;
        }
      } catch {
        // Fallback to attached CSV below
      }
    }
  }

  // Fetch the attached "The Achiever" paid & calls sheet CSV
  const res = await fetch(ATTACHED_PAID_CALLS_CSV_PATH, { cache: 'no-store' });
  if (!res.ok) return null;
  const csvText = await res.text();
  return parsePaidCallsSheetForAgent(csvText, agentName);
};

/**
 * Parses ALL individual agent SA records from the "paid & calls" sheet.
 */
export const parseAllPaidCallsAgents = (csvText: string): PaidCallsAgentSaData[] => {
  const lines = csvText.split(/\r?\n/);
  const rows = lines.map((line) => parseCSVLine(line));
  const results: PaidCallsAgentSaData[] = [];

  let detectedDate = '';
  for (const cols of rows) {
    for (const cell of cols) {
      const perfMatch = cell.match(/per\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i);
      if (perfMatch && perfMatch[1]) {
        detectedDate = perfMatch[1].trim();
        break;
      }
      const tglMatch = cell.match(/TANGGAL\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i);
      if (tglMatch && tglMatch[1] && !detectedDate) {
        detectedDate = tglMatch[1].trim();
      }
    }
  }

  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i];
    const col0 = (cols[0] || '').toUpperCase().trim();
    const col1 = (cols[1] || '').toUpperCase().trim();
    const col2 = (cols[2] || '').toUpperCase().trim();

    if (col0 === 'NAMA' && col1 === 'SA' && col2 === 'TARGET') {
      for (let j = i + 1; j < rows.length; j++) {
        const r = rows[j];
        const rowName = (r[0] || '').trim();
        if (!rowName) break;
        const norm = normalizeName(rowName);
        if (norm === 'the achiever' || norm === 'jumlah' || norm === 'total') break;

        const saActive = parseSafeInt(r[1], 0);
        const targetSa = parseSafeInt(r[2], 50);
        const shortSa = parseSafeInt(r[3], Math.max(0, targetSa - saActive));
        const percentage =
          (r[4] || '').trim() ||
          `${targetSa > 0 ? Math.round((saActive / targetSa) * 100) : 0}%`;
        const runRate = parseSafeInt(r[5], 0);
        const hutangSa = parseSafeInt(r[6], 0);

        results.push({
          agentName: rowName,
          saActive,
          targetSa,
          shortSa,
          percentage,
          runRate,
          hutangSa,
          reportDate: detectedDate,
          sourceTab: DEFAULT_PAID_CALLS_TAB,
        });
      }
      break;
    }
  }

  return results;
};

export const fetchAllPaidCallsAgents = async (
  customSheetUrl?: string,
  tabName: string = DEFAULT_PAID_CALLS_TAB
): Promise<PaidCallsAgentSaData[]> => {
  if (customSheetUrl && customSheetUrl.trim()) {
    const match = customSheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      try {
        const gvizUrl = `https://docs.google.com/spreadsheets/d/${match[1]}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(
          tabName
        )}`;
        const res = await fetch(gvizUrl, { cache: 'no-store' });
        if (res.ok) {
          const csv = await res.text();
          const parsed = parseAllPaidCallsAgents(csv);
          if (parsed.length > 0) return parsed;
        }
      } catch {
        // Fallback below
      }
    }
  }

  const res = await fetch(ATTACHED_PAID_CALLS_CSV_PATH, { cache: 'no-store' });
  if (!res.ok) return [];
  const csvText = await res.text();
  return parseAllPaidCallsAgents(csvText);
};

