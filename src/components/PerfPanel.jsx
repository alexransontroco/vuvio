import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const MAX_RECORDS = 1200;
const report = { records: [], frames: [], memory: [], videoCreated: 0, videoRemoved: 0 };
let activeRoute = window.location.pathname;
let lastPointer = null;
let lastNavigation = null;

export function recordPerfNavigation(target, label) {
  if (!import.meta.env.DEV || sessionStorage.getItem('vuvio-perf') !== '1') return;
  lastNavigation = { at: performance.now(), target, label };
  window.dispatchEvent(new CustomEvent('vuvio-perf-record', { detail: { type: 'navigation handler', route: activeRoute, target, label } }));
}

export function recordPerfCommit(id, phase, actualDuration, baseDuration) {
  if (import.meta.env.DEV && sessionStorage.getItem('vuvio-perf') === '1') {
    window.dispatchEvent(new CustomEvent('vuvio-perf-record', { detail: { type: 'react commit', route: activeRoute, id, phase, duration: Math.round(actualDuration * 10) / 10, baseDuration: Math.round(baseDuration * 10) / 10 } }));
  }
}

const summarize = () => {
  const sorted = [...report.frames].sort((a, b) => a - b);
  const total = sorted.reduce((sum, value) => sum + value, 0);
  const longTasks = report.records.filter((item) => item.type === 'long task');
  return {
    fps: sorted.length ? Math.round(1000 / (total / sorted.length)) : 0,
    minFps: sorted.length ? Math.round(1000 / Math.max(...sorted)) : 0,
    frameMs: sorted.length ? { p50: sorted[Math.floor(sorted.length * 0.5)], p95: sorted[Math.floor(sorted.length * 0.95)], over33ms: sorted.filter((n) => n > 33).length, over50ms: sorted.filter((n) => n > 50).length } : null,
    longTaskTotalMs: Math.round(longTasks.reduce((sum, entry) => sum + entry.duration, 0)),
    longTaskCount: longTasks.length,
    videos: { active: [...document.querySelectorAll('video')].filter((video) => !video.paused && !video.ended).length, mounted: document.querySelectorAll('video').length, created: report.videoCreated, removed: report.videoRemoved },
    memory: performance.memory?.usedJSHeapSize ?? null,
    records: [...report.records],
    memoryHistory: [...report.memory],
  };
};

