import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, BarChart3, Bell, BookOpen, BriefcaseBusiness, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ClipboardList, Cpu, Database, FileText, FlaskConical, FolderOpen, HeartPulse, Home, Layers3, Menu, Mic2, MonitorPlay, Plus, Radio, Search, Server, ShieldCheck, ShieldAlert, Target, Users, Video, Wallet, X } from 'lucide-react';
import '../styles/pages/admin-v2.css';
import AdminV2Pitch from './AdminV2Pitch.jsx';
import AdminV2Analytics from './AdminV2Analytics.jsx';
import AdminV2Users from './AdminV2Users.jsx';
import AdminV2Product from './AdminV2Product.jsx';
import AdminV2Creators from './AdminV2Creators.jsx';
import AdminV2Lives from './AdminV2Lives.jsx';
import AdminV2Finance from './AdminV2Finance.jsx';
import AdminV2Investors from './AdminV2Investors.jsx';
import AdminV2Roadmap from './AdminV2Roadmap.jsx';
import AdminV2Infrastructure from './AdminV2Infrastructure.jsx';
import AdminV2KnowledgeHub from './AdminV2KnowledgeHub.jsx';
import AdminV2MasterDossier from './AdminV2MasterDossier.jsx';
import AdminV2WorkspaceOverview from './AdminV2WorkspaceOverview.jsx';
import AdminV2SharedRegistry from './AdminV2SharedRegistry.jsx';
import AdminV2SharedTracker from './AdminV2SharedTracker.jsx';
import { useAdminV2Permissions } from '../context/AdminV2PermissionContext.jsx';
import { canAccessAdminV2Module } from '../services/adminV2/permissions.js';
const AdminV2Moderation = lazy(() => import('./AdminDocsPage.jsx').then(module => ({ default: module.ModerationPanel })));
const AdminV2Documents = lazy(() => import('./AdminDocsPage.jsx'));
import AdminV2Connections from './AdminV2Connections.jsx';
import AdminV2Team from './AdminV2Team.jsx';
import AdminV2AIOperations from './AdminV2AIOperations.jsx';
import AdminV2SecureDocs from './AdminV2SecureDocs.jsx';
import AdminV2Waitlist, { WaitlistOverviewKpi } from './AdminV2Waitlist.jsx';
import { deriveTraction, loadTractionSources } from '../services/adminV2/traction.js';
import { useAuth } from '../context/AuthContext.jsx';
import { listStrategicRecords } from '../services/adminV2/knowledge.js';
import { loadFinancialData } from '../services/adminV2/finance.js';

const groups = [
  ['Workspace · Pilotage', [['overview', 'Vue d’ensemble', Home], ['roadmap', 'Roadmap', ClipboardList], ['experiments', 'Expérimentations', FlaskConical]]],
  ['Workspace · Business', [['investors', 'Investisseurs', Users], ['business', 'Business Plan', Wallet], ['funding', 'Financement', Database], ['marketing', 'Marketing', Target], ['acquisition', 'Acquisition', Activity], ['analytics', 'Analytics', BarChart3]]],
  ['Workspace · Stratégie', [['dossier', 'Master Dossier', BookOpen], ['strategy', 'Stratégie', BriefcaseBusiness], ['market', 'Étude de marché', Search], ['knowledge', 'Knowledge Hub', FileText], ['decisions', 'Décisions', ClipboardList], ['hypotheses', 'Hypothèses', FlaskConical], ['product', 'Produit', Layers3], ['pitch', 'Pitch Factory', MonitorPlay]]],
  ['Administration · Membres', [['users', 'Utilisateurs', Users], ['creators', 'Créateurs', Users], ['lives', 'Lives', Radio], ['moderation', 'Modération', ShieldCheck], ['team', 'Équipe & Permissions', ShieldAlert]]],
  ['Administration · Technique', [['infrastructure', 'Infrastructure', Server], ['streams', 'Internal Streams', Video], ['realtime', 'Realtime Test', Radio], ['health', 'System Health', HeartPulse], ['diagnostics', 'Diagnostics', Activity], ['documents', 'Documents', FolderOpen], ['audits', 'Audits', FileText], ['connections', 'Connections', Database]]],
  ['AI & Opérations', [['ai-ops', 'AI Operations', Cpu]]],
];

const existing = {
  analytics: ['/admin/analytics', 'Ouvrir Analytics actuel'], marketing: ['/admin/marketing', 'Ouvrir Marketing actuel'], business: ['/admin/business', 'Ouvrir le prévisionnel actuel'], investors: ['/admin/investor-crm', 'Ouvrir le plan Investor CRM'], documents: ['/admin/docs', 'Ouvrir la visionneuse Docs'], streams: ['/internal/streams', 'Ouvrir Internal Streams'], realtime: ['/admin/realtime-test', 'Ouvrir Realtime Test'],
};

