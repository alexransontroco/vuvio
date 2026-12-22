import { describe, expect, it } from 'vitest';
import { buildEventInviteText, buildSharePayload, getLiveShareUrl } from '../shareService.js';

describe('Creator Pilot share attribution', () => {
  it('adds a validated pilot reference to live share links', () => {
    expect(new URL(getLiveShareUrl('live-1', 'warren')).searchParams.get('ref')).toBe('warren');
    expect(new URL(getLiveShareUrl('live-1')).searchParams.has('ref')).toBe(false);
    expect(new URL(getLiveShareUrl('live-1', 'bad value')).searchParams.has('ref')).toBe(false);
  });

  it('keeps the same attributed URL in share payloads and event invite text', () => {
    const url = getLiveShareUrl('event-1', 'warren');
    expect(buildSharePayload({ id: 'event-1' }, undefined, url).url).toBe(url);
    expect(buildEventInviteText({ title: 'Randonnée' }, url, 'fr')).toContain('?ref=warren');
  });
});
