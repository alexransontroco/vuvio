import { ChevronLeft, Download, Info, Share2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { POSTER_FORMATS, exportPosterBlob, renderEventPoster } from '../services/eventPosterCanvas.js';
import { canShareFile } from '../services/shareWatermark.js';

export default function EventPosterSheet({ event, shareUrl, onBack }) {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage?.startsWith('fr') ? 'fr' : 'en';

  const [activeFormat, setActiveFormat] = useState('facebook');
  const [renderStatus, setRenderStatus] = useState('idle'); // 'idle'|'rendering'|'ready'|'error'
  const [exportStatus, setExportStatus] = useState('idle'); // 'idle'|'exporting'|'done'|'error'
  const canvasRef = useRef(null);
  const renderKeyRef = useRef(0);

  const fmt = POSTER_FORMATS.find((f) => f.key === activeFormat);

  const render = useCallback(async () => {
    if (!canvasRef.current) return;
    const key = ++renderKeyRef.current;
    setRenderStatus('rendering');
    setExportStatus('idle');
    try {
      await renderEventPoster(canvasRef.current, { format: activeFormat, event, shareUrl, lang });
      if (renderKeyRef.current === key) setRenderStatus('ready');
    } catch (err) {
      console.error('[EventPosterSheet] render error:', err);
      if (renderKeyRef.current === key) setRenderStatus('error');
    }
  }, [activeFormat, event, shareUrl, lang]);

  useEffect(() => { render(); }, [render]);

  const handleSaveOrShare = useCallback(async () => {
    setExportStatus('exporting');
    try {
      const blob = await exportPosterBlob(activeFormat, event, shareUrl, lang);
      const filename = `vuvio-${activeFormat}-${Date.now()}.jpg`;

      if (canShareFile()) {
        const file = new File([blob], filename, { type: 'image/jpeg' });
        try {
          await navigator.share({
            files: [file],
            title: event.title || 'Vuvio Event',
          });
          setExportStatus('done');
          window.setTimeout(() => setExportStatus('idle'), 2500);
          return;
        } catch (e) {
          if (e.name === 'AbortError') { setExportStatus('idle'); return; }
          // Fall through to download
        }
      }

      // Desktop / fallback: trigger download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1200);
      setExportStatus('done');
      window.setTimeout(() => setExportStatus('idle'), 2500);
    } catch (err) {
      console.error('[EventPosterSheet] export error:', err);
      setExportStatus('error');
    }
  }, [activeFormat, event, shareUrl, lang]);

  const isStory = activeFormat === 'story';
  const isFacebook = activeFormat === 'facebook';

  const T = {
    title:        lang === 'fr' ? 'Affiche promotionnelle' : 'Promotional poster',
    formats:      POSTER_FORMATS.map((f) => ({ ...f, displayLabel: lang === 'fr' ? f.labelFr : f.label })),
    storyTip:     lang === 'fr'
      ? 'Enregistrez l\'affiche, puis dans votre Story Instagram ajoutez le sticker de lien dans la zone en pointillés.'
      : 'Save the poster, then in Instagram Stories add your link sticker in the dotted placeholder area.',
    btnShare:     lang === 'fr' ? 'Partager l\'affiche' : 'Share poster',
    btnSave:      lang === 'fr' ? 'Enregistrer' : 'Save to photos',
    btnExporting: lang === 'fr' ? 'Export en cours…' : 'Exporting…',
    btnDone:      lang === 'fr' ? 'Enregistré !' : 'Saved!',
    btnError:     lang === 'fr' ? 'Réessayer' : 'Retry',
    errorMsg:     lang === 'fr' ? 'L\'export a échoué.' : 'Export failed.',
    renderError:  lang === 'fr' ? 'Erreur de rendu. Vérifiez votre connexion.' : 'Render failed. Check your connection.',
  };

  function btnLabel() {
    if (exportStatus === 'exporting') return T.btnExporting;
    if (exportStatus === 'done') return T.btnDone;
    if (exportStatus === 'error') return T.btnError;
    return canShareFile() ? T.btnShare : T.btnSave;
  }

  function btnIcon() {
    if (exportStatus === 'exporting' || exportStatus === 'done') return null;
    return canShareFile() ? <Share2 size={15} strokeWidth={2} /> : <Download size={15} strokeWidth={2} />;
  }

  return (
    <div className="sls-sheet sls-poster-sheet" role="dialog" aria-modal="true" aria-label={T.title}>
      <button type="button" className="sls-backdrop" onClick={onBack} aria-label="Close" />
      <div className="sls-panel sls-poster-panel">
        <span className="sls-handle" aria-hidden="true" />

        {/* Nav bar */}
        <div className="sls-poster-nav">
          <button type="button" className="sls-back-btn" onClick={onBack} aria-label="Back">
            <ChevronLeft size={20} strokeWidth={2} />
          </button>
          <span className="sls-poster-nav__title">{T.title}</span>
          <div style={{ width: 36 }} />
        </div>

        {/* Format tabs */}
        <div className="sls-poster-tabs" role="tablist">
          {T.formats.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={activeFormat === f.key}
              className={`sls-poster-tab${activeFormat === f.key ? ' sls-poster-tab--active' : ''}`}
              onClick={() => setActiveFormat(f.key)}
            >
              {f.displayLabel}
              <span className="sls-poster-tab__size">{f.size}</span>
            </button>
          ))}
        </div>

        {/* Canvas preview */}
        <div className={`sls-poster-preview-wrap sls-poster-preview-wrap--${activeFormat}`}>
          <div className={`sls-poster-preview sls-poster-preview--${activeFormat}`}>
            {renderStatus === 'rendering' && (
              <div className="sls-poster-skeleton" aria-hidden="true">
                <div className="sls-poster-skeleton__shimmer" />
              </div>
            )}
            {renderStatus === 'error' && (
              <div className="sls-poster-error-state" aria-live="polite">
                <p>{T.renderError}</p>
                <button type="button" className="sls-secondary-btn" onClick={render}>
                  {lang === 'fr' ? 'Réessayer' : 'Retry'}
                </button>
              </div>
            )}
            <canvas
              ref={canvasRef}
              className="sls-poster-canvas"
              style={{ opacity: renderStatus === 'ready' ? 1 : 0 }}
            />
          </div>
        </div>

        {/* Story instruction */}
        {isStory && (
          <div className="sls-poster-tip" role="note">
            <Info size={14} strokeWidth={2} className="sls-poster-tip__icon" />
            <p>{T.storyTip}</p>
          </div>
        )}

        {/* Export action */}
        <div className="sls-poster-actions">
          <button
            type="button"
            className={`sls-primary-btn sls-poster-export-btn${exportStatus === 'done' ? ' sls-poster-export-btn--done' : ''}`}
            onClick={handleSaveOrShare}
            disabled={renderStatus !== 'ready' || exportStatus === 'exporting'}
          >
            {btnIcon()}
            {btnLabel()}
          </button>
          {exportStatus === 'error' && (
            <p className="sls-poster-export-error" role="alert">{T.errorMsg}</p>
          )}
        </div>
      </div>
    </div>
  );
}