function useLocalList(key) {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } });
  useEffect(() => localStorage.setItem(key, JSON.stringify(items)), [key, items]);
  return [items, setItems];
}

function Kpi({ icon: Icon, title, source }) { return <div className="av2-card av2-kpi"><div className="av2-kpi-label"><Icon size={18} /><span>{title}</span></div><strong>—</strong><small>Donnée indisponible · {source}</small><svg viewBox="0 0 120 34" aria-hidden="true"><path d="M1 31H119" /></svg></div>; }
function TractionKpi({ icon: Icon, title, metric, detail }) { return <div className="av2-card av2-kpi"><div className="av2-kpi-label"><Icon size={18} /><span>{title}</span></div><strong>{metric?.value == null ? '—' : metric.value.toLocaleString('fr-FR')}</strong><small>{metric?.value == null ? detail : `${detail} · ${metric.status === 'partial' ? 'lecture partielle' : 'source mesurée'}`}</small></div>; }

function FinancialHub({ compact = false }) {
  const { user } = useAuth();
  const [state, setState] = useState({ status: 'loading', indicators: {} });
  useEffect(() => { let live = true; loadFinancialData(user).then(result => { if (live) setState(result); }); return () => { live = false; }; }, [user?.uid]);
  const keys = ['revenue', 'netResult', 'closingCash', 'fundingNeed'];
  const years = compact ? ['2027'] : ['2027', '2028', '2029'];
  const selected = years.flatMap(year => keys.map(key => state.indicators[`finance.${key}.${year}`]).filter(Boolean));
  return <section className="av2-card av2-section"><h2>Indicateurs financiers · Google Sheets</h2><p>État : <strong>{state.status}</strong> · dernière synchronisation : {state.lastSync || 'non disponible'} · scénario : {state.scenario || 'non indiqué par le cache'}</p>{state.error && <p>{state.error}</p>}{selected.length ? <div className="av2-financial-list">{selected.map(item => <p key={item.id}><strong>{item.label} · {item.year} : {item.value}</strong><small> {item.provenance} · Prévision, pas résultat réalisé{item.unit ? ` · unité ${item.unit}` : ' · unité non indiquée'}{item.status === 'stale' ? ' · cache obsolète' : ''}</small></p>)}</div> : <p>Aucune valeur financière lisible dans le cache actuel.</p>}<Link className="av2-primary" to="/admin/business">Ouvrir le Business Plan existant <ChevronRight size={16} /></Link></section>;
}

function EditableList({ title, icon: Icon, items, onChange, kind }) {
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState('');
  const [date, setDate] = useState('');
  const save = () => { if (!draft.trim()) return; const entry = { id: editing ?? crypto.randomUUID(), text: draft.trim(), date: kind === 'deadline' ? date : undefined, done: false }; onChange(editing ? items.map(i => i.id === editing ? { ...i, ...entry } : i) : [...items, entry]); setEditing(null); setDraft(''); setDate(''); };
  return <section className="av2-card av2-list"><div className="av2-card-head"><h2><Icon size={19} />{title}</h2><button onClick={() => { setEditing(''); setDraft(''); setDate(''); }} aria-label={`Ajouter à ${title}`}><Plus size={17} /></button></div>{items.length ? items.map(item => <div className="av2-list-row" key={item.id}><button className="av2-check" onClick={() => onChange(items.map(i => i.id === item.id ? { ...i, done: !i.done } : i))} aria-label={item.done ? 'Marquer à faire' : 'Terminer'}>{item.done ? '✓' : ''}</button><span className={item.done ? 'done' : ''}>{item.text}</span>{item.date && <time>{item.date}</time>}<button onClick={() => { setEditing(item.id); setDraft(item.text); setDate(item.date || ''); }} aria-label="Modifier">Modifier</button><button onClick={() => onChange(items.filter(i => i.id !== item.id))} aria-label="Supprimer"><X size={14} /></button></div>) : <p className="av2-empty">Aucun élément enregistré sur cet appareil.</p>}<div className="av2-form"><input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()} placeholder={kind === 'deadline' ? 'Ajouter une échéance' : 'Ajouter une action'} aria-label={kind === 'deadline' ? 'Échéance' : 'Action'} />{kind === 'deadline' && <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Date de l’échéance" />}<button onClick={save} disabled={!draft.trim()}>Enregistrer</button></div><small>Stockage local du navigateur · non partagé</small></section>;
}

