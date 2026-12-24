/**
 * creatorPilotService.js
 * Handles creator pilot applications and pilot management.
 *
 * submitCreatorApplication → calls Cloud Function /api/pilots/apply (emulator or prod).
 * Admin operations (list, updateStatus, createDirectPilot) → direct Firestore reads/writes
 *   (admin-authed, requires emulators in dev).
 *
 * DEMO MODE: append ?demo=1 to URL or set VITE_DEMO_MODE=true to use the in-memory mock store.
 * Without demo mode, operations that need a backend will throw if the emulators are not running.
 */
import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { auth } from '../firebase.js';

const isEmulatorMode = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true'
  || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('demo') === '1');
const isLocalDev = import.meta.env.DEV || ['localhost', '127.0.0.1'].includes(typeof window !== 'undefined' ? window.location.hostname : '');

/**
 * Production write guard.
 * Throws if we are connected to the real Firebase project without emulators.
 * Call this at the top of any direct Firestore write that bypasses Cloud Functions.
 */
function assertNotProduction() {
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const isIsolatedPreproduction = projectId === 'vuvio-staging-2026' && import.meta.env.VITE_FIREBASE_PREPRODUCTION === 'true';
  if (projectId && !projectId.startsWith('demo-') && !isIsolatedPreproduction && import.meta.env.VITE_USE_FIREBASE_EMULATORS !== 'true') {
    throw new Error(
      'SAFETY: Refusing to write to production Firebase from the browser.\n' +
      'Set VITE_USE_FIREBASE_EMULATORS=true in .env.local and start the emulators,\n' +
      'or use ?demo=1 for in-memory mock mode.'
    );
  }
}

// API base: in emulator mode, use the local Functions emulator; otherwise /api (prod proxy)
const API_BASE = isEmulatorMode
  ? '/api'
  : (import.meta.env.VITE_STREAM_API_BASE || '/api');

// ── In-memory mock store (used when Firestore is not reachable) ───────────────

const _mockStore = {
  creatorApplications: [],
  creatorPilots: [],
  creatorInvitations: [],
};

function _mockId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function _now() {
  return Timestamp.now();
}

// ── Helper: attempt Firestore, fall back to mock only in DEMO MODE ────────────

async function _withFirestore(firestoreFn, mockFn) {
  // Refuse any direct Firestore write if pointed at real production project without emulators
  if (!isDemoMode) assertNotProduction();
  try {
    return await firestoreFn();
  } catch (err) {
    if (isDemoMode) {
      console.warn('[creatorPilotService] DEMO MODE — Firestore unavailable, using in-memory mock:', err.message);
      return mockFn();
    }
    if (isLocalDev) {
      throw new Error(
        `[creatorPilotService] Backend unavailable — start Firebase emulators to test real writes.\n` +
        `Run: firebase emulators:start --only auth,firestore,functions --project demo-vuvio-pilot\n` +
        `Or append ?demo=1 to the URL to use in-memory mock data.\n` +
        `Original error: ${err.message}`
      );
    }
    throw err;
  }
}

// ── Application submission ────────────────────────────────────────────────────

/**
 * Submit a creator pilot application.
 * Routes through Cloud Function POST /api/pilots/apply for server-side validation and dedup.
 * In DEMO MODE (?demo=1 or VITE_DEMO_MODE=true), uses in-memory mock instead.
 * Returns { success: true } or { alreadySubmitted: true } or throws.
 */
export async function submitCreatorApplication({ firstName, lastName, email, activity, social, message, lang, consent = true }) {
  const emailNorm = email.trim().toLowerCase();

  // DEMO MODE: in-memory mock (no backend needed)
  if (isDemoMode) {
    console.warn('[creatorPilotService] DEMO MODE — submitCreatorApplication using in-memory mock');
    const existing = _mockStore.creatorApplications.find(
      (a) => a.email === emailNorm && a.status !== 'rejected',
    );
    if (existing) return { alreadySubmitted: true };
    const id = _mockId();
    _mockStore.creatorApplications.push({
      id,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: emailNorm,
      activity: activity.trim(),
      social: social?.trim() || '',
      message: message?.trim() || '',
      lang: lang || 'fr',
      status: 'pending',
      source: 'web',
      submittedAt: _now(),
      updatedAt: _now(),
    });
    return { success: true };
  }

  // Real mode: call Cloud Function (emulator or prod)
  const res = await fetch(`${API_BASE}/pilots/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firstName, lastName, email: emailNorm, activity, social, message, lang, consent }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    if (res.status === 409 || body.alreadySubmitted) return { alreadySubmitted: true };
    throw new Error(body.message || `submitCreatorApplication: HTTP ${res.status}`);
  }

  const data = await res.json();
  if (data.alreadySubmitted) return { alreadySubmitted: true };
  return { success: true };
}

export async function submitPilotFeedback(input) {
  const token = await auth.currentUser?.getIdToken?.();
  if (!token) throw new Error('Authentication required');
  const response = await fetch(`${API_BASE}/pilots/${encodeURIComponent(input.pilotId)}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `submitPilotFeedback: HTTP ${response.status}`);
  return data;
}

// ── Admin: list applications ──────────────────────────────────────────────────

