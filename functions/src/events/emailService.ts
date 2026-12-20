import { Resend } from 'resend';
import { resendApiKey } from '../config/env.js';

const FROM_ADDRESS = 'events@vuvio.app';

let resendClient: Resend | null = null;

function getResendApiKey(): string {
  // Try Firebase Secret first (production), then process.env (emulator / local)
  try {
    const v = resendApiKey.value();
    if (v) return v;
  } catch { /* secret not available outside function scope (e.g. emulator) */ }
  return process.env.RESEND_API_KEY ?? '';
}

function getResend(): Resend | null {
  const apiKey = getResendApiKey();
  if (!apiKey) return null;
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

export async function sendEmail({
  to,
  subject,
  html,
  idempotencyKey,
}: {
  to: string;
  subject: string;
  html: string;
  idempotencyKey: string;
}): Promise<boolean> {
  const isFirebaseEmulator = process.env.FUNCTIONS_EMULATOR === 'true'
    || Boolean(process.env.FIREBASE_EMULATOR_HUB);
  const isDeployedFunction = Boolean(process.env.K_SERVICE && process.env.FUNCTION_TARGET);
  if (isFirebaseEmulator || !isDeployedFunction) {
    console.info(`[emailService] Local email suppressed (key: ${idempotencyKey})`);
    return false;
  }

  const resend = getResend();
  if (!resend) {
    console.warn(`[emailService] RESEND_API_KEY not set — skipping email to ${to} (key: ${idempotencyKey})`);
    return false;
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to,
      subject,
      html,
      headers: {
        'X-Idempotency-Key': idempotencyKey,
      },
    });

    if (error) {
      console.error(`[emailService] Resend error (key: ${idempotencyKey}):`, error);
      return false;
    }

    console.log(`[emailService] Email sent to ${to} (key: ${idempotencyKey})`);
    return true;
  } catch (err) {
    console.error(`[emailService] Unexpected error (key: ${idempotencyKey}):`, err instanceof Error ? err.message : err);
    return false;
  }
}