function Overview() {
  const { user } = useAuth();
  const [period, setPeriod] = useState(30);
  const [deadlines, setDeadlines] = useLocalList('vuvio-admin-v2-deadlines');
  const [actions, setActions] = useLocalList('vuvio-admin-v2-actions');
  const [traction, setTraction] = useState({ state: 'loading', metrics: null, sources: null });
  useEffect(() => {
    let live = true;
    const load = async () => {
      setTraction(s => ({ ...s, state: 'loading' }));
      const sources = await loadTractionSources({ ids: ['visitorActivity', 'analyticsEvents', 'users'] });
      if (live) setTraction({ state: 'ready', sources, metrics: deriveTraction(sources, { periodDays: period }) });
    };
    load(); return () => { live = false; };
  }, [period, user?.uid]);
  const analyticsKpis = <div className="av2-grid av2-kpis av2-kpis-analytics"><TractionKpi icon={Users} title="Unique Visitors" metric={traction.metrics?.uniqueVisitors} detail={traction.sources?.visitorActivity?.error?.permission || traction.sources?.analyticsEvents?.error?.permission ? 'Accès Firestore Admin requis' : `Production · ${period} jours`} /><div className="av2-card av2-kpi"><div className="av2-kpi-label"><Activity size={18} /><span>Visitor-to-Signup Conversion</span></div><strong>Non calculable</strong><small>Pas de lien fiable entre profils visiteurs et comptes créés.</small></div></div>;
  return <><div className="av2-heading"><div><h1>Vue d’ensemble</h1><p>Pilotage, activité et priorités Vuvio</p></div><div className="av2-period" aria-label="Période">{[7, 30, 90].map(n => <button key={n} className={period === n ? 'active' : ''} onClick={() => setPeriod(n)}>{n} jours</button>)}</div></div>{analyticsKpis}<div className="av2-grid av2-kpis"><TractionKpi icon={Users} title="Comptes inscrits" metric={traction.metrics?.accounts} detail="Firestore users · tous environnements · comptes de test inclus" /><Kpi icon={Video} title="Créateurs" source="activité à définir" /><Kpi icon={Radio} title="Lives" source="requête dédiée à valider" /><Kpi icon={Activity} title="Engagement" source="cohorte à définir" /><WaitlistOverviewKpi period={period} /></div><FinancialHub compact /><AdminV2WorkspaceOverview /><div className="av2-grid av2-overview-middle"><section className="av2-card av2-activity"><div className="av2-card-head"><h2>Activité ({period} jours)</h2><span className="av2-state">Indisponible</span></div><div className="av2-chart-empty"><BarChart3 size={32} /><p>Aucune série comparable disponible pour cette période.</p><small>Les comptes de test et les données de démonstration doivent être exclus.</small></div></section><EditableList title="Prochaines échéances (local)" icon={CalendarDays} items={deadlines} onChange={setDeadlines} kind="deadline" /><EditableList title="Actions prioritaires (local)" icon={ClipboardList} items={actions} onChange={setActions} kind="action" /><section className="av2-card av2-work"><div className="av2-card-head"><h2><Layers3 size={19} />État des chantiers</h2></div>{[['Audit Admin','Audit documenté · A01–A14'],['Pitch Factory','Documents phases 1 et 2'],['Business Plan','Google Sheets existant'],['Étude de marché','Branche séparée à revoir'],['Acquisition','Métriques à définir'],['Développement produit','Roadmap à connecter']].map(([name,status]) => <div className="av2-work-row" key={name}><span>{name}</span><small>{status}</small></div>)}</section><section className="av2-card av2-recent"><div className="av2-card-head"><h2><Activity size={19} />Activité récente</h2></div><p className="av2-empty">Aucun flux d’événements vérifié n’est connecté.</p></section></div></>;
}

