import { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ACTIVITY_CATEGORIES } from '../data/activityCategories.js';
import { LIVE_COVER_TYPES, LIVE_COVER_MAX_SIZE, uploadLiveCover, deleteUploadedCover } from '../services/liveCoverUpload.js';
import { scheduleStream, updateScheduledStream } from '../services/streamApi.ts';

// Bump this string on every change that needs phone-side verification.
const BUILD_ID = 'f7d063-C · 2026-12-11T22:38';

function localDateTime(value) {
  if (!value) return '';
  const date = typeof value._seconds === 'number' ? new Date(value._seconds * 1000) : new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function minDateTimeLocal() {
  const d = new Date(Date.now() + 10 * 60 * 1000);
  return localDateTime(d);
}

export default function ScheduleLiveSheet({ existingLive, onClose, onScheduled, onCancel }) {
  const { t } = useTranslation();
  const isDebug = typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debugCover') === '1';

  const ENVIRONMENTS = [
    { id: 'land', label: t('scheduleLive.environments.land') },
    { id: 'water', label: t('scheduleLive.environments.water') },
    { id: 'air', label: t('scheduleLive.environments.air') },
    { id: 'urban', label: t('scheduleLive.environments.urban') },
    { id: 'other', label: t('scheduleLive.environments.other') },
  ];
  const VISIBILITIES = [
    { id: 'public', label: t('scheduleLive.visibilities.public') },
    { id: 'followers', label: t('scheduleLive.visibilities.followers') },
    { id: 'private', label: t('scheduleLive.visibilities.private') },
  ];
  const [title, setTitle] = useState(existingLive?.title || '');
  const [datetime, setDatetime] = useState(localDateTime(existingLive?.scheduledStartAt));
  const [category, setCategory] = useState(existingLive?.category || 'outdoor');
  const [environment, setEnvironment] = useState(existingLive?.environment || 'land');
  const [description, setDescription] = useState(existingLive?.description || '');
  const [city, setCity] = useState(existingLive?.city || '');
  const [visibility, setVisibility] = useState(existingLive?.visibility || 'public');
  const [thumbnailUrl, setThumbnailUrl] = useState(existingLive?.thumbnailUrl || '');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(existingLive?.thumbnailUrl || '');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(existingLive?.estimatedDurationMinutes || '');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  // ── Diagnostics ──────────────────────────────────────────────────────────────
  const [diagLog, setDiagLog] = useState([]);
  const diagEntriesRef = useRef([]);
  // addDiagRef lets XHR interceptor (closure) always call the latest addDiag.
  const addDiagRef = useRef(null);
  addDiagRef.current = (msg) => {
    if (!isDebug) return;
    const ts = new Date().toISOString().slice(11, 23);
    diagEntriesRef.current = [...diagEntriesRef.current, `${ts} ${msg}`];
    setDiagLog([...diagEntriesRef.current]);
  };
  const addDiag = (msg) => addDiagRef.current(msg);

  // XHR interceptor: log all Storage-port requests (layered on top of firebase.js patch).
  useEffect(() => {
    if (!isDebug) return;
    const storagePort = 9200;
    const prevOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
      if (typeof url === 'string' && url.includes(`:${storagePort}`)) {
        addDiagRef.current?.(`XHR.open ${method} ${url.length > 110 ? url.slice(0, 107) + '…' : url}`);
      }
      return prevOpen.call(this, method, url, ...rest);
    };
    addDiagRef.current?.(`XHR logger installed (host=${window.location.hostname})`);
    addDiagRef.current?.(`window.__vuvioXHRPatched=${window.__vuvioXHRPatched ?? 'undefined'}`);
    return () => { XMLHttpRequest.prototype.open = prevOpen; };
  }, [isDebug]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Cover change ─────────────────────────────────────────────────────────────
  const handleCoverChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;

    addDiag(`FILE name="${file.name}" type="${file.type}" size=${file.size}`);

    // Some Android gallery apps report image/jpeg for HEIC files; include
    // a loose check so the user gets an error rather than a silent broken preview.
    if (file.type && !LIVE_COVER_TYPES.includes(file.type)) {
      addDiag(`REJECTED type not in [${LIVE_COVER_TYPES.join(',')}]`);
      setError(t('scheduleLive.errors.imageInvalid'));
      return;
    }
    if (file.size > LIVE_COVER_MAX_SIZE) {
      addDiag(`REJECTED size ${file.size} > ${LIVE_COVER_MAX_SIZE}`);
      setError(t('scheduleLive.errors.imageTooLarge'));
      return;
    }
    setError('');
    setCoverFile(file);

    addDiag(`FileReader.readAsDataURL started`);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target.result ?? '';
      addDiag(`FileReader.onload prefix="${result.slice(0, 35)}" len=${result.length}`);
      setCoverPreview(result);
    };
    reader.onerror = () => {
      addDiag(`FileReader.onerror err="${reader.error?.message}"`);
    };
    reader.readAsDataURL(file);
  };

  // ── Submit ───────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) { setError(t('scheduleLive.errors.titleRequired')); return; }
    if (!datetime) { setError(t('scheduleLive.errors.datetimeRequired')); return; }

    const scheduledDate = new Date(datetime);
    if (scheduledDate.getTime() < Date.now() + 5 * 60 * 1000) {
      setError(t('scheduleLive.errors.tooSoon'));
      return;
    }

    setError('');
    setLoading(true);
    addDiag(`SUBMIT coverFile=${coverFile ? coverFile.name : 'none'}`);
    let uploadedCoverRef = null;
    try {
      let uploadedThumbnailUrl = thumbnailUrl.trim() || undefined;
      if (coverFile) {
        const uploaded = await uploadLiveCover(
          coverFile,
          (pct) => { setUploadProgress(pct); },
          isDebug ? addDiag : null,
        );
        uploadedCoverRef = uploaded.objectRef;
        uploadedThumbnailUrl = uploaded.url;
      }
      const input = {
        title: title.trim(),
        scheduledStartAt: scheduledDate.toISOString(),
        category,
        environment,
        description: description.trim() || undefined,
        city: city.trim() || undefined,
        visibility,
        thumbnailUrl: uploadedThumbnailUrl || null,
        estimatedDurationMinutes: estimatedDurationMinutes ? Number(estimatedDurationMinutes) : undefined,
      };
      addDiag(`API scheduleStream…`);
      const result = existingLive ? await updateScheduledStream(existingLive.id, input) : await scheduleStream(input);
      uploadedCoverRef = null;
      addDiag(`API ok streamId=${result.stream.id}`);
      onScheduled?.({ streamId: result.stream.id });
      onClose();
    } catch (err) {
      addDiag(`SUBMIT error: ${err.message}`);
      await deleteUploadedCover(uploadedCoverRef);
      setError(err.message || t('scheduleLive.errors.scheduleFailed'));
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  // ── Diagnostic panel helpers ─────────────────────────────────────────────────
  const diagSummary = () => {
    const host = typeof window !== 'undefined' ? window.location.hostname : '?';
    const isLan = /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host);
    const xhrPatched = typeof window !== 'undefined' ? (window.__vuvioXHRPatched ?? 'NO') : '?';
    return [
      `Build: ${BUILD_ID}`,
      `Host: ${host}  LAN: ${isLan ? 'YES' : 'NO'}`,
      `XHR patched: ${xhrPatched}`,
      `---`,
      ...diagEntriesRef.current,
    ].join('\n');
  };

  const handleCopyDiag = () => {
    const text = diagSummary();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  };

  return (
    <div className="create-sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="create-sheet__panel schedule-sheet">
        <div className="create-sheet__header">
          <strong>{existingLive ? t('scheduleLive.editTitle') : t('scheduleLive.title')}</strong>
          <button type="button" onClick={onClose} aria-label={t('common.close')}>
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Build ID — always visible so phone can confirm code version */}
        <div style={{ fontSize: '10px', color: '#666', textAlign: 'center', paddingBottom: '4px', fontFamily: 'monospace', letterSpacing: '0.03em' }}>
          build {BUILD_ID}
        </div>

        <form className="schedule-sheet__form" onSubmit={handleSubmit}>
          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">{t('scheduleLive.fields.title')}</label>
            <input
              className="schedule-sheet__input"
              type="text"
              placeholder={t('scheduleLive.fields.titlePlaceholder')}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">{t('scheduleLive.fields.datetime')}</label>
            <input
              className="schedule-sheet__input"
              type="datetime-local"
              min={minDateTimeLocal()}
              value={datetime}
              onChange={(e) => setDatetime(e.target.value)}
            />
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">{t('scheduleLive.fields.category')}</label>
            <div className="schedule-sheet__chips">
              {ACTIVITY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`schedule-sheet__chip${category === cat.id ? ' is-active' : ''}`}
                  onClick={() => setCategory(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">{t('scheduleLive.fields.environment')}</label>
            <div className="schedule-sheet__chips">
              {ENVIRONMENTS.map((env) => (
                <button
                  key={env.id}
                  type="button"
                  className={`schedule-sheet__chip${environment === env.id ? ' is-active' : ''}`}
                  onClick={() => setEnvironment(env.id)}
                >
                  {env.label}
                </button>
              ))}
            </div>
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">{t('scheduleLive.fields.city')} <span className="schedule-sheet__optional">{t('scheduleLive.optional')}</span></label>
            <input
              className="schedule-sheet__input"
              type="text"
              placeholder={t('scheduleLive.fields.cityPlaceholder')}
              maxLength={80}
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">{t('scheduleLive.fields.description')} <span className="schedule-sheet__optional">{t('scheduleLive.optional')}</span></label>
            <textarea
              className="schedule-sheet__input schedule-sheet__textarea"
              placeholder={t('scheduleLive.fields.descriptionPlaceholder')}
              maxLength={500}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">
              {t('scheduleLive.fields.coverImage')} <span className="schedule-sheet__optional">{t('scheduleLive.optional')}</span>
            </label>
            <label className="schedule-sheet__upload">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverChange}
                disabled={loading || cancelling}
              />
              <span>{coverFile?.name || t('scheduleLive.chooseImage')}</span>
              <small>{t('scheduleLive.imageRequirements')}</small>
            </label>
            {coverPreview && (
              <div className="schedule-sheet__cover-preview">
                <img
                  src={coverPreview}
                  onLoad={isDebug ? (e) => addDiag(`IMG.onLoad ${e.target.naturalWidth}x${e.target.naturalHeight}`) : undefined}
                  onError={isDebug ? () => addDiag('IMG.onError — failed to decode') : undefined}
                  alt={t('scheduleLive.fields.coverImage')}
                />
                <button type="button" onClick={() => { setCoverFile(null); setCoverPreview(''); setThumbnailUrl(''); }} disabled={loading}>
                  {t('scheduleLive.removeImage')}
                </button>
              </div>
            )}
            {loading && coverFile && (
              <progress className="schedule-sheet__upload-progress" max="100" value={uploadProgress} aria-label={t('scheduleLive.uploadingImage')} />
            )}
            <span className="schedule-sheet__optional">{t('scheduleLive.orImageUrl')}</span>
            <input
              className="schedule-sheet__input"
              type="url"
              placeholder="https://..."
              maxLength={500}
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              disabled={Boolean(coverFile)}
            />
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">
              Estimated duration <span className="schedule-sheet__optional">{t('scheduleLive.optional')}</span>
            </label>
            <select
              className="schedule-sheet__input"
              value={estimatedDurationMinutes}
              onChange={(e) => setEstimatedDurationMinutes(e.target.value)}
            >
              <option value="">—</option>
              <option value="30">30 min</option>
              <option value="45">45 min</option>
              <option value="60">1h</option>
              <option value="90">1h30</option>
              <option value="120">2h</option>
            </select>
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">{t('scheduleLive.fields.visibility')}</label>
            <div className="schedule-sheet__chips">
              {VISIBILITIES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`schedule-sheet__chip${visibility === v.id ? ' is-active' : ''}`}
                  disabled={v.id !== 'public'}
                  title={v.id !== 'public' ? 'Temporarily unavailable' : undefined}
                  onClick={() => setVisibility(v.id)}
                >
                  {v.label}{v.id !== 'public' ? ' · Soon' : ''}
                </button>
              ))}
            </div>
          </div>

          {error ? <p className="schedule-sheet__error">{error}</p> : null}

          <button
            type="submit"
            className="schedule-sheet__submit"
            disabled={loading || cancelling}
          >
            {loading ? t('scheduleLive.scheduling') : existingLive ? t('scheduleLive.saveChanges') : t('scheduleLive.scheduleLive')}
          </button>

          {existingLive && onCancel && (
            <button
              type="button"
              className="schedule-sheet__cancel-live"
              disabled={cancelling || loading}
              onClick={async () => {
                setCancelling(true);
                try { await onCancel(existingLive.id); } finally { setCancelling(false); }
              }}
            >
              <Trash2 size={15} strokeWidth={2} />
              {cancelling ? t('scheduleLive.cancelling') : t('scheduleLive.cancelLive')}
            </button>
          )}
        </form>

        {/* Diagnostic panel — only with ?debugCover=1 */}
        {isDebug && (
          <div style={{
            margin: '12px 16px',
            padding: '10px',
            background: '#0d1117',
            border: '1px solid #30363d',
            borderRadius: '8px',
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#e6edf3',
          }}>
            <div style={{ marginBottom: '6px', color: '#58a6ff', fontWeight: 'bold' }}>
              ◉ Cover Diagnostics
            </div>
            <div style={{ color: '#8b949e', marginBottom: '8px', lineHeight: '1.5' }}>
              <span>Build: <b style={{ color: '#ffa657' }}>{BUILD_ID}</b></span><br />
              <span>Host: {typeof window !== 'undefined' ? window.location.hostname : '?'}</span><br />
              <span>LAN: {typeof window !== 'undefined' && /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(window.location.hostname) ? <b style={{ color: '#3fb950' }}>YES</b> : <b style={{ color: '#f85149' }}>NO</b>}</span><br />
              <span>XHR patched: <b style={{ color: typeof window !== 'undefined' && window.__vuvioXHRPatched ? '#3fb950' : '#f85149' }}>{typeof window !== 'undefined' ? (window.__vuvioXHRPatched ?? 'NO') : '?'}</b></span>
            </div>
            {diagLog.length === 0 ? (
              <div style={{ color: '#6e7681', fontStyle: 'italic' }}>No events yet. Select a photo to start.</div>
            ) : (
              <pre style={{
                margin: 0,
                maxHeight: '220px',
                overflowY: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
                lineHeight: '1.6',
                color: '#e6edf3',
              }}>
                {diagLog.join('\n')}
              </pre>
            )}
            <button
              type="button"
              onClick={handleCopyDiag}
              style={{
                marginTop: '8px',
                padding: '6px 12px',
                background: '#21262d',
                border: '1px solid #30363d',
                borderRadius: '6px',
                color: '#c9d1d9',
                fontSize: '11px',
                cursor: 'pointer',
                width: '100%',
              }}
            >
              Copy Diagnostics
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
