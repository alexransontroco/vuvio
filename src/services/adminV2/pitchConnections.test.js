import { describe, expect, it } from 'vitest';
import { createPitchSnapshot, getPitchReferences, resolvePitchReference, resolvePitchSlide, withPitchReferences } from './pitchConnections.js';

describe('Pitch Factory connected references', () => {
  it('adds references to legacy slides without changing editorial content or script', () => {
    const legacy = { id: 'inco-7', title: 'Où en sommes-nous', content: 'Texte fondateur', script: 'Script oral' };
    const slide = withPitchReferences(legacy, 'inco');
    expect(slide.content).toBe(legacy.content);
    expect(slide.script).toBe(legacy.script);
    expect(getPitchReferences(slide, 'inco')).toEqual([{ id: 'traction.uniqueVisitors', kind: 'traction' }]);
  });

  it('resolves live metrics, preserves deck exceptions and marks unavailable sources', () => {
    const context = { traction: { uniqueVisitors: { id: 'traction.uniqueVisitors', value: 42, sources: ['visitorActivity', 'analyticsEvents'], status: 'available', asOf: '2026-11-30', validationStatus: 'source-dependent' } } };
    expect(resolvePitchReference({ id: 'traction.uniqueVisitors' }, context).value).toBe(42);
    expect(resolvePitchReference({ id: 'traction.uniqueVisitors', override: 'Pilote uniquement' }, context).status).toBe('custom');
    expect(resolvePitchReference({ id: 'finance.revenue.2027' }, context).status).toBe('unavailable');
  });

  it('freezes resolved values independently of later source changes', () => {
    const slides = [{ id: 'inco-7', content: 'Texte', script: 'Oral' }];
    const first = { traction: { uniqueVisitors: { id: 'traction.uniqueVisitors', value: 42, status: 'available' } } };
    const snapshot = createPitchSnapshot('inco', slides, first, '2026-11-30T10:00:00Z');
    const changed = resolvePitchSlide(slides[0], 'inco', { traction: { uniqueVisitors: { id: 'traction.uniqueVisitors', value: 55, status: 'available' } } });
    expect(snapshot.slides[0].resolvedReferences[0].value).toBe(42);
    expect(changed.resolvedReferences[0].value).toBe(55);
    expect(snapshot.slides[0].script).toBe('Oral');
  });

  it('uses the same financial indicator as Business Plan with its sheet provenance', () => {
    const indicator = { id: 'finance.revenue.2027', label: "Chiffre d'affaires", value: '12 000 €', status: 'available', provenance: 'Google Sheets · Dashboard!B2', year: '2027', scenario: null, lastSync: '2026-11-30' };
    const resolved = resolvePitchReference({ id: indicator.id }, { finance: { [indicator.id]: indicator } });
    expect(resolved.value).toBe(indicator.value);
    expect(resolved.provenance).toContain('Dashboard!B2');
  });
});
