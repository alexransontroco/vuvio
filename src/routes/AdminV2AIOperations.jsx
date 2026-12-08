import { useState, useEffect, useCallback } from 'react';
import { Activity, Box, Cpu, Database, GitBranch, RefreshCw, Rocket, Terminal, TestTube2 } from 'lucide-react';
import { fetchAiOpsSnapshot, clearAiOpsCache, copyTokenForSync, snapshotAge, isSnapshotStale } from '../services/adminV2/aiOpsSync.js';
import { CHANTIERS as STATIC_CHANTIERS, AGENTS as STATIC_AGENTS, SKILLS_MCP as STATIC_SKILLS, DEPLOYMENTS as STATIC_DEPLOYMENTS } from '../data/aiOpsData.js';
import { useAuth } from '../context/AuthContext.jsx';

const TABS = [
  ['overview', 'Overview', Activity],
  ['projects', 'Chantiers', Box],
  ['agents', 'Agents', Terminal],
  ['skills', 'Skills & MCP', Cpu],
  ['handoffs', 'Sessions & Handoffs', GitBranch],
  ['git', 'Git & Worktrees', Database],
  ['tests', 'Tests & QA', TestTube2],
  ['deployments', 'Déploiements', Rocket],
];

const STATUS_LABELS = {
  deployed: { label: 'Déployé', color: '#21c9d4' },
  'in-progress': { label: 'En cours', color: '#f0a832' },
  'ready-to-push': { label: 'Prêt à pousser', color: '#89f0a8' },
  experimental: { label: 'Expérimental', color: '#8b7cf8' },
  prototyped: { label: 'Prototypé', color: '#6bbfd4' },
  blocked: { label: 'Bloqué', color: '#ff7a6a' },
  paused: { label: 'En pause', color: '#6b8fa0' },
};

function StatusBadge({ status }) {
  const s = STATUS_LABELS[status] || { label: status, color: '#8ab0bf' };
  return <span className="av2-status-badge" style={{ color: s.color, borderColor: s.color }}>{s.label}</span>;
}

function DataSourceBadge({ source, syncedAt }) {
  const age = syncedAt ? snapshotAge({ syncedAt }) : null;
  const stale = syncedAt ? isSnapshotStale({ syncedAt }) : true;
  if (source === 'remote' || source === 'cache') {
    return (
      <span className="av2-data-source" style={{ color: stale ? '#f0a832' : '#21c9d4', fontSize: 10, background: '#0d2436', border: `1px solid ${stale ? '#f0a832' : '#21c9d4'}33`, borderRadius: 4, padding: '1px 6px' }}>
        {stale ? '⚠ Obsolète' : '● Synchronisé'} · {age}
      </span>
    );
  }
  if (source === 'stale-cache') return <span className="av2-data-source" style={{ color: '#f0a832', fontSize: 10 }}>⚠ Données expirées · {age}</span>;
  return <span className="av2-data-source" style={{ color: '#6b8fa0', fontSize: 10 }}>Données statiques — sync non configurée</span>;
}

/* ── Overview ── */
function TabOverview({ snapshot, source }) {
  const chantiers = snapshot?.chantiers || STATIC_CHANTIERS;
  const agents = snapshot?.agents || STATIC_AGENTS;
  const deployments = snapshot?.deployments || STATIC_DEPLOYMENTS;
  const counts = {
    active: chantiers.filter(c => c.status === 'in-progress').length,
    deployed: chantiers.filter(c => c.status === 'deployed').length,
    waiting: chantiers.filter(c => ['prototyped', 'ready-to-push'].includes(c.status)).length,
    blocked: chantiers.filter(c => c.status === 'blocked').length,
  };
  const activeAgents = agents.filter(a => a.status === 'active');

  return (
    <>
      <div className="av2-kpi-row">
        <div className="av2-card av2-mini-kpi"><strong style={{ color: '#f0a832' }}>{counts.active}</strong><span>En cours</span></div>
        <div className="av2-card av2-mini-kpi"><strong>{counts.deployed}</strong><span>Déployés</span></div>
        <div className="av2-card av2-mini-kpi"><strong style={{ color: '#6bbfd4' }}>{counts.waiting}</strong><span>En attente</span></div>
        <div className="av2-card av2-mini-kpi"><strong style={{ color: '#ff7a6a' }}>{counts.blocked}</strong><span>Bloqués</span></div>
      </div>
      <section className="av2-card av2-section">
        <h2>Agents actifs</h2>
        {activeAgents.map(agent => (
          <div key={agent.id} style={{ marginBottom: 12 }}>
            <strong style={{ fontSize: 13 }}>{agent.name}</strong>
            <span style={{ fontSize: 11, color: '#8ab0bf', marginLeft: 8 }}>{agent.type}</span>
            {(agent.activeChantiers || agent.chantiers || []).length > 0 && (
              <div style={{ fontSize: 11, color: '#7aacba', marginTop: 3 }}>
                Chantiers : {(agent.activeChantiers || agent.chantiers).map(cid => chantiers.find(c => c.id === cid)?.name || cid).join(', ')}
              </div>
            )}
          </div>
        ))}
      </section>
      <section className="av2-card av2-section">
        <h2>Derniers déploiements</h2>
        {deployments.slice(0, 5).map((d, i) => (
          <div key={d.hash || d.id || i} style={{ marginBottom: 10, fontSize: 12 }}>
            <code style={{ background: '#0d2436', padding: '1px 5px', borderRadius: 3, fontSize: 10, color: '#8ecad8' }}>{d.hash || d.commit || '—'}</code>
            {d.branch && <span style={{ color: '#8ab0bf', margin: '0 6px' }}>·</span>}
            {d.branch && <code style={{ fontSize: 10, color: '#7aacba' }}>{d.branch}</code>}
            <div style={{ color: '#a8d4df', marginTop: 3, fontSize: 11 }}>{d.message || d.notes}</div>
          </div>
        ))}
      </section>
    </>
  );
}

