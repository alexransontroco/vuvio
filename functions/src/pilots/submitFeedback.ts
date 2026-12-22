import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { db } from '../shared/firestore.js';
import { ApiError, sendError } from '../shared/errors.js';
import { authenticateUser } from '../middleware/authenticateUser.js';

const text = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : '';

export async function submitPilotFeedback(req: Request, res: Response) {
  try {
    const { uid } = await authenticateUser(req);
    const pilotId = text(req.body?.pilotId, 120);
    const liveId = text(req.body?.liveId, 120);
    const rating = Number(req.body?.rating);
    if (!pilotId || !liveId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new ApiError('bad_request', 'A valid pilot, live, and rating are required.');
    }
    const pilotSnap = await db.collection('pilots').doc(pilotId).get();
    if (!pilotSnap.exists || pilotSnap.data()?.userId !== uid || pilotSnap.data()?.active !== true) {
      throw new ApiError('forbidden', 'Active Creator Pilot access required.');
    }
    const streamSnap = await db.collection('streams').doc(liveId).get();
    if (!streamSnap.exists || streamSnap.data()?.creatorId !== uid) {
      throw new ApiError('forbidden', 'Feedback is limited to your own lives.');
    }
    await db.collection('creatorFeedback').doc(pilotId).collection('lives').doc(liveId).set({
      pilotId, liveId, rating,
      hadDifficulties: req.body?.hadDifficulties === true,
      difficultiesText: text(req.body?.difficultiesText, 3000),
      liked: text(req.body?.liked, 3000), improve: text(req.body?.improve, 3000),
      doAgain: ['yes', 'maybe', 'no'].includes(req.body?.doAgain) ? req.body.doAgain : '',
      submittedAt: new Date(),
    });
    res.json({ success: true });
  } catch (error) {
    sendError(res, error);
  }
}
