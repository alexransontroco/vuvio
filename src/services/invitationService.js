/**
 * invitationService.js
 * Manages creator pilot invitations.
 * Previews a token through the restricted Cloud Function; clients cannot list invitations.
 *
 * Token creation (createInvitation): Cloud Function with an admin ID token.
 *
 * Token acceptance (acceptInvitationReal): calls Cloud Function POST /api/pilots/accept-invitation.
 * This is the secure path — the CF verifies the auth token and email match server-side.
 *
 * DEMO MODE (?demo=1): acceptInvitationSimulated() does in-memory state only, no backend needed.
 */
import { doc, updateDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../firebase.js';

const isLocalDev = import.meta.env.DEV || ['localhost', '127.0.0.1'].includes(typeof window !== 'undefined' ? window.location.hostname : '');
const isEmulatorMode = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true'
  || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('demo') === '1');

/**
 * Production write guard.
 * Throws if we are connected to the real Firebase project without emulators.
 */
function assertNotProduction() {
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const isIsolatedPreproduction = projectId === 'vuvio-staging-2026' && import.meta.env.VITE_FIREBASE_PREPRODUCTION === 'true';
  if (projectId && !projectId.startsWith('demo-') && !isIsolatedPreproduction && import.meta.env.VITE_USE_FIREBASE_EMULATORS !== 'true') {
    throw new Error(
      'SAFETY: Refusing to write to production Firebase from the browser.\n' +
      'Set VITE_USE_FIREBASE_EMULATORS=true in .env.local and start the emulators,\n' +
      'or use the Cloud Function endpoint instead.'
    );
  }
}

// API base: emulator or production
const API_BASE = isEmulatorMode
  ? '/api'
  : (import.meta.env.VITE_STREAM_API_BASE || '/api');

// ── In-memory mock ────────────────────────────────────────────────────────────

const _mockInvitations = [];
const _sentHistory = []; // in-memory sent history for the session

function _mockId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function _generateToken() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

function _expiresAt() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return Timestamp.fromDate(d);
}

async function _withFirestore(firestoreFn, mockFn) {
  // Refuse direct Firestore writes to real production project without emulators
  assertNotProduction();
  try {
    return await firestoreFn();
  } catch (err) {
    if (isLocalDev) {
      console.warn('[invitationService] Firestore unavailable, using mock store:', err.message);
      return mockFn();
    }
    throw err;
  }
}

// ── Create invitation ─────────────────────────────────────────────────────────

/**
 * Creates a document in `creatorInvitations` via Cloud Function.
 * Token is generated server-side — never on the client.
 * Uses an in-memory mock only in explicit demo mode.
 *
 * Returns { success: true, invitationId, token }
 */
export async function createInvitation({ pilotId, email, lang = 'fr', hasExistingAccount = false, adminIdToken = null }) {
  // Try the Cloud Function first (server-side token generation, dedup, admin-verified)
  if (adminIdToken) {
      const res = await fetch(`${API_BASE}/pilots/invitations/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminIdToken}`,
        },
        body: JSON.stringify({ pilotId, email, lang, hasExistingAccount }),
      });
      const data = await res.json();
      if (res.status === 409 && data.error === 'duplicate') {
        // Return the existing invitation ID without token (we don't expose the old token)
        return { success: true, invitationId: data.invitationId, token: null, duplicate: true };
      }
      if (!res.ok) throw new Error(data.error || data.message || `HTTP ${res.status}`);
      return { success: true, invitationId: data.invitationId, token: data.token };
  }

  if (isDemoMode) {
    console.warn('[invitationService] DEMO MODE — using in-memory mock');
    const token = _generateToken();
    const expiresAt = _expiresAt();
    const id = _mockId();
    _mockInvitations.push({
      id,
      pilotId,
      email: email.trim().toLowerCase(),
      lang,
      hasExistingAccount,
      token,
      status: 'pending',
      expiresAt,
      usedAt: null,
      revokedAt: null,
      createdAt: Timestamp.now(),
    });
    return { success: true, invitationId: id, token };
  }

  throw new Error(
    'createInvitation requires an adminIdToken to call the Cloud Function. ' +
    'Direct Firestore writes are disabled for security.'
  );
}

// ── Look up invitation by token ───────────────────────────────────────────────

export async function getInvitationByToken(token) {
  if (isDemoMode) return _mockInvitations.find((inv) => inv.token === token) || null;
  const response = await fetch(`${API_BASE}/pilots/invitations/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Invitation preview failed: HTTP ${response.status}`);
  return response.json();
}

// ── Validate a token (not expired, not used, not revoked) ─────────────────────

export function isInvitationValid(invitation) {
  if (!invitation) return { valid: false, reason: 'not_found' };
  if (invitation.status === 'used' || invitation.usedAt) return { valid: false, reason: 'used' };
  if (invitation.status === 'revoked' || invitation.revokedAt) return { valid: false, reason: 'revoked' };

  const expiry = invitation.expiresAt?.toDate?.() || (invitation.expiresAt?.seconds ? new Date(invitation.expiresAt.seconds * 1000) : null);
  if (expiry && expiry < new Date()) return { valid: false, reason: 'expired' };

  return { valid: true };
}

