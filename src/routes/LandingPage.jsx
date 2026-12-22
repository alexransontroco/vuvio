import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';
import '../styles/pages/landing.css';

const COPY = {
  fr: {
    // Nav
    navLinks: [
      { label: 'Comment ça marche', href: '#comment' },
      { label: 'Créateurs', href: '#createurs' },
      { label: "L'équipe", href: '#equipe' },
    ],
    notify: 'Découvrir Vuvio',

    // Hero
    badge: 'Vuvio est disponible en bêta',
    h1White: 'Le live filme la personne.',
    h1Cyan: "Vuvio filme ce qu'elle voit.",
    heroSubtitle:
      'Découvrez des passions, des métiers et des lieux à travers les yeux de ceux qui les vivent.',
    discoverCta: 'Découvrir Vuvio\u00a0→',
    discoverNote: 'Accessible à tous, dès maintenant.',
    waitlistTitle: "Suivez l'aventure Vuvio",

    // Form
    emailLabel: 'Votre adresse e-mail',
    ctaNotify: 'Me tenir informé',
    formNote: 'Une confirmation, puis un seul e-mail au lancement.\u00a0',
    privacyLink: 'Confidentialité',

    // Form states
    invalidEmail: 'Saisissez une adresse e-mail valide.',
    challengeNeeded: 'Validez la vérification avant de continuer.',
    success: "C'est noté. Nous vous préviendrons au lancement.",
    technicalError: "L'inscription a échoué. Réessayez dans un instant.",
    remove: 'Retirer mon inscription',
    removed: 'Votre adresse a été retirée.',

    // Univers
    universTitle: 'Un monde à vivre, pas à faire défiler.',
    universSubtitle:
      "Des passions, des métiers et des lieux à découvrir. Autant de façons d'explorer le monde autrement.",
    experiences: [
      {
        tag: 'OUTDOOR & AVENTURE',
        title: 'Sur le terrain.',
        image: '/pitch-assets/Cycliste.jpg',
      },
      {
        tag: 'ARTISANAT & SAVOIR-FAIRE',
        title: "Dans l'atelier.",
        image: '/assets/pov/05_cabinetmaker.jpg',
      },
      {
        tag: 'TERRITOIRES & VOYAGE',
        title: 'Partout sur Terre.',
        image: '/pitch-assets/Guide.jpg',
      },
    ],

    // Comment ça marche
    howOverline: 'COMMENT ÇA MARCHE',
    howTitle: 'Repérez. Entrez. Échangez.',
    steps: [
      {
        num: '01',
        title: 'Repérez sur le globe',
        body: 'Un atlas vivant des lives en cours, partout dans le monde. Filtrez par passion ou par lieu.',
        image: '/assets/landing/screens/globe.jpg',
      },
      {
        num: '02',
        title: 'Entrez dans le live',
        body: 'Voyez par leurs yeux\u00a0: leur regard, leur rythme, leur terrain. Comme si vous y étiez.',
        image: '/assets/landing/screens/live-moto.jpg',
      },
      {
        num: '03',
        title: 'Échangez en direct',
        body: "Suivez le créateur, posez vos questions, partagez le moment pendant qu'il se passe.",
        image: '/assets/landing/screens/live-cuisine.jpg',
      },
    ],

    // Créateurs
    creatorsOverline: 'POUR LES CRÉATEURS',
    creatorsTitle: "Votre métier mérite d'être vu.",
    creatorsText:
      "Artisan, guide, sportif ou passionné\u00a0: montrez ce que vous faites, comme vous le voyez. Nous commençons avec les métiers de l\u2019artisanat.",
    creatorsLabel: '● Votre atelier, visible sur le globe',
    checkItems: [
      {
        title: 'Filmez avec votre téléphone',
        body: 'En vue subjective\u00a0: on voit votre geste, pas votre visage.',
      },
      {
        title: 'Apparaissez sur la carte',
        body: 'Chaque live est géolocalisé\u00a0: on vous découvre là où vous êtes.',
      },
      {
        title: 'Partagez votre savoir-faire',
        body: "Une communauté curieuse, qui vient pour apprendre et pour vivre l'expérience.",
      },
    ],
    creatorsCta: 'Rejoindre la bêta créateurs',
    creatorsContact: 'hello@vuvio.app',

    // Équipe
    teamOverline: "L'ÉQUIPE",
    teamTitle:
      'Un frère et une sœur, une même envie\u00a0: redécouvrir le monde.',
    founders: [
      {
        name: 'Alexandre Ranson',
        role: 'Cofondateur · Produit & technologie',
        image: '/assets/avatars/alexvuv.png',
      },
      {
        name: 'Cécilia Ranson',
        role: 'Cofondatrice · Marketing, stratégie & partenariats',
        image: '/assets/avatars/ceciliaimagevuv.jpeg',
      },
    ],

    // Final CTA
    finalTitle: "Le monde, vu de l'intérieur.",
    finalSubtitle: 'Rejoignez tous ceux qui explorent le monde autrement.',
    finalContact: 'Créateurs, marques, partenaires\u00a0:',

    // Footer
    footerCopy: '© 2026 Vuvio · Paris',
    footerPrivacy: 'Confidentialité',
    footerContact: 'Contact',
  },

  en: {
    navLinks: [
      { label: 'How it works', href: '#comment' },
      { label: 'Creators', href: '#createurs' },
      { label: 'Team', href: '#equipe' },
    ],
    notify: 'Discover Vuvio',

    badge: 'Vuvio is now in beta',
    h1White: 'Live streams film the person.',
    h1Cyan: 'Vuvio films what they see.',
    heroSubtitle:
      'Discover passions, professions and places through the eyes of the people who experience them.',
    discoverCta: 'Discover Vuvio\u00a0→',
    discoverNote: 'Open to everyone, right now.',
    waitlistTitle: 'Follow the Vuvio journey',

    emailLabel: 'Your email address',
    ctaNotify: 'Keep me updated',
    formNote: 'One confirmation, then one email at launch.\u00a0',
    privacyLink: 'Privacy',

    invalidEmail: 'Enter a valid email address.',
    challengeNeeded: 'Complete the verification before continuing.',
    success: "You're on the list. We'll notify you at launch.",
    technicalError: 'Signup failed. Please try again shortly.',
    remove: 'Remove my signup',
    removed: 'Your address has been removed.',

    universTitle: 'A world to live, not to scroll.',
    universSubtitle:
      'Passions, crafts, and places to discover. As many ways to explore the world differently.',
    experiences: [
      {
        tag: 'OUTDOOR & ADVENTURE',
        title: 'On the field.',
        image: '/pitch-assets/Cycliste.jpg',
      },
      {
        tag: 'CRAFTS & KNOW-HOW',
        title: 'In the workshop.',
        image: '/assets/pov/05_cabinetmaker.jpg',
      },
      {
        tag: 'TERRITORIES & TRAVEL',
        title: 'Everywhere on Earth.',
        image: '/pitch-assets/Guide.jpg',
      },
    ],

    howOverline: 'HOW IT WORKS',
    howTitle: 'Spot. Enter. Connect.',
    steps: [
      {
        num: '01',
        title: 'Spot on the globe',
        body: 'A living atlas of ongoing streams, anywhere in the world. Filter by passion or location.',
        image: '/assets/landing/screens/globe.jpg',
      },
      {
        num: '02',
        title: 'Enter the live',
        body: 'See through their eyes: their gaze, their pace, their terrain. Like being there.',
        image: '/assets/landing/screens/live-moto.jpg',
      },
      {
        num: '03',
        title: 'Connect in real time',
        body: 'Follow the creator, ask questions, share the moment as it happens.',
        image: '/assets/landing/screens/live-cuisine.jpg',
      },
    ],

    creatorsOverline: 'FOR CREATORS',
    creatorsTitle: 'Your craft deserves to be seen.',
    creatorsText:
      'Artisan, guide, athlete or enthusiast: show what you do, the way you see it. We start with traditional crafts.',
    creatorsLabel: '● Your workshop, visible on the globe',
    checkItems: [
      {
        title: 'Film with your phone',
        body: 'First-person view: they see your gesture, not your face.',
      },
      {
        title: 'Appear on the map',
        body: 'Every live is geolocated: people discover you where you are.',
      },
      {
        title: 'Share your expertise',
        body: 'A curious community, there to learn and live the experience.',
      },
    ],
    creatorsCta: 'Join the creator beta',
    creatorsContact: 'hello@vuvio.app',

    teamOverline: 'THE TEAM',
    teamTitle: 'A brother and sister, one shared vision: rediscovering the world.',
    founders: [
      {
        name: 'Alexandre Ranson',
        role: 'Co-founder · Product & technology',
        image: '/assets/avatars/alexvuv.png',
      },
      {
        name: 'Cécilia Ranson',
        role: 'Co-founder · Marketing, strategy & partnerships',
        image: '/assets/avatars/ceciliaimagevuv.jpeg',
      },
    ],

    finalTitle: 'The world, from the inside.',
    finalSubtitle: 'Join everyone exploring the world differently.',
    finalContact: 'Creators, brands, partners:',

    footerCopy: '© 2026 Vuvio · Paris',
    footerPrivacy: 'Privacy',
    footerContact: 'Contact',
  },
};

