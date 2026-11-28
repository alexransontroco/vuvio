import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Download, RefreshCw, Search, Users } from 'lucide-react';
import { auth } from '../firebase.js';

export async function fetchWaitlistMetrics(period = '30', from = '', to = '') {
  const user = auth.currentUser;
  if (!user) throw new Error('Aucun compte Admin authentifié.');
  const params = new URLSearchParams({ period });
  if (period === 'custom') { params.set('from', from); params.set('to', to); }
  const response = await fetch(`/api/waitlist/admin/metrics?${params}`, {
    headers: { Authorization: `Bearer ${await user.getIdToken()}` },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(response.status === 404 ? 'Endpoint Waitlist indisponible dans le projet Firebase.' : response.status === 403 ? 'Accès refusé par le contrôle Admin de la waitlist.' : `Lecture Waitlist impossible (HTTP ${response.status}).`);
  return response.json();
}

export function WaitlistOverviewKpi({ period }) {
  const [state, setState] = useState({ status: 'loading', data: null });
  useEffect(() => {
    let active = true;
    fetchWaitlistMetrics(String(period)).then(data => { if (active) setState({ status: 'ready', data }); }).catch(error => { if (active) setState({ status: 'error', error }); });
    return () => { active = false; };
  }, [period]);
  const data = state.data;
  const percent = data?.previousCount > 0 ? ((data.currentCount - data.previousCount) / data.previousCount * 100) : null;
  return <section className="av2-card av2-kpi av2-waitlist-overview"><div className="av2-kpi-label"><Users size={18} /><span>Waitlist Subscribers</span></div><strong>{data?.total?.toLocaleString('fr-FR') ?? '—'}</strong><small>{state.status === 'error' ? 'Source indisponible · accès ou endpoint' : data ? `+${data.currentCount} sur ${period} jours${percent === null ? '' : ` · ${percent >= 0 ? '+' : ''}${percent.toFixed(1)}% vs période précédente`}` : 'Chargement de la source sécurisée'}</small>{data?.buckets && <Trend buckets={data.buckets} format={data.bucketFormat} />}</section>;
}

async function waitlistRequest(path, options = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Aucun compte Admin authentifié.');
  const response = await fetch(`/api/waitlist/admin${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${await user.getIdToken()}`, ...options.headers },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(response.status === 404 ? 'Endpoint Waitlist indisponible dans le projet Firebase.' : response.status === 403 ? 'Accès refusé par le contrôle Admin de la waitlist.' : `Requête Waitlist impossible (HTTP ${response.status}).`);
  return response;
}

function formatDate(value) { return value ? new Date(value).toLocaleString('fr-FR') : 'Indisponible'; }

function Trend({ buckets = {}, format = 'day' }) {
  const entries = Object.entries(buckets).sort(([a], [b]) => a.localeCompare(b)).slice(-30);
  if (!entries.length) return <p className="av2-waitlist-muted">Pas de série historique disponible.</p>;
  const max = Math.max(1, ...entries.map(([, value]) => value));
  const points = entries.map(([, value], index) => `${entries.length === 1 ? 2 : 2 + index * 96 / (entries.length - 1)},${34 - value / max * 30}`).join(' ');
  return <div className="av2-waitlist-trend"><svg viewBox="0 0 100 38" preserveAspectRatio="none" role="img" aria-label={`Inscriptions ${format === 'month' ? 'par mois' : 'par jour'}`}><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg><div>{entries.map(([date, count]) => <span key={date} title={`${date} · ${count}`}>{count}</span>)}</div></div>;
}

export default function AdminV2Waitlist() {
  const [metrics, setMetrics] = useState(null);
  const [entries, setEntries] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [period, setPeriod] = useState('30');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('newest');

  const load = useCallback(async (nextCursor = null) => {
    setLoading(true); setError('');
    try {
      const suffix = nextCursor ? `?cursor=${encodeURIComponent(nextCursor)}` : '';
      const metricsRequest = period === 'custom' && (!from || !to) ? Promise.resolve(null) : fetchWaitlistMetrics(period, from, to);
      const [response, metricData] = await Promise.all([waitlistRequest(suffix), metricsRequest]);
      const result = await response.json();
      setMetrics({ ...result, ...(metricData || {}) }); setEntries(current => nextCursor ? [...current, ...result.entries] : result.entries); setCursor(result.nextCursor);
    } catch (cause) { setError(cause.message || 'Lecture Waitlist indisponible.'); }
    finally { setLoading(false); }
  }, [period, from, to]);

  useEffect(() => { load(); }, [load]);

  const visibleEntries = useMemo(() => entries.filter(item => {
    const text = `${item.email || ''} ${item.source || ''} ${item.locale || ''}`.toLowerCase();
    const date = item.createdAt ? new Date(item.createdAt) : null;
    return text.includes(search.trim().toLowerCase()) && (sourceFilter === 'all' || item.source === sourceFilter) && (statusFilter === 'all' || (item.status || 'subscribed') === statusFilter) && (!from || (date && date >= new Date(`${from}T00:00:00`))) && (!to || (date && date <= new Date(`${to}T23:59:59.999`)));
  }).sort((a, b) => sort === 'oldest' ? Date.parse(a.createdAt || 0) - Date.parse(b.createdAt || 0) : sort === 'email' ? (a.email || '').localeCompare(b.email || '') : Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0)), [entries, search, sourceFilter, statusFilter, sort, from, to]);

  const exportCsv = async () => {
    setError('');
    try {
      const response = await waitlistRequest('/export');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a'); link.href = url; link.download = 'vuvio-launch-waitlist.csv'; link.click(); URL.revokeObjectURL(url);
    } catch (cause) { setError(cause.message || 'Export impossible.'); }
  };

  const delta = metrics?.previousCount > 0 ? ((metrics.currentCount - metrics.previousCount) / metrics.previousCount * 100) : null;
  return <div className="av2-waitlist">
    <div className="av2-heading"><div><h1>Marketing & Acquisition</h1><p>Waitlist de lancement · source unique : launchWaitlist</p></div><div className="av2-waitlist-actions"><button onClick={() => load()} disabled={loading}><RefreshCw size={15} /> Actualiser</button><button onClick={exportCsv} disabled={!metrics}><Download size={15} /> Export CSV</button></div></div>
    {error && <div className="av2-waitlist-error"><AlertCircle size={17} /><span>{error}</span></div>}
    <div className="av2-waitlist-tabs"><button className="active">Waitlist</button><span>Les emails et exports sont servis uniquement par l’endpoint Admin authentifié.</span></div>
    <div className="av2-waitlist-metrics">
      <section className="av2-card av2-waitlist-card"><div><Users size={17} /><span>Inscrits actifs au total</span></div><strong>{metrics?.total?.toLocaleString('fr-FR') ?? '—'}</strong><small>Inscriptions encore présentes dans la collection</small></section>
      <section className="av2-card av2-waitlist-card"><div><span>Nouvelles inscriptions · période</span></div><strong>{metrics?.currentCount?.toLocaleString('fr-FR') ?? '—'}</strong><small>{metrics ? `${metrics.previousCount === null ? 'Comparaison précédente indisponible' : delta === null ? 'Période précédente : 0 inscription' : `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}% vs période précédente`}` : 'En attente de la source sécurisée'}</small></section>
      <section className="av2-card av2-waitlist-card av2-waitlist-chart"><div><span>Évolution {metrics?.bucketFormat === 'month' ? 'mensuelle' : 'quotidienne'}</span></div><Trend buckets={metrics?.buckets} format={metrics?.bucketFormat} /><small>Données des inscriptions conservées · référence {metrics?.asOf ? formatDate(metrics.asOf) : '—'}</small></section>
    </div>
    <section className="av2-card av2-waitlist-table-card">
      <div className="av2-waitlist-table-head"><div><h2>Inscriptions</h2><small>{visibleEntries.length} affichée(s) · {entries.length} chargée(s) sur {metrics?.total ?? '—'}</small></div><div className="av2-waitlist-filters"><select value={period} onChange={event => setPeriod(event.target.value)} aria-label="Période"><option value="7">7 jours</option><option value="30">30 jours</option><option value="90">90 jours</option><option value="all">All Time</option><option value="custom">Personnalisée</option></select>{period === 'custom' && <><input type="date" aria-label="Date de début Waitlist" value={from} onChange={event => setFrom(event.target.value)} /><input type="date" aria-label="Date de fin Waitlist" value={to} onChange={event => setTo(event.target.value)} /></>}<label className="av2-waitlist-search"><Search size={15} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Rechercher email ou source" /></label><select value={sourceFilter} onChange={event => setSourceFilter(event.target.value)} aria-label="Filtrer par source"><option value="all">Toutes les sources</option>{[...new Set(entries.map(item => item.source).filter(Boolean))].map(value => <option key={value} value={value}>{value}</option>)}</select><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filtrer par statut"><option value="all">Tous les statuts</option><option value="subscribed">Inscrit actif</option></select><select value={sort} onChange={event => setSort(event.target.value)} aria-label="Trier"><option value="newest">Plus récent</option><option value="oldest">Plus ancien</option><option value="email">Email A–Z</option></select></div></div>
      <p className="av2-waitlist-scope">Recherche et filtres appliqués aux pages déjà chargées. Les inscriptions sont parcourues par pagination, 100 par page.</p>
      <div className="av2-waitlist-table-wrap"><table><thead><tr><th>Email</th><th>Date et heure</th><th>Source</th><th>Campagne</th><th>Statut</th><th>Consentement</th><th>Communication</th></tr></thead><tbody>{visibleEntries.map(item => <tr key={item.id}><td>{item.email}</td><td>{formatDate(item.createdAt)}</td><td>{item.source || 'Non collectée'}</td><td>Non collectée</td><td>{item.status || 'subscribed'}</td><td>{item.consentVersion ? `${item.consentVersion} · ${formatDate(item.createdAt)}` : 'Version non enregistrée'}</td><td>{item.confirmationEmailSentAt ? `Confirmation envoyée · ${formatDate(item.confirmationEmailSentAt)}` : 'Envoi non confirmé'}</td></tr>)}{!visibleEntries.length && <tr><td colSpan="7" className="av2-waitlist-empty">{loading ? 'Chargement des inscriptions…' : metrics ? 'Aucune inscription pour ces filtres.' : 'Aucune donnée accessible.'}</td></tr>}</tbody></table></div>
      {cursor && <button className="av2-waitlist-more" onClick={() => load(cursor)} disabled={loading}>{loading ? 'Chargement…' : 'Charger la page suivante'}</button>}
    </section>
    <p className="av2-waitlist-privacy">Les adresses email ne sont jamais lues directement depuis le navigateur Firestore. Les exports passent par le contrôle Admin serveur. Les désinscriptions et les inscriptions arrivées à expiration ne figurent plus dans cette liste.</p>
  </div>;
}
