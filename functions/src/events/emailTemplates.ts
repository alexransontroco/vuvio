const APP_URL = process.env.VUVIO_PUBLIC_URL?.trim().replace(/\/$/, '') || 'https://vuvio.app';

function base(content: string, appUrl = APP_URL): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Vuvio</title>
  <style>
    body { margin: 0; padding: 0; background: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    .wrap { max-width: 540px; margin: 32px auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
    .header { background: #0a0a0a; padding: 20px 32px; }
    .logo { color: #35e3dc; font-size: 20px; font-weight: 800; letter-spacing: -0.5px; text-decoration: none; }
    .body { padding: 32px; color: #1a1a1a; }
    h2 { margin: 0 0 8px; font-size: 20px; font-weight: 700; color: #0a0a0a; }
    p { margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #444; }
    .cta { display: inline-block; padding: 14px 28px; background: #35e3dc; color: #0a0a0a; text-decoration: none; border-radius: 8px; font-size: 15px; font-weight: 700; margin: 8px 0 20px; }
    .meta { font-size: 13px; color: #888; margin-top: 24px; border-top: 1px solid #eee; padding-top: 16px; }
    .unsub { font-size: 12px; color: #aaa; margin-top: 12px; }
    .unsub a { color: #aaa; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <a href="${esc(appUrl)}" class="logo">vuvio</a>
    </div>
    <div class="body">
      ${content}
    </div>
  </div>
</body>
</html>`;
}

function esc(str: string | null | undefined): string {
  return (str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatDate(d: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }).format(d);
}

export function confirmationEmail({
  streamTitle,
  creatorName,
  confirmUrl,
  scheduledAt,
  appUrl = APP_URL,
}: {
  streamTitle: string;
  creatorName: string;
  confirmUrl: string;
  scheduledAt: Date;
  appUrl?: string;
}): string {
  return base(`
    <h2>Confirm your spot</h2>
    <p>You requested a reminder for <strong>${esc(streamTitle)}</strong> by <strong>${esc(creatorName)}</strong>.</p>
    <p>Scheduled for: <strong>${esc(formatDate(scheduledAt))}</strong></p>
    <p>Click below to confirm your email and secure your reminder:</p>
    <a href="${esc(confirmUrl)}" class="cta">Confirm my spot</a>
    <p class="meta">This link expires in 72 hours. If you didn't request this, you can safely ignore this email.</p>
  `, appUrl);
}

export function reminderEmail({
  streamTitle,
  creatorName,
  eventUrl,
  minutesBefore,
  scheduledAt,
  appUrl,
}: {
  streamTitle: string;
  creatorName: string;
  eventUrl: string;
  minutesBefore: number;
  scheduledAt: Date;
  appUrl?: string;
}): string {
  const timeLabel = minutesBefore >= 60 ? `${Math.round(minutesBefore / 60)} hour` : `${minutesBefore} minutes`;
  return base(`
    <h2>${esc(streamTitle)} starts in ${esc(timeLabel)}</h2>
    <p><strong>${esc(creatorName)}</strong> is about to go live on Vuvio.</p>
    <p>Starting at: <strong>${esc(formatDate(scheduledAt))}</strong></p>
    <a href="${esc(eventUrl)}" class="cta">Join the live</a>
  `, appUrl);
}

export function liveStartedEmail({
  streamTitle,
  creatorName,
  watchUrl,
}: {
  streamTitle: string;
  creatorName: string;
  watchUrl: string;
}): string {
  return base(`
    <h2>${esc(creatorName)} is live now!</h2>
    <p><strong>${esc(streamTitle)}</strong> has just started on Vuvio.</p>
    <a href="${esc(watchUrl)}" class="cta">Watch now</a>
  `);
}

export function cancellationEmail({
  streamTitle,
  creatorName,
  eventUrl,
}: {
  streamTitle: string;
  creatorName: string;
  eventUrl: string;
}): string {
  return base(`
    <h2>Event cancelled</h2>
    <p><strong>${esc(streamTitle)}</strong> by <strong>${esc(creatorName)}</strong> has been cancelled.</p>
    <p>We're sorry for the inconvenience. Check out other upcoming lives on Vuvio.</p>
    <a href="${APP_URL}/explore/upcoming" class="cta">Browse upcoming lives</a>
    <p class="unsub">You were registered for <a href="${esc(eventUrl)}">${esc(streamTitle)}</a>.</p>
  `);
}

export function rescheduleEmail({
  streamTitle,
  creatorName,
  eventUrl,
  newScheduledAt,
}: {
  streamTitle: string;
  creatorName: string;
  eventUrl: string;
  newScheduledAt: Date;
}): string {
  return base(`
    <h2>Event rescheduled</h2>
    <p><strong>${esc(streamTitle)}</strong> by <strong>${esc(creatorName)}</strong> has been rescheduled.</p>
    <p>New date: <strong>${esc(formatDate(newScheduledAt))}</strong></p>
    <a href="${esc(eventUrl)}" class="cta">View event</a>
  `);
}
