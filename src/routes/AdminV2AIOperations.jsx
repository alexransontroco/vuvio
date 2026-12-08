import { useState } from 'react';
import { Activity, Box, Cpu, Database, GitBranch, Rocket, Terminal, TestTube2 } from 'lucide-react';
import { CHANTIERS, AGENTS, SKILLS_MCP, DEPLOYMENTS } from '../data/aiOpsData.js';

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
  experimental: { label: 'Expérimental', color: '#8b7cf8' },
  prototyped: { label: 'Prototypé', color: '#6bbfd4' },
  blocked: { label: 'Bloqué', color: '#ff7a6a' },
  paused: { label: 'En pause', color: '#6b8fa0' },
};

function StatusBadge({ status }) {
  const s = STATUS_LABELS[status] || { label: status, color: '#8ab0bf' };
  return <span className="av2-status-badge" style={{ color: s.color, borderColor: s.color }}>{s.label}</span>;
}

function SyncNote() {
  return <p className="av2-sync-note">⚠ Ces données reflètent le dernier état connu. La synchronisation automatique depuis la machine locale n'est pas encore active. Dernière mise à jour : 2026-12-08.</p>;
}

/* ── Overview ── */
function TabOverview() {
  const counts = {
    active: CHANTIERS.filter(c => c.status === 'in-progress').length,
    deployed: CHANTIERS.filter(c => c.status === 'deployed').length,
    waiting: CHANTIERS.filter(c => c.status === 'prototyped').length,
    blocked: CHANTIERS.filter(c => c.status === 'blocked').length,
  };
  const activeAgents = AGENTS.filter(a => a.status === 'active');
  return (
    <>
      <SyncNote />
      <div className="av2-kpi-row">
        <div className="av2-card av2-mini-kpi"><strong style={{ color: '#f0a832' }}>{counts.active}</strong><span>En cours</span></div>
        <div className="av2-card av2-mini-kpi"><strong>{counts.deployed}</strong><span>Déployés</span></div>
        <div className="av2-card av2-mini-kpi"><strong style={{ color: '#6bbfd4' }}>{counts.waiting}</strong><span>Prototypés</span></div>
        <div className="av2-card av2-mini-kpi"><strong style={{ color: '#ff7a6a' }}>{counts.blocked}</strong><span>Bloqués</span></div>
      </div>
      <section className="av2-card av2-section">
        <h2>Agents actifs</h2>
        {activeAgents.map(agent => (
          <div key={agent.id} style={{ marginBottom: 12 }}>
            <strong style={{ fontSize: 13 }}>{agent.name}</strong>
            <span style={{ fontSize: 11, color: '#8ab0bf', marginLeft: 8 }}>{agent.type}</span>
            {agent.chantiers.length > 0 && (
              <div style={{ fontSize: 11, color: '#7aacba', marginTop: 3 }}>
                Chantiers : {agent.chantiers.map(cid => CHANTIERS.find(c => c.id === cid)?.name || cid).join(', ')}
              </div>
            )}
          </div>
        ))}
      </section>
      <section className="av2-card av2-section">
        <h2>Derniers déploiements</h2>
        {DEPLOYMENTS.slice(0, 3).map(d => (
          <div key={d.id} style={{ marginBottom: 10, fontSize: 12 }}>
            <strong style={{ color: '#d7e8ef' }}>{d.date}</strong>
            <span style={{ color: '#8ab0bf', margin: '0 6px' }}>·</span>
            <span style={{ color: '#21c9d4' }}>{d.env}</span>
            <span style={{ color: '#8ab0bf', margin: '0 6px' }}>·</span>
            <code style={{ background: '#0d2436', padding: '1px 5px', borderRadius: 3, fontSize: 10, color: '#8ecad8' }}>{d.commit || '—'}</code>
            <div style={{ color: '#a8d4df', marginTop: 3 }}>{d.notes}</div>
          </div>
        ))}
      </section>
    </>
  );
}

