import { useState, useMemo, useCallback, useEffect } from 'react';
import { BookOpen, ChevronDown, Eye, Monitor, Printer, AlertTriangle, ChevronLeft, ChevronRight, BarChart3, Edit2, Save, X, Cloud, CloudOff, RefreshCw } from 'lucide-react';
import {
  LABEL_CONFIG, VERSIONS,
  SECTIONS, CHAPTERS, getChaptersForVersion, getCompletionStats,
} from '../data/masterDossierData.js';
import { loadTractionSources } from '../services/adminV2/traction.js';
import { useAdminV2Permissions } from '../context/AdminV2PermissionContext.jsx';
import { canAccessAdminV2Module, canEditAdminV2Workspace } from '../services/adminV2/permissions.js';
import { useWorkspaceCollection } from '../services/adminV2/useWorkspaceCollection.js';
import AdminV2WorkspaceConflict from './AdminV2WorkspaceConflict.jsx';
import '../styles/pages/master-dossier.css';

// Static fallback shape — used before Firestore record loads
const TRACTION_EMPTY = {
  extractedAt: new Date().toISOString(),
  period: { start: '', end: '' },
  note: '',
  sessions: { prod: 0, dev: 0 },
  uniqueVisitors: { prod: 0, dev: 0, note: '' },
  signupEvents: { prod: 0, dev: 0, note: '' },
  usersFirestore: { count: 0, note: '' },
  activeLives: { count: 0, note: '' },
  waitlist: { count: 0, note: '' },
  creatorStats: { count: 0, note: '' },
  pilotsConfirmed: { count: 0, note: '' },
  eventRegistrations: { count: 0, note: '' },
  geography: { FR: 0, US: 0, IN: 0, CA: 0, other: 0, unset: 0, total: 0, note: '' },
  acquisition: { direct: 0, google: 0, internal: 0, linkedin: 0, referral: 0, facebook: 0, instagram: 0, other: 0 },
};

function useLiveTraction(metaTraction) {
  const staticFallback = metaTraction || TRACTION_EMPTY;
  const [traction, setTraction] = useState(staticFallback);
  const [status, setStatus] = useState(metaTraction ? 'static' : 'loading');
  const [asOf, setAsOf] = useState(null);

  // Update traction if metaTraction arrives from Firestore after initial render
  useEffect(() => {
    if (metaTraction && status === 'loading') {
      setTraction(metaTraction);
      setStatus('static');
    }
  }, [metaTraction, status]);

  useEffect(() => {
    setStatus('loading');
    loadTractionSources({ ids: ['visitorActivity', 'analyticsEvents', 'users'] })
      .then(sources => {
        const va = sources.visitorActivity?.data ?? [];
        const ae = sources.analyticsEvents?.data ?? [];
        const userCount = sources.users?.data ?? null;
        const signups = ae.filter(e => e.event === 'sign_up').length;
        const anonIds = new Set(va.map(e => e.anonymousId).filter(Boolean));
        const base = metaTraction || TRACTION_EMPTY;
        const updated = {
          ...base,
          sessions: { ...base.sessions, prod: va.length || base.sessions.prod },
          uniqueVisitors: { ...base.uniqueVisitors, prod: anonIds.size || base.uniqueVisitors.prod },
          signupEvents: { ...base.signupEvents, prod: signups || base.signupEvents.prod },
          usersFirestore: { ...base.usersFirestore, count: userCount ?? base.usersFirestore.count },
        };
        setTraction(updated);
        setAsOf(new Date().toISOString());
        setStatus('live');
      })
      .catch(() => setStatus('fallback'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { traction, status, asOf };
}

function LabelBadge({ label }) {
  const cfg = LABEL_CONFIG[label] || LABEL_CONFIG.MISSING;
  return (
    <span
      className="mdo-label-badge"
      style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.color + '44' }}
      title={cfg.desc}
    >
      {cfg.short} · {cfg.label}
    </span>
  );
}

function renderContent(text) {
  if (!text) return null;
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
      part.startsWith('**') && part.endsWith('**')
        ? <strong key={j}>{part.slice(2, -2)}</strong>
        : part
    );
    return <span key={i}>{parts}<br /></span>;
  });
}

function FeatureStatus({ status }) {
  const cfg = LABEL_CONFIG[status] || LABEL_CONFIG.HYPOTHESIS;
  return (
    <span
      className="mdo-feature-status"
      style={{ display: 'block', width: 8, height: 8, borderRadius: '50%', background: cfg.color, flexShrink: 0 }}
      title={cfg.label}
    />
  );
}

