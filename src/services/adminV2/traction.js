import { collection, getCountFromServer, getDocs, limit, orderBy, query, startAfter } from 'firebase/firestore';
import { auth, db } from '../../firebase.js';

const definitions = {
  visitorActivity: { limit: 2000, read: () => getDocs(query(collection(db, 'visitorActivity'), orderBy('lastSeenAt', 'desc'), limit(2000))) },
  websiteStats: { read: async () => {
    const docs = [];
    let cursor = null;
    do {
      const page = await getDocs(query(collection(db, 'websiteStats'), ...(cursor ? [startAfter(cursor)] : []), limit(1200)));
      docs.push(...page.docs);
      cursor = page.docs.length === 1200 ? page.docs.at(-1) : null;
    } while (cursor);
    return { docs };
  } },
  analyticsEvents: { limit: 10000, read: () => getDocs(query(collection(db, 'analyticsEvents'), orderBy('timestamp', 'desc'), limit(10000))) },
  users: { read: () => getCountFromServer(collection(db, 'users')) },
};

const pending = new Map();
const resolved = new Map(); // key → { result, fetchedAt } — 5-minute TTL cache
const CACHE_TTL_MS = 5 * 60_000;
const dateOf = value => value?.toDate?.() || (value?._seconds ? new Date(value._seconds * 1000) : value instanceof Date ? value : null);
const failure = (id, error) => ({ id, status: 'error', data: null, error: { code: error?.code || 'unknown', message: error?.message || String(error), permission: error?.code === 'permission-denied' || error?.code === 'auth-required' }, asOf: new Date().toISOString() });

async function readSource(id, read, cacheKey = id) {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user && id !== 'users') return failure(id, { code: 'auth-required', message: 'Connexion Admin requise pour cette source.' });
  const key = `${user?.uid || 'anonymous'}:${cacheKey}`;
  const cached = resolved.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.result;
  if (pending.has(key)) return pending.get(key);
  const task = (async () => {
    try {
      const data = await read(user);
      const result = { id, status: 'ready', data, asOf: new Date().toISOString(), provenance: id === 'waitlist' ? 'API Admin Waitlist / launchWaitlist' : `Firestore / ${id}`, limit: definitions[id]?.limit ?? null };
      resolved.set(key, { result, fetchedAt: Date.now() });
      return result;
    } catch (error) { return failure(id, error); }
  })();
  pending.set(key, task);
  try { return await task; } finally { pending.delete(key); }
}