export async function listCreatorApplications({ statusFilter = 'all', search = '' } = {}) {
  return _withFirestore(
    async () => {
      let q = query(
        collection(db, 'creatorApplications'),
        orderBy('submittedAt', 'desc'),
        limit(200),
      );
      if (statusFilter && statusFilter !== 'all') {
        q = query(
          collection(db, 'creatorApplications'),
          where('status', '==', statusFilter),
          orderBy('submittedAt', 'desc'),
          limit(200),
        );
      }
      const snap = await getDocs(q);
      let results = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (search.trim()) {
        const s = search.trim().toLowerCase();
        results = results.filter(
          (a) =>
            `${a.firstName} ${a.lastName}`.toLowerCase().includes(s) ||
            a.email?.toLowerCase().includes(s) ||
            a.activity?.toLowerCase().includes(s),
        );
      }
      return results;
    },
    () => {
      let results = [..._mockStore.creatorApplications].sort(
        (a, b) => (b.submittedAt?.seconds || 0) - (a.submittedAt?.seconds || 0),
      );
      if (statusFilter && statusFilter !== 'all') {
        results = results.filter((a) => a.status === statusFilter);
      }
      if (search.trim()) {
        const s = search.trim().toLowerCase();
        results = results.filter(
          (a) =>
            `${a.firstName} ${a.lastName}`.toLowerCase().includes(s) ||
            a.email?.toLowerCase().includes(s) ||
            a.activity?.toLowerCase().includes(s),
        );
      }
      return results;
    },
  );
}

// ── Admin: update application status ─────────────────────────────────────────

export async function updateApplicationStatus(applicationId, status, extraFields = {}) {
  return _withFirestore(
    async () => {
      const ref = doc(db, 'creatorApplications', applicationId);
      await updateDoc(ref, {
        status,
        updatedAt: serverTimestamp(),
        reviewedAt: serverTimestamp(),
        ...extraFields,
      });
      return { success: true };
    },
    () => {
      const idx = _mockStore.creatorApplications.findIndex((a) => a.id === applicationId);
      if (idx === -1) throw new Error('Application not found');
      _mockStore.creatorApplications[idx] = {
        ..._mockStore.creatorApplications[idx],
        status,
        updatedAt: _now(),
        reviewedAt: _now(),
        ...extraFields,
      };
      return { success: true };
    },
  );
}

// ── Admin: direct pilot creation ──────────────────────────────────────────────

function slugify(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);
}

export { slugify };

export async function createDirectPilot({ firstName, lastName, email, activity, lang, notes }) {
  const id = _mockId();
  const data = {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim().toLowerCase(),
    activity: activity?.trim() || '',
    lang: lang || 'fr',
    notes: notes?.trim() || '',
    slug: slugify(`${firstName} ${lastName}`),
    status: 'invited',
    source: 'direct',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  return _withFirestore(
    async () => {
      const ref = await addDoc(collection(db, 'creatorPilots'), data);
      return { success: true, pilotId: ref.id, pilot: { id: ref.id, ...data } };
    },
    () => {
      _mockStore.creatorPilots.push({ id, ...data, createdAt: _now(), updatedAt: _now() });
      return { success: true, pilotId: id, pilot: { id, ...data } };
    },
  );
}

// ── Re-export mock store for testing ─────────────────────────────────────────
export const _getMockStore = () => _mockStore;

// ── Seed mock data for dev/testing ───────────────────────────────────────────
export function seedMockApplications() {
  if (_mockStore.creatorApplications.length > 0) return;
  const baseTime = Date.now() / 1000;
  _mockStore.creatorApplications = [
    {
      id: 'mock-app-1',
      firstName: 'Marie',
      lastName: 'Dupont',
      email: 'marie.dupont@example.com',
      activity: 'Guide de randonnée en montagne',
      social: 'instagram.com/marie_rando',
      message: 'Je veux partager mes randonnées dans les Alpes avec ma communauté.',
      lang: 'fr',
      status: 'pending',
      source: 'web',
      submittedAt: { seconds: baseTime - 3600, toDate: () => new Date((baseTime - 3600) * 1000) },
      updatedAt: { seconds: baseTime - 3600, toDate: () => new Date((baseTime - 3600) * 1000) },
    },
    {
      id: 'mock-app-2',
      firstName: 'James',
      lastName: 'Wilson',
      email: 'james.wilson@example.com',
      activity: 'Woodworking artisan',
      social: 'youtube.com/jameswoodcraft',
      message: 'I make custom furniture and would love to share my process live.',
      lang: 'en',
      status: 'pending',
      source: 'web',
      submittedAt: { seconds: baseTime - 7200, toDate: () => new Date((baseTime - 7200) * 1000) },
      updatedAt: { seconds: baseTime - 7200, toDate: () => new Date((baseTime - 7200) * 1000) },
    },
    {
      id: 'mock-app-3',
      firstName: 'Lucie',
      lastName: 'Bernard',
      email: 'lucie.bernard@example.com',
      activity: 'Chef cuisinière spécialisée pâtisserie',
      social: '',
      message: '',
      lang: 'fr',
      status: 'validated',
      source: 'web',
      submittedAt: { seconds: baseTime - 86400, toDate: () => new Date((baseTime - 86400) * 1000) },
      updatedAt: { seconds: baseTime - 86400, toDate: () => new Date((baseTime - 86400) * 1000) },
    },
    {
      id: 'mock-app-4',
      firstName: 'Thomas',
      lastName: 'Leroy',
      email: 'thomas.leroy@example.com',
      activity: 'Menuisier ébéniste',
      social: 'instagram.com/thomas_bois',
      message: 'Passionné par la création de meubles sur mesure.',
      lang: 'fr',
      status: 'rejected',
      source: 'web',
      submittedAt: { seconds: baseTime - 172800, toDate: () => new Date((baseTime - 172800) * 1000) },
      updatedAt: { seconds: baseTime - 172800, toDate: () => new Date((baseTime - 172800) * 1000) },
    },
  ];
}
