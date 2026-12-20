import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { doc, getDoc } from 'firebase/firestore';
import { Bell, BellOff, Calendar, Check, Clock, Package, Play, Share2 } from 'lucide-react';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { usePilotStatus } from '../hooks/usePilotStatus.js';
import ShareLiveSheet from '../components/ShareLiveSheet.jsx';
import { getEventRegistration, getPublicProfile, registerForEvent, unregisterFromEvent } from '../services/streamApi.ts';
import { getCountdownState, makeCountdownLabels } from '../utils/countdown.js';
import { ACTIVITY_CATEGORIES } from '../data/activityCategories.js';
import { toPublicVuvioUrl } from '../platform/platform.js';
import '../styles/pages/event.css';

const REF_REGEX = /^[a-zA-Z0-9._-]{1,80}$/;

function buildEventShareUrl(streamId, ref) {
  const refPart = ref && REF_REGEX.test(ref) ? `?ref=${encodeURIComponent(ref)}` : '';
  return toPublicVuvioUrl(`/share/event/${encodeURIComponent(streamId)}${refPart}`);
}

// Firestore Admin SDK serializes Timestamp as {_seconds, _nanoseconds} in JSON
function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value._seconds === 'number') return new Date(value._seconds * 1000);
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000);
  if (typeof value === 'string') return new Date(value);
  return null;
}

// ─── ICS generator ───────────────────────────────────────────────────────────

function buildIcsBlob({ title, description, startAt, durationMinutes, url }) {
  const pad2 = (n) => String(n).padStart(2, '0');
  const toIcsDate = (d) => {
    const utc = new Date(d.getTime());
    return [
      utc.getUTCFullYear(),
      pad2(utc.getUTCMonth() + 1),
      pad2(utc.getUTCDate()),
      'T',
      pad2(utc.getUTCHours()),
      pad2(utc.getUTCMinutes()),
      pad2(utc.getUTCSeconds()),
      'Z',
    ].join('');
  };

  const endAt = Number.isFinite(durationMinutes) && durationMinutes > 0
    ? new Date(startAt.getTime() + durationMinutes * 60 * 1000)
    : null;
  const sanitize = (s) => (s ?? '').replace(/[\r\n]/g, ' ').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vuvio//Event//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@vuvio.app`,
    `DTSTART:${toIcsDate(startAt)}`,
    endAt ? `DTEND:${toIcsDate(endAt)}` : null,
    `SUMMARY:${sanitize(title)}`,
    description ? `DESCRIPTION:${sanitize(description)}` : null,
    url ? `URL:${sanitize(url)}` : null,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');

  return new Blob([lines], { type: 'text/calendar' });
}

// ─── Countdown hook ───────────────────────────────────────────────────────────

function useCountdown(startsAt) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const labels = makeCountdownLabels(t);
  return getCountdownState(startsAt, now, labels);
}

// ─── Status helpers ───────────────────────────────────────────────────────────

const LIVE_STATUSES = new Set(['live', 'reconnecting', 'ending']);
const ENDED_STATUSES = new Set(['completed', 'processing', 'failed']);

function resolvePhase(status) {
  if (!status || status === 'scheduled') return 'upcoming';
  if (LIVE_STATUSES.has(status)) return 'live';
  if (ENDED_STATUSES.has(status)) return 'ended';
  if (status === 'cancelled') return 'cancelled';
  return 'upcoming';
}

// ─── Registration form ────────────────────────────────────────────────────────