export async function fetchWaitlistMetrics(period = '30', from = '', to = '') {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw Object.assign(new Error('Aucun compte Admin authentifié.'), { code: 'auth-required' });
  const params = new URLSearchParams({ period });
  if (period === 'custom') { params.set('from', from); params.set('to', to); }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  let response;
  try {
    response = await fetch(`/api/waitlist/admin/metrics?${params}`, {
      headers: { Authorization: `Bearer ${await user.getIdToken()}` },
      cache: 'no-store', signal: controller.signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw Object.assign(new Error('Délai de lecture Waitlist dépassé.'), { code: 'timeout' });
    throw error;
  } finally { clearTimeout(timeout); }
  if (!response.ok) throw Object.assign(new Error(response.status === 404 ? 'Endpoint Waitlist indisponible dans le projet Firebase.' : response.status === 403 ? 'Accès refusé par le contrôle Admin de la waitlist.' : `Lecture Waitlist impossible (HTTP ${response.status}).`), { code: response.status === 403 ? 'permission-denied' : `http-${response.status}` });
  return response.json();
}

export async function loadTractionSources({ ids = ['visitorActivity', 'websiteStats', 'analyticsEvents'], waitlistPeriod = '30', from = '', to = '' } = {}) {
  const sources = await Promise.all(ids.map(async id => {
    if (id === 'waitlist') return readSource(id, () => fetchWaitlistMetrics(waitlistPeriod, from, to), `waitlist:${waitlistPeriod}:${from}:${to}`);
    const definition = definitions[id];
    if (!definition) return failure(id, { code: 'unknown-source', message: `Source inconnue : ${id}` });
    return readSource(id, async () => {
      const snapshot = await definition.read();
      if (id === 'users') return snapshot.data().count;
      const docs = id === 'websiteStats'
        ? [...snapshot.docs].sort((a, b) => String(b.data().date || b.id).localeCompare(String(a.data().date || a.id)))
        : snapshot.docs;
      return docs.map(doc => id === 'websiteStats' ? { ...doc.data(), date: doc.data().date || doc.id } : doc.data());
    });
  }));
  return Object.fromEntries(sources.map(source => [source.id, source]));
}

const metric = (id, value, sources, scope, asOf, note = '') => ({ id, value, status: value === null ? 'unavailable' : 'available', type: 'measured', validationStatus: 'source-dependent', sources, scope, asOf, note });
const markPartial = (item, sources, ids) => ids.some(id => sources[id]?.status === 'ready' && sources[id].limit && sources[id].data.length >= sources[id].limit) ? { ...item, status: item.value === null ? 'unavailable' : 'partial' } : item;

export function deriveTraction(sources, { periodDays = 30, environment = 'production', from = null, to = null } = {}) {
  const asOf = new Date().toISOString();
  const start = from ? new Date(`${from}T00:00:00`) : periodDays === null ? null : new Date(Date.now() - periodDays * 86400000);
  const end = to ? new Date(`${to}T23:59:59.999`) : new Date();
  const within = date => date && (!start || date >= start) && date <= end;
  const scope = { environment, periodDays, from, to };
  const visitors = sources.visitorActivity?.status === 'ready' ? sources.visitorActivity.data : null;
  const events = sources.analyticsEvents?.status === 'ready' ? sources.analyticsEvents.data : null;
  const daily = sources.websiteStats?.status === 'ready' ? sources.websiteStats.data : null;
  const waitlist = sources.waitlist?.status === 'ready' ? sources.waitlist.data : null;
  const accounts = sources.users?.status === 'ready' ? sources.users.data : null;
  const ids = events && new Set(events.filter(event => environment === 'all' || event.environment === environment).map(event => event.anonymousId).filter(Boolean));
  const uniqueVisitors = visitors && ids ? visitors.filter(visitor => ids.has(visitor.anonymousId) && within(dateOf(visitor.lastSeenAt))).length : null;
  const activeUsers = events ? new Set(events.filter(event => (environment === 'all' || event.environment === environment) && within(dateOf(event.timestamp))).map(event => event.userId).filter(Boolean)).size : null;
  const suffix = environment === 'all' ? '' : environment === 'development' ? '_dev' : '_prod';
  const rows = daily?.filter(row => row.date && within(new Date(`${row.date}T12:00:00Z`)));
  const sessions = rows && rows.every(row => Number.isFinite(Number(row[`sessions${suffix}`] ?? (suffix ? undefined : row.sessions)))) ? rows.reduce((sum, row) => sum + Number(row[`sessions${suffix}`] ?? row.sessions), 0) : null;
  return {
    uniqueVisitors: markPartial(metric('traction.uniqueVisitors', uniqueVisitors, ['visitorActivity', 'analyticsEvents'], scope, asOf, 'Profils attribués à un environnement par anonymousId dans les événements.'), sources, ['visitorActivity', 'analyticsEvents']),
    sessions: markPartial(metric('traction.sessions', sessions, ['websiteStats'], scope, asOf, 'Somme des agrégats journaliers, sans déduplication interjours.'), sources, ['websiteStats']),
    accounts: metric('traction.accounts', accounts, ['users'], { environment: 'all', periodDays: null }, asOf, 'Total des documents users ; comptes de test non classifiés.'),
    activeUsers: markPartial(metric('traction.activeUsers', activeUsers, ['analyticsEvents'], scope, asOf, 'userId distinct avec événement suivi dans la période.'), sources, ['analyticsEvents']),
    waitlist: metric('traction.waitlist', waitlist?.total ?? null, ['waitlist'], { environment: 'all', periodDays: null }, waitlist?.asOf || asOf, 'Emails encore présents dans launchWaitlist.'),
    creators: metric('traction.creators', null, ['creatorStats'], scope, asOf, 'Critère de créateur actif à valider.'),
    lives: metric('traction.lives', null, ['activeLives'], scope, asOf, 'Critère et périmètre des lives à valider.'),
    conversion: metric('traction.conversion', null, ['visitorActivity', 'users'], scope, asOf, 'Aucun identifiant fiable ne relie les visiteurs aux comptes.'),
  };
}
