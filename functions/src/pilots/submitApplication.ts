import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { db } from '../shared/firestore.js';
import { ApiError, sendError } from '../shared/errors.js';

const text = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : '';

export async function submitPilotApplication(req: Request, res: Response) {
  try {
    const firstName = text(req.body?.firstName, 80);
    const lastName = text(req.body?.lastName, 80);
    const email = text(req.body?.email, 254).toLowerCase();
    const activity = text(req.body?.activity, 500);
    const social = text(req.body?.social, 500);
    const message = text(req.body?.message, 3000);
    const lang = req.body?.lang === 'en' ? 'en' : 'fr';
    if (!firstName || !lastName || !activity || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || req.body?.consent !== true) {
      throw new ApiError('bad_request', 'Please provide valid application details and consent.');
    }
    const existing = await db.collection('creatorApplications').where('email', '==', email).limit(10).get();
    if (existing.docs.some((doc) => doc.data().status !== 'rejected')) {
      res.status(409).json({ alreadySubmitted: true });
      return;
    }
    const ref = await db.collection('creatorApplications').add({
      firstName, lastName, email, activity, social, message, lang,
      consent: true, status: 'pending', source: 'web',
      submittedAt: new Date(), updatedAt: new Date(),
    });
    res.status(201).json({ success: true, applicationId: ref.id });
  } catch (error) {
    sendError(res, error);
  }
}
