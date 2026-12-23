import { lazy, Profiler, Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import BottomNav from './BottomNav.jsx';
import NotificationToast from './NotificationToast.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFollowedCreatorNotifications } from '../hooks/useFollowedCreatorNotifications.js';

const PerfPanel = import.meta.env.DEV ? lazy(() => import('./PerfPanel.jsx')) : null;
const onRouteRender = import.meta.env.DEV ? (id, phase, actualDuration, baseDuration) => {
  if (sessionStorage.getItem('vuvio-perf') === '1') window.dispatchEvent(new CustomEvent('vuvio-perf-record', { detail: { type: 'react commit', route: window.location.pathname, id, phase, duration: Math.round(actualDuration * 10) / 10, baseDuration: Math.round(baseDuration * 10) / 10 } }));
} : undefined;

export default function AppShell() {
  const location = useLocation();
  const { userProfile } = useAuth();
  const { notifications, dismissNotification } = useFollowedCreatorNotifications(userProfile);
  const isBroadcast = location.pathname.startsWith('/live/');
  const isStudio = location.pathname === '/studio' || location.pathname.startsWith('/studio/');
  const isLive = location.pathname === '/watch' || location.pathname.startsWith('/watch/');
  const isEditingProfile = location.pathname === '/profile/edit';
  const [liveNavCollapsed, setLiveNavCollapsed] = useState(false);
  const [perfEnabled] = useState(() => {
    if (!import.meta.env.DEV) return false;
    if (new URLSearchParams(window.location.search).get('perf') === '1') sessionStorage.setItem('vuvio-perf', '1');
    return sessionStorage.getItem('vuvio-perf') === '1';
  });

  useEffect(() => {
    setLiveNavCollapsed(false);
  }, [location.pathname]);

  return (
    <main className={`app-canvas${isLive ? ' app-canvas--live' : ''}${isStudio ? ' app-canvas--studio' : ''}`}>
      <section className={`phone-stage${isStudio ? ' phone-stage--studio' : ''}${isEditingProfile ? ' phone-stage--edit-profile' : ''}`} aria-label="VuVio mobile application">
        <Profiler id="route" onRender={onRouteRender}>
          <div className="route-transition" key={location.pathname}>
            <Outlet />
          </div>
        </Profiler>
        {!isBroadcast && !isStudio && !isEditingProfile ? (
          <BottomNav
            collapsible={isLive}
            collapsed={isLive && liveNavCollapsed}
            onExpand={() => setLiveNavCollapsed(false)}
            onCollapse={() => setLiveNavCollapsed(true)}
          />
        ) : null}
      </section>
      <NotificationToast notifications={notifications} onDismiss={dismissNotification} />
      {perfEnabled && PerfPanel ? <Suspense fallback={null}><PerfPanel /></Suspense> : null}
    </main>
  );
}
