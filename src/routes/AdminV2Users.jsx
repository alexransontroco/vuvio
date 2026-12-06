import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, documentId, getDocs, limit, orderBy, query, startAfter } from 'firebase/firestore';
import { db } from '../firebase.js';
import { loadTractionSources } from '../services/adminV2/traction.js';

const pageLimit = 250;
const dateOf = value => value?.toDate?.() || (value?._seconds ? new Date(value._seconds * 1000) : value ? new Date(value) : null);
const textOf = value => value == null || value === '' ? 'Non renseigné' : String(value);
const tabs = ['Overview', 'Audience', 'Geography', 'Acquisition', 'Activity', 'User Directory'];
const countBy = (items, getter) => items.reduce((counts, item) => { const key = getter(item); if (key) counts[String(key)] = (counts[String(key)] || 0) + 1; return counts; }, {});
const isCreator = user => user.role === 'creator' || Number(user.liveCount || 0) > 0;
const isTest = user => user.isTest === true || user.testAccount === true || user.accountType === 'test';

function Bars({ title, data, onSelect, note }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 12);
  const max = rows[0]?.[1] || 1;
  return <section className="av2-card av2-analytics-panel"><h2>{title}</h2>{note && <p className="av2-analytics-empty">{note}</p>}{rows.length ? rows.map(([label, value]) => <button key={label} type="button" className="av2-user-bar" onClick={() => onSelect?.(label)} disabled={!onSelect}><span>{label}</span><i><b style={{ width: `${value / max * 100}%` }} /></i><strong>{value}</strong></button>) : <p className="av2-analytics-empty">Aucune donnée enregistrée.</p>}</section>;
}

