import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { deriveTraction, loadTractionSources } from '../services/adminV2/traction.js';
import { loadFinancialData } from '../services/adminV2/finance.js';
import { listStrategicRecords } from '../services/adminV2/knowledge.js';
import { buildConnectionRows } from '../services/adminV2/connections.js';
import { prepareAdminMigration, previewAdminBackup, restoreAdminBackup } from '../services/adminV2/sharedMigration.js';
import { sharedWorkspaceEnabled } from '../services/adminV2/sharedWorkspace.js';
import factorySource from '../data/adminV2PitchFactory.json';
import incoSource from '../data/adminV2Pitch.json';

function localDecks() {
  return Object.fromEntries(['master', 'inco', 'ft10', 'ft20'].map(id => {
    let slides = id === 'inco' ? incoSource.inco : factorySource[id];
    try { const saved = JSON.parse(localStorage.getItem(`vuvio-admin-v2-${id}-working-copy`)); if (Array.isArray(saved) && saved.length) slides = saved; } catch { /* Keep the source deck. */ }
    return [id, slides.map((slide, index) => ({ ...slide, id: slide.id || `${id}-${slide.number || index + 1}` }))];
  }));
}

const operationalDependencies = [
  { source: 'users', consumer: 'Utilisateurs', href: '/admin-v2/users', use: 'Fiches, recherche et niveau de confiance' },
  { source: 'users + creatorStats', consumer: 'Créateurs', href: '/admin-v2/creators', use: 'Rapprochement par creatorId / uid' },
  { source: 'activeLives', consumer: 'Lives', href: '/admin-v2/lives', use: 'Historique encore présent et liens vers le créateur' },
  { source: 'users', consumer: 'Modération', href: '/admin-v2/moderation', use: 'Profils et signaux de confiance existants' },
  { source: 'websiteStats', consumer: 'Analytics · agrégats historiques', href: '/admin-v2/analytics', use: 'Séries journalières, sessions et pages vues disponibles selon les champs source' },
  { source: 'visitorActivity + analyticsEvents', consumer: 'Analytics · audience', href: '/admin-v2/analytics', use: 'Profils pseudonymisés, géographie et cohortes quand les champs existent' },
  { source: 'analyticsEvents', consumer: 'Analytics · acquisition et sessions', href: '/admin-v2/acquisition', use: 'Sources, campagnes UTM, sessions et événements observés' },
  { source: 'Waitlist + analyticsEvents + visitorActivity', consumer: 'Marketing & Acquisition', href: '/admin-v2/acquisition', use: 'Inscriptions, campagnes et canaux mesurés' },
  { source: 'Google Sheets / cache Firestore', consumer: 'Business Plan & Financement', href: '/admin-v2/business', use: 'Prévisions, synchronisation, trésorerie et coûts unitaires' },
  { source: 'Stockage local du navigateur + backend préparé non activé', consumer: 'Investisseurs', href: '/admin-v2/investors', use: 'Contacts, notes et historique locaux ; publication explicite préparée' },
  { source: 'Markdown du dépôt + stockage local du navigateur + backend préparé non activé', consumer: 'Roadmap & Expérimentations', href: '/admin-v2/roadmap', use: 'Sources Git canoniques, suivi local et publication explicite préparée' },
  { source: 'Markdown du dépôt', consumer: 'Documents', href: '/admin-v2/documents', use: 'Recherche, catégories, consultation et provenance' },
  { source: 'activeLives + API streaming', consumer: 'Infrastructure & Diagnostics', href: '/admin-v2/infrastructure', use: 'Contrôles en lecture seule lancés sur demande' },
];
const moduleLinks = [
  { from: 'Utilisateurs', to: 'Analytics et Acquisition', href: '/admin-v2/analytics', kind: 'Lien de navigation', detail: 'Les comptes et les visiteurs anonymes sont des populations distinctes ; seuls les événements avec userId sont rapprochables.' },
  { from: 'Produit', to: 'Roadmap', href: '/admin-v2/roadmap', kind: 'Lien de navigation', detail: 'Fiches produit vers lots documentés ; aucun statut de déploiement partagé.' },
  { from: 'Roadmap', to: 'Expérimentations', href: '/admin-v2/experiments', kind: 'Lien de navigation', detail: 'Navigation entre suivis locaux ; pas de jointure automatique.' },
  { from: 'Stratégie', to: 'Hypothèses et Décisions', href: '/admin-v2/hypotheses', kind: 'Source documentaire', detail: 'Documents stratégiques du dépôt, copies éditables locales dans Knowledge Hub.' },
  { from: 'Infrastructure', to: 'Diagnostics et incidents', href: '/admin-v2/diagnostics', kind: 'Lien de navigation', detail: 'Contrôles en lecture seule ; aucun registre d’incidents partagé raccordé.' },
  { from: 'Knowledge Hub', to: 'Modules consommateurs', href: '/admin-v2/knowledge', kind: 'Donnée locale', detail: 'Versions de travail locales ; publication explicite préparée, backend non activé.' },
  { from: 'CRM et Knowledge Hub', to: 'Persistance Firestore', href: '/admin-v2/connections', kind: 'Connexion future non activée', detail: 'Handlers et rôles testés en émulateur ; aucune route ni écriture partagée active.' },
];
const dependencyKind = item => item.source.includes('Stockage local') || item.source.includes('stockage local') ? 'Donnée locale' : item.source.includes('Markdown') ? 'Source documentaire' : 'Connexion réelle de données · Donnée partagée';

