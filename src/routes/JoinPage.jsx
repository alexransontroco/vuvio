/**
 * JoinPage — /join?token=X
 * Handles creator pilot invitation acceptance.
 */
import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getInvitationByToken, isInvitationValid, acceptInvitationSimulated, acceptInvitationReal } from '../services/invitationService.js';

const ACCENT = '#00C9FF';

function statusMessage(reason, lang = 'fr') {
  const messages = {
    fr: {
      not_found: { title: 'Lien invalide', body: 'Ce lien d\'invitation n\'existe pas ou a été révoqué.' },
      expired: { title: 'Lien expiré', body: 'Ce lien d\'invitation a expiré. Les invitations sont valables 7 jours. Contactez-nous pour en obtenir un nouveau.' },
      used: { title: 'Lien déjà utilisé', body: 'Ce lien d\'invitation a déjà été utilisé. Si vous avez besoin d\'aide, contactez-nous.' },
      revoked: { title: 'Lien révoqué', body: 'Ce lien d\'invitation a été révoqué. Contactez-nous si vous pensez qu\'il s\'agit d\'une erreur.' },
    },
    en: {
      not_found: { title: 'Invalid link', body: 'This invitation link does not exist or has been revoked.' },
      expired: { title: 'Link expired', body: 'This invitation link has expired. Invitations are valid for 7 days. Contact us to get a new one.' },
      used: { title: 'Link already used', body: 'This invitation link has already been used. Contact us if you need help.' },
      revoked: { title: 'Link revoked', body: 'This invitation link has been revoked. Contact us if you think this is a mistake.' },
    },
  };
  return (messages[lang] || messages.fr)[reason] || { title: 'Lien invalide', body: 'Une erreur est survenue.' };
}