export default function AdminV2Users() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(null);
  const [events, setEvents] = useState([]);
  const [creatorIds, setCreatorIds] = useState(new Set());
  const [creatorState, setCreatorState] = useState('loading');
  const [eventState, setEventState] = useState('loading');
  const [tab, setTab] = useState('Overview');
  const [unit, setUnit] = useState('day');
  const [facet, setFacet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('user') || '');
  const [tier, setTier] = useState('all');
  const [selected, setSelected] = useState(() => new URLSearchParams(window.location.search).get('user'));

  const refresh = async () => {
    setLoading(true);
    setEventState('loading');
    setCreatorState('loading');
    setError('');
    try {
      const all = [];
      let cursor = null;
      do {
        const page = await getDocs(query(collection(db, 'users'), orderBy(documentId()), ...(cursor ? [startAfter(cursor)] : []), limit(pageLimit)));
        all.push(...page.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        cursor = page.docs.length === pageLimit ? page.docs.at(-1) : null;
      } while (cursor);
      setUsers(all);
      setTotal(all.length);
      try {
        const creators = await getDocs(collection(db, 'creatorStats'));
        setCreatorIds(new Set(creators.docs.map(doc => doc.data().creatorId || doc.id)));
        setCreatorState('ready');
      } catch {
        setCreatorIds(new Set());
        setCreatorState('error');
      }
    } catch (cause) {
      setError(cause.message || 'Lecture des utilisateurs impossible.');
    } finally {
      setLoading(false);
    }
    const sources = await loadTractionSources({ ids: ['analyticsEvents'] });
    const source = sources.analyticsEvents;
    setEvents(source?.data || []);
    setEventState(source?.status === 'ready' ? source.data.length >= source.limit ? 'partial' : 'ready' : 'error');
  };

  useEffect(() => { refresh(); }, []);
  const ids = useMemo(() => new Set(users.map(user => user.id)), [users]);
  const creatorOf = user => isCreator(user) || creatorIds.has(user.id);
  const registeredEvents = useMemo(() => events.filter(event => ids.has(event.userId)), [events, ids]);
  const active = useMemo(() => new Set(registeredEvents.filter(event => dateOf(event.timestamp) >= new Date(Date.now() - 30 * 86400000)).map(event => event.userId)), [registeredEvents]);
  const latest = useMemo(() => registeredEvents.map(event => dateOf(event.timestamp)).filter(Boolean).sort((a, b) => b - a)[0], [registeredEvents]);
  const dated = useMemo(() => users.map(user => dateOf(user.createdAt)).filter(date => date && !Number.isNaN(date.getTime())), [users]);
  const series = useMemo(() => {
    const buckets = countBy(dated, date => {
      const day = new Date(date);
      if (unit === 'week') day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
      if (unit === 'month') day.setDate(1);
      return day.toISOString().slice(0, 10);
    });
    let cumulative = 0;
    return Object.entries(buckets).sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count, cumulative: cumulative += count }));
  }, [dated, unit]);
  const drill = (kind, value) => { setFacet({ kind, value }); setTab('User Directory'); };
  const tiers = useMemo(() => [...new Set(users.map(user => user.trustTier || 'non classé'))].sort(), [users]);
  const visible = useMemo(() => users.filter(user => {
    if (tier !== 'all' && (user.trustTier || 'non classé') !== tier) return false;
    if (facet && (facet.kind === 'country' ? user.country !== facet.value : facet.kind === 'city' ? user.city !== facet.value : facet.kind === 'provider' ? user.authProvider !== facet.value : facet.kind === 'activity' ? ![user.primaryActivity, ...(user.activities || [])].includes(facet.value) : facet.kind === 'creator' ? creatorOf(user) !== (facet.value === 'Créateurs') : false)) return false;
    const haystack = [user.id, user.displayName, user.username, user.email].filter(Boolean).join(' ').toLocaleLowerCase();
    return haystack.includes(search.trim().toLocaleLowerCase());
  }).sort((a, b) => (dateOf(b.createdAt)?.getTime() || 0) - (dateOf(a.createdAt)?.getTime() || 0)), [users, tier, search, facet, creatorIds]);
  const current = users.find(user => user.id === selected);

  return <div className="av2-users">
    <div className="av2-heading"><div><h1>Utilisateurs</h1><p>Comptes Firestore enregistrés · visiteurs anonymes dans <Link to="/admin-v2/analytics">Analytics</Link></p></div><button onClick={refresh} disabled={loading}>Actualiser</button></div>
    {error && <p role="alert" className="av2-analytics-error">{error}</p>}
    <div className="av2-analytics-tabs" role="tablist" aria-label="User Analytics">{tabs.map(item => <button role="tab" aria-selected={tab === item} key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item}</button>)}</div>
    {tab === 'Overview' && <><div className="av2-grid av2-analytics-kpis">{[['Comptes enregistrés', total ?? '—', 'Collection users · lecture paginée'], ['Actifs 30 jours', ['ready', 'partial'].includes(eventState) ? active.size : '—', `UID avec événement · ${eventState === 'partial' ? 'données partielles' : eventState === 'error' ? 'source indisponible' : eventState === 'loading' ? 'lecture en cours' : 'source disponible'}`], ['Créateurs identifiables', creatorState !== 'ready' ? '—' : users.filter(creatorOf).length, creatorState === 'error' ? 'Source creatorStats indisponible' : creatorState === 'loading' ? 'Lecture creatorStats en cours' : 'Rôle creator, lives ou creatorStats'], ['Comptes de test identifiables', users.filter(isTest).length, 'Marqueur explicite seulement'], ['Dernière activité suivie', latest?.toLocaleString('fr-FR') || '—', 'Événement lié à un UID']].map(([label, value, note]) => <div className="av2-card av2-analytics-metric" key={label}><span>{label}</span><strong>{loading ? '…' : value}</strong><small>{note}</small></div>)}</div><div className="av2-analytics-grid"><section className="av2-card av2-analytics-panel"><div className="av2-heading"><h2>Inscriptions et cumul</h2><select aria-label="Regrouper les inscriptions" value={unit} onChange={event => setUnit(event.target.value)}><option value="day">Par jour</option><option value="week">Par semaine</option><option value="month">Par mois</option></select></div><div className="av2-user-timeline">{series.length ? series.slice(-24).map(row => <div key={row.date}><span>{row.date}</span><i style={{ height: `${Math.max(4, 75 * row.count / Math.max(...series.map(item => item.count)))}px` }} title={`${row.count} inscription(s)`} /><strong>{row.count}</strong><small>Σ {row.cumulative}</small></div>) : <p>Aucune date d'inscription exploitable.</p>}</div><p className="av2-analytics-empty">{dated.length} comptes datés sur {users.length}.</p></section>{creatorState !== 'ready' ? <section className="av2-card av2-analytics-panel"><h2>Spectateurs et créateurs</h2><p className="av2-analytics-empty">{creatorState === 'error' ? 'Répartition indisponible : lecture de creatorStats échouée.' : 'Lecture de creatorStats en cours…'}</p></section> : <Bars title="Spectateurs et créateurs" data={{ Créateurs: users.filter(creatorOf).length, 'Autres comptes': users.filter(user => !creatorOf(user)).length }} onSelect={value => drill('creator', value)} note="Un autre compte n'est pas nécessairement un spectateur actif." />}</div><p className="av2-analytics-empty">Conversion visiteur → inscription : non calculable sans identifiant reliant un visiteur anonyme à un compte.</p></>}
    {tab === 'Audience' && <div className="av2-analytics-grid"><Bars title="Méthodes d'inscription" data={countBy(users, user => user.authProvider || 'Non renseigné')} onSelect={value => drill('provider', value)} /><Bars title="Centres d'intérêt déclarés" data={countBy(users.flatMap(user => (user.preferredCategories || user.categories || []).map(value => ({ value }))), item => item.value)} /><Bars title="Activités déclarées" data={countBy(users.flatMap(user => [...new Set([user.primaryActivity, ...(user.activities || [])].filter(Boolean))].map(value => ({ value }))), item => item.value)} onSelect={value => drill('activity', value)} /><section className="av2-card av2-analytics-panel"><h2>Qualité des profils</h2><p>{users.filter(user => user.country).length} comptes avec pays · {users.filter(user => user.city).length} avec ville · {users.filter(user => user.authProvider).length} avec méthode d'inscription.</p></section></div>}
    {tab === 'Geography' && <><p className="av2-analytics-empty">Localisation déclarée dans les profils enregistrés. La géographie des visiteurs anonymes figure dans <Link to="/admin-v2/analytics">Analytics</Link>.</p><div className="av2-analytics-grid"><Bars title="Pays des comptes" data={countBy(users, user => user.country)} onSelect={value => drill('country', value)} /><Bars title="Villes des comptes" data={countBy(users, user => user.city)} onSelect={value => drill('city', value)} /></div><p className="av2-analytics-empty">Carte indisponible : les profils ne fournissent pas de coordonnées fiables.</p></>}
    {tab === 'Acquisition' && <><div className="av2-analytics-grid"><Bars title="Canal attribué aux comptes" data={countBy(users, user => user.acquisitionSource)} /><Bars title="Source des sessions authentifiées" data={countBy(registeredEvents.filter(event => event.eventName === 'session_start'), event => event.acquisitionSource)} note="Sessions liées à un UID ; plusieurs sessions possibles par compte." /></div><p className="av2-analytics-empty"><Link to="/admin-v2/acquisition">Ouvrir Acquisition</Link> pour les campagnes et visiteurs anonymes.</p></>}
    {tab === 'Activity' && <div className="av2-analytics-grid"><Bars title="Appareils des événements authentifiés" data={countBy(registeredEvents, event => event.deviceType)} /><Bars title="Événements des comptes" data={countBy(registeredEvents, event => event.eventName)} /><section className="av2-card av2-analytics-panel"><h2>Dernière activité</h2><p>{latest?.toLocaleString('fr-FR') || 'Aucun événement daté'}</p><p className="av2-analytics-empty">Navigateurs et systèmes non enregistrés dans le schéma actuel. {eventState === 'partial' ? 'Les événements sont plafonnés aux plus récents.' : ''}</p></section></div>}
    {tab === 'User Directory' && <div className="av2-card av2-section"><div className="av2-heading"><h2>Annuaire des comptes · {visible.length}</h2>{facet && <button onClick={() => setFacet(null)}>Effacer le filtre : {facet.value}</button>}</div><div className="av2-connections-filters"><input aria-label="Rechercher un utilisateur" placeholder="Nom, pseudo, email ou identifiant" value={search} onChange={event => setSearch(event.target.value)} /><select aria-label="Filtrer par niveau de confiance" value={tier} onChange={event => setTier(event.target.value)}><option value="all">Tous les niveaux</option>{tiers.map(item => <option key={item}>{item}</option>)}</select></div>
      {loading ? <p>Lecture des profils…</p> : <div className="av2-connections-list">{visible.slice(0, 300).map(user => <button type="button" className="av2-connected-row" key={user.id} onClick={() => setSelected(user.id)} aria-label={`Ouvrir ${user.displayName || user.username || user.id}`}><strong>{user.displayName || user.username || user.id}</strong><span>{user.username ? `@${user.username} · ` : ''}{textOf(user.email)}</span><small>{user.trustTier || 'non classé'} · score {user.trustScore ?? '—'} · créé le {dateOf(user.createdAt)?.toLocaleDateString('fr-FR') || 'date inconnue'}</small></button>)}{!visible.length && <p>Aucun profil ne correspond aux filtres.</p>}{visible.length > 300 && <p>300 premières lignes affichées. Affinez la recherche.</p>}</div>}
    </div>}
    {current && <section className="av2-card av2-section"><div className="av2-heading"><div><h2>{current.displayName || current.username || current.id}</h2><p>{current.id}</p></div><button onClick={() => setSelected(null)}>Fermer</button></div><p>Email : {textOf(current.email)} · rôle : {textOf(current.role)} · statut : {textOf(current.accountStatus)}</p><p>Confiance : {textOf(current.trustTier)} · score : {current.trustScore ?? 'non calculé'} · mise à jour : {dateOf(current.trustUpdatedAt)?.toLocaleString('fr-FR') || 'inconnue'}</p><p>Création : {dateOf(current.createdAt)?.toLocaleString('fr-FR') || 'inconnue'} · dernière activité : {dateOf(current.lastActiveAt || current.lastLoginAt)?.toLocaleString('fr-FR') || 'inconnue'}</p><Link to={`/profile/${encodeURIComponent(current.username || current.id)}`}>Voir le profil public</Link> · <Link to={`/admin-v2/creators?user=${encodeURIComponent(current.id)}`}>Statistiques créateur</Link> · <Link to={`/admin-v2/lives?user=${encodeURIComponent(current.id)}`}>Lives</Link></section>}
  </div>;
}
