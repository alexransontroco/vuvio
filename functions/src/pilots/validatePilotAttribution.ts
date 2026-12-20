import { db } from '../shared/firestore.js';
import type { StreamDocument } from '../types/stream.js';

/** A referral is valid only for the active pilot who owns this exact event. */
export async function validatePilotAttribution(streamId: string, stream: StreamDocument, rawRef: unknown): Promise<string | null> {
  if (typeof rawRef !== 'string' || !/^[a-zA-Z0-9._-]{1,80}$/.test(rawRef)) return null;
  const pilots = await db.collection('pilots').where('slug', '==', rawRef).where('active', '==', true).limit(2).get();
  if (pilots.size !== 1) return null;
  const pilot = pilots.docs[0].data();
  if (pilot.userId !== stream.creatorId) return null;
  if (String(pilot.slug) !== rawRef || !streamId) return null;
  return rawRef;
}
