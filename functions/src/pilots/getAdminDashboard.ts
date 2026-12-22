import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { db } from '../shared/firestore.js';
import { ApiError } from '../shared/errors.js';
import { requireAdmin } from '../middleware/requireAdmin.js';

/** Private Creator Pilots reporting. Registration emails/tokens are never returned. */
export async function getAdminDashboard(req: Request, res: Response) {
  if (req.method !== 'GET') throw new ApiError('not_found', 'Route not found');
  await requireAdmin(req);
  const pilotSnap = await db.collection('pilots').orderBy('updatedAt', 'desc').limit(50).get();
  const pilots: Array<Record<string, unknown> & { id: string }> = pilotSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  const streamsByPilot: Record<string, unknown[]> = {};
  const countsByStream: Record<string, { total: number; confirmed: number }> = {};
  const performance: Record<string, { clicks: number; uniqueVisitors: number; registrations: number; confirmed: number; newAccounts: number; viewersJoined: number }> = {};

  await Promise.all(pilots.map(async (pilot) => {
    const userId = String(pilot.userId ?? '');
    const slug = String(pilot.slug ?? '');
    const [streamSnap, registrationsSnap, accountsSnap, analyticsSnap] = await Promise.all([
      db.collection('streams').where('creatorId', '==', userId).orderBy('createdAt', 'desc').limit(5).get(),
      db.collection('eventRegistrations').where('creatorRef', '==', slug).limit(5000).get(),
      db.collection('users').where('acquiredVia.pilotSlug', '==', slug).limit(5000).get(),
      db.collection('analyticsEvents').where('creatorRef', '==', slug).limit(5000).get(),
    ]);
    streamsByPilot[userId] = streamSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const identities = new Map<string, { confirmed: boolean; streamId: string }>();
    const identityKeys = new Map<string, string>();
    registrationsSnap.docs.forEach((doc) => {
      const row = doc.data();
      if (row.mergedInto || row.unsubscribedAt) return;
      const streamKey = String(row.streamId);
      const aliases = [row.userId ? `uid:${row.userId}` : null, row.emailHash ? `email:${row.emailHash}` : null].filter((value): value is string => Boolean(value));
      const existingKey = aliases.map((alias) => identityKeys.get(`${streamKey}:${alias}`)).find(Boolean);
      const key = existingKey || `${streamKey}:${aliases[0] || `doc:${doc.id}`}`;
      const prior = identities.get(key);
      identities.set(key, { confirmed: Boolean(prior?.confirmed || row.confirmed === true), streamId: streamKey });
      aliases.forEach((alias) => identityKeys.set(`${streamKey}:${alias}`, key));
    });
    const confirmed = [...identities.values()].filter((row) => row.confirmed).length;
    const analytics = analyticsSnap.docs.map((doc) => doc.data());
    const visitors = new Set(analytics.filter((row) => row.eventName === 'page_view' || row.eventName === 'session_start').map((row) => String(row.anonymousId || row.sessionId)).filter(Boolean));
    performance[slug] = {
      clicks: analytics.filter((row) => row.eventName === 'page_view').length,
      uniqueVisitors: visitors.size,
      registrations: identities.size,
      confirmed,
      newAccounts: new Set(accountsSnap.docs.map((doc) => doc.id)).size,
      viewersJoined: new Set(analytics.filter((row) => row.eventName === 'stream_view_started').map((row) => String(row.userId || row.anonymousId || row.sessionId)).filter(Boolean)).size,
    };
    streamSnap.docs.forEach((stream) => {
      const rows = [...identities.values()].filter((row) => row.streamId === stream.id);
      countsByStream[stream.id] = { total: rows.length, confirmed: rows.filter((row) => row.confirmed).length };
    });
  }));

  res.json({ pilots, pilotCount: pilots.filter((pilot) => pilot.active === true).length, streamsByPilot, countsByStream, performance });
}
