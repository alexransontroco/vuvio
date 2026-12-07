import { describe, expect, it, vi } from 'vitest';
import { deriveFinancialIndicators, loadFinancialData } from './finance.js';

describe('Financial cache adapter', () => {
  const data = { dashboard: [['Année', '2027', '2028', '2029'], ["Chiffre d'affaires", '12 000 €', '', '18 000 €'], ['Trésorerie de clôture', '900 €']], hypotheses: [['Hypothèse', 'Valeur'], ['Conversion', '3 %']], last_sync: '2026-11-30T12:00:00Z' };

  it('retains source cell, year and sync date without inventing missing values or scenarios', () => {
    const indicators = deriveFinancialIndicators(data);
    expect(indicators['finance.revenue.2027']).toMatchObject({ value: '12 000 €', numericValue: 12000, scenario: null, year: '2027', lastSync: data.last_sync });
    expect(indicators['finance.revenue.2027'].provenance).toContain('Dashboard!B2');
    expect(indicators['finance.revenue.2028']).toBeUndefined();
    expect(indicators['finance.hypotheses.r2c2'].value).toBe('3 %');
  });

  it('exposes access refusal without a false zero', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403 }));
    const state = await loadFinancialData({ getIdToken: async () => 'test-token' });
    expect(state.status).toBe('permission-denied');
    expect(state.indicators).toEqual({});
    vi.unstubAllGlobals();
  });
});
