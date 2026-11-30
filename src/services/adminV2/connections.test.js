import { describe, expect, it } from 'vitest';
import { buildConnectionRows } from './connections.js';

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
});
