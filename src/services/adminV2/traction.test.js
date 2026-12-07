import { describe, expect, it, vi } from 'vitest';

vi.mock('../../firebase.js', () => ({ auth: { authStateReady: async () => {}, currentUser: null }, db: {} }));
vi.mock('firebase/firestore', () => ({ collection: vi.fn(), documentId: vi.fn(), getCountFromServer: vi.fn(), getDocs: vi.fn(), limit: vi.fn(), orderBy: vi.fn(), query: vi.fn() }));

import { deriveTraction, loadTractionSources } from './traction.js';

const ready = (id, data, limit = null) => ({ id, status: 'ready', data, limit });
const stamp = value => ({ toDate: () => new Date(value) });

describe('traction commune Admin V2', () => {
  it('isole les refus Firestore et conserve les métriques accessibles', async () => {
    const sources = await loadTractionSources({ ids: ['analyticsEvents', 'visitorActivity'] });
    expect(sources.analyticsEvents.error.code).toBe('auth-required');
    expect(sources.visitorActivity.error.permission).toBe(true);
    const metrics = deriveTraction({ ...sources, users: ready('users', 14) });
    expect(metrics.uniqueVisitors.value).toBeNull();
    expect(metrics.accounts.value).toBe(14);
    expect(metrics.conversion.value).toBeNull();
  });

  it('sépare production et développement et signale les lectures plafonnées', () => {
    const sources = {
      visitorActivity: ready('visitorActivity', [
        { anonymousId: 'p', lastSeenAt: stamp('2026-11-29T12:00:00Z') },
        { anonymousId: 'd', lastSeenAt: stamp('2026-11-29T12:00:00Z') },
      ], 2),
      analyticsEvents: ready('analyticsEvents', [
        { anonymousId: 'p', userId: 'u1', environment: 'production', timestamp: stamp('2026-11-29T12:00:00Z') },
        { anonymousId: 'd', userId: 'u2', environment: 'development', timestamp: stamp('2026-11-29T12:00:00Z') },
      ], 10000),
      websiteStats: ready('websiteStats', [{ date: '2026-11-29', sessions_prod: 3, sessions_dev: 5 }]),
    };
    const production = deriveTraction(sources, { from: '2026-11-29', to: '2026-11-29', environment: 'production' });
    const development = deriveTraction(sources, { from: '2026-11-29', to: '2026-11-29', environment: 'development' });
    expect(production.uniqueVisitors.value).toBe(1);
    expect(production.uniqueVisitors.status).toBe('partial');
    expect(production.sessions.value).toBe(3);
    expect(development.uniqueVisitors.value).toBe(1);
    expect(development.sessions.value).toBe(5);
  });

  it('ne transforme pas un agrégat journalier manquant en zéro', () => {
    const metrics = deriveTraction({ websiteStats: ready('websiteStats', [{ date: '2026-11-29', sessions: 4 }]) }, { from: '2026-11-29', to: '2026-11-29' });
    expect(metrics.sessions.value).toBeNull();
    expect(metrics.sessions.status).toBe('unavailable');
  });
});
