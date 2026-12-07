import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '../firebase.js';
import { getLiveStreams, getStreamApiBase } from '../services/streamApi.ts';
import { fetchWaitlistMetrics } from '../services/adminV2/traction.js';

const services = [
  { id: 'auth', name: 'Firebase Authentication', purpose: 'Connexion et identité Admin', dependency: 'Firebase Auth', route: '/admin-v2/users', configuration: 'SDK client présent' },
  { id: 'firestore', name: 'Firestore', purpose: 'Profils, lives et analytics', dependency: 'Firebase Auth', route: '/admin-v2/diagnostics', configuration: 'SDK client présent' },
  { id: 'functions', name: 'Firebase Functions', purpose: 'API backend et tâches', dependency: 'Firebase Hosting / API', route: '/admin-v2/diagnostics', configuration: 'Routes backend présentes' },
  { id: 'hosting', name: 'Firebase Hosting', purpose: 'Distribution de l’application', dependency: 'Firebase', route: '/admin-v2/connections', configuration: 'Déploiement déclaré dans le dépôt' },
  { id: 'storage', name: 'Firebase Storage', purpose: 'Médias et fichiers', dependency: 'Firebase', route: '/admin-v2/connections', configuration: 'SDK et bucket déclarés' },
  { id: 'cloudflare', name: 'Cloudflare Stream', purpose: 'Ingest et diffusion vidéo', dependency: 'Firebase Functions', route: '/admin-v2/streams', configuration: 'Intégration backend présente' },
  { id: 'whip', name: 'WebRTC / WHIP', purpose: 'Publication des directs', dependency: 'Cloudflare Stream / navigateur', route: '/admin-v2/realtime', configuration: 'Chemin de publication présent' },
  { id: 'replays', name: 'Streaming et replays', purpose: 'Lives, enregistrements et lecture différée', dependency: 'Cloudflare Stream / Firestore', route: '/admin-v2/lives', configuration: 'Chemin applicatif présent' },
  { id: 'waitlist', name: 'Waitlist', purpose: 'Inscriptions de prélancement', dependency: 'Firebase Functions / Firestore', route: '/admin-v2/marketing', configuration: 'API Admin présente' },
  { id: 'sheets', name: 'Google Sheets', purpose: 'Source du prévisionnel financier', dependency: 'Synchronisation financière', route: '/admin-v2/business', configuration: 'Connecteur financier présent' },
  { id: 'openai', name: 'OpenAI', purpose: 'Analyse vidéo différée', dependency: 'Firebase Functions / secret serveur', route: '/admin-v2/diagnostics', configuration: 'Handler présent ; secret non vérifiable ici' },
  { id: 'moderation', name: 'Modération', purpose: 'Confiance et revue des profils', dependency: 'Firestore / Admin', route: '/admin-v2/moderation', configuration: 'Panneau Admin présent' },
  { id: 'affiliate', name: 'Équipement et affiliation', purpose: 'Catalogue et liens marchands', dependency: 'Providers Amazon, Awin, Icecat ou eBay selon configuration', route: '/admin-v2/product', configuration: 'Handlers présents ; providers non vérifiés' },
  { id: 'notifications', name: 'Notifications', purpose: 'Alertes créateurs, followers et messages', dependency: 'Firebase Functions / messagerie', route: '/admin-v2/diagnostics', configuration: 'Handlers présents' },
  { id: 'email', name: 'Email Waitlist', purpose: 'Confirmation des inscriptions', dependency: 'Resend / Firebase Functions', route: '/admin-v2/marketing', configuration: 'Handler présent ; secret non vérifiable ici' },
];
const checks = {
  firestore: async () => {
    const result = await getCountFromServer(collection(db, 'activeLives'));
    return String(result.data().count) + ' document(s) activeLives accessibles';
  },
  functions: async () => {
    const result = await getLiveStreams({ limit: 1 });
    return String(result.streams?.length ?? 0) + ' live(s) retourné(s) sur cette page';
  },
  waitlist: async () => {
    const result = await fetchWaitlistMetrics('all');
    return String(result.total ?? '—') + ' inscription(s) selon l’API Admin';
  },
};
const checkedEnvironment = import.meta.env.DEV ? 'Développement local' : 'Environnement courant';