export default function PerfPanel() {
  const location = useLocation();
  const [snapshot, setSnapshot] = useState(summarize);
  const routeTime = useRef(performance.now());
  const pending = useRef(false);

  useEffect(() => {
    let raf;
    let previousFrame = performance.now();
    let lastSample = previousFrame;
    const record = (entry) => {
      report.records.push({ at: Math.round(performance.now()), route: activeRoute, ...entry });
      if (report.records.length > MAX_RECORDS) report.records.splice(0, report.records.length - MAX_RECORDS);
      pending.current = true;
    };
    const frame = (now) => {
      const delta = now - previousFrame;
      previousFrame = now;
      if (delta > 0 && delta < 1000) {
        report.frames.push(delta);
        if (report.frames.length > 900) report.frames.shift();
      }
      if (now - lastSample >= 1000) {
        const memory = performance.memory?.usedJSHeapSize;
        if (memory != null) report.memory.push({ at: Math.round(now), bytes: memory, route: activeRoute });
        if (report.memory.length > 600) report.memory.shift();
        lastSample = now;
        pending.current = true;
        if (pending.current) { setSnapshot(summarize()); pending.current = false; }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const eventTypes = ['pointerdown', 'pointerup', 'pointercancel', 'lostpointercapture', 'click'];
    const describe = (event) => {
      const control = event.target?.closest?.('a,button,[role="button"]');
      return control ? { label: control.getAttribute('aria-label') || control.innerText?.trim().slice(0, 100) || control.tagName, destination: control.getAttribute('href') || control.dataset?.to || null } : { label: event.target?.tagName || 'unknown' };
    };
    const onInput = (event) => {
      const at = performance.now();
      const control = describe(event);
      const processingDelay = Math.max(0, at - event.timeStamp);
      if (event.type === 'pointerdown') lastPointer = { at, route: activeRoute, ...control };
      const interaction = lastPointer && ['pointerup', 'pointercancel', 'click'].includes(event.type) ? {
        contactMs: event.type === 'pointerup' || event.type === 'pointercancel' ? Math.round(at - lastPointer.at) : undefined,
        processDelayMs: Math.round(processingDelay),
      } : { processDelayMs: Math.round(processingDelay) };
      record({ type: event.type, ...control, ...interaction });
    };
    eventTypes.forEach((type) => document.addEventListener(type, onInput, true));

    const onNavigation = (event) => record({ type: 'navigation handler', target: event.detail.target, label: event.detail.label, processDelayMs: lastPointer ? Math.round(performance.now() - lastPointer.at) : null });
    const onCustomRecord = (event) => record(event.detail);
    window.addEventListener('vuvio-perf-navigation', onNavigation);
    window.addEventListener('vuvio-perf-record', onCustomRecord);

    const observer = (type, callback) => {
      if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return null;
      const item = new PerformanceObserver(callback);
      try { item.observe({ type, buffered: true }); return item; } catch { item.disconnect(); return null; }
    };
    const longTaskObserver = observer('longtask', (list) => list.getEntries().forEach((entry) => record({ type: 'long task', duration: Math.round(entry.duration), attribution: entry.attribution?.map((part) => ({ name: part.name, containerType: part.containerType, containerName: part.containerName, containerId: part.containerId, containerSrc: part.containerSrc })) ?? [] })));
    const lofObserver = observer('long-animation-frame', (list) => list.getEntries().forEach((entry) => record({ type: 'long animation frame', duration: Math.round(entry.duration), blockingDuration: Math.round(entry.blockingDuration || 0), scripts: entry.scripts?.map((script) => ({ sourceURL: script.sourceURL, sourceFunctionName: script.sourceFunctionName, invoker: script.invoker, duration: Math.round(script.duration), forcedStyleAndLayoutDuration: Math.round(script.forcedStyleAndLayoutDuration || 0) })) ?? [] })));

    const videoStarts = new WeakMap();
    const onVideo = (event) => {
      if (event.type === 'loadstart' || event.type === 'waiting') videoStarts.set(event.target, performance.now());
      const started = videoStarts.get(event.target);
      record({ type: `video ${event.type}`, videoSrc: event.target.currentSrc || event.target.src || '', loadMs: event.type === 'playing' && started ? Math.round(performance.now() - started) : undefined, readyState: event.target.readyState });
    };
    const videoEvents = ['loadstart', 'loadeddata', 'waiting', 'playing', 'error'];
    videoEvents.forEach((type) => document.addEventListener(type, onVideo, true));
    const videoObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) for (const node of mutation.addedNodes) {
        if (node.nodeType !== 1) continue;
        const count = (node.matches?.('video') ? 1 : 0) + (node.querySelectorAll?.('video').length || 0);
        if (count) { report.videoCreated += count; record({ type: 'video mounted', count }); }
      }
      for (const mutation of mutations) for (const node of mutation.removedNodes) {
        if (node.nodeType !== 1) continue;
        const count = (node.matches?.('video') ? 1 : 0) + (node.querySelectorAll?.('video').length || 0);
        if (count) { report.videoRemoved += count; record({ type: 'video unmounted', count }); }
      }
    });
    videoObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(raf);
      eventTypes.forEach((type) => document.removeEventListener(type, onInput, true));
      videoEvents.forEach((type) => document.removeEventListener(type, onVideo, true));
      window.removeEventListener('vuvio-perf-navigation', onNavigation);
      window.removeEventListener('vuvio-perf-record', onCustomRecord);
      longTaskObserver?.disconnect();
      lofObserver?.disconnect();
      videoObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    activeRoute = `${location.pathname}${location.search}`;
    routeTime.current = performance.now();
    window.dispatchEvent(new CustomEvent('vuvio-perf-record', { detail: { type: 'route changed', route: activeRoute, fromHandlerMs: lastNavigation ? Math.round(routeTime.current - lastNavigation.at) : null } }));
    let cancelled = false;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (cancelled) return;
      const main = document.querySelector('.route-transition main,.route-transition [role="main"],.route-transition .screen,.route-transition > *');
      window.dispatchEvent(new CustomEvent('vuvio-perf-record', { detail: { type: 'first route content', route: activeRoute, fromHandlerMs: lastNavigation ? Math.round(performance.now() - lastNavigation.at) : null, contentFound: Boolean(main) } }));
    }));
    return () => { cancelled = true; };
  }, [location.pathname, location.search]);

  const reset = () => {
    report.records.length = 0;
    report.frames.length = 0;
    report.memory.length = 0;
    report.videoCreated = 0;
    report.videoRemoved = 0;
    lastPointer = null;
    lastNavigation = null;
    setSnapshot(summarize());
  };
  const copy = async () => {
    const text = JSON.stringify({ url: window.location.href, userAgent: navigator.userAgent, supportedObservers: PerformanceObserver.supportedEntryTypes || [], ...summarize() }, null, 2);
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    const field = document.createElement('textarea'); field.value = text; document.body.appendChild(field); field.select(); document.execCommand('copy'); field.remove();
  };
  return <aside style={{ position: 'fixed', top: 8, right: 8, zIndex: 2147483647, width: 290, maxHeight: '45vh', overflow: 'auto', padding: 8, background: '#07131eea', color: 'white', font: '11px monospace', border: '1px solid cyan', pointerEvents: 'auto' }}>
    <div>FPS moy {snapshot.fps} · min {snapshot.minFps} · p95 frame {snapshot.frameMs?.p95 ? `${Math.round(snapshot.frameMs.p95)}ms` : 'n/d'}</div>
    <div>Long tasks {snapshot.longTaskCount} / {snapshot.longTaskTotalMs}ms · vidéos {snapshot.videos.active} actives, {snapshot.videos.mounted} montées (+{snapshot.videos.created}/−{snapshot.videos.removed}) · mémoire {snapshot.memory ? `${(snapshot.memory / 1048576).toFixed(1)} Mo` : 'n/d'}</div>
    <button type="button" onClick={copy}>Copier le rapport</button> <button type="button" onClick={reset}>Réinitialiser</button>
    <pre style={{ whiteSpace: 'pre-wrap' }}>{snapshot.records.slice(-14).map((entry) => `${entry.at} ${entry.route} ${entry.type} ${entry.duration ?? entry.fromHandlerMs ?? entry.loadMs ?? entry.contactMs ?? ''} ${entry.label || entry.target || entry.path || ''}`).join('\n')}</pre>
  </aside>;
}
