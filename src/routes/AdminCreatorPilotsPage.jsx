import { collection, getDocs, getCountFromServer, query, where, orderBy, limit, collectionGroup } from 'firebase/firestore';
import { useEffect, useState, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isAdminEmail } from '../constants/adminEmails.js';
import { getStreamApiBase } from '../services/streamApi.ts';
import {
  listCreatorApplications,
  updateApplicationStatus,
  createDirectPilot,
  seedMockApplications,
  slugify,
} from '../services/creatorPilotService.js';
import {
  createInvitation,
  recordSentEmail,
  getSentHistory,
} from '../services/invitationService.js';

const ACCENT = '#35e3dc';
const SLUG_REGEX = /^[a-z0-9_-]{2,30}$/;

function BigStat({ value, label, sub, color = ACCENT }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 16,
      padding: '28px 24px',
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
    }}>
      <span style={{ fontSize: 40, fontWeight: 700, color, lineHeight: 1 }}>{value}</span>
      <span style={{ fontSize: 15, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>{label}</span>
      {sub ? <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>{sub}</span> : null}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <h2 style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', margin: '32px 0 12px' }}>
      {children}
    </h2>
  );
}

function StatusBadge({ status }) {
  const colors = {
    prospect: '#94a3b8',
    contacted: '#ffd166',
    onboarding: '#a78bfa',
    active: ACCENT,
    paused: '#fca5a5',
  };
  const color = colors[status] || '#94a3b8';
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20,
      background: `${color}18`, color,
      border: `1px solid ${color}44`, whiteSpace: 'nowrap',
    }}>
      {status || 'unknown'}
    </span>
  );
}

// ── Tab: Creators ──────────────────────────────────────────────────────────────

function CreatorsTab({ user }) {
  const [searchEmail, setSearchEmail] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [makePilotFor, setMakePilotFor] = useState(null); // { uid, email, displayName, photoURL }
  const [slugInput, setSlugInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const [confirmSuccess, setConfirmSuccess] = useState('');

  const [pilots, setPilots] = useState([]);
  const [pilotsLoading, setPilotsLoading] = useState(true);

  async function loadPilots() {
    setPilotsLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'pilots'), orderBy('updatedAt', 'desc'), limit(50)));
      setPilots(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {
      setPilots([]);
    } finally {
      setPilotsLoading(false);
    }
  }

  useEffect(() => { loadPilots(); }, []);

  async function handleSearch(e) {
    e.preventDefault();
    if (!searchEmail.trim()) return;
    setSearching(true);
    setSearchError('');
    setSearchResult(null);
    try {
      const API_BASE = import.meta.env.VITE_STREAM_API_BASE || '/api';
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/admin/users?email=${encodeURIComponent(searchEmail.trim())}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) { setSearchError(data.message || 'Error'); return; }
      if (!data.users?.length) { setSearchError('No user found with this email.'); return; }
      setSearchResult(data.users[0]);
    } catch {
      setSearchError('Network error');
    } finally {
      setSearching(false);
    }
  }

  async function handleConfirmPilot() {
    if (!makePilotFor) return;
    if (!SLUG_REGEX.test(slugInput)) { setConfirmError('Slug must be lowercase alphanumeric, 2-30 chars (a-z, 0-9, _, -)'); return; }
    setConfirming(true);
    setConfirmError('');
    setConfirmSuccess('');
    try {
      const API_BASE = import.meta.env.VITE_STREAM_API_BASE || '/api';
      const token = await user.getIdToken();
      const res = await fetch(`${API_BASE}/pilots/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          userId: makePilotFor.uid,
          slug: slugInput.trim(),
          active: true,
          displayName: makePilotFor.displayName || '',
          email: makePilotFor.email || '',
          notes: notesInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) { setConfirmError(data.message || 'Error'); return; }
      setConfirmSuccess(`Pilot created: @${data.pilot.slug}`);
      setMakePilotFor(null);
      setSlugInput('');
      setNotesInput('');
      loadPilots();
    } catch {
      setConfirmError('Network error');
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div>
      <SectionTitle>Search user</SectionTitle>
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <input
          type="email"
          placeholder="user@email.com"
          value={searchEmail}
          onChange={(e) => setSearchEmail(e.target.value)}
          style={{ flex: 1, padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: '#f2f7f6', fontSize: 14, outline: 'none' }}
        />
        <button type="submit" disabled={searching} style={{ padding: '10px 20px', borderRadius: 10, border: 'none', background: ACCENT, color: '#0a0a0a', fontWeight: 700, cursor: 'pointer', fontSize: 14 }}>
          {searching ? '...' : 'Search'}
        </button>
      </form>

      {searchError && <p style={{ color: '#ff7070', fontSize: 13, marginBottom: 12 }}>{searchError}</p>}

      {searchResult && (
        <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          {searchResult.photoURL
            ? <img src={searchResult.photoURL} alt="" style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }} />
            : <div style={{ width: 44, height: 44, borderRadius: '50%', background: `${ACCENT}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: ACCENT, fontWeight: 700 }}>{(searchResult.displayName || searchResult.email || '?')[0].toUpperCase()}</div>
          }
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: '#fff' }}>{searchResult.displayName || '—'}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{searchResult.email}</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginTop: 2, fontFamily: 'monospace' }}>{searchResult.uid}</div>
          </div>
          <button
            onClick={() => { setMakePilotFor(searchResult); setConfirmError(''); setConfirmSuccess(''); }}
            style={{ padding: '8px 16px', borderRadius: 8, border: `1px solid ${ACCENT}44`, background: `${ACCENT}12`, color: ACCENT, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}
          >
            Make Pilot
          </button>
        </div>
      )}

      {makePilotFor && (
        <div style={{ background: 'rgba(53,227,220,0.05)', border: `1px solid ${ACCENT}33`, borderRadius: 14, padding: '16px', marginBottom: 20 }}>
          <p style={{ color: ACCENT, fontWeight: 700, fontSize: 14, marginBottom: 12 }}>
            Assign pilot slug for {makePilotFor.displayName || makePilotFor.email}
          </p>
          <input
            type="text"
            placeholder="slug (e.g. warren)"
            value={slugInput}
            onChange={(e) => setSlugInput(e.target.value.toLowerCase())}
            style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: '#f2f7f6', fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 10 }}
          />
          <textarea
            placeholder="Notes (optional)"
            value={notesInput}
            onChange={(e) => setNotesInput(e.target.value)}
            rows={3}
            style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: '#f2f7f6', fontSize: 14, outline: 'none', boxSizing: 'border-box', resize: 'vertical', marginBottom: 10 }}
          />
          {confirmError && <p style={{ color: '#ff7070', fontSize: 13, marginBottom: 10 }}>{confirmError}</p>}
          {confirmSuccess && <p style={{ color: ACCENT, fontSize: 13, marginBottom: 10 }}>{confirmSuccess}</p>}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={handleConfirmPilot} disabled={confirming} style={{ flex: 1, padding: '10px', borderRadius: 10, border: 'none', background: ACCENT, color: '#0a0a0a', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {confirming ? 'Saving...' : 'Confirm'}
            </button>
            <button onClick={() => setMakePilotFor(null)} style={{ padding: '10px 20px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)', fontSize: 14, cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <SectionTitle>Active pilots ({pilots.filter((p) => p.active).length})</SectionTitle>
      {pilotsLoading
        ? <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Loading...</p>
        : pilots.length === 0
          ? <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>No pilots yet.</p>
          : pilots.map((pilot) => (
            <div key={pilot.id} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14, marginBottom: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: '#fff' }}>{pilot.displayName || pilot.userId?.slice(0, 10)}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>@{pilot.slug} · {pilot.email || '—'}</div>
              </div>
              <StatusBadge status={pilot.active ? 'active' : 'paused'} />
            </div>
          ))
      }
    </div>
  );
}