/* ── Chantiers ── */
function TabProjects() {
  const [filter, setFilter] = useState('all');
  const statuses = ['all', 'in-progress', 'deployed', 'experimental', 'prototyped'];
  const filtered = filter === 'all' ? CHANTIERS : CHANTIERS.filter(c => c.status === filter);
  return (
    <>
      <SyncNote />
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h3>{c.name}</h3>
              <StatusBadge status={c.status} />
            </div>
            <div className="av2-chantier-meta">
              <span>Agent : {c.agent}</span>
              <span>·</span>
              <code>{c.branch}</code>
              <span>·</span>
              <code>{c.worktree}</code>
              <span>·</span>
              <span>Dernière activité : {c.lastActivity}</span>
              {c.lastCommit && <><span>·</span><code>{c.lastCommit}</code></>}
            </div>
            <div style={{ fontSize: 11, color: '#8ab0bf' }}>{c.objective}</div>
            <div style={{ fontSize: 11, color: '#7aacba' }}>Déploiement : {c.deployStatus}</div>
            {c.nextAction && <div className="av2-chantier-next">Prochaine action : {c.nextAction}</div>}
          </div>
        ))}
      </div>
    </>
  );
}

/* ── Agents ── */
function TabAgents() {
  return (
    <>
      <SyncNote />
      <div style={{ display: 'grid', gap: 12 }}>
        {AGENTS.map(agent => (
          <div key={agent.id} className="av2-card av2-agent-card">
            <h3>
              {agent.name}
              <span className="av2-status-badge" style={{ color: agent.status === 'active' ? '#21c9d4' : '#8ab0bf', borderColor: agent.status === 'active' ? '#21c9d4' : '#8ab0bf', fontSize: 10 }}>
                {agent.status === 'active' ? 'Actif' : 'Disponible'}
              </span>
            </h3>
            <div style={{ fontSize: 11, color: '#8ab0bf' }}>Type : {agent.type} · Config : {agent.config}</div>
            <div className="av2-agent-caps">
              {agent.capabilities.map(cap => <span key={cap} className="av2-cap-tag">{cap}</span>)}
            </div>
            {agent.chantiers.length > 0 && (
              <div style={{ fontSize: 11, color: '#7aacba' }}>
                Chantiers : {agent.chantiers.map(cid => {
                  const c = CHANTIERS.find(x => x.id === cid);
                  return c ? <span key={cid} style={{ marginRight: 6 }}>{c.name}</span> : null;
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/* ── Skills & MCP ── */
function TabSkills() {
  const typeClass = { mcp: 'av2-type-mcp', skill: 'av2-type-skill', config: 'av2-type-config' };
  return (
    <>
      <SyncNote />
      <div style={{ overflowX: 'auto' }}>
        <table className="av2-skills-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Type</th>
              <th>Fonction</th>
              <th>Statut</th>
              <th>Emplacement</th>
              <th>Dernière vérif.</th>
            </tr>
          </thead>
          <tbody>
            {SKILLS_MCP.map(s => (
              <tr key={s.id}>
                <td><strong style={{ fontSize: 12 }}>{s.name}</strong></td>
                <td><span className={`av2-type-tag ${typeClass[s.type] || ''}`}>{s.type}</span></td>
                <td>{s.function}</td>
                <td>
                  <span style={{ color: s.status === 'active' ? '#21c9d4' : '#8ab0bf', fontSize: 11 }}>
                    {s.status === 'active' ? 'Actif' : 'Disponible'}
                  </span>
                </td>
                <td style={{ color: '#8ab0bf' }}>{s.location}</td>
                <td style={{ color: '#8ab0bf' }}>{s.lastVerified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ── Sessions & Handoffs ── */
function TabHandoffs() {
  const storageKey = 'vuvio-aiops-handoffs';
  const [handoffs, setHandoffs] = useState(() => { try { return JSON.parse(localStorage.getItem(storageKey)) || []; } catch { return []; } });
  const [form, setForm] = useState({ chantier: '', agentPrev: '', agentNext: '', commit: '', summary: '', nextAction: '' });
  const [copied, setCopied] = useState(null);

  const save = () => {
    const chantier = CHANTIERS.find(c => c.id === form.chantier);
    const entry = {
      id: crypto.randomUUID(),
      date: new Date().toISOString().slice(0, 10),
      chantier: form.chantier,
      chantierName: chantier?.name || form.chantier,
      branch: chantier?.branch || '',
      worktree: chantier?.worktree || '',
      agentPrev: form.agentPrev,
      agentNext: form.agentNext,
      commit: form.commit,
      summary: form.summary,
      nextAction: form.nextAction,
    };
    const updated = [entry, ...handoffs];
    setHandoffs(updated);
    localStorage.setItem(storageKey, JSON.stringify(updated));
    setForm({ chantier: '', agentPrev: '', agentNext: '', commit: '', summary: '', nextAction: '' });
  };

  const buildPrompt = h =>
    `Reprends le chantier ${h.chantierName}. Dernier agent : ${h.agentPrev}. \nDernier commit : ${h.commit}. \nRésumé : ${h.summary}. \nProchaine action : ${h.nextAction}. \nBranche : ${h.branch} · Worktree : ${h.worktree}.`;

  const copyPrompt = async (h) => {
    await navigator.clipboard.writeText(buildPrompt(h));
    setCopied(h.id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <>
      <SyncNote />
      <div className="av2-handoff-form">
        <strong style={{ fontSize: 13, color: '#d7e8ef' }}>Nouvelle fiche de handoff</strong>
        <select value={form.chantier} onChange={e => setForm(f => ({ ...f, chantier: e.target.value }))}>
          <option value="">Choisir un chantier…</option>
          {CHANTIERS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input placeholder="Agent précédent (ex: Claude Code)" value={form.agentPrev} onChange={e => setForm(f => ({ ...f, agentPrev: e.target.value }))} />
        <input placeholder="Agent suivant (ex: Claude Code)" value={form.agentNext} onChange={e => setForm(f => ({ ...f, agentNext: e.target.value }))} />
        <input placeholder="Dernier commit (ex: abc1234)" value={form.commit} onChange={e => setForm(f => ({ ...f, commit: e.target.value }))} />
        <textarea placeholder="Résumé de la session" value={form.summary} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} />
        <textarea placeholder="Prochaine action" value={form.nextAction} onChange={e => setForm(f => ({ ...f, nextAction: e.target.value }))} />
        <button onClick={save} disabled={!form.chantier || !form.summary} style={{ padding: '8px 14px', background: '#1a4b6a', border: '1px solid #3a8fa8', borderRadius: 6, color: '#d7e8ef', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12 }}>Enregistrer la fiche</button>
      </div>
      {handoffs.length > 0 && (
        <div style={{ marginTop: 20, display: 'grid', gap: 10 }}>
          <strong style={{ fontSize: 12, color: '#8ab0bf' }}>Fiches enregistrées ({handoffs.length})</strong>
          {handoffs.map(h => (
            <div key={h.id} className="av2-card av2-handoff-card">
              <h4>{h.chantierName} · {h.date}</h4>
              <small>{h.agentPrev} → {h.agentNext}</small>
              {h.commit && <small>Commit : <code style={{ background: '#0d2436', padding: '0 4px', borderRadius: 3, fontSize: 10 }}>{h.commit}</code></small>}
              {h.summary && <div style={{ fontSize: 11, color: '#a8d4df', marginTop: 4 }}>{h.summary}</div>}
              {h.nextAction && <div className="av2-chantier-next" style={{ marginTop: 4 }}>Prochaine action : {h.nextAction}</div>}
              <button className="av2-copy-btn" onClick={() => copyPrompt(h)} style={{ marginTop: 6, alignSelf: 'flex-start' }}>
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
function TabGit() {
  const worktrees = [...new Map(CHANTIERS.filter(c => c.worktree).map(c => [c.worktree, c])).values()];
  const branches = [...new Set(CHANTIERS.map(c => c.branch).filter(Boolean))];
  return (
    <>
      <p className="av2-sync-note">Lecture directe des worktrees non disponible depuis l'application web. Exécute <code>git worktree list</code> localement pour l'état réel.</p>
      <SyncNote />
      <section className="av2-card av2-section">
        <h2>Worktrees connus</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          {worktrees.map(c => (
            <div key={c.worktree} style={{ fontSize: 12 }}>
              <code style={{ background: '#0d2436', padding: '2px 6px', borderRadius: 3, color: '#8ecad8' }}>{c.worktree}</code>
              <span style={{ color: '#8ab0bf', marginLeft: 8 }}>·</span>
              <span style={{ color: '#a8d4df', marginLeft: 8 }}>{c.branch}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="av2-card av2-section">
        <h2>Branches actives</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {branches.map(b => (
            <code key={b} style={{ background: '#0d2436', padding: '3px 8px', borderRadius: 4, fontSize: 11, color: '#8ecad8', border: '1px solid #284d5f' }}>{b}</code>
          ))}
        </div>
      </section>
      <section className="av2-card av2-section">
        <h2>Commits non poussés</h2>
        <p style={{ fontSize: 12, color: '#a8d4df' }}>Estimation : plusieurs commits locaux non poussés sur les branches de chantiers actifs (mvp-stabilization, creator-pilots). Dernière synchronisation connue : 2026-12-08 sur main.</p>
        <p style={{ fontSize: 11, color: '#8ab0bf' }}>Exécute <code>git log origin/main..HEAD --oneline</code> dans chaque worktree pour l'état réel.</p>
      </section>
    </>
  );
}

/* ── Tests & QA ── */
function TabTests() {
  const suites = [
    { chantier: 'Admin V2', items: ['F5.2 — 2/2 ✅ (émulateur demo-vuvio-f52)', 'permissions.test.js — 3/3 ✅'] },
    { chantier: 'MVP Stabilization', items: ['26/26 unit tests ✅ (build local)'] },
    { chantier: 'Creator Pilots', items: ['RESEND_API_KEY manquant — test bloqué ⚠'] },
    { chantier: 'Workshop', items: ['19/19 tests Node natif ✅'] },
  ];
  return (
    <>
      <p className="av2-sync-note">Les résultats affichés sont ceux documentés lors des dernières sessions. Lancer les tests localement pour vérifier l'état actuel.</p>
      <SyncNote />
      <div style={{ display: 'grid', gap: 12 }}>
        {suites.map(suite => (
          <div key={suite.chantier} className="av2-card av2-section">
            <h2>{suite.chantier}</h2>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 5 }}>
              {suite.items.map(item => (
                <li key={item} style={{ fontSize: 12, color: item.includes('⚠') ? '#f0a832' : item.includes('✅') ? '#21c9d4' : '#a8d4df' }}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

/* ── Deployments ── */
function TabDeployments() {
  return (
    <>
      <SyncNote />
      <p className="av2-sync-note">Pour rollback hosting : redéployer depuis commit stable. Pour functions : git revert + firebase deploy --only functions.</p>
      <div style={{ overflowX: 'auto' }}>
        <table className="av2-deploy-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Env</th>
              <th>Branche</th>
              <th>Commit</th>
              <th>Services</th>
              <th>Résultat</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {DEPLOYMENTS.map(d => (
              <tr key={d.id}>
                <td>{d.date}</td>
                <td>{d.env}</td>
                <td><code style={{ fontSize: 10 }}>{d.branch}</code></td>
                <td>{d.commit ? <code style={{ background: '#0d2436', padding: '1px 5px', borderRadius: 3, fontSize: 10, color: '#8ecad8' }}>{d.commit}</code> : '—'}</td>
                <td style={{ fontSize: 11 }}>{d.services.join(', ')}</td>
                <td><span className={d.result === 'success' ? 'av2-result-ok' : 'av2-result-fail'}>{d.result === 'success' ? '✓ OK' : '✗ Échec'}</span></td>
                <td style={{ maxWidth: 200, fontSize: 11 }}>{d.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

const TAB_COMPONENTS = {
  overview: TabOverview,
  projects: TabProjects,
  agents: TabAgents,
  skills: TabSkills,
  handoffs: TabHandoffs,
  git: TabGit,
  tests: TabTests,
  deployments: TabDeployments,
};

export default function AdminV2AIOperations() {
  const [tab, setTab] = useState('overview');
  const TabContent = TAB_COMPONENTS[tab] || TabOverview;

  return (
    <div>
      <div className="av2-heading">
        <div>
          <h1>AI & Opérations</h1>
          <p>Suivi des chantiers, agents, skills et déploiements</p>
        </div>
      </div>
      <div className="av2-tabs" role="tablist">
        {TABS.map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={`av2-tab ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>
      <TabContent />
    </div>
  );
}