function RegistrationForm({ streamId, creatorRef, user }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState(user?.email ?? '');
  const [notifyOnStart, setNotifyOnStart] = useState(true);
  const [state, setState] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [registration, setRegistration] = useState({ loading: Boolean(user), registered: false, pending: false });

  useEffect(() => {
    setEmail(user?.email ?? '');
    if (!user?.uid) {
      setRegistration({ loading: false, registered: false, pending: false });
      return undefined;
    }
    let active = true;
    setRegistration((previous) => ({ ...previous, loading: true }));
    getEventRegistration(streamId)
      .then((result) => {
        if (!active) return;
        setRegistration({ loading: false, registered: result.registered, pending: result.pending });
        setNotifyOnStart(result.notifyOnStart ?? true);
      })
      .catch(() => {
        if (active) setRegistration({ loading: false, registered: false, pending: false });
      });
    return () => { active = false; };
  }, [streamId, user?.uid, user?.email]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (state === 'submitting' || registration.loading) return;
    setState('submitting');
    setErrorMsg('');
    try {
      const result = await registerForEvent(streamId, {
        email: user?.email ?? email.trim().toLowerCase(),
        notifyOnStart: user?.uid ? true : notifyOnStart,
        creatorRef: creatorRef || null,
      });
      if (!user?.uid && result.cancelToken) {
        window.localStorage.setItem(`vuvio:event-cancel:${streamId}`, result.cancelToken);
      }
      if (user?.uid) setRegistration({ loading: false, registered: notifyOnStart, pending: false });
      setState('success');
    } catch {
      setState('error');
      setErrorMsg(t('event.registrationError'));
    }
  }

  async function handleCancelReminder() {
    const guestCancelToken = !user?.uid ? window.localStorage.getItem(`vuvio:event-cancel:${streamId}`) : null;
    if ((!user?.uid && !guestCancelToken) || state === 'submitting') return;
    setState('submitting');
    setErrorMsg('');
    try {
      await unregisterFromEvent(streamId, guestCancelToken || undefined);
      window.localStorage.removeItem(`vuvio:event-cancel:${streamId}`);
      setRegistration({ loading: false, registered: false, pending: false });
      setState('idle');
    } catch {
      setErrorMsg(t('event.registrationError'));
      setState('error');
    }
  }

  if (user?.uid && registration.loading) {
    return <div className="event-register"><p className="event-register__title">{t('event.getNotified')}</p><p className="event-register__subtitle">{t('common.loading')}</p></div>;
  }

  if (user?.uid && registration.registered && state !== 'error') {
    return (
      <div className="event-register">
        <p className="event-register__title">{t('event.reminderFor', { email: user.email })}</p>
        <div className="event-register__success" role="status" aria-live="polite"><Check size={17} /><span>{t('event.reminderEnabled')}</span></div>
        <button type="button" className="event-register__cancel" onClick={handleCancelReminder} disabled={state === 'submitting'}>
          <BellOff size={15} /> {state === 'submitting' ? t('event.cancellingReminder') : t('event.cancelReminder')}
        </button>
        {errorMsg ? <p className="event-register__error" role="alert">{errorMsg}</p> : null}
      </div>
    );
  }

  if (state === 'success') {
    const guestCanCancel = !user?.uid && Boolean(window.localStorage.getItem(`vuvio:event-cancel:${streamId}`));
    return <div className="event-register"><div className="event-register__success" role="status" aria-live="polite"><Check size={17} /><span>{user?.uid ? (notifyOnStart ? t('event.reminderEnabled') : t('event.registrationSaved')) : t('event.emailConfirmation')}</span></div>{guestCanCancel ? <button type="button" className="event-register__cancel" onClick={handleCancelReminder} disabled={state === 'submitting'}><BellOff size={15} />{t('event.cancelReminder')}</button> : null}{errorMsg ? <p className="event-register__error" role="alert">{errorMsg}</p> : null}</div>;
  }

  return (
    <form className="event-register" onSubmit={handleSubmit}>
      <p className="event-register__title">{t('event.getNotified')}</p>
      <p className="event-register__subtitle">{t('event.reminderSubtitle')}</p>
      {user?.uid ? (
        <p className="event-register__account-email"><Bell size={14} /> {user.email}</p>
      ) : (
        <input className="event-register__input" type="email" placeholder={t('event.emailPlaceholder')} value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} autoComplete="email" disabled={state === 'submitting'} />
      )}
      {!user?.uid ? (
        <div className="event-register__checkboxes">
          <label className="event-register__checkbox-row">
            <input type="checkbox" checked={notifyOnStart} onChange={(e) => setNotifyOnStart(e.target.checked)} />
            <span className="event-register__checkbox-label">{t('event.notifyOnStart')}</span>
          </label>
        </div>
      ) : null}
      <button className="event-register__btn" type="submit" disabled={state === 'submitting' || registration.loading || (!user?.uid && !email.trim())}>
        {state === 'submitting' ? t('event.activatingReminder') : user?.uid ? t('event.activateReminder') : t('event.notifyMe')}
      </button>
      {state === 'error' ? <p className="event-register__error" role="alert">{errorMsg}</p> : null}
      {user?.uid && registration.pending ? <p className="event-register__pending">{t('event.reminderPending')}</p> : null}
    </form>
  );
}