export default function AdminV2Infrastructure({ mode = 'infrastructure' }) {
  const [results, setResults] = useState({});
  const [running, setRunning] = useState({});
  const [updatedAt, setUpdatedAt] = useState(null);
  const check = async id => {
    if (!checks[id]) return;
    setRunning(state => ({ ...state, [id]: true }));
    const start = performance.now();
    let result;
    try {
      const detail = await checks[id]();
      result = { status: 'Operational', detail, at: new Date().toISOString(), ms: Math.round(performance.now() - start) };
    } catch (error) {
      result = { status: 'Unavailable', detail: error.message || 'Erreur non détaillée', at: new Date().toISOString(), ms: Math.round(performance.now() - start) };
    }
    setResults(state => ({ ...state, [id]: result }));
    setUpdatedAt(new Date());
    setRunning(state => ({ ...state, [id]: false }));
  };
  useEffect(() => { check('firestore'); }, []);
  const checkAll = () => Promise.all(Object.keys(checks).map(check));
  const title = mode === 'diagnostics' ? 'Diagnostics' : mode === 'health' ? 'System Health' : 'Infrastructure';
  return <div className="av2-infrastructure">
    <div className="av2-heading"><div><h1>{title}</h1><p>État observé de chaque service · contrôles en lecture seule</p></div><button onClick={checkAll} disabled={Object.values(running).some(Boolean)}>Vérifier tous les services testables</button></div>
    <p className="av2-analytics-empty">Dernière actualisation : {updatedAt?.toLocaleString('fr-FR') || 'aucune vérification complète'}. Les intégrations sans contrôle sûr restent « Not checked ». Les secrets serveur ne sont jamais lus par cette page.</p>
    <div className="av2-infrastructure-summary">{['Operational', 'Degraded', 'Unavailable', 'Not checked', 'Not configured'].map(status => <div className="av2-card" key={status}><strong>{services.filter(item => (results[item.id]?.status || 'Not checked') === status).length}</strong><span>{status}</span></div>)}</div>
    <div className="av2-infrastructure-grid">{services.map(item => {
      const result = results[item.id];
      return <article className="av2-card av2-section" key={item.id}><div className="av2-heading"><h2>{item.name}</h2><strong className={'av2-health-status av2-health-status-' + (result?.status || 'Not checked').toLowerCase().replace(' ', '-')}>{result?.status || 'Not checked'}</strong></div><p>{item.purpose}</p><small>Configuration : {item.configuration}</small><small>Dépendances : {item.dependency}</small><small>Environnement : {checkedEnvironment}</small><small>Dernière vérification : {result?.at ? new Date(result.at).toLocaleString('fr-FR') : 'jamais'}{result?.ms != null ? ' · ' + result.ms + ' ms' : ''}</small>{result && <p role={result.status === 'Unavailable' ? 'alert' : undefined}>{result.detail}</p>}<div className="av2-infrastructure-actions">{checks[item.id] && <button onClick={() => check(item.id)} disabled={running[item.id]}>{running[item.id] ? 'Vérification…' : 'Vérifier'}</button>}<Link to={item.route}>Ouvrir les diagnostics</Link></div></article>;
    })}</div>
    <section className="av2-card av2-section"><h2>Outils techniques</h2><p>API streaming configurée : <code>{getStreamApiBase()}</code>. Un contrôle API réussi ne prouve pas l’état de Cloudflare ou des replays.</p><p><Link to="/admin-v2/streams">Internal Streams</Link> · <Link to="/admin-v2/realtime">Realtime Test</Link> · <Link to="/admin-v2/health">System Health</Link> · <Link to="/admin-v2/diagnostics">Diagnostics</Link> · <Link to="/admin-v2/connections">Connections</Link></p></section>
  </div>;
}