export default function LandingPage() {
  const navigate = useNavigate();
  const { language, setLanguage } = useLanguage();

  const lang = language === 'fr' ? 'fr' : 'en';
  const t = COPY[lang];

  // ── Form state ──────────────────────────────────────────────────────────────
  const emailRef = useRef(null);
  const emailFinalRef = useRef(null);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [subscription, setSubscription] = useState(null);

  // ── Turnstile — two independent widgets sharing one token ────────────────────
  const widgetRef = useRef(null);
  const widgetRef2 = useRef(null);
  const turnstileIdRef = useRef(null);
  const turnstileId2Ref = useRef(null);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [hasInteractedFinal, setHasInteractedFinal] = useState(false);
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

  // ── SEO title ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const prev = document.title;
    document.title = 'Vuvio — Explorez le monde en vue subjective';
    return () => { document.title = prev; };
  }, []);

  // ── Turnstile script + widget init ──────────────────────────────────────────
  useEffect(() => {
    if (!siteKey) return;
    let active = true;

    const renderWidgets = () => {
      if (!active || !window.turnstile) return;

      if (widgetRef.current && !turnstileIdRef.current) {
        turnstileIdRef.current = window.turnstile.render(widgetRef.current, {
          sitekey: siteKey,
          theme: 'dark',
          size: 'flexible',
          callback: setTurnstileToken,
          'expired-callback': () => setTurnstileToken(''),
          'error-callback': () => setTurnstileToken(''),
        });
      }

      if (widgetRef2.current && !turnstileId2Ref.current) {
        turnstileId2Ref.current = window.turnstile.render(widgetRef2.current, {
          sitekey: siteKey,
          theme: 'dark',
          size: 'flexible',
          callback: setTurnstileToken,
          'expired-callback': () => setTurnstileToken(''),
          'error-callback': () => setTurnstileToken(''),
        });
      }
    };

    let script = document.getElementById('vuvio-turnstile-script');
    if (!script) {
      script = document.createElement('script');
      script.id = 'vuvio-turnstile-script';
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', renderWidgets);
    renderWidgets();

    return () => {
      active = false;
      script.removeEventListener('load', renderWidgets);
      if (turnstileIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileIdRef.current);
      }
      if (turnstileId2Ref.current && window.turnstile) {
        window.turnstile.remove(turnstileId2Ref.current);
      }
      turnstileIdRef.current = null;
      turnstileId2Ref.current = null;
    };
  }, [siteKey]);

  const resetChallenge = () => {
    setTurnstileToken('');
    if (turnstileIdRef.current && window.turnstile) {
      window.turnstile.reset(turnstileIdRef.current);
    }
    if (turnstileId2Ref.current && window.turnstile) {
      window.turnstile.reset(turnstileId2Ref.current);
    }
  };

  // ── Waitlist submit ──────────────────────────────────────────────────────────
  const submitWaitlist = async (event) => {
    event.preventDefault();
    if (status === 'loading') return;

    const normalized = email.trim().toLowerCase();
    if (
      !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(normalized) ||
      normalized.length > 254
    ) {
      setStatus('error');
      setMessage(t.invalidEmail);
      return;
    }

    if (!turnstileToken) {
      setStatus('error');
      setMessage(siteKey ? t.challengeNeeded : t.technicalError);
      setHasInteracted(true);
      setHasInteractedFinal(true);
      return;
    }

    setStatus('loading');
    setMessage('');

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalized,
          locale: lang,
          website: event.currentTarget.elements.website?.value ?? '',
          turnstileToken,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.code || 'network');
      setSubscription(
        result.entryId && result.unsubscribeToken ? result : null,
      );
      setStatus('success');
      setMessage(t.success);
      setEmail('');
    } catch (error) {
      setStatus('error');
      setMessage(
        error.message === 'invalid_email'
          ? t.invalidEmail
          : error.message === 'challenge_failed'
            ? t.challengeNeeded
            : t.technicalError,
      );
    } finally {
      resetChallenge();
    }
  };

  const removeSubscription = async () => {
    if (!subscription) return;
    setStatus('loading');
    try {
      const response = await fetch('/api/waitlist/subscription', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryId: subscription.entryId,
          token: subscription.unsubscribeToken,
        }),
      });
      if (!response.ok) throw new Error('network');
      setSubscription(null);
      setStatus('idle');
      setMessage(t.removed);
    } catch {
      setStatus('error');
      setMessage(t.technicalError);
    }
  };

  const enterApp = () => navigate('/watch');

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    setHasInteracted(true);
    setHasInteractedFinal(true);
    if (status === 'error') {
      setStatus('idle');
      setMessage('');
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div className="vl">
      {/* ── A. Header ─────────────────────────────────────────────────────── */}
      <header className="vl__header">
        <div className="vl__header-inner">
          <a className="vl__wordmark" href="/" aria-label="Vuvio — Accueil">
            <img src="/assets/logo/vuvio-logo-trimmed.png" alt="" />
            <span>Vuvio</span>
          </a>

          <nav className="vl__nav" aria-label="Navigation principale">
            {t.navLinks.map((link) => (
              <a key={link.href} className="vl__nav-link" href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="vl__header-right">
            <button
              type="button"
              className="vl__header-cta"
              onClick={enterApp}
            >
              {t.notify}
            </button>

            <div
              className="vl__lang"
              role="group"
              aria-label="Langue / Language"
            >
              <button
                type="button"
                className={`vl__lang-btn${lang === 'fr' ? ' is-active' : ''}`}
                onClick={() => setLanguage('fr')}
              >
                FR
              </button>
              <span className="vl__lang-sep" aria-hidden="true">·</span>
              <button
                type="button"
                className={`vl__lang-btn${lang === 'en' ? ' is-active' : ''}`}
                onClick={() => setLanguage('en')}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── B. Hero ───────────────────────────────────────────────────────── */}
      <section className="vl__hero" aria-label="Hero">
        {/* Zone globe — hauteur autonome */}
        <div className="vl__cover-top">
          <div className="vl__cover-bg" aria-hidden="true">
            <picture>
              <source srcSet="/images/landing/globe-cover.webp" type="image/webp" />
              <img
                src="/images/landing/globe-cover.png"
                alt=""
                fetchpriority="high"
              />
            </picture>
            <div className="vl__cover-gradient" />
          </div>
          {/* Marque : symbole + nom — ancrée en bas du globe */}
          <div className="vl__cover-brand" aria-label="Vuvio">
            <img
              className="vl__cover-symbol"
              src="/assets/logo/vuvio-logo-trimmed.png"
              alt=""
              aria-hidden="true"
            />
            <span className="vl__cover-name" aria-hidden="true">Vuvio</span>
          </div>
        </div>

        {/* Contenu — fond sombre, espacements généreux */}
        <div className="vl__cover-content">
          {/* Badge texte simple */}
          <p className="vl__badge-text">{t.badge}</p>

          {/* H1 split */}
          <h1 className="vl__h1">
            <span className="vl__h1-white">{t.h1White}</span>
            <span className="vl__h1-cyan">{t.h1Cyan}</span>
          </h1>

          <p className="vl__hero-subtitle">{t.heroSubtitle}</p>

          {/* CTA principal — accès direct à l'app */}
          <button
            type="button"
            className="vl__cta vl__cta--wide"
            onClick={enterApp}
          >
            {t.discoverCta}
          </button>
          <p className="vl__discover-note">{t.discoverNote}</p>

          {/* Section secondaire — suivi e-mail */}
          <div className="vl__waitlist">
            <p className="vl__waitlist-title">{t.waitlistTitle}</p>

            <form
              className="vl__form"
              onSubmit={submitWaitlist}
              noValidate
            >
              <label className="vl__sr-only" htmlFor="hero-email">
                {t.emailLabel}
              </label>
              <input
                id="hero-email"
                ref={emailRef}
                className="vl__input"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={t.emailLabel}
                value={email}
                onFocus={() => setHasInteracted(true)}
                onChange={handleEmailChange}
                aria-invalid={
                  status === 'error' && message === t.invalidEmail
                }
                aria-describedby="hero-form-msg"
              />
              <input
                className="vl__honeypot"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />
              <button
                type="submit"
                className="vl__cta vl__cta--outline"
                disabled={status === 'loading'}
              >
                {status === 'loading' ? (
                  <span className="vl__spinner" aria-hidden="true" />
                ) : (
                  t.ctaNotify
                )}
              </button>
            </form>

            {/* Turnstile widget — hero */}
            <div
              ref={widgetRef}
              className={`vl__challenge${hasInteracted ? ' is-visible' : ''}`}
            />

            {/* Feedback */}
            <p
              id="hero-form-msg"
              className={`vl__form-msg${status === 'error' ? ' is-error' : ''}`}
              role="status"
              aria-live="polite"
            >
              {message}
            </p>

            {subscription && (
              <button
                type="button"
                className="vl__text-link"
                onClick={removeSubscription}
                disabled={status === 'loading'}
              >
                {t.remove}
              </button>
            )}

            {/* Note confidentialité */}
            <p className="vl__form-note">
              {t.formNote}
              <Link
                to="/privacy"
                className="vl__text-link vl__text-link--underline"
              >
                {t.privacyLink}
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── C. Univers ────────────────────────────────────────────────────── */}
      <section className="vl__univers">
        <div className="vl__univers-head">
          <h2 className="vl__section-title">{t.universTitle}</h2>
          <p className="vl__section-sub">{t.universSubtitle}</p>
        </div>

        <div className="vl__univers-grid">
          {t.experiences.map((exp) => (
            <figure key={exp.tag} className="vl__uni-card">
              <img src={exp.image} alt="" loading="lazy" />
              <div className="vl__live-badge" aria-label="En direct">
                <span className="vl__dot vl__dot--sm" aria-hidden="true" />
                LIVE
              </div>
              <figcaption className="vl__uni-caption">
                <span className="vl__uni-tag">{exp.tag}</span>
                <span className="vl__uni-title">{exp.title}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── D. Comment ça marche ──────────────────────────────────────────── */}
      <section className="vl__how" id="comment" aria-labelledby="how-title">
        <div className="vl__how-inner">
          <span className="vl__overline">{t.howOverline}</span>
          <h2 className="vl__section-title" id="how-title">
            {t.howTitle}
          </h2>

          <div className="vl__steps">
            {t.steps.map((step) => (
              <div key={step.num} className="vl__step">
                <div className="vl__step-screen">
                  <img src={step.image} alt="" loading="lazy" />
                </div>
                <span className="vl__step-num">{step.num}</span>
                <h3 className="vl__step-title">{step.title}</h3>
                <p className="vl__step-body">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── E. Créateurs ──────────────────────────────────────────────────── */}
      <section className="vl__creators" id="createurs" aria-labelledby="creators-title">
        <div className="vl__creators-inner">
          {/* Photo atelier */}
          <div className="vl__creators-photo-wrap">
            <div className="vl__creators-photo">
              <img
                src="/pitch-assets/cabinetmaker.jpg"
                alt="Artisan dans son atelier"
                loading="lazy"
              />
            </div>
            <div className="vl__creators-label">
              <span aria-hidden="true">●</span>
              {t.creatorsLabel.replace('●', '').trim()}
            </div>
          </div>

          {/* Copy */}
          <div className="vl__creators-copy">
            <span className="vl__overline">{t.creatorsOverline}</span>
            <h2
              className="vl__section-title"
              id="creators-title"
            >
              {t.creatorsTitle}
            </h2>
            <p className="vl__creators-text">{t.creatorsText}</p>

            <ul className="vl__checklist" role="list">
              {t.checkItems.map((item) => (
                <li key={item.title} className="vl__check-item">
                  <div className="vl__check-icon" aria-hidden="true">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 8.5l3.5 3.5 6.5-7"
                        stroke="#2DE2E6"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div className="vl__check-text">
                    <strong>{item.title}</strong>
                    <p>{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <button
              type="button"
              className="vl__cta vl__cta--full"
              onClick={enterApp}
            >
              {t.creatorsCta}
            </button>

            <a
              href={`mailto:${t.creatorsContact}`}
              className="vl__creators-email"
            >
              {t.creatorsContact}
            </a>
          </div>
        </div>
      </section>

      {/* ── F. Équipe ─────────────────────────────────────────────────────── */}
      <section className="vl__team" id="equipe" aria-labelledby="team-title">
        <div className="vl__team-card">
          <span className="vl__overline">{t.teamOverline}</span>
          <h2 className="vl__section-title" id="team-title">
            {t.teamTitle}
          </h2>

          <div className="vl__members">
            {t.founders.map((f) => (
              <div key={f.name} className="vl__member">
                <div className="vl__member-portrait">
                  <img
                    src={f.image}
                    alt={f.name}
                    loading="lazy"
                  />
                </div>
                <div className="vl__member-info">
                  <strong className="vl__member-name">{f.name}</strong>
                  <p className="vl__member-role">{f.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── G. Appel final ────────────────────────────────────────────────── */}
      <section className="vl__final" aria-labelledby="final-title">
        <h2 className="vl__final-title" id="final-title">
          {t.finalTitle}
        </h2>
        <p className="vl__final-sub">{t.finalSubtitle}</p>

        {/* CTA principal — accès direct */}
        <button
          type="button"
          className="vl__cta vl__cta--wide"
          onClick={enterApp}
        >
          {t.discoverCta}
        </button>

        {/* Formulaire final — même logique, deuxième instance */}
        <form
          className="vl__form vl__form--final"
          onSubmit={submitWaitlist}
          noValidate
        >
          <label className="vl__sr-only" htmlFor="final-email">
            {t.emailLabel}
          </label>
          <input
            id="final-email"
            ref={emailFinalRef}
            className="vl__input"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t.emailLabel}
            value={email}
            onFocus={() => setHasInteractedFinal(true)}
            onChange={handleEmailChange}
            aria-invalid={status === 'error' && message === t.invalidEmail}
            aria-describedby="final-form-msg"
          />
          <input
            className="vl__honeypot"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />
          <button
            type="submit"
            className="vl__cta vl__cta--outline"
            disabled={status === 'loading'}
          >
            {status === 'loading' ? (
              <span className="vl__spinner" aria-hidden="true" />
            ) : (
              t.ctaNotify
            )}
          </button>
        </form>

        {/* Turnstile widget — final */}
        <div
          ref={widgetRef2}
          className={`vl__challenge${hasInteractedFinal ? ' is-visible' : ''}`}
        />

        <p
          id="final-form-msg"
          className={`vl__form-msg${status === 'error' ? ' is-error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {message}
        </p>

        {subscription && (
          <button
            type="button"
            className="vl__text-link"
            onClick={removeSubscription}
            disabled={status === 'loading'}
          >
            {t.remove}
          </button>
        )}

        <p className="vl__final-contact">
          <span>{t.finalContact}</span>{' '}
          <a href="mailto:hello@vuvio.app" className="vl__contact-email">
            hello@vuvio.app
          </a>
        </p>
      </section>

      {/* ── H. Footer ─────────────────────────────────────────────────────── */}
      <footer className="vl__footer">
        <span className="vl__footer-copy">{t.footerCopy}</span>
        <nav className="vl__footer-links" aria-label="Liens footer">
          <Link to="/privacy" className="vl__footer-link">
            {t.footerPrivacy}
          </Link>
          <a href="mailto:hello@vuvio.app" className="vl__footer-link">
            {t.footerContact}
          </a>
        </nav>
        <div className="vl__lang vl__lang--footer" role="group" aria-label="Langue">
          <button
            type="button"
            className={`vl__lang-btn${lang === 'fr' ? ' is-active' : ''}`}
            onClick={() => setLanguage('fr')}
          >
            FR
          </button>
          <span className="vl__lang-sep" aria-hidden="true">·</span>
          <button
            type="button"
            className={`vl__lang-btn${lang === 'en' ? ' is-active' : ''}`}
            onClick={() => setLanguage('en')}
          >
            EN
          </button>
        </div>
      </footer>
    </div>
  );
}
