import { useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '../firebase.js';
import { getLiveStreams, getStreamApiBase } from '../services/streamApi.ts';

const checks = [
  { id: 'firestore', label: 'Firestore · activeLives', run: async () => { const result = await getCountFromServer(collection(db, 'activeLives')); return `${result.data().count} document(s) accessibles`; } },
  { id: 'streamApi', label: 'API streaming · GET /streams/live', run: async () => { const result = await getLiveStreams({ limit: 1 }); return `${result.streams?.length ?? 0} live(s) retourné(s) sur cette page`; } },
];

export default function AdminV2Infrastructure({ mode = 'infrastructure' }) {
  const [results, setResults] = useState({});
  const [running, setRunning] = useState(false);
  const check = async () => {
    setRunning(true);
    const entries = await Promise.all(checks.map(async item => {
      try { return [item.id, { status: 'Accessible', detail: await item.run(), at: new Date().toISOString() }]; }
      catch (error) { return [item.id, { status: 'Échec', detail: error.message || 'Erreur non détaillée', at: new Date().toISOString() }]; }
    }));
    setResults(Object.fromEntries(entries));
    setRunning(false);
  };
  return <div className="av2-infrastructure"><div className="av2-heading"><div><h1>{mode === 'diagnostics' ? 'Diagnostics' : mode === 'health' ? 'System Health' : 'Infrastructure'}</h1><p>Contrôles en lecture seule, réalisés sur demande depuis ce navigateur</p></div><button onClick={check} disabled={running}>{running ? 'Vérification…' : 'Vérifier maintenant'}</button></div>
    <div className="av2-grid">{checks.map(item => <article className="av2-card av2-section" key={item.id}><h2>{item.label}</h2><p><strong>{results[item.id]?.status || 'Non vérifié'}</strong></p><p>{results[item.id]?.detail || 'Aucun contrôle lancé dans cette session.'}</p><small>{results[item.id]?.at ? new Date(results[item.id].at).toLocaleString('fr-FR') : 'Date indisponible'}</small></article>)}</div>
    <section className="av2-card av2-section"><h2>Outils existants</h2><p>Base API streaming configurée : <code>{getStreamApiBase()}</code>. Un contrôle accessible confirme seulement cette requête, pas la santé de tous les services.</p><p><Link to="/admin-v2/lives">Lives Firestore</Link> · <Link to="/internal/streams">Outil interne streaming</Link> · <Link to="/admin/realtime-test">Test temps réel</Link> · <Link to="/admin-v2/connections">Sources et connexions</Link></p></section>
  </div>;
}
