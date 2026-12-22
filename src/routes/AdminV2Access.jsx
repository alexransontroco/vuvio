import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { isAdminEmail } from '../constants/adminEmails.js';
import { adminV2LocalKeys, copyMissingAdminV2Keys } from '../services/adminV2/localDraftTransfer.js';
import { AdminV2PermissionContext } from '../context/AdminV2PermissionContext.jsx';
import { resolveAdminV2Permissions } from '../services/adminV2/permissions.js';
import { sharedWorkspaceEnabled } from '../services/adminV2/sharedWorkspace.js';

const PRIMARY_ADMIN_EMAILS = new Set(['alexandre.ranson@gmail.com', 'christophe.ranson@gmail.com']);

export default function AdminV2Access({ children }) {
  const { user, authLoading, signIn, signInWithGoogle, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [transferStatus, setTransferStatus] = useState('');
  const [claims, setClaims] = useState(null);
  const legacyAdmin = Boolean(user && PRIMARY_ADMIN_EMAILS.has(user.email));
  const canEnterAdminV2 = Boolean(user && isAdminEmail(user.email));
  const permissions = resolveAdminV2Permissions({ claims: claims || {}, email: user?.email, legacyAdmin });
  const authenticatedAdmin = Boolean(canEnterAdminV2 && (legacyAdmin || (sharedWorkspaceEnabled && permissions.role)));
  const onIpOrigin = window.location.hostname === '127.0.0.1';

  useEffect(() => {
    if (!user || !sharedWorkspaceEnabled) { setClaims({}); return; }
    let active = true;
    setClaims(null);
    const claimsResult = typeof user.getIdTokenResult === 'function'
      ? user.getIdTokenResult()
      : Promise.resolve({ claims: {} });
    claimsResult.then(result => { if (active) setClaims(result.claims || {}); }).catch(() => { if (active) setClaims({}); });
    return () => { active = false; };
  }, [user?.uid]);

  useEffect(() => {
    const onMessage = event => {
      if (onIpOrigin && event.origin === 'http://localhost:5191' && event.data?.type === 'admin-v2:drafts-request') {
        const entries = Object.fromEntries(adminV2LocalKeys(localStorage).map(key => [key, localStorage.getItem(key)]));
        event.source?.postMessage({ type: 'admin-v2:drafts-data', entries }, event.origin);
      }
      if (!onIpOrigin && event.origin === 'http://127.0.0.1:5191' && event.source === window.opener && event.data?.type === 'admin-v2:drafts-data') {
        const copied = copyMissingAdminV2Keys(localStorage, event.data.entries);
        setTransferStatus(`${copied} élément(s) locaux transférés. Les éléments déjà présents ici ont été conservés.`);
      }
    };
    window.addEventListener('message', onMessage);
    if (!onIpOrigin && window.opener) window.opener.postMessage({ type: 'admin-v2:drafts-request' }, 'http://127.0.0.1:5191');
    return () => window.removeEventListener('message', onMessage);
  }, [onIpOrigin]);

  if (authLoading || (sharedWorkspaceEnabled && user && claims === null)) return <div className="av2-access" role="status">Restauration de la session Firebase…</div>;
  if (authenticatedAdmin) return <AdminV2PermissionContext.Provider value={permissions}>{children}</AdminV2PermissionContext.Provider>;

  const google = async () => {
    setBusy(true); setError('');
    try { await signInWithGoogle(); }
    catch (cause) { setError(cause.message || 'Connexion Google impossible.'); }
    finally { setBusy(false); }
  };
  const passwordLogin = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try { const result = await signIn(email.trim(), password); if (!result.success) setError(result.error || 'Connexion impossible.'); }
    finally { setBusy(false); }
  };

  return <main className="av2-access"><section className="av2-access-card"><h1>Connexion Admin V2</h1><p>Les données réelles nécessitent un compte Firebase Admin autorisé. Connectez-vous sur cette origine : <strong>{window.location.origin}</strong>.</p>{onIpOrigin && <p><strong>Google Sign-In : utilisez localhost.</strong> Firebase autorise localhost, mais pas 127.0.0.1 pour ce projet. <button onClick={() => { const target = `http://localhost:5191${window.location.pathname}${window.location.search}`; if (!window.open(target, '_blank')) setError('Autorisez l’ouverture de la fenêtre localhost pour transférer les brouillons.'); }}>Ouvrir localhost et transférer mes brouillons</button></p>}{user ? <><p>Compte actuellement connecté : <strong>{user.email || user.uid}</strong>. Ce compte n’est pas dans la liste Admin de l’application.</p><button onClick={logout} disabled={busy}>Déconnecter ce compte</button></> : <><button onClick={google} disabled={busy || onIpOrigin}>Se connecter avec Google</button><form onSubmit={passwordLogin}><label>Email Admin<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} disabled={busy} /></label><label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} disabled={busy} /></label><button type="submit" disabled={busy}>Se connecter avec email</button></form></>}{error && <p role="alert" className="av2-access-error">{error}</p>}{transferStatus && <p role="status">{transferStatus}</p>}<small>Les sessions de localhost et de 127.0.0.1 sont distinctes dans le navigateur. Utilisez toujours la même adresse pour cet Admin.</small></section></main>;
}
