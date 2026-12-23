// MapLibre globe page; the recipe route remains an alias until the MVP route decision.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff, CalendarDays, Play, Plus, SlidersHorizontal, X } from 'lucide-react';
import MapLibreGlobe from '../components/globe/maplibre/MapLibreGlobe.jsx';
import MapBottomSheet from '../components/map/MapBottomSheet.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { createNotification, getRemindedStreamIds } from '../services/notificationService.js';
import { subscribeToCreatedLives } from '../services/createdLiveService.js';
import { computeStreamCounts, streamKind } from '../components/globe/maplibre/vuvioStreamSource.js';
import { mapStreams } from '../data/mapStreams.js';
import { formatLocalSchedule, getCountdownState, makeCountdownLabels } from '../utils/countdown.js';
import '../styles/pages/maplibre-globe.css';
import '../styles/pages/globe-test.css';

function watchPath(stream) {
  return `/watch?live=${encodeURIComponent(stream.id)}`;
}

function scheduleDate(stream) {
  const raw = stream.startsAt ?? stream.scheduledStartAt ?? stream.startAt;
  if (raw) {
    const date = raw?.toDate ? raw.toDate() : new Date(raw);
    if (Number.isFinite(date.getTime())) return date;
  }
  if (!stream.day || !stream.time) return null;
  const date = new Date();
  const normalizedDay = String(stream.day).toLowerCase();
  if (['tmrw', 'tomorrow', 'demain'].includes(normalizedDay)) date.setDate(date.getDate() + 1);
  const match = String(stream.time).match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

function UpcomingCountdown({ startsAt, labels }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const countdown = getCountdownState(startsAt, now, labels);
  return (
    <div className="gt2-card__countdown" aria-live="off">
      <span className="gt2-card__countdown-label">{countdown.label}</span>
      {countdown.value && <strong className="gt2-card__countdown-value">{countdown.value}</strong>}
    </div>
  );
}

export default function MapLibreGlobePage({ billboards = false } = {}) {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const countdownLabels = useMemo(() => makeCountdownLabels(t), [t]);
  const [searchParams] = useSearchParams();
  const disableAutoRotation = searchParams.get('hold') === '1';
  const pageRef = useRef(null);
  const focusLiveId = searchParams.get('live') || null;
  const [sheetState, setSheetState] = useState('closed');
  const [activeFamily, setActiveFamily] = useState('all');
  const [activeActivities, setActiveActivities] = useState([]);
  const [activeStatuses, setActiveStatuses] = useState(['live', 'replay']);
  const [selectedStream, setSelectedStream] = useState(null);
  const [selectedCluster, setSelectedCluster] = useState(null);
  const [remindedIds, setRemindedIds] = useState(() => new Set());
  const upcomingMode = activeStatuses.includes('upcoming') && !activeStatuses.some((status) => status !== 'upcoming');

  const [createdLives, setCreatedLives] = useState([]);
  useEffect(() => {
    if (!billboards) return undefined;
    const page = pageRef.current;
    const navigation = document.querySelector('.bottom-nav');
    if (!page || !navigation) return undefined;
    const lockedElements = [
      document.documentElement,
      document.body,
      page.closest('.route-transition'),
      page.closest('.phone-stage'),
      page.closest('.app-canvas'),
    ].filter(Boolean);
    const lockStyleKeys = ['height', 'minHeight', 'maxHeight', 'overflow', 'overscrollBehavior'];
    const previousLockStyles = lockedElements.map((element) => lockStyleKeys.map((key) => element.style[key]));
    let viewportLocked = false;
    const restoreViewportStyles = () => {
      if (!viewportLocked) return;
      lockedElements.forEach((element, index) => {
        lockStyleKeys.forEach((key, styleIndex) => { element.style[key] = previousLockStyles[index][styleIndex]; });
      });
      viewportLocked = false;
    };
    const applyViewportLock = () => {
      if (window.innerWidth > 759) {
        restoreViewportStyles();
        return;
      }
      if (viewportLocked) return;
      viewportLocked = true;
      for (const element of lockedElements) {
        element.style.overflow = 'hidden';
        element.style.overscrollBehavior = 'none';
        if (element === document.documentElement || element === document.body || element.classList.contains('app-canvas') || element.classList.contains('phone-stage')) {
          element.style.height = '100dvh';
          element.style.minHeight = '0';
          element.style.maxHeight = '100dvh';
        }
      }
    };
    const updateNavigationAnchor = () => {
      const viewport = window.visualViewport;
      const viewportBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const navigationTop = navigation.getBoundingClientRect().top;
      page.style.setProperty('--globe-nav-edge', `${Math.max(0, viewportBottom - navigationTop)}px`);
    };
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateNavigationAnchor);
    observer?.observe(navigation);
    window.addEventListener('resize', updateNavigationAnchor, { passive: true });
    window.visualViewport?.addEventListener('resize', updateNavigationAnchor, { passive: true });
    window.visualViewport?.addEventListener('scroll', updateNavigationAnchor, { passive: true });
    window.addEventListener('resize', applyViewportLock, { passive: true });
    applyViewportLock();
    updateNavigationAnchor();
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateNavigationAnchor);
      window.removeEventListener('resize', applyViewportLock);
      window.visualViewport?.removeEventListener('resize', updateNavigationAnchor);
      window.visualViewport?.removeEventListener('scroll', updateNavigationAnchor);
      page.style.removeProperty('--globe-nav-edge');
      restoreViewportStyles();
    };
  }, [billboards]);
  useEffect(() => subscribeToCreatedLives(setCreatedLives), []);
  useEffect(() => {
    if (!user?.uid) {
      setRemindedIds(new Set());
      return;
    }
    getRemindedStreamIds(user.uid).then(setRemindedIds).catch(() => setRemindedIds(new Set()));
  }, [user?.uid]);
  const streamCounts = useMemo(() => computeStreamCounts(createdLives, activeStatuses), [createdLives, activeStatuses]);

  const selectStatusMode = (mode) => {
    setActiveStatuses(mode === 'upcoming' ? ['upcoming'] : ['live', 'replay']);
    setSelectedStream(null);
    setSelectedCluster(null);
  };

  const toggleReminder = async (stream) => {
    if (!user?.uid) return;
    const isReminded = remindedIds.has(stream.id);
    setRemindedIds((previous) => {
      const next = new Set(previous);
      isReminded ? next.delete(stream.id) : next.add(stream.id);
      return next;
    });
    if (!isReminded) {
      const startsAt = scheduleDate(stream);
      await createNotification(user.uid, {
        type: 'remind_me',
        streamId: stream.id,
        streamTitle: stream.experienceTitle || stream.title || stream.name,
        startsAt: startsAt?.toISOString() ?? null,
      }).catch(() => {});
    }
  };

  // Deeplink `?live=<id>` : si le statut du live cible n'est pas dans les filtres
  // actifs, on l'y ajoute pour qu'il reste visible sur le globe.
  useEffect(() => {
    if (!focusLiveId) return;
    const target = createdLives.find((s) => s.id === focusLiveId)
      || mapStreams.find((s) => s.id === focusLiveId);
    if (!target) return;
    const kind = streamKind(target);
    if (!activeStatuses.includes(kind)) {
      setActiveStatuses((prev) => prev.includes(kind) ? prev : [...prev, kind]);
    }
    // Si une famille restrictive est active mais que le live n'appartient pas à cette famille,
    // on revient à 'all' pour ne pas le masquer.
    if (activeFamily !== 'all' && target.family && target.family !== activeFamily) {
      setActiveFamily('all');
    }
  }, [focusLiveId, createdLives, activeStatuses, activeFamily]);

  const selectFamily = (next) => {
    setActiveFamily(next);
    if (next !== 'all') setActiveActivities([]);
  };

  const handleStreamSelect = useCallback((stream) => {
    setSelectedStream(stream);
    setSelectedCluster(null);
    setSheetState('closed');
  }, []);

  const loadMoreCluster = async () => {
    if (!selectedCluster || selectedCluster.loading || selectedCluster.offset >= selectedCluster.count) return;
    const current = selectedCluster;
    setSelectedCluster({ ...current, loading: true });
    const next = await current.loadMore(current.offset, Math.min(24, current.count - current.offset));
    setSelectedCluster((value) => value?.id === current.id
      ? { ...value, streams: [...value.streams, ...next], loading: false, offset: value.offset + next.length }
      : value);
  };

  // Si on arrive par un deeplink et que la famille filtrée masque le live cible,
  // on élargit les filtres pour garantir qu'il soit visible.
  // ex. `?live=<replay-id>` → on active aussi le statut replay.
  const handleFocusArrived = useCallback((stream) => {
    setSelectedStream(stream);
    setSheetState('closed');
  }, []);

  const closeFiche = () => setSelectedStream(null);

  return (
    <div ref={pageRef} className={`vuvio-maplibre-page${billboards ? ' is-billboards' : ''}`}>
      <MapLibreGlobe
        activeFamily={activeFamily}
        activeActivities={activeActivities}
        activeStatuses={activeStatuses}
        createdLives={createdLives}
        recordedDemos={[]}
        onStreamSelect={handleStreamSelect}
        focusLiveId={focusLiveId}
        onFocusArrived={handleFocusArrived}
        controlsVisible={!selectedStream && !selectedCluster}
        panelState={selectedStream || selectedCluster ? 'closed' : sheetState}
        billboards={billboards}
        disableAutoRotation={disableAutoRotation}
      />
      <div className="vuvio-globe-status-switcher" role="group" aria-label={t('globe.status.aria')}>
        <button
          type="button"
          aria-pressed={!upcomingMode}
          className={!upcomingMode ? 'is-active' : ''}
          onClick={() => selectStatusMode('live')}
        >
          <span className="vuvio-globe-status-switcher__live-dot" aria-hidden="true" />
          <span>{t('globe.status.liveNow')}</span>
        </button>
        <button
          type="button"
          aria-pressed={upcomingMode}
          className={upcomingMode ? 'is-active' : ''}
          onClick={() => selectStatusMode('upcoming')}
        >
          <CalendarDays size={14} strokeWidth={1.9} aria-hidden="true" />
          <span>{t('globe.status.upcoming')}</span>
        </button>
      </div>

      {!selectedStream && !selectedCluster && sheetState !== 'closed' && (
        <button type="button" className="vuvio-filter-backdrop" aria-label={t('globe.filters.close')} onClick={() => setSheetState('closed')} />
      )}

      {!selectedStream && !selectedCluster && sheetState === 'closed' && (
        <button type="button" className="gt2-filter-pill" onClick={() => setSheetState('half')}>
          <SlidersHorizontal size={17} strokeWidth={2} />
          <span>{t('explore.filters')}</span>
          {(activeFamily !== 'all' || activeActivities.length || upcomingMode) ? <small>{(activeFamily !== 'all' ? 1 : 0) + activeActivities.length}</small> : null}
        </button>
      )}

      {!selectedStream && !selectedCluster && sheetState !== 'closed' && (
        <MapBottomSheet
          sheetState={sheetState}
          onSheetStateChange={setSheetState}
          activeFamily={activeFamily}
          onFamilyChange={selectFamily}
          activeActivities={activeActivities}
          onActivitiesChange={setActiveActivities}
          streamCounts={streamCounts}
          variant="maplibre"
          fixedMapLibreSheet={billboards}
        />
      )}

      {selectedStream && (
        <aside className="test-globe-card" style={{ zIndex: 20 }}>
          <button type="button" className="test-globe-card__close" onClick={closeFiche}>
            <X size={14} strokeWidth={2} />
          </button>
          {selectedStream.image && <img src={selectedStream.image} alt="" loading="lazy" />}
          <div className="test-globe-card__body">
            <div className="test-globe-card__info">
              {selectedStream.subcategory && (
                <span
                  className="test-globe-card__tag"
                  style={{ '--experience-color': selectedStream.familyColor || '#5ee7ff' }}
                >
                  <i />{selectedStream.subcategory}
                </span>
              )}
              <h2>{selectedStream.title || selectedStream.experienceTitle || selectedStream.name || selectedStream.id}</h2>
              <p>
                {selectedStream.name}
                {selectedStream.city && ` · ${selectedStream.city}`}
                {selectedStream.country && `, ${selectedStream.country}`}
              </p>
              {selectedStream.status === 'upcoming' ? (() => {
                const startsAt = scheduleDate(selectedStream);
                return (
                  <>
                    {startsAt && <time className="vuvio-upcoming-card__schedule" dateTime={startsAt.toISOString()}>{formatLocalSchedule(startsAt, i18n.language)}</time>}
                    <UpcomingCountdown startsAt={startsAt} labels={countdownLabels} />
                  </>
                );
              })() : selectedStream.viewers && <strong>{selectedStream.viewers} viewers</strong>}
            </div>
            <div className="test-globe-card__actions">
              {selectedStream.status === 'upcoming' ? (
                <button
                  type="button"
                  className={`gt2-card__remind-btn${remindedIds.has(selectedStream.id) ? ' is-active' : ''}`}
                  aria-label={t(remindedIds.has(selectedStream.id) ? 'globe.reminded' : 'globe.remindMe')}
                  onClick={() => toggleReminder(selectedStream)}
                >
                  {remindedIds.has(selectedStream.id) ? <><BellOff size={13} strokeWidth={2} />{t('globe.reminded')}</> : <><Bell size={13} strokeWidth={2} />{t('globe.remindMe')}</>}
                </button>
              ) : (
                <button
                  type="button"
                  className="test-globe-card__watch"
                  onClick={() => navigate(watchPath(selectedStream))}
                >
                  <Play size={13} fill="currentColor" strokeWidth={1.8} />{t('common.watch')}
                </button>
              )}
            </div>
          </div>
        </aside>
      )}

      {selectedCluster && (
        <section className="gt2-cluster-sheet" aria-label={t('globe.clusterListAria')}>
          <div className="gt2-cluster-sheet__handle" />
          <header className="gt2-cluster-sheet__header">
            <span className="gt2-cluster-sheet__title">{t('globe.clusterCount', { count: selectedCluster.count })} · {t('globe.clusterPreview')}</span>
            <div className="vuvio-cluster-actions">
              <button type="button" className="gt2-cluster-sheet__close" aria-label={t('globe.zoomCluster')} onClick={selectedCluster.zoomIn}><Plus size={16} /></button>
              <button type="button" className="gt2-cluster-sheet__close" aria-label={t('common.close')} onClick={() => setSelectedCluster(null)}><X size={16} /></button>
            </div>
          </header>
          <div className="gt2-cluster-sheet__list">
            {selectedCluster.streams.map((stream) => (
              <div key={stream.id} className="gt2-cluster-sheet__item">
                <button type="button" className="gt2-cluster-sheet__item-left" onClick={() => handleStreamSelect(stream)} aria-label={t('globe.openLive', { name: stream.name || t('globe.creatorFallback') })}>
                  <img src={stream.image || stream.avatar} alt="" loading="lazy" />
                </button>
                <button type="button" className="gt2-cluster-sheet__item-body" onClick={() => handleStreamSelect(stream)}>
                  <span className="gt2-cluster-sheet__item-title">{stream.experienceTitle || stream.title || stream.subcategory || stream.name}</span>
                  <span className="gt2-cluster-sheet__item-creator">
                    {stream.avatar && <img className="vuvio-cluster-avatar" src={stream.avatar} alt="" loading="lazy" />}
                    {stream.name || t('globe.creatorFallback')} · {stream.activity || stream.job || stream.subcategory || t('globe.liveActivity')}
                  </span>
                  <span className="gt2-cluster-sheet__item-meta">{[stream.city, stream.country].filter(Boolean).join(', ')}{stream.viewers ? ` · ${Number(stream.viewers).toLocaleString()} viewers` : ''}</span>
                </button>
                <button type="button" className="gt2-cluster-sheet__item-watch" onClick={() => navigate(watchPath(stream))}>{t('common.watch')}</button>
              </div>
            ))}
            {selectedCluster.loading && <div className="vuvio-cluster-loading">{t('globe.loadingLives')}</div>}
            {!selectedCluster.loading && selectedCluster.offset < selectedCluster.count && <button type="button" className="vuvio-cluster-more" onClick={loadMoreCluster}>{t('globe.loadMoreLives')}</button>}
          </div>
        </section>
      )}
    </div>
  );
}