// ── Tab: Events ───────────────────────────────────────────────────────────────

function EventsTab() {
  const [pilots, setPilots] = useState([]);
  const [streams, setStreams] = useState({});
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    async function load() {
      const pilotsSnap = await getDocs(query(collection(db, 'pilots'), where('active', '==', true), limit(30))).catch(() => null);
      const activePilots = (pilotsSnap?.docs ?? []).map((d) => ({ id: d.id, ...d.data() }));
      setPilots(activePilots);

      const streamMap = {};
      await Promise.all(activePilots.map(async (pilot) => {
        const snap = await getDocs(
          query(collection(db, 'streams'), where('creatorId', '==', pilot.userId), orderBy('createdAt', 'desc'), limit(5))
        ).catch(() => null);
        streamMap[pilot.userId] = (snap?.docs ?? []).map((d) => ({ id: d.id, ...d.data() }));
      }));
      setStreams(streamMap);
      setLoading(false);
    }
    load();
  }, []);

  function copyUrl(url) {
    navigator.clipboard.writeText(url).then(() => { setCopied(url); setTimeout(() => setCopied(''), 2000); });
  }

  if (loading) return <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Loading...</p>;

  return (
    <div>
      {pilots.length === 0 && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>No active pilots.</p>}
      {pilots.map((pilot) => (
        <div key={pilot.id} style={{ marginBottom: 28 }}>
          <SectionTitle>@{pilot.slug} — {pilot.displayName || pilot.userId?.slice(0, 10)}</SectionTitle>
          {(streams[pilot.userId] ?? []).length === 0
            ? <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>No streams found.</p>
            : (streams[pilot.userId] ?? []).map((stream) => {
              const eventUrl = `${window.location.origin}/event/${stream.id}?ref=${pilot.slug}`;
              const statusColors = { scheduled: ACCENT, live: '#ff4d4d', completed: '#89f0a8', cancelled: '#fca5a5' };
              return (
                <div key={stream.id} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '12px 16px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{stream.title || 'Untitled'}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{eventUrl}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20, background: `${statusColors[stream.status] || '#94a3b8'}18`, color: statusColors[stream.status] || '#94a3b8', border: `1px solid ${statusColors[stream.status] || '#94a3b8'}44`, flexShrink: 0 }}>
                    {stream.status}
                  </span>
                  <button
                    onClick={() => copyUrl(eventUrl)}
                    style={{ padding: '6px 12px', borderRadius: 8, border: `1px solid ${copied === eventUrl ? ACCENT : 'rgba(255,255,255,0.12)'}`, background: copied === eventUrl ? `${ACCENT}18` : 'rgba(255,255,255,0.05)', color: copied === eventUrl ? ACCENT : 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}
                  >
                    {copied === eventUrl ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              );
            })
          }
        </div>
      ))}
    </div>
  );
}

// ── Tab: Registrations ────────────────────────────────────────────────────────

function RegistrationsTab() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const token = await user?.getIdToken(true);
        const response = await fetch(`${getStreamApiBase()}/admin/creator-pilots/performance`, { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error('Admin metrics unavailable');
        const data = await response.json();
        if (!cancelled) setDashboard(data);
      } catch {
        if (!cancelled) setDashboard({ error: true });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [user]);

  if (loading) return <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Loading...</p>;
  if (dashboard?.error) return <p role="alert" style={{ color: '#fca5a5', fontSize: 13 }}>Admin registration metrics could not be loaded.</p>;
  const pilots = (dashboard?.pilots ?? []).filter((pilot) => pilot.active === true);
  const streams = dashboard?.streamsByPilot ?? {};
  const counts = dashboard?.countsByStream ?? {};

  return (
    <div>
      {pilots.length === 0 && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>No active pilots.</p>}
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead><tr style={{ color: 'rgba(255,255,255,0.4)', textAlign: 'left' }}>
            <th style={{ padding: '8px 12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Pilot</th><th style={{ padding: '8px 12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Event</th><th style={{ padding: '8px 12px', fontWeight: 600, whiteSpace: 'nowrap' }}>Status</th><th style={{ padding: '8px 12px', fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap' }}>Registered</th><th style={{ padding: '8px 12px', fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap' }}>Confirmed</th>
          </tr></thead>
          <tbody>{pilots.flatMap((pilot) => (streams[pilot.userId] ?? []).map((stream) => (
            <tr key={stream.id} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              <td style={{ padding: '10px 12px', color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>@{pilot.slug}</td><td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.7)', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 200, whiteSpace: 'nowrap' }}>{stream.title || 'Untitled'}</td><td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}><StatusBadge status={stream.status} /></td><td style={{ padding: '10px 12px', textAlign: 'right', color: ACCENT, fontWeight: 700 }}>{counts[stream.id]?.total ?? 0}</td><td style={{ padding: '10px 12px', textAlign: 'right', color: '#89f0a8', fontWeight: 700 }}>{counts[stream.id]?.confirmed ?? 0}</td>
            </tr>
          )))}</tbody>
        </table>
      </div>
    </div>
  );
}

// ── Tab: Performance ──────────────────────────────────────────────────────────

function PerformanceTab() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const token = await user?.getIdToken(true);
        const response = await fetch(`${getStreamApiBase()}/admin/creator-pilots/performance`, { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error('Admin metrics unavailable');
        const data = await response.json();
        if (!cancelled) setDashboard(data);
      } catch {
        if (!cancelled) setDashboard({ error: true });
      }
    }
    load();
    return () => { cancelled = true; };
  }, [user]);

  const pilots = (dashboard?.pilots ?? []).filter((pilot) => pilot.active === true);
  const na = <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>N/A</span>;
  return (
    <div style={{ paddingTop: 24 }}>
      <SectionTitle>Attribution par pilote</SectionTitle>
      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginBottom: 16, lineHeight: 1.5 }}>Inscriptions confirmées par email et comptes attribués selon les inscriptions antérieures réconciliées. Les visiteurs et spectateurs Live ne sont pas comptés comme acquisitions confirmées.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr 1fr 1fr 1fr 1fr', gap: 12, padding: '6px 16px', marginBottom: 4 }}>
        {['Pilot', 'Registrations', 'Confirmed', 'New accounts', 'Conv. rate', 'Viewers'].map((h) => <span key={h} style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)', textAlign: h !== 'Pilot' ? 'center' : 'left' }}>{h}</span>)}
      </div>
      {!dashboard && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Loading…</p>}
      {dashboard?.error && <p role="alert" style={{ color: '#fca5a5', fontSize: 13 }}>Admin performance metrics could not be loaded.</p>}
      {dashboard && !dashboard.error && pilots.length === 0 && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>No active pilots yet.</p>}
      {pilots.map((pilot) => {
        const metrics = dashboard.performance?.[pilot.slug] ?? {};
        const rate = metrics.registrations > 0 ? Math.round((metrics.confirmed / metrics.registrations) * 100) : null;
        const val = (n) => n != null ? <strong style={{ color: ACCENT }}>{n}</strong> : na;
        return <div key={pilot.id} style={{ display: 'grid', gridTemplateColumns: '140px 1fr 1fr 1fr 1fr 1fr', gap: 12, alignItems: 'center', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 10, marginBottom: 8 }}>
          <span style={{ fontWeight: 700, fontSize: 14, color: '#fff' }}>@{pilot.slug}</span>
          <span style={{ fontSize: 12, textAlign: 'center' }}><div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Registrations</div>{val(metrics.registrations)}</span>
          <span style={{ fontSize: 12, textAlign: 'center' }}><div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Confirmed</div>{val(metrics.confirmed)}</span>
          <span style={{ fontSize: 12, textAlign: 'center' }}><div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Attributed accounts</div>{val(metrics.newAccounts)}</span>
          <span style={{ fontSize: 12, textAlign: 'center' }}><div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Confirmation rate</div>{rate != null ? val(`${rate}%`) : na}</span>
          <span style={{ fontSize: 12, textAlign: 'center' }}><div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Live viewers</div>{na}</span>
        </div>;
      })}
    </div>
  );
}