export default function AdminV2Connections() {
  const { user } = useAuth();
  const [state, setState] = useState({ status: 'not-requested', sources: {}, metrics: {}, finance: { status: 'not-requested', indicators: {} } });
  const [loadRequested, setLoadRequested] = useState(false);
  const [decks, setDecks] = useState(localDecks);
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState('all');
  const [status, setStatus] = useState('all');
  const [consumer, setConsumer] = useState('all');
  const [migration, setMigration] = useState(() => prepareAdminMigration(localStorage));
  const [backupPreview, setBackupPreview] = useState(null);
  const [backupInput, setBackupInput] = useState(null);
  const [backupError, setBackupError] = useState('');
  const [restoreStatus, setRestoreStatus] = useState('');
  const inspectBackup = async event => {
    setBackupError(''); setRestoreStatus(''); setBackupPreview(null); setBackupInput(null);
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5_000_000) { setBackupError('Sauvegarde trop volumineuse (limite 5 Mo).'); return; }
    try { const input = await file.text(); setBackupInput(input); setBackupPreview(previewAdminBackup(input, localStorage)); }
    catch { setBackupError('Lecture de la sauvegarde impossible.'); }
  };
  const restoreBackup = () => {
    if (!backupPreview?.valid || !backupInput) return;
    const result = restoreAdminBackup(backupInput, localStorage);
    if (result.status === 'error') { setBackupError(result.message); return; }
    setRestoreStatus(`${result.log?.created || 0} entrée(s) restaurée(s) localement ; ${result.log?.conflicts || 0} conflit(s) conservé(s).`);
    setBackupPreview(previewAdminBackup(backupInput, localStorage));
    setMigration(prepareAdminMigration(localStorage));
  };
  const downloadLocalBackup = () => {
    const snapshot = prepareAdminMigration(localStorage);
    setMigration(snapshot);
    const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `vuvio-admin-v2-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  useEffect(() => {
    if (!loadRequested) return;
    let live = true;
    Promise.all([
      loadTractionSources({ ids: ['visitorActivity', 'websiteStats', 'analyticsEvents', 'users', 'waitlist'], waitlistPeriod: 'all' }),
      loadFinancialData(user),
    ]).then(([sources, finance]) => { if (live) setState({ status: 'ready', sources, metrics: deriveTraction(sources, { periodDays: null }), finance }); });
    return () => { live = false; };
  }, [user?.uid, loadRequested]);
  const rows = buildConnectionRows({ decks, metrics: state.metrics, finance: state.finance.indicators, strategic: listStrategicRecords(), sourceStates: state.sources, financialStatus: state.finance.status });
  const consumers = [...new Set(rows.flatMap(row => [...row.modules, ...row.slides.map(slide => slide.label.split(' · ')[0])]))].sort();
  const visible = rows.filter(row => (domain === 'all' || row.domain === domain) && (status === 'all' || row.status === status) && (consumer === 'all' || row.modules.includes(consumer) || row.slides.some(slide => slide.label.startsWith(`${consumer} ·`))) && (!search || `${row.label} ${row.id} ${row.source} ${row.modules.join(' ')} ${row.slides.map(slide => slide.label).join(' ')}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())));
  const sourceCards = [
    ...Object.values(state.sources).map(source => ({ id: source.id, status: source.status === 'error' ? source.error?.permission ? 'Permission refusée' : 'Source indisponible' : source.status === 'ready' ? 'Connecté' : 'Vérification en cours', date: source.asOf, detail: source.error?.message || source.provenance })),
    { id: 'Documents Markdown', status: 'Connecté', date: null, detail: 'Registre stratégique · fichiers du dépôt' },
    { id: 'Google Sheets / cache Firestore', status: state.finance.status === 'not-requested' ? 'Non vérifié' : state.finance.status, date: state.finance.lastSync, detail: state.finance.error || 'API Admin financière · adminFinancialData/forecast' },
  ];
  return <>
    <div className="av2-heading"><div><h1>Connections</h1><p>Sources, domaines, indicateurs et consommateurs réels</p></div><div><button onClick={() => setLoadRequested(true)} disabled={loadRequested}>{loadRequested ? 'Lecture demandée' : 'Charger les sources connectées'}</button> <button onClick={() => setDecks(localDecks())}>Relire les brouillons locaux</button></div></div>
    <section className="av2-card av2-section"><h2>Sources</h2><div className="av2-grid av2-connections-sources">{sourceCards.map(source => <article className="av2-card av2-section" key={source.id}><h3>{source.id}</h3><p><strong>{source.status}</strong></p><small>{source.detail || 'Aucune précision'} · dernière lecture : {source.date || 'non indiquée'}</small></article>)}</div></section>
    <section className="av2-card av2-section"><h2>Carte des dépendances</h2><p>Une lecture de source, un document et un lien de navigation n’ont pas le même niveau de connexion. Les sept sources existantes restent inchangées.</p><div className="av2-connections-list">{operationalDependencies.map(item => <article className="av2-connected-row" key={item.consumer}><h3><Link to={item.href}>{item.consumer}</Link></h3><p>{item.use}</p><small>{dependencyKind(item)} · Source : {item.source}</small></article>)}{moduleLinks.map(item => <article className="av2-connected-row" key={item.from + item.to}><h3>{item.from} → <Link to={item.href}>{item.to}</Link></h3><p>{item.detail}</p><small>{item.kind}</small></article>)}</div></section>
    <section className="av2-card av2-section"><h2>Édition locale et persistance partagée</h2><p>Investisseurs : {migration.counts.investor} · Roadmap : {migration.counts.roadmap} · Expérimentations : {migration.counts.experiment} · Knowledge Hub : {migration.counts.knowledge}. Les Markdown du dépôt sont partagés par Git ; ces copies éditables sont locales à ce navigateur.</p><p>Persistance Firestore du Knowledge Hub et du CRM : <strong>{sharedWorkspaceEnabled ? 'drapeau client activé ; disponibilité du backend à vérifier' : 'non activée'}</strong>. Permissions prévues : Owner, Cofondateur, Collaborateur par module, Lecture seule ; claims absents par défaut. Aucune migration automatique.</p>{migration.issues.length > 0 && <p role="alert">{migration.issues.join(' · ')}</p>}<button onClick={() => setMigration(prepareAdminMigration(localStorage))}>Relire les données locales</button> <button onClick={downloadLocalBackup}>Télécharger une sauvegarde locale sensible</button><h3>Importer ou restaurer une sauvegarde locale</h3><p>La restauration ajoute seulement les entrées absentes. Les doublons et conflits restent inchangés ; aucune donnée n’est envoyée au serveur.</p><input type="file" accept="application/json,.json" aria-label="Choisir une sauvegarde Admin V2" onChange={inspectBackup} />{backupError && <p role="alert">{backupError}</p>}{backupPreview && <div><p>Validation : <strong>{backupPreview.valid ? 'format valide' : 'format rejeté'}</strong> · à créer : {backupPreview.create.length} · doublons : {backupPreview.duplicates.length} · conflits : {backupPreview.conflicts.length}</p>{backupPreview.issues.length > 0 && <p role="alert">{backupPreview.issues.join(' · ')}</p>}<button type="button" disabled={!backupPreview.valid || !backupPreview.create.length} onClick={restoreBackup}>Restaurer les entrées absentes sur cet appareil</button></div>}{restoreStatus && <p role="status">{restoreStatus}</p>}</section>
    <section className="av2-card av2-section"><h2>Domaines et indicateurs métier</h2><p>Les cellules du classeur sont regroupées par indicateur et année. Leur adresse exacte figure dans les détails. Une slide n’apparaît que si elle référence l’indicateur.</p>
      <div className="av2-connections-filters"><input aria-label="Rechercher une connexion" placeholder="Rechercher un indicateur, une source ou une slide" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filtrer par domaine" value={domain} onChange={event => setDomain(event.target.value)}><option value="all">Tous les domaines</option>{['Analytics', 'Finance', 'Stratégie', 'Présentations'].map(item => <option key={item}>{item}</option>)}</select><select aria-label="Filtrer par statut" value={status} onChange={event => setStatus(event.target.value)}><option value="all">Tous les statuts</option>{[...new Set(rows.map(row => row.status))].map(item => <option key={item}>{item}</option>)}</select><select aria-label="Filtrer par consommateur" value={consumer} onChange={event => setConsumer(event.target.value)}><option value="all">Tous les consommateurs</option>{consumers.map(item => <option key={item}>{item}</option>)}</select></div>
      {['Analytics', 'Finance', 'Stratégie', 'Présentations'].map(group => { const items = visible.filter(row => row.domain === group); return items.length ? <div key={group} className="av2-connections-domain"><h3>{group} · {items.length}</h3><div className="av2-connections-list">{items.map(row => <article className="av2-connected-row" key={row.id}><h4>{row.label}{row.id.match(/\.20\d\d$/) ? ` · ${row.id.slice(-4)}` : ''}</h4><p>État : <strong>{row.status}</strong> · validation : {row.validationStatus}{row.value != null ? ` · valeur : ${row.value}` : ''}</p><p>Modules consommateurs : {row.modules.length ? row.modules.join(' · ') : 'aucun usage déclaré'}</p><p>Présentations et slides : {row.slides.length ? row.slides.map((slide, index) => <span key={`${slide.slideId}-${index}`}><Link to={slide.href}>{slide.label}</Link>{index < row.slides.length - 1 ? ' · ' : ''}</span>) : 'aucune référence déclarée'}</p><details><summary>Source et provenance</summary><small>{row.id} · {row.source} · date : {row.date || 'non indiquée'}</small>{row.error && <p>{row.error}</p>}</details></article>)}</div></div> : null; })}
      {!visible.length && <p>Aucun indicateur ne correspond aux filtres.</p>}
    </section>
  </>;
}
