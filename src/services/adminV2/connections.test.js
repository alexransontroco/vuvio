import { describe, expect, it } from 'vitest';
import { buildConnectionRows } from './connections.js';
import { listStrategicRecords } from './knowledge.js';
import { deriveFinancialIndicators } from './finance.js';
import { resolvePitchSlide } from './pitchConnections.js';
import factorySource from '../../data/adminV2PitchFactory.json';

describe('Connections map', () => {
  it('links a shared metric to real module consumers and referenced slides', () => {
    const rows = buildConnectionRows({
      decks: { inco: [{ id: 'inco-7', title: 'Où en sommes-nous' }] },
      metrics: { uniqueVisitors: { id: 'traction.uniqueVisitors', value: 7, sources: ['visitorActivity', 'analyticsEvents'], status: 'available' } },
      sourceStates: { visitorActivity: { status: 'ready' }, analyticsEvents: { status: 'ready' } },
    });
    const visitors = rows.find(row => row.id === 'traction.uniqueVisitors');
    expect(visitors.modules).toEqual(['Overview', 'Analytics']);
    expect(visitors.slides).toMatchObject([{ slideId: 'inco-7' }]);
    expect(visitors.status).toBe('connected');
  });

  it('shows denied permissions and missing financial values without claiming a connection', () => {
    const rows = buildConnectionRows({
      decks: { master: [{ id: 'master-31', title: 'Prévisionnel financier' }] },
      metrics: { uniqueVisitors: { id: 'traction.uniqueVisitors', value: null, sources: ['visitorActivity'], status: 'unavailable' } },
      sourceStates: { visitorActivity: { status: 'error', error: { permission: true, message: 'Missing or insufficient permissions.' } } },
      financialStatus: 'unavailable',
    });
    expect(rows.find(row => row.id === 'traction.uniqueVisitors').status).toBe('permission-denied');
    expect(rows.find(row => row.id === 'finance.revenue.2027').status).toBe('unavailable');
  });

  it('reuses one strategic record in its Admin rubric and several decks', () => {
    const records = listStrategicRecords();
    const rows = buildConnectionRows({ decks: factorySource, strategic: records });
    const value = rows.find(row => row.id === 'strategy.valueProposition');
    expect(value.modules).toContain('strategy');
    expect(value.slides.map(slide => slide.slideId)).toEqual(expect.arrayContaining(['master-8', 'inco-3', 'ft10-3', 'ft20-5']));
    expect(resolvePitchSlide(factorySource.ft10[2], 'ft10', {}).resolvedReferences[0].provenance).toContain('VISION_AND_POSITIONING.md');
  });

  it('routes one Google Sheets cell to Business Plan and a Master slide', () => {
    const finance = deriveFinancialIndicators({ dashboard: [['Année', '2027'], ["Chiffre d'affaires", '12 000 €']], last_sync: '2026-11-30T12:00:00Z' });
    const rows = buildConnectionRows({ decks: factorySource, finance });
    const revenue = rows.find(row => row.id === 'finance.revenue.2027');
    expect(revenue.modules).toContain('Business Plan');
    expect(revenue.slides.map(slide => slide.slideId)).toContain('master-31');
    expect(revenue.source).toContain('Dashboard!B2');
    expect(resolvePitchSlide(factorySource.master[30], 'master', { finance }).resolvedReferences[0].value).toBe('12 000 €');
  });
});