function TractionOverview({ traction = TRACTION_EMPTY, liveStatus = 'static', liveAsOf = null }) {
  const { sessions, uniqueVisitors, signupEvents, usersFirestore, waitlist, pilotsConfirmed, geography, acquisition } = traction;
  const extractDate = liveAsOf
    ? new Date(liveAsOf).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
    : traction.extractedAt
      ? new Date(traction.extractedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
      : '—';
  return (
    <div>
      <div className="mdo-traction-extraction">
        Données production · {liveStatus === 'live' ? '🟢 live' : liveStatus === 'loading' ? '⏳ chargement…' : '📸 snapshot'} · {extractDate} · {traction.period.start} → {traction.period.end}<br />
        <span style={{ color: '#FFD700', fontSize: 11 }}>{traction.note}</span>
      </div>
      <div className="mdo-traction-grid">
        <div className="mdo-traction-card">
          <div className="mdo-traction-label">Sessions (prod)</div>
          <span className="mdo-traction-value">{(sessions.prod || 0).toLocaleString('fr-FR')}</span>
          <span className="mdo-traction-note">+{sessions.dev || 0} en dev</span>
        </div>
        <div className="mdo-traction-card">
          <div className="mdo-traction-label">Visiteurs uniques (prod)</div>
          <span className="mdo-traction-value">{uniqueVisitors.prod || 0}</span>
          <span className="mdo-traction-note">{uniqueVisitors.note}</span>
        </div>
        <div className="mdo-traction-card">
          <div className="mdo-traction-label">Inscriptions (prod)</div>
          <span className="mdo-traction-value">{signupEvents.prod || 0}</span>
          <span className="mdo-traction-note">{signupEvents.note}</span>
        </div>
        <div className="mdo-traction-card">
          <div className="mdo-traction-label">Comptes Firestore</div>
          <span className="mdo-traction-value">{usersFirestore.count || 0}</span>
          <span className="mdo-traction-note">{usersFirestore.note}</span>
        </div>
        <div className="mdo-traction-card">
          <div className="mdo-traction-label">Waitlist</div>
          <span className="mdo-traction-value">{(waitlist || {}).count || 0}</span>
          <span className="mdo-traction-note">{(waitlist || {}).note}</span>
        </div>
        <div className="mdo-traction-card">
          <div className="mdo-traction-label">Creator Pilots</div>
          <span className="mdo-traction-value" style={{ color: (pilotsConfirmed || {}).count === 0 ? '#FF6B6B' : '#00E5A0' }}>
            {(pilotsConfirmed || {}).count || 0}
          </span>
          <span className="mdo-traction-note">{(pilotsConfirmed || {}).note}</span>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <div className="mdo-stat-card">
          <span className="mdo-sources-title">Géographie (top pays)</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 }}>
            {[['🇫🇷 France', (geography || {}).FR || 0], ['🇺🇸 USA', (geography || {}).US || 0], ['🇮🇳 Inde', (geography || {}).IN || 0], ['🇨🇦 Canada', (geography || {}).CA || 0]].map(([label, n]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--muted)' }}>{label}</span>
                <span style={{ color: 'var(--text)', fontWeight: 600 }}>{n}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mdo-stat-card">
          <span className="mdo-sources-title">Acquisition</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 8 }}>
            {[['Accès direct', (acquisition || {}).direct || 0], ['Google', (acquisition || {}).google || 0], ['LinkedIn', (acquisition || {}).linkedin || 0], ['Réseaux sociaux', ((acquisition || {}).facebook || 0) + ((acquisition || {}).instagram || 0)]].map(([label, n]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--muted)' }}>{label}</span>
                <span style={{ color: 'var(--text)', fontWeight: 600 }}>{n}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BudgetView({ budget }) {
  if (!budget) return (
    <div className="mdo-budget">
      <p style={{ color: 'var(--muted)', fontSize: 13 }}>Données budgétaires en cours de chargement…</p>
    </div>
  );
  return (
    <div className="mdo-budget">
      <div className="mdo-budget-total">{budget.total.toLocaleString('fr-FR')} {budget.currency}</div>
      <div className="mdo-budget-note">⚠ {budget.note}</div>
      <div className="mdo-budget-bars">
        {(budget.items || []).map(item => (
          <div className="mdo-budget-row" key={item.label}>
            <span className="mdo-budget-label">{item.label}</span>
            <span className="mdo-budget-pct">{item.pct} %</span>
            <div className="mdo-budget-bar-wrap">
              <div className="mdo-budget-bar" style={{ width: `${item.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgramsView({ programs }) {
  if (!programs) return (
    <div className="mdo-programs">
      <p style={{ color: 'var(--muted)', fontSize: 13 }}>Programmes en cours de chargement…</p>
    </div>
  );
  const list = Array.isArray(programs) ? programs : [];
  return (
    <div className="mdo-programs">
      {list.map(p => (
        <div className="mdo-program-card" key={p.name}>
          <span className="mdo-program-emoji">{p.emoji}</span>
          <div>
            <div className="mdo-program-name">{p.name}</div>
            <div className="mdo-program-note">{p.note}</div>
          </div>
          {p.since && <span className="mdo-program-date">Depuis {p.since}</span>}
          {p.juryDate && <span className="mdo-program-date">Jury {p.juryDate}</span>}
        </div>
      ))}
    </div>
  );
}

function ComparisonTable({ rows }) {
  const cols = ['pov', 'activity', 'globe', 'noAccount'];
  const colLabels = { pov: 'Vue POV', activity: 'Par activité', globe: 'Globe', noAccount: 'Sans compte' };
  const cell = val => {
    if (val === true) return <span className="mdo-check">✓</span>;
    if (val === false) return <span className="mdo-cross">✗</span>;
    return <span className="mdo-partial">{val}</span>;
  };
  return (
    <table className="mdo-comparison-table">
      <thead>
        <tr>
          <th>Plateforme</th>
          {cols.map(c => <th key={c}>{colLabels[c]}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr key={row.actor} className={row.actor === 'Vuvio' ? 'highlight' : ''}>
            <td>{row.actor}</td>
            {cols.map(c => <td key={c}>{cell(row[c])}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const LS_KEY = 'vuvio-master-dossier-edits';
function loadEdits() { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; } }
function saveEdits(edits) { try { localStorage.setItem(LS_KEY, JSON.stringify(edits)); } catch {} }

function ChapterView({ chapter, canEdit = false, shared = null, traction = TRACTION_EMPTY, tractionStatus = 'static', tractionAsOf = null, budget = null, programs = null }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [edits, setEdits] = useState(loadEdits);
  const [syncStatus, setSyncStatus] = useState('');

  const localContent = edits[chapter?.id]?.content;
  const localLabel = edits[chapter?.id]?.label;
  const hasLocalEdit = Boolean(edits[chapter?.id]);
  const sharedState = shared?.itemStates?.[`dossierChapter:${encodeURIComponent(chapter?.id || '')}`];

  const startEdit = () => {
    setDraft(localContent ?? chapter.content ?? '');
    setEditing(true);
  };
  const saveEdit = () => {
    const updated = { ...loadEdits(), [chapter.id]: { ...edits[chapter.id], content: draft, label: localLabel || chapter.label, savedAt: new Date().toISOString() } };
    saveEdits(updated);
    setEdits(updated);
    setEditing(false);
  };
  const publishEdit = async () => {
    if (!shared || !canEdit) return;
    setSyncStatus('saving');
    try {
      await shared.publish(chapter.id, { content: draft || localContent || chapter.content, label: localLabel || chapter.label, chapterId: chapter.id, title: chapter.title });
      setSyncStatus('synced');
    } catch { setSyncStatus('error'); }
  };
  const discardEdit = () => {
    const updated = { ...loadEdits() };
    delete updated[chapter.id];
    saveEdits(updated);
    setEdits(updated);
  };

  const displayContent = localContent ?? chapter.content;
  const displayLabel = localLabel ?? chapter.label;

  if (!chapter) return null;
  return (
    <div className="mdo-chapter-view">
      <div className="mdo-chapter-header">
        <div className="mdo-chapter-meta">
          <span className="mdo-chapter-id">{chapter.id}</span>
          <LabelBadge label={displayLabel} />
          {hasLocalEdit && (
            <span style={{ fontSize: 10, color: '#FFD700', background: 'rgba(255,215,0,0.1)', padding: '2px 8px', borderRadius: 20, border: '1px solid rgba(255,215,0,0.25)' }}>
              Modifié localement
            </span>
          )}
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            {!editing && (
              <button onClick={startEdit} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: 'var(--card2)', border: '1px solid var(--line)', borderRadius: 6, color: 'var(--muted)', fontSize: 12, cursor: 'pointer' }}>
                <Edit2 size={12} /> Éditer
              </button>
            )}
            {hasLocalEdit && !editing && (
              <button onClick={discardEdit} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', background: 'rgba(255,107,107,0.08)', border: '1px solid rgba(255,107,107,0.2)', borderRadius: 6, color: '#FF6B6B', fontSize: 12, cursor: 'pointer' }}>
                <X size={12} /> Annuler
              </button>
            )}
          </div>
        </div>
        <h1 className="mdo-chapter-title">{chapter.title}</h1>
        {chapter.headline && <p className="mdo-chapter-headline">{chapter.headline}</p>}
      </div>

      {chapter.summary && (
        <div className="mdo-chapter-summary">{chapter.summary}</div>
      )}

      {chapter.stats && chapter.stats.length > 0 && (
        <div className="mdo-stats-grid">
          {chapter.stats.map((s, i) => (
            <div className="mdo-stat-card" key={i}>
              <span className="mdo-stat-value">{s.value}</span>
              <span className="mdo-stat-label">{s.label}</span>
              <span className="mdo-stat-source">{s.source}</span>
            </div>
          ))}
        </div>
      )}

      {editing ? (
        <div style={{ marginBottom: 24 }}>
          <textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            style={{ width: '100%', minHeight: 220, background: 'var(--card2)', border: '1px solid var(--cyan)', borderRadius: 8, padding: '12px 14px', color: 'var(--text)', fontSize: 13, lineHeight: 1.75, resize: 'vertical', fontFamily: 'inherit' }}
            placeholder="Contenu du chapitre (Markdown basique : **gras**)"
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button onClick={saveEdit} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: 'rgba(34,219,230,0.12)', border: '1px solid var(--cyan)', borderRadius: 8, color: 'var(--cyan)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              <Save size={14} /> Enregistrer (local)
            </button>
            {shared?.enabled && canEdit && (
              <button onClick={publishEdit} disabled={syncStatus === 'saving'} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', background: 'rgba(0,229,160,0.08)', border: '1px solid rgba(0,229,160,0.3)', borderRadius: 8, color: '#00E5A0', fontSize: 13, fontWeight: 600, cursor: 'pointer', opacity: syncStatus === 'saving' ? 0.6 : 1 }}>
                <Cloud size={14} /> {syncStatus === 'saving' ? 'Envoi…' : syncStatus === 'synced' ? 'Synchronisé ✓' : 'Publier (workspace)'}
              </button>
            )}
            <button onClick={() => setEditing(false)} style={{ padding: '7px 14px', background: 'var(--card2)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--muted)', fontSize: 13, cursor: 'pointer' }}>
              Annuler
            </button>
            <span style={{ fontSize: 11, color: 'var(--muted)', alignSelf: 'center' }}>
              {shared?.enabled ? (syncStatus === 'error' ? '⚠ Erreur de sync' : sharedState || 'Enregistrement local · publier pour partager') : 'Stockage local · workspace non activé'}
            </span>
          </div>
        </div>
      ) : displayContent ? (
        <div className="mdo-chapter-content">{renderContent(displayContent)}</div>
      ) : null}

      {chapter.comparison && <ComparisonTable rows={chapter.comparison} />}

      {chapter.features && chapter.features.length > 0 && (
        <>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 10 }}>Features</div>
          <div className="mdo-features-grid">
            {chapter.features.map((f, i) => (
              <div className="mdo-feature-item" key={i}>
                <FeatureStatus status={f.status} />
                <div>
                  <div className="mdo-feature-name">{f.name}</div>
                  <div className="mdo-feature-desc">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {chapter.team && chapter.team.length > 0 && (
        <div className="mdo-team-grid">
          {chapter.team.map((m, i) => (
            <div className="mdo-team-card" key={i}>
              <div className="mdo-team-name">{m.name}</div>
              <div className="mdo-team-role">{m.role}</div>
              <div className="mdo-team-bio">{m.bio}</div>
              <div className="mdo-team-skills">
                {m.skills.map(s => <span className="mdo-skill-pill" key={s}>{s}</span>)}
              </div>
              {m.missing && (
                <div className="mdo-team-missing">⚠ Manquant : {m.missing}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {chapter.risks && chapter.risks.length > 0 && (
        <table className="mdo-risks-table">
          <thead>
            <tr><th>Risque</th><th>Mitigation</th></tr>
          </thead>
          <tbody>
            {chapter.risks.map((r, i) => (
              <tr key={i}>
                <td>{r.risk}</td>
                <td>{r.mitigation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {chapter.roadmap && chapter.roadmap.length > 0 && (
        <div className="mdo-roadmap">
          {chapter.roadmap.map((p, i) => (
            <div className="mdo-roadmap-phase" key={i}>
              <div className="mdo-phase-label">{p.phase}</div>
              <div className="mdo-phase-title">{p.title}</div>
              <ul className="mdo-phase-items">
                {p.items.map((item, j) => <li key={j}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}

      {chapter.revenueItems && chapter.revenueItems.length > 0 && (
        <div className="mdo-revenue-items">
          {chapter.revenueItems.map((item, i) => (
            <div className="mdo-revenue-row" key={i}>
              <div>
                <div className="mdo-revenue-label">{item.label}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{item.payer}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>{item.timing}</div>
                <LabelBadge label={item.label2} />
              </div>
            </div>
          ))}
        </div>
      )}

      {chapter.odds && chapter.odds.length > 0 && (
        <div className="mdo-odds-grid">
          {chapter.odds.map((odd, i) => (
            <div className="mdo-odd-card" key={i}>
              <div className="mdo-odd-num">ODD {odd.num}</div>
              <div className="mdo-odd-title">{odd.title}</div>
              <div style={{ fontSize: 11, color: 'var(--cyan)', marginBottom: 6 }}>Cibles {odd.targets}</div>
              <div style={{ fontSize: 12, color: 'var(--muted)' }}>{odd.desc}</div>
            </div>
          ))}
        </div>
      )}

      {chapter.budgetData && <BudgetView budget={budget} />}
      {chapter.programs && <ProgramsView programs={programs} />}

      {/* traction special chapter */}
      {chapter.id === 'CH-29' && <TractionOverview traction={traction} liveStatus={tractionStatus} liveAsOf={tractionAsOf} />}

      <div className="mdo-meta-panel">
        {chapter.gaps && (
          <div className="mdo-gap-box">
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{chapter.gaps}</span>
          </div>
        )}
        {chapter.sources && chapter.sources.length > 0 && (
          <div className="mdo-sources-box">
            <div className="mdo-sources-title">Sources</div>
            <div className="mdo-sources-list">
              {chapter.sources.map((s, i) => (
                <span className="mdo-source-pill" key={i}>{s}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Overview({ onChapterClick, versionId, traction = TRACTION_EMPTY }) {
  const chapterIds = getChaptersForVersion(versionId);
  const versionChapters = chapterIds.map(id => CHAPTERS[id]).filter(Boolean);
  const version = VERSIONS.find(v => v.id === versionId);

  const sectionStats = useMemo(() => SECTIONS.map(section => {
    const chs = section.chapters.filter(id => chapterIds.includes(id)).map(id => CHAPTERS[id]).filter(Boolean);
    const counts = {};
    chs.forEach(ch => { counts[ch.label] = (counts[ch.label] || 0) + 1; });
    return { ...section, chs, counts };
  }).filter(s => s.chs.length > 0), [chapterIds]);

  const labelTotals = useMemo(() => {
    const t = {};
    versionChapters.forEach(ch => { t[ch.label] = (t[ch.label] || 0) + 1; });
    return t;
  }, [versionChapters]);

  const extractDate = traction.extractedAt
    ? new Date(traction.extractedAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

  return (
    <div className="mdo-overview">
      {/* Hero */}
      <div className="mdo-hero">
        <div className="mdo-hero-eyebrow">Vuvio · Dossier Stratégique</div>
        <h1 className="mdo-hero-title">Master Dossier V2</h1>
        <p className="mdo-hero-tagline">Le monde, vu de l'intérieur.</p>
        <div className="mdo-hero-line" />
        <div className="mdo-hero-meta">
          <span
            className="mdo-hero-version-pill"
            style={{ color: version?.color || 'var(--cyan)', borderColor: (version?.color || 'var(--cyan)') + '44', background: (version?.color || 'var(--cyan)') + '11' }}
          >
            {version?.label}
          </span>
          <span className="mdo-hero-chapters">{versionChapters.length} chapitres · {version?.desc?.split('·')[1]?.trim()}</span>
          <span style={{ fontSize: 11, color: 'var(--muted)', opacity: 0.5, marginLeft: 'auto' }}>
            Données extraites le {extractDate}
          </span>
        </div>
      </div>

      {/* Traction KPIs */}
      <div className="mdo-kpi-strip">
        <div className="mdo-kpi-item">
          <span className="mdo-kpi-value">{traction.sessions.prod || 0}</span>
          <span className="mdo-kpi-label">Sessions</span>
          <span className="mdo-kpi-env">prod · {(traction.period.start || '').slice(0,7)} →</span>
        </div>
        <div className="mdo-kpi-item">
          <span className="mdo-kpi-value">{traction.uniqueVisitors.prod || 0}</span>
          <span className="mdo-kpi-label">Visiteurs uniques</span>
          <span className="mdo-kpi-env">anonymousId distincts</span>
        </div>
        <div className="mdo-kpi-item">
          <span className="mdo-kpi-value warn">{traction.signupEvents.prod || 0}</span>
          <span className="mdo-kpi-label">Inscriptions</span>
          <span className="mdo-kpi-env">sign_up events prod</span>
        </div>
        <div className="mdo-kpi-item">
          <span className="mdo-kpi-value">{traction.usersFirestore.count || 0}</span>
          <span className="mdo-kpi-label">Comptes</span>
          <span className="mdo-kpi-env">Firestore users</span>
        </div>
        <div className="mdo-kpi-item">
          <span className="mdo-kpi-value">{(traction.waitlist || {}).count || 0}</span>
          <span className="mdo-kpi-label">Waitlist</span>
          <span className="mdo-kpi-env">e-mails actifs</span>
        </div>
        <div className="mdo-kpi-item">
          <span className="mdo-kpi-value miss">{(traction.pilotsConfirmed || {}).count || 0}</span>
          <span className="mdo-kpi-label">Creator Pilots</span>
          <span className="mdo-kpi-env">confirmés</span>
        </div>
        <div className="mdo-kpi-item">
          <span className="mdo-kpi-value ok">{labelTotals['LIVE'] || 0}</span>
          <span className="mdo-kpi-label">En production</span>
          <span className="mdo-kpi-env">chapitres LIVE</span>
        </div>
        <div className="mdo-kpi-item">
          <span className="mdo-kpi-value miss">{labelTotals['MISSING'] || 0}</span>
          <span className="mdo-kpi-label">Manquants</span>
          <span className="mdo-kpi-env">à compléter</span>
        </div>
      </div>

      {/* Label counts */}
      <div className="mdo-label-counts">
        {Object.entries(LABEL_CONFIG).map(([key, cfg]) => {
          const n = labelTotals[key] || 0;
          if (n === 0) return null;
          return (
            <span
              key={key}
              className="mdo-label-count-pill"
              style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.color + '44' }}
            >
              <span className="mdo-label-count-n">{n}</span>
              {cfg.label}
            </span>
          );
        })}
      </div>

      {/* Section navigation */}
      <div className="mdo-sections-grid">
        {sectionStats.map(section => (
          <div
            className="mdo-section-card"
            key={section.id}
            onClick={() => onChapterClick(section.chs[0]?.id)}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && onChapterClick(section.chs[0]?.id)}
          >
            <div className="mdo-section-num">{section.id} · {section.chs.length} ch.</div>
            <div className="mdo-section-name">{section.title}</div>
            <div className="mdo-section-labels">
              {Object.entries(section.counts).map(([label, count]) => {
                const cfg = LABEL_CONFIG[label];
                return (
                  <span key={label} className="mdo-section-dot-pill">
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg?.color, display: 'inline-block' }} />
                    {count}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div style={{ padding: '12px 16px', background: 'var(--card2)', borderRadius: 10, fontSize: 12, color: 'var(--muted)' }}>
        <strong style={{ color: 'var(--text)' }}>Note éditoriale</strong> — Labels reflètent l'état réel.{' '}
        <span style={{ color: '#FF6B6B' }}>MANQUANT</span> = information requise mais absente.{' '}
        <span style={{ color: '#FFD700' }}>HYPOTHÈSE</span> = logique non vérifiée.{' '}
        Ne jamais présenter une hypothèse comme un fait à un jury.
      </div>
    </div>
  );
}

function PresentationMode({ chapters, onClose }) {
  const [idx, setIdx] = useState(0);
  const ch = chapters[idx];
  if (!ch) return null;
  return (
    <div className="mdo-presentation">
      <button className="mdo-pres-close" onClick={onClose}>✕ Quitter</button>
      <div className="mdo-slide">
        <div className="mdo-slide-id">{ch.id} · {ch.section}</div>
        <div className="mdo-slide-label"><LabelBadge label={ch.label} /></div>
        <h2 className="mdo-slide-title">{ch.title}</h2>
        {ch.headline && <p className="mdo-slide-headline">{ch.headline}</p>}
        {ch.summary && <p className="mdo-slide-summary">{ch.summary}</p>}
        {ch.stats && ch.stats.length > 0 && (
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 24, flexWrap: 'wrap' }}>
            {ch.stats.slice(0, 3).map((s, i) => (
              <div key={i} style={{ textAlign: 'center', padding: '12px 20px', background: 'var(--card)', borderRadius: 10, border: '1px solid var(--line)' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--cyan)' }}>{s.value}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      <nav className="mdo-pres-nav">
        <button className="mdo-pres-btn" onClick={() => setIdx(i => i - 1)} disabled={idx === 0}>‹</button>
        <span className="mdo-pres-counter">{idx + 1} / {chapters.length}</span>
        <button className="mdo-pres-btn" onClick={() => setIdx(i => i + 1)} disabled={idx === chapters.length - 1}>›</button>
      </nav>
    </div>
  );
}

export default function AdminV2MasterDossier() {
  const permissions = useAdminV2Permissions();
  const canEdit = canEditAdminV2Workspace(permissions, 'dossier');
  const shared = useWorkspaceCollection('dossierChapter');

  const [versionId, setVersionId] = useState('master');
  const [mode, setMode] = useState('read'); // 'read' | 'presentation' | 'print'
  const [activeChapterId, setActiveChapterId] = useState(null);
  const [collapsedSections, setCollapsedSections] = useState({});

  // Load workspace records on mount
  useEffect(() => {
    if (shared.enabled) shared.load();
  }, [shared.enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  // Build lookup map from workspace records (kind: dossierChapter)
  const chapterContent = useMemo(() => {
    const map = {};
    for (const record of shared.records || []) {
      if (record.kind === 'dossierChapter' && record.legacyId && record.data) {
        map[record.legacyId] = record.data;
      }
    }
    return map;
  }, [shared.records]);

  // Extract meta records
  const metaBudget = chapterContent['_meta_budget'] || null;
  const metaPrograms = chapterContent['_meta_programs'] || null;
  const metaTraction = chapterContent['_meta_traction'] || null;

  const { traction, status: tractionStatus, asOf: tractionAsOf } = useLiveTraction(metaTraction);

  // Merge static CHAPTERS with Firestore narrative content
  const getChapter = useCallback((id) => {
    const base = CHAPTERS[id];
    if (!base) return null;
    const extra = chapterContent[id] || {};
    return { ...base, ...extra };
  }, [chapterContent]);

  if (!canAccessAdminV2Module(permissions, 'dossier')) {
    return (
      <section className="av2-card av2-section" role="alert" style={{ margin: 32 }}>
        <h1>Accès non autorisé</h1>
        <p>Ce module nécessite la permission <code>knowledge</code>. Contactez un administrateur pour obtenir l'accès.</p>
      </section>
    );
  }

  const chapterIds = useMemo(() => getChaptersForVersion(versionId), [versionId]);
  const visibleChapters = useMemo(() => chapterIds.map(id => getChapter(id)).filter(Boolean), [chapterIds, getChapter]);
  const activeChapter = activeChapterId ? getChapter(activeChapterId) : null;

  const visibleSections = useMemo(() =>
    SECTIONS.map(s => ({
      ...s,
      chapters: s.chapters.filter(id => chapterIds.includes(id)).map(id => getChapter(id)).filter(Boolean),
    })).filter(s => s.chapters.length > 0),
  [chapterIds, getChapter]);

  const toggleSection = useCallback(id => {
    setCollapsedSections(s => ({ ...s, [id]: !s[id] }));
  }, []);

  const handleExport = useCallback(() => {
    window.print();
  }, []);

  if (mode === 'presentation') {
    return <PresentationMode chapters={visibleChapters} onClose={() => setMode('read')} />;
  }

  return (
    <div className="mdo">
      {/* Top bar */}
      <div className="mdo-topbar">
        <div className="mdo-topbar-title">
          <BookOpen size={18} />
          Master Dossier V2
        </div>

        <div className="mdo-version-select">
          {VERSIONS.map(v => (
            <button
              key={v.id}
              className={`mdo-version-btn ${versionId === v.id ? 'active' : ''}`}
              onClick={() => { setVersionId(v.id); setActiveChapterId(null); }}
              title={v.desc}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="mdo-mode-toggle">
          <button
            className={`mdo-mode-btn ${mode === 'read' ? 'active' : ''}`}
            onClick={() => setMode('read')}
          >
            <Eye size={13} /> Lecture
          </button>
          <button
            className={`mdo-mode-btn ${mode === 'presentation' ? 'active' : ''}`}
            onClick={() => setMode('presentation')}
          >
            <Monitor size={13} /> Présentation
          </button>
        </div>

        <button className="mdo-export-btn" onClick={handleExport} title="Imprimer / Exporter PDF">
          <Printer size={14} /> Export PDF
        </button>
      </div>

      {/* Workspace status banners */}
      {shared.enabled && shared.status === 'loading' && (
        <div style={{ padding: '10px 20px', background: 'rgba(34,219,230,0.07)', borderBottom: '1px solid var(--line)', fontSize: 12, color: 'var(--muted)' }}>
          ⏳ Chargement du contenu depuis Firestore…
        </div>
      )}
      {shared.enabled && shared.status === 'ready' && (shared.records || []).length === 0 && canEdit && (
        <div style={{ padding: '10px 20px', background: 'rgba(255,215,0,0.07)', borderBottom: '1px solid rgba(255,215,0,0.2)', fontSize: 12, color: '#FFD700' }}>
          ⚠ Aucun contenu en base. Exécutez <code>node scripts/seed-dossier-firestore.mjs</code> pour initialiser.
        </div>
      )}
      {shared.enabled && shared.status === 'error' && (
        <div style={{ padding: '10px 20px', background: 'rgba(255,107,107,0.07)', borderBottom: '1px solid rgba(255,107,107,0.2)', fontSize: 12, color: '#FF6B6B' }}>
          ⚠ Workspace inaccessible : {shared.error} — le contenu des chapitres ne peut pas être affiché.
        </div>
      )}
      {!shared.enabled && (
        <div style={{ padding: '10px 20px', background: 'rgba(255,107,107,0.07)', borderBottom: '1px solid rgba(255,107,107,0.2)', fontSize: 12, color: '#FF6B6B' }}>
          ⚠ Workspace non activé. Définissez <code>VITE_ADMIN_V2_SHARED_WORKSPACE=true</code> et rechargez.
        </div>
      )}

      {/* Body */}
      <div className="mdo-body">
        {/* Left nav */}
        <nav className="mdo-nav" aria-label="Navigation chapitres">
          <button
            style={{
              display: 'flex', alignItems: 'center', gap: 6, width: '100%',
              padding: '7px 16px', background: activeChapterId === null ? 'rgba(34,219,230,0.07)' : 'none',
              border: 'none', borderLeft: `2px solid ${activeChapterId === null ? 'var(--cyan)' : 'transparent'}`,
              color: activeChapterId === null ? 'var(--text)' : 'var(--muted)',
              fontSize: 12.5, cursor: 'pointer',
            }}
            onClick={() => setActiveChapterId(null)}
          >
            <BarChart3 size={13} />
            Vue d'ensemble
          </button>

          {visibleSections.map(section => (
            <div className="mdo-nav-section" key={section.id}>
              <button
                className="mdo-nav-section-btn"
                onClick={() => toggleSection(section.id)}
                aria-expanded={!collapsedSections[section.id]}
              >
                <span>{section.title}</span>
                <span className="mdo-sec-count">
                  {section.chapters.length}
                  <ChevronDown size={11} style={{ marginLeft: 2, transform: collapsedSections[section.id] ? 'rotate(-90deg)' : 'none', transition: 'transform 0.15s' }} />
                </span>
              </button>

              {!collapsedSections[section.id] && section.chapters.map(ch => {
                const cfg = LABEL_CONFIG[ch.label] || LABEL_CONFIG.MISSING;
                return (
                  <button
                    key={ch.id}
                    className={`mdo-nav-chapter ${activeChapterId === ch.id ? 'active' : ''}`}
                    onClick={() => setActiveChapterId(ch.id)}
                    title={ch.headline || ch.summary || ch.title}
                  >
                    <span className="mdo-nav-dot" style={{ background: cfg.color }} />
                    <span className="mdo-nav-id">{ch.id}</span>
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ch.title}</span>
                  </button>
                );
              })}
            </div>
          ))}

          {/* Stats summary */}
          <div className="mdo-stats-bar">
            {Object.entries(LABEL_CONFIG).map(([key, cfg]) => {
              const n = visibleChapters.filter(ch => ch.label === key).length;
              if (n === 0) return null;
              return (
                <span key={key} className="mdo-stat-pill">
                  <span className="mdo-stat-dot" style={{ background: cfg.color }} />
                  {n}
                </span>
              );
            })}
          </div>
        </nav>

        {/* Main content */}
        <div className="mdo-content">
          {activeChapter ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                <button
                  onClick={() => setActiveChapterId(null)}
                  style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                >
                  <ChevronLeft size={14} /> Vue d'ensemble
                </button>
                <span style={{ color: 'var(--line)' }}>/</span>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {SECTIONS.find(s => s.id === activeChapter.section)?.title}
                </span>
              </div>
              <ChapterView
                chapter={activeChapter}
                canEdit={canEdit}
                shared={shared}
                traction={traction}
                tractionStatus={tractionStatus}
                tractionAsOf={tractionAsOf}
                budget={metaBudget}
                programs={metaPrograms}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
                {(() => {
                  const idx = chapterIds.indexOf(activeChapterId);
                  const prev = idx > 0 ? getChapter(chapterIds[idx - 1]) : null;
                  const next = idx < chapterIds.length - 1 ? getChapter(chapterIds[idx + 1]) : null;
                  return (
                    <>
                      {prev ? (
                        <button
                          onClick={() => setActiveChapterId(prev.id)}
                          style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 14px', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
                        >
                          <ChevronLeft size={15} /> {prev.id} · {prev.title}
                        </button>
                      ) : <span />}
                      {next && (
                        <button
                          onClick={() => setActiveChapterId(next.id)}
                          style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 8, padding: '8px 14px', color: 'var(--text)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
                        >
                          {next.id} · {next.title} <ChevronRight size={15} />
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </>
          ) : (
            <Overview onChapterClick={setActiveChapterId} versionId={versionId} traction={traction} />
          )}
        </div>
      </div>

      {shared?.enabled && (
        <AdminV2WorkspaceConflict
          shared={shared}
          kind="knowledge"
          legacyId={activeChapterId || ''}
          data={activeChapterId ? { chapterId: activeChapterId } : {}}
        />
      )}
    </div>
  );
}