/* ── Chantiers ── */
function TabProjects({ snapshot, source }) {
  const [filter, setFilter] = useState('all');
  const chantiers = snapshot?.chantiers || STATIC_CHANTIERS;
  const statuses = ['all', 'in-progress', 'ready-to-push', 'deployed', 'prototyped', 'blocked'];
  const filtered = filter === 'all' ? chantiers : chantiers.filter(c => c.status === filter);

  return (
    <>
      <div className="av2-filter-bar">
        {statuses.map(s => (
          <button key={s} className={`av2-filter-btn ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
            {s === 'all' ? 'Tous' : STATUS_LABELS[s]?.label || s}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gap: 10 }}>
        {filtered.map(c => (
          <div key={c.id} className="av2-card av2-chantier-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>{c.name}</h3>
              <StatusBadge status={c.status} />
              {c.uncommitted > 0 && <span style={{ fontSize: 10, color: '#f0a832', background: '#1a3a0a', border: '1px solid #f0a83244', borderRadius: 4, padding: '1px 5px' }}>{c.uncommitted} modif.</span>}
              {c.ahead > 0 && <span style={{ fontSize: 10, color: '#89f0a8', background: '#0a1f0a', border: '1px solid #89f0a844', borderRadius: 4, padding: '1px 5px' }}>+{c.ahead} commits</span>}
              {c.behind > 0 && <span style={{ fontSize: 10, color: '#8ab0bf', background: '#0d2436', border: '1px solid #3a5f70', borderRadius: 4, padding: '1px 5px' }}>{c.behind} derrière</span>}
            </div>
            <div className="av2-chantier-meta">
              {c.agent && <span>Agent : {c.agent}</span>}
              {c.agent && c.branch && <span>·</span>}
              {c.branch && <code>{c.branch}</code>}
              {c.worktree && <><span>·</span><code style={{ color: '#7aacba', fontSize: 10 }}>{c.worktree}</code></>}
              {c.lastActivity && <><span>·</span><span>{c.lastActivity}</span></>}
              {c.lastCommit && <><span>·</span><code style={{ fontSize: 10 }}>{c.lastCommit}</code></>}
            </div>
            {c.objective && <div style={{ fontSize: 11, color: '#8ab0bf' }}>{c.objective}</div>}
            {c.deployStatus && <div style={{ fontSize: 11, color: '#7aacba' }}>Déploiement : {c.deployStatus}</div>}
            {c.nextAction && <div className="av2-chantier-next">Prochaine action : {c.nextAction}</div>}
            {c.recentCommits?.length > 0 && (
              <details style={{ marginTop: 6 }}>
                <summary style={{ fontSize: 11, color: '#8ab0bf', cursor: 'pointer' }}>Commits récents ({c.recentCommits.length})</summary>
                <div style={{ marginTop: 4, display: 'grid', gap: 2 }}>
                  {c.recentCommits.map((cm, i) => (
                    <div key={i} style={{ fontSize: 10, color: '#a8d4df' }}>
                      <code style={{ background: '#0d2436', padding: '0 4px', borderRadius: 2, color: '#8ecad8' }}>{cm.hash}</code>
                      <span style={{ marginLeft: 6 }}>{cm.message}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/* ── Agents ── */
function TabAgents({ snapshot }) {
  const agents = snapshot?.agents || STATIC_AGENTS;
  const chantiers = snapshot?.chantiers || STATIC_CHANTIERS;
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {agents.map(agent => (
        <div key={agent.id} className="av2-card av2-agent-card">
          <h3>
            {agent.name}
            <span className="av2-status-badge" style={{ color: agent.status === 'active' ? '#21c9d4' : '#8ab0bf', borderColor: agent.status === 'active' ? '#21c9d4' : '#8ab0bf', fontSize: 10, marginLeft: 8 }}>
              {agent.status === 'active' ? 'Actif' : agent.status === 'recent' ? 'Récent' : 'Disponible'}
            </span>
          </h3>
          <div style={{ fontSize: 11, color: '#8ab0bf' }}>Type : {agent.type} · Config : {agent.config}</div>
          <div className="av2-agent-caps">
            {agent.capabilities.map(cap => <span key={cap} className="av2-cap-tag">{cap}</span>)}
          </div>
          {(agent.activeChantiers || agent.chantiers || []).length > 0 && (
            <div style={{ fontSize: 11, color: '#7aacba' }}>
              Chantiers : {(agent.activeChantiers || agent.chantiers).map(cid => {
                const c = chantiers.find(x => x.id === cid);
                return c ? <span key={cid} style={{ marginRight: 6 }}>{c.name}</span> : null;
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── Skills & MCP ── */
function TabSkills({ snapshot }) {
  const skills = snapshot?.skills || STATIC_SKILLS;
  const typeClass = { mcp: 'av2-type-mcp', skill: 'av2-type-skill', config: 'av2-type-config' };
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="av2-skills-table">
        <thead>
          <tr><th>Nom</th><th>Type</th><th>Fonction</th><th>Statut</th><th>Emplacement</th><th>Vérifié</th></tr>
        </thead>
        <tbody>
          {skills.map(s => (
            <tr key={s.id}>
              <td><strong style={{ fontSize: 12 }}>{s.name}</strong></td>
              <td><span className={`av2-type-tag ${typeClass[s.type] || ''}`}>{s.type}</span></td>
              <td style={{ fontSize: 11 }}>{s.function}</td>
              <td><span style={{ color: s.status === 'active' ? '#21c9d4' : '#8ab0bf', fontSize: 11 }}>{s.status === 'active' ? 'Actif' : 'Disponible'}</span></td>
              <td style={{ color: '#8ab0bf', fontSize: 11 }}>{s.location}</td>
              <td style={{ color: '#8ab0bf', fontSize: 11 }}>{s.lastVerified}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── Sessions & Handoffs ── */
function TabHandoffs({ snapshot }) {
  const storageKey = 'vuvio-aiops-handoffs';
  const chantiers = snapshot?.chantiers || STATIC_CHANTIERS;
  const [handoffs, setHandoffs] = useState(() => { try { return JSON.parse(localStorage.getItem(storageKey)) || []; } catch { return []; } });
  const [form, setForm] = useState({ chantier: '', agentPrev: '', agentNext: '', commit: '', summary: '', nextAction: '' });
  const [copied, setCopied] = useState(null);

  const save = () => {
    const c = chantiers.find(x => x.id === form.chantier);
    const entry = {
      id: crypto.randomUUID(),
      date: new Date().toISOString().slice(0, 10),
      chantier: form.chantier,
      chantierName: c?.name || form.chantier,
      branch: c?.branch || '',
      worktree: c?.worktree || '',
      commit: form.commit || c?.lastCommit || '',
      agentPrev: form.agentPrev,
      agentNext: form.agentNext,
      summary: form.summary,
      nextAction: form.nextAction,
    };
    const updated = [entry, ...handoffs];
    setHandoffs(updated);
    localStorage.setItem(storageKey, JSON.stringify(updated));
    setForm({ chantier: '', agentPrev: '', agentNext: '', commit: '', summary: '', nextAction: '' });
  };

  const buildPrompt = h => {
    const c = chantiers.find(x => x.id === h.chantier);
    const recentCommits = c?.recentCommits?.slice(0, 3).map(cm => `  ${cm.hash} ${cm.message}`).join('\n') || '';
    return `# Reprise du chantier : ${h.chantierName}
Date : ${h.date} · Agent précédent : ${h.agentPrev}
Branche : ${h.branch} · Worktree : ${h.worktree}
Dernier commit : ${h.commit}
${recentCommits ? `Commits récents :\n${recentCommits}\n` : ''}
## Résumé de la session précédente
${h.summary}

## Prochaine action
${h.nextAction}
${c?.uncommitted > 0 ? `\n⚠ ${c.uncommitted} modifications non commitées dans le worktree.` : ''}
${c?.ahead > 0 ? `⚠ ${c.ahead} commits locaux non poussés.` : ''}`;
  };

  const copyPrompt = async (h) => {
    await navigator.clipboard.writeText(buildPrompt(h));
    setCopied(h.id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <>
      <div className="av2-handoff-form">
        <strong style={{ fontSize: 13, color: '#d7e8ef' }}>Nouvelle fiche de handoff</strong>
        <select value={form.chantier} onChange={e => setForm(f => ({ ...f, chantier: e.target.value }))}>
          <option value="">Choisir un chantier…</option>
          {chantiers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input placeholder="Agent précédent (ex: Claude Code)" value={form.agentPrev} onChange={e => setForm(f => ({ ...f, agentPrev: e.target.value }))} />
        <input placeholder="Agent suivant (ex: Claude Code)" value={form.agentNext} onChange={e => setForm(f => ({ ...f, agentNext: e.target.value }))} />
        <input placeholder="Commit (optionnel — auto-rempli depuis snapshot)" value={form.commit} onChange={e => setForm(f => ({ ...f, commit: e.target.value }))} />
        <textarea placeholder="Résumé de la session" value={form.summary} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} />
        <textarea placeholder="Prochaine action" value={form.nextAction} onChange={e => setForm(f => ({ ...f, nextAction: e.target.value }))} />
        <button onClick={save} disabled={!form.chantier || !form.summary} style={{ padding: '8px 14px', background: '#1a4b6a', border: '1px solid #3a8fa8', borderRadius: 6, color: '#d7e8ef', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12 }}>Enregistrer la fiche</button>
      </div>
      {handoffs.length > 0 && (
        <div style={{ marginTop: 20, display: 'grid', gap: 10 }}>
          <strong style={{ fontSize: 12, color: '#8ab0bf' }}>Fiches enregistrées ({handoffs.length})</strong>
          {handoffs.map(h => (
            <div key={h.id} className="av2-card av2-handoff-card">
              <h4 style={{ margin: 0 }}>{h.chantierName} · {h.date}</h4>
              <small style={{ color: '#8ab0bf' }}>{h.agentPrev} → {h.agentNext}</small>
              {h.commit && <small style={{ marginLeft: 8, color: '#7aacba' }}>Commit : <code style={{ background: '#0d2436', padding: '0 4px', borderRadius: 3, fontSize: 10 }}>{h.commit}</code></small>}
              {h.summary && <div style={{ fontSize: 11, color: '#a8d4df', marginTop: 4 }}>{h.summary}</div>}
              {h.nextAction && <div className="av2-chantier-next" style={{ marginTop: 4 }}>Prochaine action : {h.nextAction}</div>}
              <button className="av2-copy-btn" onClick={() => copyPrompt(h)} style={{ marginTop: 6 }}>
                {copied === h.id ? 'Copié !' : 'Copier prompt de reprise'}
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/* ── Git & Worktrees ── */
function TabGit({ snapshot }) {
  const worktrees = snapshot?.worktrees || null;
  const chantiers = snapshot?.chantiers || STATIC_CHANTIERS;

  if (!worktrees) {
    return (
      <>
        <p className="av2-sync-note">Données git non disponibles — synchronisation locale requise.</p>
        <section className="av2-card av2-section">
          <h2>Worktrees (depuis chantiers)</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {[...new Map(chantiers.filter(c => c.worktree).map(c => [c.worktree, c])).values()].map(c => (
              <div key={c.worktree} style={{ fontSize: 12 }}>
                <code style={{ background: '#0d2436', padding: '2px 6px', borderRadius: 3, color: '#8ecad8' }}>{c.worktree}</code>
                <span style={{ color: '#8ab0bf', marginLeft: 8 }}>·</span>
                <span style={{ color: '#a8d4df', marginLeft: 8 }}>{c.branch}</span>
              </div>
            ))}
          </div>
        </section>
      </>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {worktrees.map(wt => (
        <div key={wt.path} className="av2-card av2-chantier-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <code style={{ color: '#8ecad8', fontSize: 12 }}>{wt.path}</code>
            <code style={{ color: '#7aacba', fontSize: 11, background: '#0d2436', padding: '1px 5px', borderRadius: 3 }}>{wt.branch}</code>
            {wt.uncommitted?.total > 0 && <span style={{ fontSize: 10, color: '#f0a832' }}>{wt.uncommitted.modified + wt.uncommitted.staged} modif.</span>}
            {wt.divergence?.ahead > 0 && <span style={{ fontSize: 10, color: '#89f0a8' }}>+{wt.divergence.ahead} locaux</span>}
            {wt.divergence?.behind > 0 && <span style={{ fontSize: 10, color: '#8ab0bf' }}>{wt.divergence.behind} derrière origin</span>}
          </div>
          <div style={{ fontSize: 10, color: '#8ab0bf', marginTop: 4 }}>
            <code style={{ background: '#0d2436', padding: '0 4px', borderRadius: 2, color: '#6fa8bc' }}>{wt.commit}</code>
            {wt.lastActivity && <span style={{ marginLeft: 8 }}>Dernière activité : {wt.lastActivity}</span>}
            {wt.version && <span style={{ marginLeft: 8 }}>v{wt.version}</span>}
          </div>
          {wt.uncommitted?.total > 0 && (
            <div style={{ fontSize: 10, color: '#8ab0bf', marginTop: 4 }}>
              {wt.uncommitted.modified > 0 && <span style={{ marginRight: 8 }}>{wt.uncommitted.modified} modifiés</span>}
              {wt.uncommitted.staged > 0 && <span style={{ marginRight: 8 }}>{wt.uncommitted.staged} en stage</span>}
              {wt.uncommitted.deleted > 0 && <span style={{ marginRight: 8 }}>{wt.uncommitted.deleted} supprimés</span>}
              {wt.uncommitted.added > 0 && <span style={{ marginRight: 8 }}>{wt.uncommitted.added} non-trackés</span>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── Tests & QA ── */
function TabTests({ snapshot }) {
  const chantiers = snapshot?.chantiers || STATIC_CHANTIERS;
  const withBlockers = chantiers.filter(c => c.blocker);
  return (
    <>
      {withBlockers.length > 0 && (
        <section className="av2-card av2-section" style={{ borderColor: '#ff7a6a44' }}>
          <h2 style={{ color: '#ff7a6a' }}>Blocages actifs ({withBlockers.length})</h2>
          {withBlockers.map(c => (
            <div key={c.id} style={{ fontSize: 12, marginBottom: 8 }}>
              <strong style={{ color: '#d7e8ef' }}>{c.name}</strong>
              <div style={{ color: '#f0a832', marginTop: 2 }}>{c.blocker}</div>
            </div>
          ))}
        </section>
      )}
      <section className="av2-card av2-section">
        <h2>Suites de tests documentées</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontSize: 12, color: '#a8d4df' }}>• Admin V2 F5.2 — 2/2 ✅ (émulateur demo-vuvio-f52)</div>
          <div style={{ fontSize: 12, color: '#a8d4df' }}>• AdminV2Access.test.jsx — 3/3 ✅</div>
          <div style={{ fontSize: 12, color: '#a8d4df' }}>• MVP Stabilization — 26/26 unit tests ✅</div>
          <div style={{ fontSize: 12, color: '#a8d4df' }}>• Workshop — 19/19 tests Node natif ✅</div>
          <div style={{ fontSize: 12, color: '#f0a832' }}>• Creator Pilots — RESEND_API_KEY manquant ⚠</div>
        </div>
      </section>
      <p className="av2-sync-note">Synchronisation des résultats de tests via le collecteur local — à implémenter dans sync-ai-ops.mjs.</p>
    </>
  );
}

/* ── Deployments ── */
function TabDeployments({ snapshot }) {
  const deployments = snapshot?.deployments || STATIC_DEPLOYMENTS;
  const hasNewFormat = deployments[0]?.hash;

  if (hasNewFormat) {
    return (
      <>
        <p className="av2-sync-note">Commits récents sur main (branch de production).</p>
        <div style={{ display: 'grid', gap: 6 }}>
          {deployments.map((d, i) => (
            <div key={d.hash || i} className="av2-card" style={{ padding: '10px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <code style={{ background: '#0d2436', padding: '1px 5px', borderRadius: 3, fontSize: 10, color: '#8ecad8' }}>{d.hash}</code>
                <code style={{ fontSize: 10, color: '#7aacba' }}>{d.branch}</code>
              </div>
              <div style={{ color: '#a8d4df', marginTop: 4, fontSize: 12 }}>{d.message}</div>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="av2-deploy-table">
        <thead>
          <tr><th>Date</th><th>Env</th><th>Branche</th><th>Commit</th><th>Services</th><th>Résultat</th><th>Notes</th></tr>
        </thead>
        <tbody>
          {deployments.map(d => (
            <tr key={d.id}>
              <td>{d.date}</td>
              <td>{d.env}</td>
              <td><code style={{ fontSize: 10 }}>{d.branch}</code></td>
              <td>{d.commit ? <code style={{ background: '#0d2436', padding: '1px 5px', borderRadius: 3, fontSize: 10, color: '#8ecad8' }}>{d.commit}</code> : '—'}</td>
              <td style={{ fontSize: 11 }}>{(d.services || []).join(', ')}</td>
              <td><span className={d.result === 'success' ? 'av2-result-ok' : 'av2-result-fail'}>{d.result === 'success' ? '✓ OK' : '✗ Échec'}</span></td>
              <td style={{ maxWidth: 200, fontSize: 11 }}>{d.notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── Main component ── */
export default function AdminV2AIOperations() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [snapshot, setSnapshot] = useState(null);
  const [source, setSource] = useState('static');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAiOpsSnapshot(user, { forceRefresh: force });
      if (result.data) {
        setSnapshot(result.data);
        setSource(result.source);
      } else {
        setSource('static');
      }
    } catch (err) {
      setError(err?.message || 'Erreur de chargement');
      setSource('static');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const handleRefresh = async () => {
    setSyncing(true);
    clearAiOpsCache();
    await load(true);
    setSyncing(false);
  };

  const handleCopyToken = async () => {
    try {
      await copyTokenForSync(user);
      setTokenCopied(true);
      setTimeout(() => setTokenCopied(false), 3000);
    } catch { alert('Impossible de copier le token. Vérifier les permissions du presse-papiers.'); }
  };

  const tabProps = { snapshot, source };
  const TAB_COMPONENTS = {
    overview: <TabOverview {...tabProps} />,
    projects: <TabProjects {...tabProps} />,
    agents: <TabAgents {...tabProps} />,
    skills: <TabSkills {...tabProps} />,
    handoffs: <TabHandoffs {...tabProps} />,
    git: <TabGit {...tabProps} />,
    tests: <TabTests {...tabProps} />,
    deployments: <TabDeployments {...tabProps} />,
  };

  return (
    <div>
      <div className="av2-heading">
        <div>
          <h1>AI & Opérations</h1>
          <p>Suivi des chantiers, agents, skills et déploiements</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <DataSourceBadge source={source} syncedAt={snapshot?.syncedAt} />
          <button onClick={handleRefresh} disabled={syncing || loading} className="av2-refresh-btn" title="Actualiser depuis Firestore">
            <RefreshCw size={13} style={{ transform: syncing ? 'rotate(360deg)' : 'none', transition: syncing ? 'transform 1s linear' : 'none' }} />
            {syncing ? 'Actualisation…' : 'Actualiser'}
          </button>
          <button onClick={handleCopyToken} className="av2-copy-btn" title="Copier le token pour le collecteur local">
            {tokenCopied ? 'Token copié !' : 'Copier token sync'}
          </button>
        </div>
      </div>

      {error && <p className="av2-sync-note" style={{ color: '#ff7a6a' }}>⚠ {error} — Affichage des données statiques.</p>}
      {source === 'static' && !error && !loading && (
        <p className="av2-sync-note">
          Données statiques. Pour synchroniser l'état réel : exécuter <code>node scripts/sync-ai-ops.mjs --dry-run</code> sur Mac,
          puis <code>node scripts/sync-ai-ops.mjs</code> avec un token sync.
          <a href="#" onClick={e => { e.preventDefault(); handleCopyToken(); }} style={{ marginLeft: 8, color: '#21c9d4' }}>Copier le token →</a>
        </p>
      )}
      {source === 'stale-cache' && (
        <p className="av2-sync-note" style={{ color: '#f0a832' }}>⚠ Cache expiré. Relancer le collecteur local pour mettre à jour.</p>
      )}

      <div className="av2-tabs" role="tablist">
        {TABS.map(([id, label, Icon]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={`av2-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {loading ? <div style={{ padding: 24, color: '#8ab0bf', fontSize: 12 }}>Chargement du snapshot…</div> : TAB_COMPONENTS[tab] || null}
    </div>
  );
}
