import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase.js';

const pageLimit = 200;
const dateOf = value => value?.toDate?.() || (value?._seconds ? new Date(value._seconds * 1000) : value ? new Date(value) : null);

export default function AdminV2Lives() {
  const [lives, setLives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('user') || '');

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const snap = await getDocs(query(collection(db, 'activeLives'), orderBy('createdAt', 'desc'), limit(pageLimit)));
      setLives(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (cause) {
      setError(cause.message || 'Lecture des lives impossible.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);
  const statuses = useMemo(() => [...new Set(lives.map(live => live.status || 'non renseigné'))].sort(), [lives]);
  const visible = useMemo(() => lives.filter(live => (status === 'all' || (live.status || 'non renseigné') === status) && [live.id, live.name, live.title, live.streamer, live.creatorUid].filter(Boolean).join(' ').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())), [lives, status, search]);

  return <div className="av2-lives">
    <div className="av2-heading"><div><h1>Lives et historique</h1><p>Documents activeLives encore présents dans Firestore ; les anciens documents nettoyés côté serveur ne figurent pas ici</p></div><button onClick={refresh} disabled={loading}>Actualiser</button></div>
    <div className="av2-grid av2-kpis"><div className="av2-card av2-kpi"><span>En direct</span><strong>{lives.filter(live => live.status === 'live').length}</strong><small>Statut Firestore</small></div><div className="av2-card av2-kpi"><span>Documents lus</span><strong>{lives.length}</strong><small>{lives.length === pageLimit ? `Lecture plafonnée à ${pageLimit}` : 'activeLives uniquement'}</small></div></div>
    {error && <p role="alert" className="av2-analytics-error">{error}</p>}
    <section className="av2-card av2-section"><div className="av2-connections-filters"><input aria-label="Rechercher un live" placeholder="Titre, créateur ou identifiant" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filtrer les lives" value={status} onChange={event => setStatus(event.target.value)}><option value="all">Tous les statuts</option>{statuses.map(item => <option key={item}>{item}</option>)}</select></div>
      {loading ? <p>Lecture des lives…</p> : <div className="av2-connections-list">{visible.map(live => <article className="av2-connected-row" key={live.id}><h2>{live.name || live.title || live.id}</h2><p>{live.status || 'statut inconnu'} · {live.streamer || live.creatorName || live.creatorUid || 'créateur non renseigné'}</p><p>Créé le {dateOf(live.createdAt)?.toLocaleString('fr-FR') || 'date inconnue'} · spectateurs : {live.currentViewerCount ?? live.viewers ?? 'indisponible'}</p><small>{live.id}</small><p><Link to={`/watch?live=${encodeURIComponent(live.id)}`}>Voir le live</Link>{live.creatorUid && <> · <Link to={`/admin-v2/users?user=${encodeURIComponent(live.creatorUid)}`}>Fiche utilisateur</Link> · <Link to={`/admin-v2/creators?user=${encodeURIComponent(live.creatorUid)}`}>Statistiques créateur</Link></>}{live.replayUrl && <> · <a href={live.replayUrl} target="_blank" rel="noreferrer">Replay</a></>}</p></article>)}{!visible.length && <p>Aucun live ne correspond aux filtres.</p>}</div>}
    </section>
  </div>;
}