export default function JoinPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const isDemoMode = searchParams.get('demo') === '1' || import.meta.env.VITE_DEMO_MODE === 'true';

  const [state, setState] = useState('loading'); // loading | valid | invalid | activating | activated | error
  const [invitation, setInvitation] = useState(null);
  const [invalidReason, setInvalidReason] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [lang, setLang] = useState(() => {
    const stored = localStorage.getItem('vuvio_lang');
    if (stored === 'en' || stored === 'fr') return stored;
    return navigator.language?.startsWith('fr') ? 'fr' : 'en';
  });

  useEffect(() => {
    if (!token) {
      setState('invalid');
      setInvalidReason('not_found');
      return;
    }

    async function checkToken() {
      try {
        const inv = await getInvitationByToken(token);
        const { valid, reason } = isInvitationValid(inv);
        if (!valid) {
          setInvalidReason(reason);
          setState('invalid');
          return;
        }
        setInvitation(inv);
        // Set lang from invitation if available
        if (inv.lang) setLang(inv.lang);
        setState('valid');
      } catch (err) {
        console.error('[JoinPage] token check failed:', err);
        setErrorMsg(lang === 'fr' ? 'Une erreur est survenue. Réessayez dans un instant.' : 'An error occurred. Please try again.');
        setState('error');
      }
    }

    checkToken();
  }, [token]);

  async function handleActivate() {
    if (!user) {
      // Store token in session and redirect to signup
      sessionStorage.setItem('pending_invitation_token', token);
      navigate(`/signup?redirect=${encodeURIComponent(`/join?token=${token}`)}`);
      return;
    }

    setState('activating');
    try {
      if (isDemoMode) {
        // DEMO MODE: use simulation (no backend required)
        console.warn('[JoinPage] DEMO MODE — using acceptInvitationSimulated');
        await acceptInvitationSimulated(token, user.uid);
      } else {
        // Real mode: call Cloud Function (emulator or prod)
        await acceptInvitationReal(token, user);
      }
      setState('activated');
    } catch (err) {
      console.error('[JoinPage] accept invitation failed:', err);
      setErrorMsg(lang === 'fr'
        ? `Une erreur est survenue lors de l'activation : ${err.message}`
        : `An error occurred during activation: ${err.message}`);
      setState('error');
    }
  }

  const isFr = lang === 'fr';

  const containerStyle = {
    minHeight: '100dvh',
    background: '#0D1B2A',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px 16px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    color: '#e2e8f0',
  };

  const cardStyle = {
    background: '#111f2e',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: '40px 36px',
    maxWidth: 480,
    width: '100%',
    textAlign: 'center',
  };

  const logoStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 10,
    textDecoration: 'none',
    marginBottom: 32,
  };

  if (state === 'loading') {
    return (
      <div style={containerStyle}>
        <div style={cardStyle}>
          <a href="/" style={logoStyle}>
            <img src="/assets/logo/vuvio-logo.png" alt="Vuvio" width="32" height="32" />
            <span style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>Vuvio</span>
          </a>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 15 }}>
            {isFr ? 'Vérification du lien…' : 'Verifying link…'}
          </p>
        </div>
      </div>
    );
  }

  if (state === 'invalid') {
    const { title, body } = statusMessage(invalidReason, lang);
    return (
      <div style={containerStyle}>
        <div style={cardStyle}>
          <a href="/" style={logoStyle}>
            <img src="/assets/logo/vuvio-logo.png" alt="Vuvio" width="32" height="32" />
            <span style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>Vuvio</span>
          </a>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,100,100,0.12)', border: '1px solid rgba(255,100,100,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: 24 }}>
            ✕
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 12 }}>{title}</h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6, marginBottom: 24 }}>{body}</p>
          <a
            href="mailto:hello@vuvio.app"
            style={{ display: 'inline-block', padding: '12px 24px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}
          >
            {isFr ? 'Contacter l\'équipe' : 'Contact the team'}
          </a>
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div style={containerStyle}>
        <div style={cardStyle}>
          <a href="/" style={logoStyle}>
            <img src="/assets/logo/vuvio-logo.png" alt="Vuvio" width="32" height="32" />
            <span style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>Vuvio</span>
          </a>
          <p style={{ color: '#ff7070', fontSize: 14, marginBottom: 20 }}>{errorMsg}</p>
          <button onClick={() => window.location.reload()} style={{ padding: '12px 24px', borderRadius: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)', fontSize: 14, cursor: 'pointer' }}>
            {isFr ? 'Réessayer' : 'Try again'}
          </button>
        </div>
      </div>
    );
  }

  if (state === 'activated') {
    return (
      <div style={containerStyle}>
        <div style={cardStyle}>
          <a href="/" style={logoStyle}>
            <img src="/assets/logo/vuvio-logo.png" alt="Vuvio" width="32" height="32" />
            <span style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>Vuvio</span>
          </a>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: `${ACCENT}18`, border: `1px solid ${ACCENT}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: 24, color: ACCENT }}>
            ✓
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
            {isFr ? 'Statut pilote activé !' : 'Pilot status activated!'}
          </h1>
          <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 1.6, marginBottom: 28 }}>
            {isFr
              ? 'Bienvenue dans le programme créateurs Vuvio. Commencez par lire le guide pour programmer votre premier Live.'
              : 'Welcome to the Vuvio creator program. Start by reading the guide to schedule your first Live.'}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Link
              to="/creator-guide"
              style={{ display: 'block', padding: '14px 32px', background: `linear-gradient(135deg, ${ACCENT}, #0096cc)`, color: '#0a1628', fontSize: 15, fontWeight: 700, textDecoration: 'none', borderRadius: 10 }}
            >
              {isFr ? 'Lire le guide créateur' : 'Read the creator guide'}
            </Link>
            <Link
              to="/watch"
              style={{ display: 'block', padding: '12px 28px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.65)', fontSize: 14, fontWeight: 600, textDecoration: 'none', borderRadius: 10 }}
            >
              {isFr ? 'Explorer Vuvio' : 'Explore Vuvio'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // State: valid — show the invitation card
  const emailMatches = user && invitation && user.email?.toLowerCase() === invitation.email?.toLowerCase();

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <a href="/" style={logoStyle}>
          <img src="/assets/logo/vuvio-logo.png" alt="Vuvio" width="32" height="32" />
          <span style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>Vuvio</span>
        </a>

        <div style={{ display: 'inline-block', padding: '5px 14px', background: `${ACCENT}12`, border: `1px solid ${ACCENT}33`, borderRadius: 100, fontSize: 11, fontWeight: 700, color: ACCENT, letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 24 }}>
          {isFr ? 'Invitation Créateur Pilote' : 'Creator Pilot Invitation'}
        </div>

        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#fff', marginBottom: 12, lineHeight: 1.2 }}>
          {isFr ? 'Vous avez été invité !' : 'You\'ve been invited!'}
        </h1>

        <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 1.65, marginBottom: 28 }}>
          {isFr
            ? 'Rejoignez les premiers créateurs Vuvio et commencez à partager votre activité en direct.'
            : 'Join the first Vuvio creators and start sharing your activity live.'}
        </p>

        {user && !emailMatches && (
          <div style={{ background: 'rgba(255,180,0,0.08)', border: '1px solid rgba(255,180,0,0.25)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: 13, color: 'rgba(255,180,0,0.9)', textAlign: 'left' }}>
            {isFr
              ? `Cette invitation est destinée à ${invitation?.email}. Vous êtes connecté avec un autre compte.`
              : `This invitation is for ${invitation?.email}. You are logged in with a different account.`}
          </div>
        )}

        {state === 'activating' ? (
          <p style={{ color: ACCENT, fontSize: 14 }}>{isFr ? 'Activation en cours…' : 'Activating…'}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {user ? (
              <button
                onClick={handleActivate}
                disabled={!emailMatches && !!invitation?.email}
                style={{
                  padding: '14px 32px',
                  background: `linear-gradient(135deg, ${ACCENT}, #0096cc)`,
                  color: '#0a1628',
                  fontSize: 15,
                  fontWeight: 700,
                  border: 'none',
                  borderRadius: 10,
                  cursor: emailMatches || !invitation?.email ? 'pointer' : 'not-allowed',
                  opacity: emailMatches || !invitation?.email ? 1 : 0.5,
                }}
              >
                {isFr ? 'Activer mon statut pilote' : 'Activate my pilot status'}
              </button>
            ) : (
              <>
                <a
                  href={`/signup?redirect=${encodeURIComponent(`/join?token=${token}`)}`}
                  style={{ display: 'block', padding: '14px 32px', background: `linear-gradient(135deg, ${ACCENT}, #0096cc)`, color: '#0a1628', fontSize: 15, fontWeight: 700, textDecoration: 'none', borderRadius: 10 }}
                >
                  {isFr ? 'Créer mon compte Vuvio' : 'Create my Vuvio account'}
                </a>
                <a
                  href={`/login?redirect=${encodeURIComponent(`/join?token=${token}`)}`}
                  style={{ display: 'block', padding: '12px 28px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.65)', fontSize: 14, fontWeight: 600, textDecoration: 'none', borderRadius: 10 }}
                >
                  {isFr ? 'J\'ai déjà un compte' : 'I already have an account'}
                </a>
              </>
            )}
            <Link
              to="/creator-guide"
              style={{ display: 'block', padding: '10px', color: `${ACCENT}`, fontSize: 13, fontWeight: 600, textDecoration: 'none', opacity: 0.8 }}
            >
              {isFr ? 'Consulter le guide du créateur' : 'View the creator guide'}
            </Link>
          </div>
        )}
      </div>

      <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.2)', marginTop: 16, textAlign: 'center' }}>
        {isFr ? 'Des questions ? ' : 'Questions? '}
        <a href="mailto:hello@vuvio.app" style={{ color: ACCENT, textDecoration: 'none' }}>hello@vuvio.app</a>
      </p>
    </div>
  );
}