// ── Accept invitation (FRONTEND SIMULATION — must be Cloud Function in prod) ──

/**
 * In production this MUST be a Cloud Function to prevent tampering.
 * This simulation is for local development only.
 */
export async function acceptInvitationSimulated(token, userId) {
  const invitation = await getInvitationByToken(token);
  const { valid, reason } = isInvitationValid(invitation);

  if (!valid) {
    throw new Error(`Invitation invalid: ${reason}`);
  }

  return _withFirestore(
    async () => {
      // Mark invitation as used
      await updateDoc(doc(db, 'creatorInvitations', invitation.id), {
        status: 'used',
        usedAt: serverTimestamp(),
        linkedUserId: userId,
      });

      // Update the pilot document
      await updateDoc(doc(db, 'creatorPilots', invitation.pilotId), {
        status: 'active',
        linkedUserId: userId,
        activatedAt: serverTimestamp(),
      });

      return { success: true };
    },
    () => {
      const idx = _mockInvitations.findIndex((inv) => inv.token === token);
      if (idx !== -1) {
        _mockInvitations[idx] = {
          ..._mockInvitations[idx],
          status: 'used',
          usedAt: Timestamp.now(),
          linkedUserId: userId,
        };
      }
      return { success: true };
    },
  );
}

// ── Accept invitation via Cloud Function (REAL, non-simulation) ──────────────

/**
 * Calls the Cloud Function to accept an invitation.
 * The CF verifies:
 *   - Firebase Auth token (user must be logged in)
 *   - Invitation token is valid, not expired/used/revoked
 *   - Performs atomic batch write (invitation → used, pilot → active, pilots/{uid} → set)
 *
 * @param {string} token - invitation token from URL
 * @param {import('firebase/auth').User} user - Firebase auth user
 */
export async function acceptInvitationReal(token, user) {
  if (!user) throw new Error('User must be logged in to accept an invitation');

  let idToken;
  try {
    idToken = await user.getIdToken();
  } catch (err) {
    throw new Error(`Could not get auth token: ${err.message}`);
  }

  const res = await fetch(`${API_BASE}/pilots/accept-invitation`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${idToken}`,
    },
    body: JSON.stringify({ token }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const reason = body.error || body.message || `HTTP ${res.status}`;
    throw new Error(`Invitation acceptance failed: ${reason}`);
  }

  const data = await res.json();
  if (!data.success) throw new Error('Invitation acceptance returned unexpected response');
  return { success: true };
}

// ── Revoke invitation ─────────────────────────────────────────────────────────

export async function revokeInvitation(invitationId, adminIdToken = null) {
  // Try Cloud Function first
  if (adminIdToken) {
    try {
      const res = await fetch(`${API_BASE}/pilots/invitations/revoke`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminIdToken}`,
        },
        body: JSON.stringify({ invitationId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      return { success: true };
    } catch (err) {
      if (!isLocalDev) throw err;
      console.warn('[invitationService] CF revoke unavailable, using mock:', err.message);
    }
  }

  // Local dev fallback
  if (isLocalDev) {
    const idx = _mockInvitations.findIndex((inv) => inv.id === invitationId);
    if (idx !== -1) {
      _mockInvitations[idx] = {
        ..._mockInvitations[idx],
        status: 'revoked',
        revokedAt: Timestamp.now(),
      };
    }
    return { success: true };
  }

  throw new Error('revokeInvitation requires adminIdToken to call the Cloud Function.');
}

// ── Renew invitation ──────────────────────────────────────────────────────────

export async function renewInvitation(invitationId, adminIdToken = null) {
  if (adminIdToken) {
    try {
      const res = await fetch(`${API_BASE}/pilots/invitations/renew`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminIdToken}`,
        },
        body: JSON.stringify({ invitationId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return { success: true, token: data.token };
    } catch (err) {
      if (!isLocalDev) throw err;
      console.warn('[invitationService] CF renew unavailable, using mock:', err.message);
    }
  }

  if (isLocalDev) {
    const idx = _mockInvitations.findIndex((inv) => inv.id === invitationId);
    if (idx !== -1) {
      const newToken = _generateToken();
      const newExpiry = _expiresAt();
      _mockInvitations[idx] = {
        ..._mockInvitations[idx],
        token: newToken,
        expiresAt: newExpiry,
        status: 'pending',
        revokedAt: null,
      };
      return { success: true, token: newToken };
    }
    return { success: false };
  }

  throw new Error('renewInvitation requires adminIdToken to call the Cloud Function.');
}

// ── Sent history (in-memory, for TEST MODE simulation) ───────────────────────

export function recordSentEmail({ email, lang, token, type, customMessage }) {
  _sentHistory.unshift({
    id: _mockId(),
    email,
    lang,
    token,
    type,
    customMessage,
    sentAt: new Date().toISOString(),
    mode: 'TEST',
  });
  console.info('[invitationService] TEST MODE — email would be sent:', {
    to: email,
    type,
    lang,
    joinUrl: token ? `https://vuvio.app/join?token=${token}` : null,
  });
}

export function getSentHistory() {
  return [..._sentHistory];
}

// ── Mock store for testing ────────────────────────────────────────────────────
export const _getMockInvitations = () => _mockInvitations;