function Section({ id }) {
  const entry = groups.flatMap(group => group[1]).find(item => item[0] === id);
  const title = entry?.[1] || 'Section';
  const old = existing[id];
  const records = listStrategicRecords(id);
  return <><div className="av2-heading"><div><h1>{title}</h1><p>{records.length ? 'Références aux documents stratégiques existants' : 'Intégration progressive dans Admin V2'}</p></div><span className="av2-state">{records.length ? 'Registre de sources' : 'En préparation'}</span></div>{(id === "business" || id === "funding") && <FinancialHub />}{records.length > 0 && <div className="av2-grid">{records.map(record => <article className="av2-card av2-section" key={record.id}><h2>{record.label}</h2><p><strong>{record.validationStatus}</strong> · {record.id}</p><p>{record.note || 'Contenu déclaré dans le document source ; validation métier à confirmer.'}</p><small>{record.provenance ? `${record.provenance.path}${record.provenance.heading ? ` · ${record.provenance.heading}` : ''}` : 'Source canonique manquante'} · date source : {record.sourceDate || 'non indiquée'}</small>{record.content && <p>{record.content.split('\n').map(line => line.trim()).find(line => line && !line.startsWith('#') && !line.startsWith('Status:') && !line.startsWith('Créé le'))?.slice(0, 240) || 'Consulter le document source.'}</p>}{record.provenance?.path && <Link to={`/admin-v2/documents?doc=${encodeURIComponent(record.provenance.path)}`}>Lire le document source</Link>}</article>)}</div>}<div className="av2-card av2-section"><h2>État actuel</h2><p>{records.length ? 'Ces références suivent les Markdown du dépôt ; elles ne valident pas automatiquement leurs affirmations. Les autres fonctionnalités de cette section sont encore à connecter.' : 'Cette section de l’interface V2 n’est pas encore connectée. Les fonctionnalités et données existantes restent disponibles dans l’Admin actuel.'}</p>{old ? <Link className="av2-primary" to={old[0]}>{old[1]} <ChevronRight size={16} /></Link> : !records.length && <p className="av2-empty">Aucune page opérationnelle correspondante dans cette branche.</p>}</div></>;
}

function UserChip() {
  const { user, logout } = useAuth();
  const permissions = useAdminV2Permissions();
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);
  const role = permissions.sensitiveAdmin ? 'owner' : (permissions.role || 'viewer');
  const initials = (user?.displayName?.split(' ').slice(0,2).map(n => n[0]).join('') || user?.email?.[0] || 'U').toUpperCase();
  const refresh = async () => { setRefreshing(true); try { await user.reload(); await user.getIdToken(true); } finally { setRefreshing(false); } };
  const copySyncToken = async () => {
    try { const t = await user.getIdToken(true); await navigator.clipboard.writeText(t); setTokenCopied(true); setTimeout(() => setTokenCopied(false), 3000); }
    catch { alert('Impossible de copier le token.'); }
  };
  return (
    <div className="av2-user-chip">
      <button onClick={() => setOpen(o => !o)} className="av2-user-btn" aria-label="Menu utilisateur">
        <span className="av2-user-initials">{initials}</span>
        <span className="av2-user-role-label">{role}</span>
      </button>
      {open && <>
        <button className="av2-user-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
        <div className="av2-user-menu" role="menu">
          <div className="av2-user-info">
            <strong>{user?.displayName || user?.email?.split('@')[0]}</strong>
            <small>{user?.email}</small>
          </div>
          <button onClick={refresh} disabled={refreshing}>{refreshing ? 'Actualisation…' : 'Actualiser le token'}</button>
          {permissions.sensitiveAdmin && <button onClick={copySyncToken}>{tokenCopied ? 'Token copié !' : 'Copier token sync'}</button>}
          <Link to="/admin-v2/diagnostics" onClick={() => setOpen(false)}>Diagnostics</Link>
          <button onClick={logout} className="av2-sign-out">Déconnexion</button>
        </div>
      </>}
    </div>
  );
}