function EventBrandHeader({ label, user, visitLabel }) {
  return (
    <header className="event-brand">
      <div className="event-brand__inner">
        <Link to="/watch" className="event-brand__link" aria-label={label}>
          <img src="/assets/brand/logo2.png" alt={label} />
        </Link>
        {user ? <Link to="/watch" className="event-brand__visit">{visitLabel}</Link> : null}
      </div>
    </header>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function EventPage() {
  const { streamId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const confirmed = searchParams.get('confirmed') === 'true';
  const creatorRef = searchParams.get('ref') ?? '';
  const { user } = useAuth();
  const pilotStatus = usePilotStatus();

  const [stream, setStream] = useState(null);
  const [creator, setCreator] = useState(null);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const creatorIdRef = useRef(null);

  useEffect(() => { setCoverFailed(false); }, [stream?.thumbnailUrl]);
  useEffect(() => { setAvatarFailed(false); }, [creator?.avatarUrl, creator?.photoURL]);

  const fetchStream = useCallback(async (isInitial = false) => {
    if (!streamId) return;
    const API_BASE = import.meta.env.VITE_STREAM_API_BASE || '/api';
    try {
      const res = await fetch(`${API_BASE}/streams/${encodeURIComponent(streamId)}`);
      if (!res.ok) {
        if (isInitial) { setStream(null); setLoading(false); }
        return;
      }
      const data = await res.json();
      const streamData = data.stream ?? data;
      setStream(streamData);
      if (isInitial) {
        if (streamData.creatorId && streamData.creatorId !== creatorIdRef.current) {
          creatorIdRef.current = streamData.creatorId;
          const publicProfile = await getPublicProfile(streamData.creatorId).catch(() => null);
          if (publicProfile) setCreator(publicProfile);
        }
        setLoading(false);
      }
    } catch {
      if (isInitial) setLoading(false);
    }
  }, [streamId]);

  useEffect(() => { fetchStream(true); }, [fetchStream]);

  // Keep checking until the backend reports an actual live state.
  useEffect(() => {
    if (!stream || resolvePhase(stream.status) !== 'upcoming') return undefined;
    const id = setInterval(() => fetchStream(false), 5_000);
    return () => clearInterval(id);
  }, [stream, fetchStream]);

  const countdown = useCountdown(toDate(stream?.scheduledStartAt));

  if (loading) {
    return (
      <div className="event-page">
        <EventBrandHeader label={t('event.brandAlt')} user={user} visitLabel={t('event.visitVuvio')} />
        <div className="event-loading"><div className="event-loading__spinner" /></div>
      </div>
    );
  }

  if (!stream) {
    return (
      <div className="event-page">
        <EventBrandHeader label={t('event.brandAlt')} user={user} visitLabel={t('event.visitVuvio')} />
        <div className="event-not-found">
          <p className="event-not-found__title">{t('event.eventNotFound')}</p>
          <p className="event-not-found__text">{t('event.eventUnavailable')}</p>
          <Link to="/watch">{t('event.goToVuvio')}</Link>
        </div>
      </div>
    );
  }

  const phase = resolvePhase(stream.status);
  const scheduledDate = toDate(stream.scheduledStartAt);
  const durationMinutes = Number.isFinite(stream.estimatedDurationMinutes) && stream.estimatedDurationMinutes > 0
    ? stream.estimatedDurationMinutes
    : null;
  const isCreatorViewing = Boolean(user?.uid && user.uid === stream.creatorId);
  const effectiveRef = isCreatorViewing && pilotStatus.isPilot ? pilotStatus.slug : (creatorRef || null);
  const shareRef = isCreatorViewing && pilotStatus.isPilot ? pilotStatus.slug : null;
  const shareUrl = buildEventShareUrl(stream.id, shareRef || '');
  const category = ACTIVITY_CATEGORIES.find((item) => item.id === stream.category);
  const categoryLabel = category ? t(`event.categories.${category.id}`, { defaultValue: category.label }) : '';
  const creatorName = creator?.displayName || creator?.username || '';
  const creatorAvatar = creator?.avatarUrl || creator?.photoURL || '';
  const hasCreatorDetails = Boolean(creatorName || creatorAvatar);

  const formattedDate = scheduledDate && Number.isFinite(scheduledDate.getTime())
    ? new Intl.DateTimeFormat(i18n.resolvedLanguage || undefined, {
        weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        timeZoneName: 'short',
      }).format(scheduledDate)
    : null;

  function handleDownloadCalendar() {
    if (!scheduledDate) return;
    const blob = buildIcsBlob({
      title: stream.title,
      description: stream.description,
      startAt: scheduledDate,
      durationMinutes,
      url: shareUrl,
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${(stream.title || 'event').replace(/[^a-z0-9]/gi, '-').slice(0, 60)}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => {
      anchor.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  }

  return (
    <div className="event-page">
      <EventBrandHeader label={t('event.brandAlt')} user={user} visitLabel={t('event.visitVuvio')} />
      <div className="event-page__inner">
        {confirmed ? (
          <div className="event-confirmed-banner" role="status">
            <Check size={17} />
            <span>{t('event.emailConfirmation')}</span>
          </div>
        ) : null}

        <div className="event-layout">
          <main className="event-main">
            {stream.thumbnailUrl && !coverFailed ? (
              <div className="event-hero">
                <img className="event-hero__img" src={stream.thumbnailUrl} alt={stream.title || ''} loading="eager" onError={() => setCoverFailed(true)} />
              </div>
            ) : null}

            <section className={`event-body${!stream.thumbnailUrl || coverFailed ? ' event-body--no-cover' : ''}`} aria-label={t('event.pageLabel')}>
              <div className="event-status-row">
                {phase === 'upcoming' ? <span className="event-status-pill event-status-pill--upcoming">{t('event.upcoming')}</span> : null}
                {phase === 'live' ? <div className="event-live-badge"><span className="event-live-badge__dot" />{t('event.liveNow')}</div> : null}
                {phase === 'ended' ? <span className="event-status-pill event-status-pill--ended">{t('event.ended')}</span> : null}
                {phase === 'cancelled' ? <span className="event-status-pill event-status-pill--cancelled">{t('event.cancelled')}</span> : null}
              </div>

              {stream.title ? <h1 className="event-title">{stream.title}</h1> : null}

              {hasCreatorDetails ? (
                <Link className="event-creator" to={`/profile/${encodeURIComponent(stream.creatorId)}`}>
                  {creatorAvatar && !avatarFailed ? (
                    <img className="event-creator__avatar" src={creatorAvatar} alt="" onError={() => setAvatarFailed(true)} />
                  ) : (
                    <div className="event-creator__avatar-fallback" aria-hidden="true">{creatorName.slice(0, 1).toUpperCase()}</div>
                  )}
                  <div className="event-creator__copy">
                    {creatorName ? <p className="event-creator__name">{creatorName}</p> : null}
                    {creator?.bio ? <p className="event-creator__label">{creator.bio.slice(0, 90)}</p> : null}
                  </div>
                </Link>
              ) : null}

              <div className="event-meta">
                {formattedDate ? (
                  <div className="event-meta__row">
                    <Calendar size={15} />
                    <time dateTime={scheduledDate.toISOString()}>{formattedDate}</time>
                  </div>
                ) : null}
                {categoryLabel ? (
                  <div className="event-meta__row">
                    {category?.icon ? <category.icon size={15} /> : null}
                    <span>{categoryLabel}</span>
                  </div>
                ) : null}
                {durationMinutes ? (
                  <div className="event-meta__row">
                    <Clock size={15} />
                    <span>{durationMinutes >= 60
                      ? t('event.durationHours', { count: Math.floor(durationMinutes / 60) })
                      : t('event.durationMinutes', { count: durationMinutes })}</span>
                  </div>
                ) : null}
              </div>

            </section>
          </main>

          <aside className="event-sidebar" aria-label={t('event.pageLabel')}>
            {phase === 'upcoming' ? (
              <>
                {scheduledDate && countdown ? (
                  <div className={`event-countdown${countdown.isLive ? ' is-waiting' : ''}`} aria-live="polite">
                    <p className="event-countdown__label">{countdown.isLive ? t('event.waitingForCreator') : countdown.label}</p>
                    {countdown.value ? <p className="event-countdown__value">{countdown.value}</p> : null}
                    {formattedDate ? <p className="event-countdown__sublabel">{formattedDate}</p> : null}
                  </div>
                ) : null}

                {!isCreatorViewing ? <RegistrationForm streamId={streamId} creatorRef={effectiveRef} user={user} /> : null}

                {!user ? (
                  <div className="event-auth-section">
                    <p className="event-auth-section__label">{t('event.alreadyOnVuvio')}</p>
                    <div className="event-auth-section__btns">
                      <Link to="/signup" state={{ returnTo: `/event/${streamId}${effectiveRef ? `?ref=${effectiveRef}` : ''}` }} className="event-auth-btn event-auth-btn--primary">{t('event.joinVuvio')}</Link>
                      <Link to="/login" state={{ returnTo: `/event/${streamId}${effectiveRef ? `?ref=${effectiveRef}` : ''}` }} className="event-auth-btn event-auth-btn--secondary">{t('event.signIn')}</Link>
                    </div>
                  </div>
                ) : null}

                <div className="event-actions">
                  <button type="button" className="event-action-btn" onClick={handleDownloadCalendar} disabled={!scheduledDate}>
                    <Calendar size={15} /> {t('event.addToCalendar')}
                  </button>
                  <button type="button" className="event-action-btn" onClick={() => setShareOpen(true)}>
                    <Share2 size={15} /> {t('event.share')}
                  </button>
                </div>
              </>
            ) : null}

            {phase === 'live' ? (
              <>
                <button type="button" className="event-watch-btn" onClick={() => navigate(`/watch?live=${encodeURIComponent(streamId)}&mode=view`)}>
                  <Play size={18} fill="currentColor" /> {t('event.watchNow')}
                </button>
                <button type="button" className="event-action-btn" onClick={() => setShareOpen(true)}><Share2 size={15} /> {t('event.share')}</button>
              </>
            ) : null}

            {phase === 'ended' ? (
              <div className="event-actions">
                {stream.recordingStatus === 'available' ? (
                  <button type="button" className="event-replay-btn" onClick={() => navigate(`/live/${encodeURIComponent(streamId)}/recap`)}>
                    <Play size={16} fill="currentColor" /> {t('event.watchReplay')}
                  </button>
                ) : null}
                <button type="button" className="event-action-btn" onClick={() => setShareOpen(true)}><Share2 size={15} /> {t('event.share')}</button>
              </div>
            ) : null}

            {phase === 'cancelled' ? (
              <div className="event-cancelled-box"><p className="event-cancelled-box__text">{t('event.cancelledDescription')}</p></div>
            ) : null}
          </aside>

          {stream.description || (stream.participation === 'workshop' && stream.requiredMaterials) ? (
            <section className="event-details">
              {stream.description ? (
                <section className="event-detail-section">
                  <h2 className="event-detail-section__title">{t('event.descriptionLabel')}</h2>
                  <p className="event-description">{stream.description}</p>
                </section>
              ) : null}
              {stream.participation === 'workshop' && stream.requiredMaterials ? (
                <section className="event-materials">
                  <h2 className="event-materials__title"><Package size={14} /> {t('event.materialsLabel')}</h2>
                  <p className="event-materials__text">{stream.requiredMaterials}</p>
                </section>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>

      {shareOpen ? (
        <ShareLiveSheet
          live={{
            id: stream.id,
            title: stream.title,
            streamer: creatorName,
            creatorName,
            coverImageUrl: stream.coverImageUrl || stream.thumbnailUrl || null,
            thumbnailUrl: stream.thumbnailUrl || null,
            scheduledStartAt: stream.scheduledStartAt || null,
            formattedDate: formattedDate || null,
          }}
          shareUrl={shareUrl}
          isPilot={Boolean(isCreatorViewing && pilotStatus.isPilot)}
          loading={Boolean(user?.uid && pilotStatus.loading)}
          onClose={() => setShareOpen(false)}
        />
      ) : null}
    </div>
  );
}
