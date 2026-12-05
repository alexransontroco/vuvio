import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getCountFromServer, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../firebase.js';

const pageLimit = 250;
const dateOf = value => value?.toDate?.() || (value?._seconds ? new Date(value._seconds * 1000) : value ? new Date(value) : null);
const textOf = value => value == null || value === '' ? 'Non renseigné' : String(value);

export default function AdminV2Users() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('user') || '');
  const [tier, setTier] = useState('all');
  const [selected, setSelected] = useState(() => new URLSearchParams(window.location.search).get('user'));

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const [snapshot, count] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(pageLimit))),
        getCountFromServer(collection(db, 'users')),
      ]);
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setTotal(count.data().count);
    } catch (cause) {
      setError(cause.message || 'Lecture des utilisateurs impossible.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);
  const tiers = useMemo(() => [...new Set(users.map(user => user.trustTier || 'non classé'))].sort(), [users]);
  const visible = useMemo(() => users.filter(user => {
    if (tier !== 'all' && (user.trustTier || 'non classé') !== tier) return false;
    const haystack = [user.id, user.displayName, user.username, user.email].filter(Boolean).join(' ').toLocaleLowerCase();
    return haystack.includes(search.trim().toLocaleLowerCase());
  }).sort((a, b) => (dateOf(b.createdAt)?.getTime() || 0) - (dateOf(a.createdAt)?.getTime() || 0)), [users, tier, search]);
  const current = users.find(user => user.id === selected);

  return <div className="av2-users">
    <div className="av2-heading"><div><h1>Utilisateurs</h1><p>Profils Firestore réels · tous environnements · comptes de test inclus</p></div><button onClick={refresh} disabled={loading}>Actualiser</button></div>
    <div className="av2-grid av2-kpis"><div className="av2-card av2-kpi"><span>Profils Firestore</span><strong>{total ?? '—'}</strong><small>Collection users</small></div><div className="av2-card av2-kpi"><span>Profils lus</span><strong>{users.length}</strong><small>{total > pageLimit ? `Lecture plafonnée à ${pageLimit}` : 'Lecture complète'}</small></div></div>
    {error && <p role="alert" className="av2-analytics-error">{error}</p>}
    <div className="av2-card av2-section"><div className="av2-connections-filters"><input aria-label="Rechercher un utilisateur" placeholder="Nom, pseudo, email ou identifiant" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filtrer par niveau de confiance" value={tier} onChange={event => setTier(event.target.value)}><option value="all">Tous les niveaux</option>{tiers.map(item => <option key={item}>{item}</option>)}</select></div>
      {loading ? <p>Lecture des profils…</p> : <div className="av2-connections-list">{visible.map(user => <button type="button" className="av2-connected-row" key={user.id} onClick={() => setSelected(user.id)} aria-label={`Ouvrir ${user.displayName || user.username || user.id}`}><strong>{user.displayName || user.username || user.id}</strong><span>{user.username ? `@${user.username} · ` : ''}{textOf(user.email)}</span><small>{user.trustTier || 'non classé'} · score {user.trustScore ?? '—'} · créé le {dateOf(user.createdAt)?.toLocaleDateString('fr-FR') || 'date inconnue'}</small></button>)}{!visible.length && <p>Aucun profil ne correspond aux filtres.</p>}</div>}
    </div>
    {current && <section className="av2-card av2-section"><div className="av2-heading"><div><h2>{current.displayName || current.username || current.id}</h2><p>{current.id}</p></div><button onClick={() => setSelected(null)}>Fermer</button></div><p>Email : {textOf(current.email)} · rôle : {textOf(current.role)} · statut : {textOf(current.accountStatus)}</p><p>Confiance : {textOf(current.trustTier)} · score : {current.trustScore ?? 'non calculé'} · mise à jour : {dateOf(current.trustUpdatedAt)?.toLocaleString('fr-FR') || 'inconnue'}</p><p>Création : {dateOf(current.createdAt)?.toLocaleString('fr-FR') || 'inconnue'} · dernière activité : {dateOf(current.lastActiveAt)?.toLocaleString('fr-FR') || 'inconnue'}</p><Link to={`/profile/${encodeURIComponent(current.username || current.id)}`}>Voir le profil public</Link> · <Link to={`/admin-v2/creators?user=${encodeURIComponent(current.id)}`}>Statistiques créateur</Link> · <Link to={`/admin-v2/lives?user=${encodeURIComponent(current.id)}`}>Lives</Link></section>}
  </div>;
}
