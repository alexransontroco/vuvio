import { sendEmailVerification } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { loadTractionSources } from '../services/adminV2/traction.js';
import { loadFinancialData } from '../services/adminV2/finance.js';

const label = source => source?.status === 'ready' ? 'Lecture vérifiée' : source?.error?.permission ? 'Permission refusée' : source?.status === 'error' ? 'Source indisponible' : 'Vérification en cours';

export default function AdminV2AuthStatus() {
  const { user, logout } = useAuth();
  const [state, setState] = useState({ status: 'loading', claims: null, sources: {}, finance: null, error: null });
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState('');

  useEffect(() => {
    let live = true;
    setState({ status: 'loading', claims: null, sources: {}, finance: null, error: null });
    Promise.all([
      user.getIdTokenResult(),
      loadTractionSources({ ids: ['analyticsEvents', 'waitlist'], waitlistPeriod: 'all' }),
      loadFinancialData(user),
    ]).then(([tokenResult, sources, finance]) => {
      if (live) setState({ status: 'ready', claims: { admin: tokenResult.claims.admin === true, emailVerified: tokenResult.claims.email_verified === true }, sources, finance, error: null });
    }).catch(error => { if (live) setState(current => ({ ...current, status: 'error', error: error.message })); });
    return () => { live = false; };
  }, [user, revision]);

  const refresh = useCallback(async () => {
    setAction('Actualisation du compte…');
    try { await user.reload(); await user.getIdToken(true); setRevision(value => value + 1); setAction(''); }
    catch (error) { setAction(`Actualisation impossible : ${error.message}`); }
  }, [user]);
  const verify = async () => {
    setAction('Envoi en cours…');
    try { await sendEmailVerification(user); setAction('Email de vérification envoyé. Ouvrez le lien puis actualisez le statut.'); }
    catch (error) { setAction(`Envoi impossible : ${error.message}`); }
  };

  const emailVerified = state.claims?.emailVerified || user.emailVerified;
  const claimAdmin = state.claims?.admin;
  const eligible = claimAdmin || emailVerified;
  return <section className="av2-auth-status" aria-label="Authentification et permissions Admin"><div><strong>Compte : {user.email || user.uid}</strong><span>Firebase : {state.status === 'loading' ? 'vérification…' : claimAdmin ? 'claim Admin' : emailVerified ? 'email vérifié' : 'email non vérifié'} · Firestore : {label(state.sources.analyticsEvents)} · Waitlist : {label(state.sources.waitlist)} · Finance : {state.finance?.status || 'vérification en cours'}</span>{!eligible && state.status !== 'loading' && <small>Les règles Firestore exigent un email vérifié ou un claim Admin. Vérifiez votre adresse puis actualisez le statut.</small>}{state.sources.analyticsEvents?.error && <small>Firestore : {state.sources.analyticsEvents.error.message}</small>}{state.sources.waitlist?.error && <small>Waitlist : {state.sources.waitlist.error.message}</small>}{state.finance?.error && <small>Finance : {state.finance.error}</small>}{state.error && <small>{state.error}</small>}{action && <small role="status">{action}</small>}</div><div className="av2-auth-actions">{!emailVerified && !claimAdmin && <button onClick={verify}>Vérifier l’email</button>}<button onClick={refresh}>Actualiser le statut</button><button onClick={logout}>Déconnexion</button></div></section>;
}