export default function AdminV2Page() {
  const permissions = useAdminV2Permissions();
  const location = useLocation(); const navigate = useNavigate();
  const id = location.pathname.replace(/^\/admin-v2\/?/, '').split('/')[0] || 'overview';
  const visibleGroups = useMemo(() => groups.map(([name, items]) => [name, items.filter(([key]) => canAccessAdminV2Module(permissions, key))]).filter(([, items]) => items.length), [permissions]);
  const [collapsed, setCollapsed] = useState({}); const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCompact, setSidebarCompact] = useState(false);
  const activeGroup = useMemo(() => visibleGroups.find(g => g[1].some(item => item[0] === id))?.[0] || 'Workspace · Pilotage', [id, visibleGroups]);
  const toggleSidebarSize = () => { const compact = !sidebarCompact; setSidebarCompact(compact); setCollapsed(compact ? Object.fromEntries(groups.map(([name]) => [name, name !== activeGroup])) : {}); };
  return <div className={`av2 ${sidebarCompact ? 'compact' : ''}`}><aside className={`av2-sidebar ${mobileOpen ? 'open' : ''}`}><div className="av2-brand"><img src="/assets/logo/vuvio-logo.png" alt="" /><span><strong>VUVIO</strong><small>ADMIN V2</small></span><button className="av2-sidebar-toggle" onClick={toggleSidebarSize} aria-label={sidebarCompact ? 'Développer la navigation' : 'Réduire la navigation'} title={sidebarCompact ? 'Développer la navigation' : 'Réduire la navigation'}>{sidebarCompact ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button><button className="av2-close-mobile" onClick={() => setMobileOpen(false)} aria-label="Fermer le menu"><X size={20} /></button></div><nav aria-label="Navigation Admin V2">{visibleGroups.map(([name, items]) => <div className="av2-nav-group" key={name}><button className="av2-group-toggle" data-short={name.slice(0, 1)} title={sidebarCompact ? name : undefined} onClick={() => setCollapsed(s => ({ ...s, [name]: !s[name] }))} aria-label={name} aria-expanded={!collapsed[name]}><span>{name}</span><ChevronDown size={14} className={collapsed[name] ? 'rotated' : ''} /></button>{!collapsed[name] && items.map(([key, label, Icon]) => <button key={key} className={`av2-nav-item ${key === id ? 'active' : ''}`} onClick={() => { navigate(`/admin-v2/${key}`); setMobileOpen(false); }} aria-label={label} title={sidebarCompact ? label : undefined}><Icon size={17} strokeWidth={1.8} /><span>{label}</span></button>)}</div>)}</nav><div className="av2-sidebar-foot">{permissions.sensitiveAdmin && <Link to="/admin/docs" title={sidebarCompact ? 'Admin actuel' : undefined}><span>Admin actuel</span><ChevronRight size={14} /></Link>}</div></aside><div className="av2-main"><header className="av2-top"><button className="av2-menu" onClick={() => setMobileOpen(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button><div className="av2-breadcrumb"><Link to="/admin-v2/overview"><ChevronLeft size={17} /></Link><span>/</span><span>{activeGroup}</span></div><div className="av2-top-actions"><span className="av2-experimental">EXPÉRIMENTAL</span><Bell size={18} /><UserChip /></div></header><main className="av2-content">{!canAccessAdminV2Module(permissions, id) ? <section className="av2-card av2-section" role="alert"><h1>Accès non autorisé</h1><p>Ce module exige une permission distincte.</p></section> : id === 'overview' ? (permissions.sensitiveAdmin ? <Overview /> : <><div className="av2-heading"><h1>Vuvio Workspace</h1></div><AdminV2WorkspaceOverview /></>) : id === 'dossier' ? <AdminV2MasterDossier /> : id === 'pitch' ? <AdminV2Pitch /> : id === 'analytics' ? <AdminV2Analytics /> : id === 'users' ? <AdminV2Users /> : id === 'creators' ? <AdminV2Creators /> : id === 'lives' ? <AdminV2Lives /> : id === 'moderation' ? <Suspense fallback={<p>Chargement de la modération…</p>}><AdminV2Moderation /></Suspense> : id === 'product' ? <AdminV2Product /> : id === 'audits' ? <AdminV2SecureDocs filterCategory={permissions.sensitiveAdmin ? undefined : 'technical'} />
              : id === 'documents' ? <Suspense fallback={<p>Chargement des documents…</p>}><AdminV2Documents embedded embeddedTitle="Documents" /></Suspense> : id === 'business' ? <AdminV2Finance /> : id === 'funding' ? <AdminV2Finance funding /> : id === 'investors' ? <AdminV2Investors /> : id === 'roadmap' ? (permissions.sensitiveAdmin ? <AdminV2Roadmap /> : <AdminV2SharedTracker mode="roadmap" />) : id === 'experiments' ? (permissions.sensitiveAdmin ? <AdminV2Roadmap mode="experiments" /> : <AdminV2SharedTracker mode="experiments" />) : id === 'infrastructure' || id === 'health' || id === 'diagnostics' ? <AdminV2Infrastructure mode={id} /> : ['knowledge', 'strategy', 'market', 'decisions', 'hypotheses'].includes(id) ? (permissions.sensitiveAdmin ? <AdminV2KnowledgeHub key={id} mode={id} /> : <AdminV2SharedRegistry key={id} mode={id} />) : id === 'connections' ? <AdminV2Connections /> : id === 'team' ? <AdminV2Team /> : id === 'marketing' ? <AdminV2Waitlist /> : id === 'acquisition' ? <AdminV2Analytics key="acquisition" initialTab="Acquisition" /> : id === 'ai-ops' ? <AdminV2AIOperations /> : <Section id={id} />}</main></div>{mobileOpen && <button className="av2-backdrop" onClick={() => setMobileOpen(false)} aria-label="Fermer la navigation" />}</div>;
}
