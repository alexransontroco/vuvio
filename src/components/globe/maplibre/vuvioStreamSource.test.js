import { describe, expect, it } from 'vitest';
import { buildStreamCollection, streamKind } from './vuvioStreamSource.js';

describe('MapLibre stream source', () => {
  it('distinguishes scheduled, replay and real live entries', () => {
    expect(streamKind({ status: 'upcoming' })).toBe('upcoming');
    expect(streamKind({ status: 'ended', recorded: true })).toBe('replay');
    expect(streamKind({ id: 'real-live-1', status: 'live' })).toBe('live');
  });

  it('keeps scheduled lives in the filtered GeoJSON collection', () => {
    const collection = buildStreamCollection([
      { id: 'scheduled-1', status: 'upcoming', coordinates: [2.35, 48.86], subcategory: 'Cycling' },
    ], { activeFamily: 'all', activeActivities: [], activeStatuses: ['upcoming'] });
    const scheduled = collection.features.find((feature) => feature.properties.id === 'scheduled-1');
    expect(scheduled?.properties.kind).toBe('upcoming');
  });
});
