import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../firebase.js';
import { auth } from '../firebase.js';
import { getStreamApiBase } from '../services/streamApi.ts';

const pageLimit = 200;

export default function AdminV2Creators() {
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('user') || '');
  const [tier, setTier] = useState('all');
  const [pilotPerformance, setPilotPerformance] = useState(null);
  const [pilotError, setPilotError] = useState('');

  const loadPilotPerformance = async () => {
    setPilotError('');
    try {
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch(`${getStreamApiBase()}/admin/creator-pilots/performance`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Performance Creator Pilots indisponible.');
      setPilotPerformance(data);
    } catch (cause) {
      setPilotError(cause.message || 'Performance Creator Pilots indisponible.');
    }
  };

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const [stats, profiles] = await Promise.all([
        getDocs(query(collection(db, 'creatorStats'), orderBy('totalViews', 'desc'), limit(pageLimit))),
        getDocs(query(collection(db, 'users'), limit(250))),
      ]);
      const users = new Map(profiles.docs.map(doc => [doc.id, doc.data()]));
      setCreators(stats.docs.map(doc => {
        const data = doc.data();
        const uid = data.creatorId || doc.id;
        return { id: doc.id, uid, ...data, profile: users.get(uid) || null };
      }));
    } catch (cause) {
      setError(cause.message || 'Lecture des créateurs impossible.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);
  useEffect(() => { loadPilotPerformance(); }, []);
  const tiers = useMemo(() => [...new Set(creators.map(item => item.profile?.trustTier || 'non classé'))].sort(), [creators]);
  const visible = useMemo(() => creators.filter(item => {
    if (tier !== 'all' && (item.profile?.trustTier || 'non classé') !== tier) return false;
    return [item.uid, item.profile?.displayName, item.profile?.username].filter(Boolean).join(' ').toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
  }), [creators, tier, search]);

  return <div className="av2-creators">
    <div className="av2-heading"><div><h1>Créateurs</h1><p>Activité mesurée dans creatorStats, rapprochée des profils users</p></div><button onClick={refresh} disabled={loading}>Actualiser</button></div>
    <div className="av2-grid av2-kpis"><div className="av2-card av2-kpi"><span>Créateurs avec statistiques</span><strong>{creators.length}</strong><small>{creators.length === pageLimit ? `Lecture plafonnée à ${pageLimit}` : 'Documents creatorStats lus'}</small></div><div className="av2-card av2-kpi"><span>Profils rapprochés</span><strong>{creators.filter(item => item.profile).length}</strong><small>Correspondance par creatorId / uid</small></div></div>
    {error && <p role="alert" className="av2-analytics-error">{error}</p>}
    <section className="av2-card av2-section"><div className="av2-heading"><div><h2>Creator Pilots Performance</h2><p>Clics, visiteurs uniques, inscriptions attribuées et spectateurs ayant rejoint le live.</p></div><button onClick={loadPilotPerformance}>Actualiser la performance</button></div>
      {pilotError && <p role="alert" className="av2-analytics-error">{pilotError}</p>}
      {!pilotPerformance ? <p>Chargement de la performance pilote…</p> : <div className="av2-connections-list">{(pilotPerformance.pilots || []).filter(pilot => pilot.active).map(pilot => { const metrics = pilotPerformance.performance?.[pilot.slug] || {}; return <article className="av2-connected-row" key={pilot.id}><h3>{pilot.displayName || pilot.slug} · ?ref={pilot.slug}</h3><p>{metrics.clicks || 0} clics · {metrics.uniqueVisitors || 0} visiteurs uniques · {metrics.registrations || 0} inscriptions · {metrics.confirmed || 0} confirmées · {metrics.newAccounts || 0} comptes rapprochés · {metrics.viewersJoined || 0} spectateurs rejoints</p></article>; })}{!pilotPerformance.pilots?.some(pilot => pilot.active) && <p>Aucun compte pilote actif.</p>}</div>}
    </section>
    <section className="av2-card av2-section"><div className="av2-connections-filters"><input aria-label="Rechercher un créateur" placeholder="Nom, pseudo ou identifiant" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filtrer par confiance" value={tier} onChange={event => setTier(event.target.value)}><option value="all">Tous les niveaux</option>{tiers.map(item => <option key={item}>{item}</option>)}</select></div>
      {loading ? <p>Lecture des statistiques créateurs…</p> : <div className="av2-connections-list">{visible.map(item => <article className="av2-connected-row" key={item.id}><h2>{item.profile?.displayName || item.profile?.username || item.uid}</h2><p>{item.profile?.username ? `@${item.profile.username} · ` : ''}{item.profile?.trustTier || 'confiance non classée'}</p><p>Vues : {item.totalViews ?? 'indisponible'} · lives : {item.totalStreams ?? item.totalLives ?? 'indisponible'} · engagement : {item.engagementScore ?? 'indisponible'}</p><small>creatorStats/{item.id} · users/{item.uid}</small><p><Link to={`/profile/${encodeURIComponent(item.profile?.username || item.uid)}`}>Profil public</Link> · <Link to={`/admin-v2/users?user=${encodeURIComponent(item.uid)}`}>Fiche utilisateur</Link> · <Link to={`/admin-v2/lives?user=${encodeURIComponent(item.uid)}`}>Lives</Link></p></article>)}{!visible.length && <p>Aucun créateur mesuré ne correspond aux filtres.</p>}</div>}
    </section>
  </div>;
}
