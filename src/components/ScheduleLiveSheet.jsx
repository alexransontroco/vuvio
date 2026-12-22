import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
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

export default function ScheduleLiveSheet({ existingLive, mode: requestedMode, onClose, onScheduled, onCancel }) {
  const mode = requestedMode ?? (existingLive ? 'edit' : 'create');
  const editingLive = mode === 'edit' ? existingLive : null;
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
  const [title, setTitle] = useState(editingLive?.title || '');
  const [datetime, setDatetime] = useState(localDateTime(editingLive?.scheduledStartAt));
  const [category, setCategory] = useState(editingLive?.category || 'outdoor');
  const [environment, setEnvironment] = useState(editingLive?.environment || 'land');
  const [description, setDescription] = useState(editingLive?.description || '');
  const [city, setCity] = useState(editingLive?.city || '');
  const [visibility, setVisibility] = useState(editingLive?.visibility || 'public');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(editingLive?.thumbnailUrl || '');
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [estimatedDurationMinutes, setEstimatedDurationMinutes] = useState(editingLive?.estimatedDurationMinutes || '');
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const errorRef = useRef(null);

  useEffect(() => {
    setTitle(editingLive?.title || '');
    setDatetime(localDateTime(editingLive?.scheduledStartAt));
    setCategory(editingLive?.category || 'outdoor');
    setEnvironment(editingLive?.environment || 'land');
    setDescription(editingLive?.description || '');
    setCity(editingLive?.city || '');
    setVisibility(editingLive?.visibility || 'public');
    setCoverFile(null);
    setCoverPreview(editingLive?.thumbnailUrl || '');
    setCoverRemoved(false);
    setUploadProgress(0);
    setEstimatedDurationMinutes(editingLive?.estimatedDurationMinutes || '');
    setError('');
  }, [mode, editingLive?.id]);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [error]);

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
    setCoverRemoved(false);

    addDiag(`FileReader.readAsDataURL started`);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target.result ?? '';
      addDiag(`FileReader.onload prefix="${result.slice(0, 35)}" len=${result.length}`);
      setCoverPreview(result);
    };
    reader.onerror = () => {
      addDiag(`FileReader.onerror err="${reader.error?.message}"`);
      setCoverFile(null);
      setCoverPreview('');
      setError(t('scheduleLive.errors.imageReadFailed'));
    };
    reader.readAsDataURL(file);
  };

  // ── Submit ───────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'edit' && (typeof editingLive?.id !== 'string' || !editingLive.id.trim())) {
      setError(t('scheduleLive.errors.eventUnavailable'));
      return;
    }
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
      let uploadedThumbnailUrl = coverRemoved ? null : (editingLive?.thumbnailUrl || null);
      if (coverFile) {
        let uploaded;
        try {
          uploaded = await uploadLiveCover(
            coverFile,
            (pct) => { setUploadProgress(pct); },
            isDebug ? addDiag : null,
          );
        } catch (uploadError) {
          addDiag(`COVER upload failed; preserving existing event and form: ${uploadError.message}`);
          throw new Error(t('scheduleLive.errors.coverUploadFailed'));
        }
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
      const result = mode === 'edit' ? await updateScheduledStream(editingLive.id, input) : await scheduleStream(input);
      const streamId = result?.stream?.id;
      if (typeof streamId !== 'string' || !streamId.trim()) throw new Error(t('scheduleLive.errors.scheduleFailed'));
      uploadedCoverRef = null;
      addDiag(`API ok streamId=${streamId}`);
      onScheduled?.({ streamId });
      onClose();
    } catch (err) {
      addDiag(`SUBMIT error: ${err.message}`);
      await deleteUploadedCover(uploadedCoverRef);
      const message = err instanceof Error ? err.message.trim() : '';
      setError(!message || /failed to fetch|networkerror|load failed/i.test(message)
        ? t('scheduleLive.errors.connectionFailed')
        : message);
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
    <div className="create-sheet" role="dialog" aria-modal="true" aria-label={mode === 'edit' ? t('scheduleLive.editTitle') : t('scheduleLive.title')} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="create-sheet__panel schedule-sheet">
        <div className="create-sheet__header">
          <strong>{mode === 'edit' ? t('scheduleLive.editTitle') : t('scheduleLive.title')}</strong>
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
            <div className={`schedule-sheet__cover-picker${coverPreview ? ' has-preview' : ''}`}>
              {coverPreview ? (
                <img
                  className="schedule-sheet__cover-picker-preview"
                  src={coverPreview}
                  onLoad={isDebug ? (e) => addDiag(`IMG.onLoad ${e.target.naturalWidth}x${e.target.naturalHeight}`) : undefined}
                  onError={() => {
                    if (isDebug) addDiag('IMG.onError — failed to decode');
                    setCoverFile(null);
                    setCoverPreview('');
                    setError(t('scheduleLive.errors.imageReadFailed'));
                  }}
                  alt={t('scheduleLive.fields.coverImage')}
                />
              ) : (
                <div className="schedule-sheet__cover-picker-empty"><ImagePlus size={23} /><span>{t('scheduleLive.coverPrompt')}</span><small>{t('scheduleLive.imageRequirements')}</small></div>
              )}
              <div className="schedule-sheet__cover-picker-actions">
                <button type="button" onClick={() => cameraInputRef.current?.click()} disabled={loading || cancelling}>
                  <Camera size={15} />{coverPreview ? t('scheduleLive.replaceImage') : t('scheduleLive.takePhoto')}
                </button>
                <button type="button" onClick={() => galleryInputRef.current?.click()} disabled={loading || cancelling}>
                  <ImagePlus size={15} />{t('scheduleLive.chooseImage')}
                </button>
                {coverPreview ? <button type="button" className="is-danger" onClick={() => { setCoverFile(null); setCoverPreview(''); setCoverRemoved(true); }} disabled={loading}>{t('scheduleLive.removeImage')}</button> : null}
              </div>
              <input ref={cameraInputRef} className="schedule-sheet__file-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={handleCoverChange} disabled={loading || cancelling} />
              <input ref={galleryInputRef} className="schedule-sheet__file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleCoverChange} disabled={loading || cancelling} />
              {coverFile ? <small className="schedule-sheet__cover-name">{coverFile.name}</small> : null}
            </div>
            {loading && coverFile && (
              <div className="schedule-sheet__upload-status" role="status">
                <progress className="schedule-sheet__upload-progress" max="100" value={uploadProgress} aria-label={t('scheduleLive.uploadingImage')} />
                <span>{t('scheduleLive.uploadingImage')} {Math.round(uploadProgress)}%</span>
              </div>
            )}
          </div>

          <div className="schedule-sheet__field">
            <label className="schedule-sheet__label">
              {t('scheduleLive.fields.estimatedDuration')} <span className="schedule-sheet__optional">{t('scheduleLive.optional')}</span>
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

          {error ? <p ref={errorRef} className="schedule-sheet__error" role="alert">{error}</p> : null}

          <button
            type="submit"
            className="schedule-sheet__submit"
            disabled={loading || cancelling}
          >
            {loading ? t('scheduleLive.scheduling') : mode === 'edit' ? t('scheduleLive.saveChanges') : t('scheduleLive.scheduleLive')}
          </button>

          {mode === 'edit' && editingLive && onCancel && (
            <button
              type="button"
              className="schedule-sheet__cancel-live"
              disabled={cancelling || loading}
              onClick={async () => {
                setCancelling(true);
                try { await onCancel(editingLive.id); } finally { setCancelling(false); }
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
