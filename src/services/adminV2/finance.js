const sheets = ['dashboard', 'hypotheses', 'forecast', 'costs', 'cashflow'];
const sheetNames = { dashboard: 'Dashboard', hypotheses: 'Hypothèses', forecast: 'Prévisionnel', costs: 'Coûts unitaires', cashflow: 'Trésorerie' };
const financialRows = {
  revenue: "Chiffre d'affaires",
  netResult: 'Résultat net',
  closingCash: 'Trésorerie de clôture',
  fundingNeed: 'Besoin de financement additionnel',
};

function parseNumber(raw) {
  if (raw == null || String(raw).trim() === '') return null;
  const cleaned = String(raw).replace(/\s/g, '').replace(/[^\d,.-]/g, '').replace(',', '.');
  return cleaned && Number.isFinite(Number(cleaned)) ? Number(cleaned) : null;
}

const unitOf = value => String(value).includes('€') ? 'EUR' : String(value).includes('%') ? '%' : null;
const scenarioOf = data => data?.scenario || data?.dashboard?.find(row => /^sc[ée]nario\b/i.test(String(row?.[0] || '')))?.[1] || null;

export function deriveFinancialIndicators(data, { stale = false } = {}) {
  if (!data) return {};
  const indicators = {};
  const lastSync = data.last_sync || null;
  const scenario = scenarioOf(data);
  for (const sheet of sheets) {
    const rows = Array.isArray(data[sheet]) ? data[sheet] : [];
    rows.forEach((row, rowIndex) => {
      if (!Array.isArray(row) || !row[0]) return;
      for (let column = 1; column < row.length; column++) {
        if (row[column] == null || row[column] === '') continue;
        const id = `finance.${sheet}.r${rowIndex + 1}c${column + 1}`;
        indicators[id] = {
          id, label: String(row[0]), value: row[column], numericValue: parseNumber(row[column]),
          scenario, unit: unitOf(row[column]), year: null, validationStatus: 'forecast', status: stale ? 'stale' : 'available',
          provenance: `Google Sheets · ${sheetNames[sheet]}!${String.fromCharCode(65 + column)}${rowIndex + 1} · cache Firestore adminFinancialData/forecast`,
          lastSync,
        };
      }
    });
  }
  const dashboard = Array.isArray(data.dashboard) ? data.dashboard : [];
  for (const [key, label] of Object.entries(financialRows)) {
    const index = dashboard.findIndex(row => row?.[0] === label);
    if (index < 0) continue;
    for (let offset = 1; offset <= 3; offset++) {
      const value = dashboard[index][offset];
      if (value == null || value === '') continue;
      const year = String(2026 + offset);
      const id = `finance.${key}.${year}`;
      indicators[id] = { id, label, value, numericValue: parseNumber(value), scenario, unit: unitOf(value), year, validationStatus: 'forecast', status: stale ? 'stale' : 'available', provenance: `Google Sheets · Dashboard!${String.fromCharCode(65 + offset)}${index + 1} · cache Firestore adminFinancialData/forecast`, lastSync };
    }
  }
  return indicators;
}

export async function loadFinancialData(user) {
  if (!user) return { status: 'permission-denied', indicators: {}, data: null, error: 'Compte Admin authentifié requis.' };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch('/api/admin/financial/data', { headers: { Authorization: `Bearer ${await user.getIdToken()}` }, cache: 'no-store', signal: controller.signal });
    if (!response.ok) return { status: response.status === 401 || response.status === 403 ? 'permission-denied' : 'unavailable', indicators: {}, data: null, error: `API financière : HTTP ${response.status}` };
    const payload = await response.json();
    if (!payload.data) return { status: 'unavailable', indicators: {}, data: null, error: 'Cache financier absent.' };
    return { status: payload.stale ? 'stale' : 'connected', indicators: deriveFinancialIndicators(payload.data, { stale: payload.stale }), data: payload.data, lastSync: payload.data.last_sync || null, scenario: scenarioOf(payload.data), error: null };
  } catch (error) { return { status: 'unavailable', indicators: {}, data: null, error: error.name === 'AbortError' ? 'Délai de lecture du cache financier dépassé.' : error.message }; }
  finally { clearTimeout(timeout); }
}

export async function syncFinancialData(user) {
  if (!user) throw new Error('Compte Admin authentifié requis.');
  const response = await fetch('/api/admin/financial/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${await user.getIdToken()}` },
  });
  const payload = await response.json();
  if (!response.ok || !payload.data) throw new Error(payload.message || payload.error || `Synchronisation impossible (HTTP ${response.status}).`);
  return { status: 'connected', indicators: deriveFinancialIndicators(payload.data), data: payload.data, lastSync: payload.data.last_sync || null, scenario: scenarioOf(payload.data), error: null };
}