// ── Application status badge ──────────────────────────────────────────────────

const APP_STATUS_COLORS = {
  pending:   '#ffd166',
  validated: '#89f0a8',
  rejected:  '#fca5a5',
  invited:   '#a78bfa',
  pilot:     ACCENT,
};

function AppStatusBadge({ status }) {
  const color = APP_STATUS_COLORS[status] || '#94a3b8';
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 20,
      background: `${color}18`, color,
      border: `1px solid ${color}44`, whiteSpace: 'nowrap',
    }}>
      {status || 'unknown'}
    </span>
  );
}

// ── Invitation modal ──────────────────────────────────────────────────────────

function InvitationModal({ application, pilot, onClose }) {
  const { user } = useAuth();
  const [lang, setLang] = useState(application?.lang || pilot?.lang || 'fr');
  const [customMessage, setCustomMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [token, setToken] = useState(null);
  const [history, setHistory] = useState([]);
  const [preparedPilotId, setPreparedPilotId] = useState(pilot?.id || null);
  const [sendError, setSendError] = useState('');

  const isFr = lang === 'fr';
  const email = application?.email || pilot?.email || '';
  const firstName = application?.firstName || pilot?.firstName || '';
  const joinOrigin = window.location.origin;

  async function handleSend() {
    setSending(true);
    setSendError('');
    try {
      if (!user) throw new Error('Admin sign-in required');
      let pilotId = preparedPilotId;
      if (!pilotId && application) {
        const created = await createDirectPilot({
          firstName: application.firstName,
          lastName: application.lastName,
          email: application.email,
          activity: application.activity,
          lang,
          notes: application.message || '',
        });
        pilotId = created.pilotId;
        setPreparedPilotId(pilotId);
      }
      const adminIdToken = await user.getIdToken();
      const result = await createInvitation({ pilotId, email, lang, hasExistingAccount: false, adminIdToken });
      if (!result.token) throw new Error('A pending invitation already exists for this email');
      if (application) await updateApplicationStatus(application.id, 'invited');
      setToken(result.token);
      recordSentEmail({ email, lang, token: result.token, type: 'pilot-invitation', customMessage });
      setSent(true);
      setHistory(getSentHistory());
    } catch (err) {
      console.error('[InvitationModal] createInvitation failed:', err);
      setSendError(err.message || 'Invitation could not be prepared');
    } finally {
      setSending(false);
    }
  }

  function copyToken() {
    if (token) navigator.clipboard.writeText(`${joinOrigin}/join?token=${token}`);
  }

  const joinUrl = token ? `${joinOrigin}/join?token=${token}` : null;

  const previewFr = `Bonjour ${firstName},\n\nVous êtes invité à rejoindre les premiers créateurs Vuvio pour tester le live immersif.\n\n${customMessage ? customMessage + '\n\n' : ''}Utilisez ${email} pour créer votre compte ou vous connecter.\n\nLien personnel : ${joinUrl || '[lien généré après préparation]'}\nGuide : ${joinOrigin}/creator-guide\n\nUne question ? hello@vuvio.app\nL'équipe Vuvio`;
  const previewEn = `Hi ${firstName},\n\nYou're invited to join Vuvio's first creators and try immersive live streaming.\n\n${customMessage ? customMessage + '\n\n' : ''}Use ${email} to create your account or sign in.\n\nPersonal link: ${joinUrl || '[link generated after preparation]'}\nGuide: ${joinOrigin}/creator-guide\n\nQuestions? hello@vuvio.app\nThe Vuvio team`;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#131e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: '28px 28px 24px', width: '100%', maxWidth: 520, maxHeight: '90dvh', overflowY: 'auto', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: 20, cursor: 'pointer', lineHeight: 1 }}>✕</button>

        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 4 }}>Prepare Invitation</h2>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 20 }}>
          {isFr ? 'Destinataire' : 'Recipient'} : <strong style={{ color: ACCENT }}>{email}</strong>
        </p>

        {/* Language selector */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {['fr', 'en'].map((l) => (
            <button key={l} onClick={() => setLang(l)} style={{ padding: '7px 18px', borderRadius: 8, border: `1px solid ${lang === l ? ACCENT : 'rgba(255,255,255,0.1)'}`, background: lang === l ? `${ACCENT}15` : 'rgba(255,255,255,0.03)', color: lang === l ? ACCENT : 'rgba(255,255,255,0.5)', fontSize: 13, fontWeight: 600, cursor: 'pointer', textTransform: 'uppercase' }}>
              {l}
            </button>
          ))}
        </div>

        {/* Custom message */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.4)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {isFr ? 'Message personnalisé (optionnel)' : 'Custom message (optional)'}
          </label>
          <textarea
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            rows={3}
            placeholder={isFr ? 'Ajoutez un mot personnel…' : 'Add a personal note…'}
            style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#f2f7f6', fontSize: 13, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
          />
        </div>

        {/* Preview */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.4)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Preview</label>
          <pre style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, padding: '14px 16px', fontSize: 12, color: 'rgba(255,255,255,0.65)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 180, overflowY: 'auto', lineHeight: 1.6 }}>
            {isFr ? previewFr : previewEn}
          </pre>
        </div>

        {sent && token && (
          <div style={{ background: `${ACCENT}0d`, border: `1px solid ${ACCENT}33`, borderRadius: 12, padding: '14px 16px', marginBottom: 16 }}>
            <p style={{ fontSize: 12, color: ACCENT, fontWeight: 600, marginBottom: 8 }}>
              {isFr ? 'MODE TEST — Aucun email envoyé. Lien créé :' : 'TEST MODE — No email sent. Link created:'}
            </p>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <code style={{ flex: 1, fontSize: 11, color: 'rgba(255,255,255,0.6)', wordBreak: 'break-all', background: 'rgba(0,0,0,0.3)', padding: '6px 10px', borderRadius: 6 }}>
                {joinUrl}
              </code>
              <button onClick={copyToken} style={{ padding: '6px 12px', borderRadius: 8, background: `${ACCENT}18`, border: `1px solid ${ACCENT}33`, color: ACCENT, fontSize: 12, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>
                Copy
              </button>
            </div>
          </div>
        )}

        {sendError && <p role="alert" style={{ color: '#fca5a5', fontSize: 13 }}>{sendError}</p>}
        <div style={{ display: 'flex', gap: 10 }}>
          {!sent ? (
            <button
              onClick={handleSend}
              disabled={sending}
              style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: ACCENT, color: '#0a0a0a', fontWeight: 700, fontSize: 14, cursor: 'pointer', opacity: sending ? 0.7 : 1 }}
            >
              {sending ? (isFr ? 'Préparation…' : 'Preparing…') : (isFr ? 'Préparer l’invitation (test)' : 'Prepare invitation (test)')}
            </button>
          ) : (
            <button
              onClick={onClose}
              style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: `${ACCENT}`, color: '#0a0a0a', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}
            >
              Done
            </button>
          )}
          <button onClick={onClose} style={{ padding: '12px 20px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.5)', fontSize: 14, cursor: 'pointer' }}>
            Cancel
          </button>
        </div>

        {/* Sent history */}
        {history.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <SectionTitle>Sent history (session)</SectionTitle>
            {history.map((h) => (
              <div key={h.id} style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ color: '#89f0a8', fontWeight: 600 }}>[{h.mode}]</span> {h.type} → {h.email} ({h.lang.toUpperCase()}) · {new Date(h.sentAt).toLocaleTimeString()}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Application detail modal ──────────────────────────────────────────────────

function ApplicationDetailModal({ application, onClose, onUpdateStatus }) {
  const [updating, setUpdating] = useState(false);

  async function handleAction(status) {
    setUpdating(true);
    await onUpdateStatus(application.id, status);
    setUpdating(false);
    onClose();
  }

  if (!application) return null;

  const submittedDate = application.submittedAt?.toDate?.()
    || (application.submittedAt?.seconds ? new Date(application.submittedAt.seconds * 1000) : null);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#131e2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: '28px', width: '100%', maxWidth: 480, maxHeight: '90dvh', overflowY: 'auto', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: 20, cursor: 'pointer', lineHeight: 1 }}>✕</button>

        <h2 style={{ fontSize: 18, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
          {application.firstName} {application.lastName}
        </h2>
        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 20 }}>
          <a href={`mailto:${application.email}`} style={{ color: ACCENT, textDecoration: 'none' }}>{application.email}</a>
          {' · '}{application.lang?.toUpperCase()}
          {submittedDate && ` · ${submittedDate.toLocaleDateString()}`}
        </p>

        <AppStatusBadge status={application.status} />

        <div style={{ marginTop: 20 }}>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>Activity</label>
          <p style={{ fontSize: 14, color: '#e2e8f0', lineHeight: 1.6 }}>{application.activity || '—'}</p>
        </div>

        {application.social && (
          <div style={{ marginTop: 16 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>Website / Social</label>
            <p style={{ fontSize: 14, color: '#e2e8f0' }}>{application.social}</p>
          </div>
        )}

        {application.message && (
          <div style={{ marginTop: 16 }}>
            <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>Message</label>
            <p style={{ fontSize: 14, color: '#e2e8f0', lineHeight: 1.65 }}>{application.message}</p>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 24 }}>
          {application.status === 'pending' && (
            <>
              <button onClick={() => handleAction('validated')} disabled={updating} style={{ padding: '9px 18px', borderRadius: 9, border: 'none', background: '#89f0a855', color: '#89f0a8', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                Validate
              </button>
              <button onClick={() => handleAction('rejected')} disabled={updating} style={{ padding: '9px 18px', borderRadius: 9, border: 'none', background: 'rgba(255,100,100,0.15)', color: '#fca5a5', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                Reject
              </button>
            </>
          )}
          {application.status === 'validated' && (
            <button onClick={() => handleAction('rejected')} disabled={updating} style={{ padding: '9px 18px', borderRadius: 9, border: 'none', background: 'rgba(255,100,100,0.15)', color: '#fca5a5', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              Reject
            </button>
          )}
          {updating && <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', padding: '9px 0' }}>Saving…</span>}
        </div>
      </div>
    </div>
  );
}

// ── Tab: Applications ─────────────────────────────────────────────────────────

function ApplicationsTab() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [inviteTarget, setInviteTarget] = useState(null);

  async function load() {
    setLoading(true);
    seedMockApplications(); // seed mock data if Firestore not running
    try {
      const results = await listCreatorApplications({ statusFilter, search });
      setApplications(results);
    } catch (err) {
      console.error('[ApplicationsTab] load failed:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [statusFilter, search]);

  async function handleUpdateStatus(id, status) {
    await updateApplicationStatus(id, status).catch(console.error);
    await load();
  }

  const filters = ['all', 'pending', 'validated', 'rejected', 'invited', 'pilot'];

  return (
    <div>
      {selectedApp && (
        <ApplicationDetailModal
          application={selectedApp}
          onClose={() => setSelectedApp(null)}
          onUpdateStatus={handleUpdateStatus}
        />
      )}
      {inviteTarget && (
        <InvitationModal
          application={inviteTarget}
          onClose={() => { setInviteTarget(null); load(); }}
        />
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            style={{
              padding: '5px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: '1px solid',
              borderColor: statusFilter === f ? ACCENT : 'rgba(255,255,255,0.1)',
              background: statusFilter === f ? `${ACCENT}18` : 'rgba(255,255,255,0.03)',
              color: statusFilter === f ? ACCENT : 'rgba(255,255,255,0.45)',
            }}
          >
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search by name, email or activity…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#f2f7f6', fontSize: 13, outline: 'none', boxSizing: 'border-box', marginBottom: 16 }}
      />

      {loading && <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>Loading…</p>}
      {!loading && applications.length === 0 && (
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>No applications found.</p>
      )}

      {/* Table */}
      {!loading && applications.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ color: 'rgba(255,255,255,0.35)', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                <th style={{ padding: '8px 12px', fontWeight: 600 }}>Name</th>
                <th style={{ padding: '8px 12px', fontWeight: 600 }}>Email</th>
                <th style={{ padding: '8px 12px', fontWeight: 600 }}>Activity</th>
                <th style={{ padding: '8px 12px', fontWeight: 600 }}>Website</th>
                <th style={{ padding: '8px 12px', fontWeight: 600 }}>Date</th>
                <th style={{ padding: '8px 12px', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '8px 12px', fontWeight: 600 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => {
                const submittedDate = app.submittedAt?.toDate?.()
                  || (app.submittedAt?.seconds ? new Date(app.submittedAt.seconds * 1000) : null);
                return (
                  <tr key={app.id} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '10px 12px', color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {app.firstName} {app.lastName}
                    </td>
                    <td style={{ padding: '10px 12px', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <a href={`mailto:${app.email}`} style={{ color: ACCENT, textDecoration: 'none' }}>{app.email}</a>
                    </td>
                    <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.65)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {(app.activity || '').slice(0, 60)}
                    </td>
                    <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.4)', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }}>
                      {app.social || '—'}
                    </td>
                    <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap', fontSize: 12 }}>
                      {submittedDate ? submittedDate.toLocaleDateString() : '—'}
                    </td>
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      <AppStatusBadge status={app.status} />
                    </td>
                    <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => setSelectedApp(app)} style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.65)', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                          View
                        </button>
                        {app.status === 'pending' && (
                          <button onClick={() => handleUpdateStatus(app.id, 'validated')} style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid #89f0a844', background: '#89f0a812', color: '#89f0a8', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                            Validate
                          </button>
                        )}
                        {app.status === 'pending' && (
                          <button onClick={() => handleUpdateStatus(app.id, 'rejected')} style={{ padding: '4px 10px', borderRadius: 7, border: '1px solid #fca5a533', background: 'rgba(255,100,100,0.08)', color: '#fca5a5', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                            Reject
                          </button>
                        )}
                        {(app.status === 'validated' || app.status === 'pending') && (
                          <button onClick={() => setInviteTarget(app)} style={{ padding: '4px 10px', borderRadius: 7, border: `1px solid ${ACCENT}44`, background: `${ACCENT}12`, color: ACCENT, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                            Invite
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Tab: Add Creator (direct recruitment) ────────────────────────────────────

function AddCreatorTab() {
  const [fields, setFields] = useState({ firstName: '', lastName: '', email: '', activity: '', lang: 'fr', notes: '' });
  const [slug, setSlug] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);
  const [inviteTarget, setInviteTarget] = useState(null);

  const set = (k, v) => setFields((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    setSlug(slugify(`${fields.firstName} ${fields.lastName}`));
  }, [fields.firstName, fields.lastName]);

  function validate() {
    const e = {};
    if (!fields.firstName.trim()) e.firstName = 'Required';
    if (!fields.lastName.trim()) e.lastName = 'Required';
    if (!fields.email.trim()) e.email = 'Required';
    else if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(fields.email.trim())) e.email = 'Invalid email';
    if (!fields.activity.trim()) e.activity = 'Required';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setSaving(true);
    try {
      const result = await createDirectPilot({
        firstName: fields.firstName,
        lastName: fields.lastName,
        email: fields.email,
        activity: fields.activity,
        lang: fields.lang,
        notes: fields.notes,
      });
      setCreated(result.pilot);
      setInviteTarget({ ...result.pilot, email: fields.email, firstName: fields.firstName, lang: fields.lang });
    } catch (err) {
      console.error('[AddCreatorTab] createDirectPilot failed:', err);
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = { width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#f2f7f6', fontSize: 14, outline: 'none', boxSizing: 'border-box' };
  const labelStyle = { display: 'block', fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 };
  const fieldStyle = { marginBottom: 14 };

  if (inviteTarget) {
    return (
      <>
        <InvitationModal
          pilot={inviteTarget}
          onClose={() => { setInviteTarget(null); setCreated(null); setFields({ firstName: '', lastName: '', email: '', activity: '', lang: 'fr', notes: '' }); }}
        />
        <div style={{ background: `${ACCENT}0d`, border: `1px solid ${ACCENT}33`, borderRadius: 12, padding: '16px', marginBottom: 16 }}>
          <p style={{ color: ACCENT, fontWeight: 700, fontSize: 14 }}>
            Pilot entry created: {created?.firstName} {created?.lastName} · slug: @{created?.slug}
          </p>
        </div>
      </>
    );
  }

  return (
    <div>
      <SectionTitle>Add a creator directly</SectionTitle>
      <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginBottom: 20, lineHeight: 1.6 }}>
        Add a creator directly to the pilot program without requiring them to submit an application.
        Prepare an invitation after creating the pilot entry.
      </p>

      <form onSubmit={handleSubmit} style={{ maxWidth: 480 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <label style={labelStyle}>First name *</label>
            <input type="text" value={fields.firstName} onChange={(e) => set('firstName', e.target.value)} style={{ ...inputStyle, borderColor: errors.firstName ? '#fca5a5' : 'rgba(255,255,255,0.1)' }} />
            {errors.firstName && <span style={{ fontSize: 11, color: '#fca5a5' }}>{errors.firstName}</span>}
          </div>
          <div>
            <label style={labelStyle}>Last name *</label>
            <input type="text" value={fields.lastName} onChange={(e) => set('lastName', e.target.value)} style={{ ...inputStyle, borderColor: errors.lastName ? '#fca5a5' : 'rgba(255,255,255,0.1)' }} />
            {errors.lastName && <span style={{ fontSize: 11, color: '#fca5a5' }}>{errors.lastName}</span>}
          </div>
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Email *</label>
          <input type="email" value={fields.email} onChange={(e) => set('email', e.target.value)} style={{ ...inputStyle, borderColor: errors.email ? '#fca5a5' : 'rgba(255,255,255,0.1)' }} />
          {errors.email && <span style={{ fontSize: 11, color: '#fca5a5' }}>{errors.email}</span>}
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Activity *</label>
          <input type="text" value={fields.activity} onChange={(e) => set('activity', e.target.value)} placeholder="E.g. hiking guide, chef, woodworker…" style={{ ...inputStyle, borderColor: errors.activity ? '#fca5a5' : 'rgba(255,255,255,0.1)' }} />
          {errors.activity && <span style={{ fontSize: 11, color: '#fca5a5' }}>{errors.activity}</span>}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
          <div>
            <label style={labelStyle}>Language</label>
            <select value={fields.lang} onChange={(e) => set('lang', e.target.value)} style={{ ...inputStyle, appearance: 'none' }}>
              <option value="fr">FR — Français</option>
              <option value="en">EN — English</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Auto slug</label>
            <div style={{ ...inputStyle, color: ACCENT, fontFamily: 'monospace', background: 'rgba(0,0,0,0.3)', borderColor: `${ACCENT}33` }}>
              @{slug || '…'}
            </div>
          </div>
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Notes (internal)</label>
          <textarea rows={2} value={fields.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Internal notes, source, context…" style={{ ...inputStyle, resize: 'vertical' }} />
        </div>

        <button type="submit" disabled={saving} style={{ padding: '12px 28px', borderRadius: 10, border: 'none', background: ACCENT, color: '#0a0a0a', fontWeight: 700, fontSize: 14, cursor: 'pointer', opacity: saving ? 0.7 : 1 }}>
          {saving ? 'Creating…' : 'Create & prepare invitation'}
        </button>
      </form>
    </div>
  );
}

// ── Tab: Feedback ─────────────────────────────────────────────────────────────

function FeedbackTab() {
  const [feedbacks, setFeedbacks]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [sortOrder, setSortOrder]   = useState('desc'); // 'desc' | 'asc'

  useEffect(() => {
    setLoading(true);
    // collectionGroup query across all pilots' feedback subcollections
    getDocs(query(collectionGroup(db, 'lives'), orderBy('submittedAt', 'desc'), limit(100)))
      .then((snap) => {
        setFeedbacks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      })
      .catch((err) => {
        console.warn('[FeedbackTab] load failed (index may be needed):', err.message);
        setFeedbacks([]);
      })
      .finally(() => setLoading(false));
  }, []);

  function exportCSV() {
    const header = ['pilotId', 'liveId', 'rating', 'hadDifficulties', 'difficultiesText', 'liked', 'improve', 'doAgain', 'submittedAt'];
    const rows = feedbacks.map(f => header.map(k => {
      const v = f[k];
      if (v === null || v === undefined) return '';
      if (typeof v === 'object' && v.seconds) return new Date(v.seconds * 1000).toISOString();
      return String(v).replace(/"/g, '""');
    }).map(v => `"${v}"`).join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'pilot-feedback.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  const sorted = [...feedbacks].sort((a, b) => {
    const ta = a.submittedAt?.seconds || 0;
    const tb = b.submittedAt?.seconds || 0;
    return sortOrder === 'desc' ? tb - ta : ta - tb;
  });

  const avgRating = feedbacks.length > 0
    ? (feedbacks.reduce((s, f) => s + (f.rating || 0), 0) / feedbacks.length).toFixed(1)
    : '—';

  const ratingColor = (r) => {
    if (!r) return '#94a3b8';
    if (r >= 4) return ACCENT;
    if (r >= 3) return '#ffd166';
    return '#fca5a5';
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <SectionTitle>Feedback post-Live</SectionTitle>
          <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.4)', marginTop: -8 }}>
            {feedbacks.length} réponse{feedbacks.length !== 1 ? 's' : ''} · Note moyenne : <strong style={{ color: ACCENT }}>{avgRating}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setSortOrder(o => o === 'desc' ? 'asc' : 'desc')}
            style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: 'rgba(255,255,255,0.6)', fontSize: 12, cursor: 'pointer' }}
          >
            Date {sortOrder === 'desc' ? '↓' : '↑'}
          </button>
          <button
            onClick={exportCSV}
            disabled={feedbacks.length === 0}
            style={{ padding: '7px 14px', borderRadius: 8, border: 'none', background: ACCENT, color: '#0a0a0a', fontSize: 12, fontWeight: 700, cursor: feedbacks.length === 0 ? 'default' : 'pointer', opacity: feedbacks.length === 0 ? 0.4 : 1 }}
          >
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 14 }}>Chargement…</p>
      ) : feedbacks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: 'rgba(255,255,255,0.25)', fontSize: 14 }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>📋</div>
          Aucun feedback reçu pour l'instant.<br />
          Les créateurs peuvent soumettre leur retour via /pilot-feedback.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {['Pilot', 'Live', 'Note', 'Difficultés', 'Apprécié', 'À améliorer', 'Nouveau Live ?', 'Date'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '8px 12px', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.3)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((fb) => {
                const date = fb.submittedAt?.seconds
                  ? new Date(fb.submittedAt.seconds * 1000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                  : '—';
                return (
                  <tr key={fb.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '10px 12px', fontFamily: 'monospace', color: ACCENT, fontSize: 12 }}>{fb.pilotId || '—'}</td>
                    <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontSize: 11, color: 'rgba(255,255,255,0.4)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fb.liveId || '—'}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ fontWeight: 700, color: ratingColor(fb.rating), fontSize: 15 }}>
                        {'★'.repeat(fb.rating || 0)}{'☆'.repeat(5 - (fb.rating || 0))}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', maxWidth: 160 }}>
                      {fb.hadDifficulties
                        ? <span style={{ color: '#fca5a5', fontSize: 12 }}>Oui{fb.difficultiesText ? ` — ${fb.difficultiesText.slice(0, 60)}…` : ''}</span>
                        : <span style={{ color: ACCENT, fontSize: 12 }}>Non</span>
                      }
                    </td>
                    <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.6)', maxWidth: 150, fontSize: 12 }}>{(fb.liked || '—').slice(0, 70)}</td>
                    <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.6)', maxWidth: 150, fontSize: 12 }}>{(fb.improve || '—').slice(0, 70)}</td>
                    <td style={{ padding: '10px 12px' }}>
                      {fb.doAgain === 'yes'   && <span style={{ color: ACCENT, fontWeight: 600 }}>Oui</span>}
                      {fb.doAgain === 'maybe' && <span style={{ color: '#ffd166' }}>Peut-être</span>}
                      {fb.doAgain === 'no'    && <span style={{ color: '#fca5a5' }}>Non</span>}
                      {!fb.doAgain            && <span style={{ color: 'rgba(255,255,255,0.3)' }}>—</span>}
                    </td>
                    <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap', fontSize: 12 }}>{date}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

const TABS = ['Creators', 'Events', 'Registrations', 'Performance', 'Applications', 'Add Creator', 'Feedback'];

export default function AdminCreatorPilotsPage() {
  const { user, authLoading } = useAuth();
  const isLocalDev = import.meta.env.DEV || ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const isAdmin = isLocalDev || isAdminEmail(user?.email);

  const [activeTab, setActiveTab] = useState(0);
  const [pilotCount, setPilotCount] = useState(null);

  useEffect(() => {
    getCountFromServer(query(collection(db, 'pilots'), where('active', '==', true)))
      .then((snap) => setPilotCount(snap.data().count))
      .catch(() => setPilotCount(0));
  }, []);

  if (authLoading && !isLocalDev) return null;
  if (!isAdmin) return <Navigate to="/watch" replace />;

  return (
    <div style={{ minHeight: '100dvh', background: '#0a0a0a', color: '#f2f7f6', padding: '24px 16px 48px', fontFamily: 'inherit' }}>
      <div style={{ maxWidth: 800, margin: '0 auto' }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4 }}>Creator Pilots</h1>
        <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', marginBottom: 28 }}>
          Manage the creator pilot program — assign slugs, track events, and monitor registrations.
        </p>
        <nav aria-label="Creator Pilot links" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 22, fontSize: 13 }}>
          <Link to="/creators" style={{ color: ACCENT }}>Recruitment page</Link>
          <Link to="/creator-guide" style={{ color: ACCENT }}>Creator guide</Link>
          <Link to="/admin/email-preview" style={{ color: ACCENT }}>Email preview</Link>
        </nav>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 32 }}>
          <BigStat value={pilotCount ?? '…'} label="Active pilots" color={ACCENT} />
          <BigStat value="Beta" label="Program status" color="#a78bfa" />
        </div>

        {/* Tab bar */}
        <div style={{ display: 'flex', gap: 4, background: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 4, marginBottom: 24, overflowX: 'auto' }}>
          {TABS.map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(i)}
              style={{
                flex: '0 0 auto', padding: '8px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'background 0.15s, color 0.15s',
                background: activeTab === i ? 'rgba(255,255,255,0.08)' : 'transparent',
                color: activeTab === i ? '#fff' : 'rgba(255,255,255,0.45)',
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 0 && <CreatorsTab user={user} />}
        {activeTab === 1 && <EventsTab />}
        {activeTab === 2 && <RegistrationsTab />}
        {activeTab === 3 && <PerformanceTab />}
        {activeTab === 4 && <ApplicationsTab />}
        {activeTab === 5 && <AddCreatorTab />}
        {activeTab === 6 && <FeedbackTab />}
      </div>
    </div>
  );
}
