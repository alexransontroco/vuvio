import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import SettingsPageHeader from '../components/SettingsPageHeader.jsx';
import { submitCreatorApplication } from '../services/creatorPilotService.js';
import '../styles/pages/creator-pilot-recruitment.css';

// ── Copy ──────────────────────────────────────────────────────────────────────

const COPY = {
  fr: {
    badge: 'Programme Créateurs Pilotes',
    heroTitle: 'Partagez votre activité en direct sur Vuvio.',
    heroSubtitle: 'Rejoignez les premiers créateurs Vuvio, partagez votre savoir-faire, échangez avec votre communauté en temps réel et contribuez à l\'évolution de la plateforme.',
    heroCta: 'Devenir créateur pilote',
    heroGuide: 'Découvrir le guide',

    benefitsTitle: 'Ce que le programme vous apporte',
    benefits: [
      { title: 'Partagez votre passion', body: 'Faites découvrir votre activité en toute authenticité.' },
      { title: 'Restez naturel', body: 'Pas besoin de montage, de mise en scène ou de montrer votre visage.' },
      { title: 'Des outils simples', body: 'Diffusez depuis votre smartphone et interagissez avec votre communauté depuis le Studio sur ordinateur.' },
      { title: 'Un accompagnement personnalisé', body: 'L\'équipe Vuvio vous aide à préparer votre première diffusion.' },
      { title: 'Participez à l\'évolution de Vuvio', body: 'Vos retours contribuent directement à l\'amélioration de la plateforme.' },
    ],

    featuresTitle: 'Les fonctionnalités créateurs',
    features: [
      'Programmation d\'un Live',
      'Page publique de l\'événement',
      'Lien personnalisé de partage',
      'Inscriptions et rappels des spectateurs',
      'Génération des publications Facebook et Instagram',
      'Génération des Stories',
      'Textes d\'annonce prêts à partager',
      'Diffusion depuis un smartphone',
      'Studio sur ordinateur',
      'Pause et reprise du Live',
      'Statistiques après diffusion',
    ],

    rhythmTitle: 'Votre activité, votre rythme.',
    rhythmBody: 'Vous n\'avez pas besoin de vous transformer en présentateur. Continuez votre activité naturellement, répondez aux questions de temps en temps et utilisez la fonction Pause si vous avez besoin de vous interrompre.',

    stepsTitle: 'Comment ça marche ?',
    steps: [
      { n: '01', title: 'Rejoignez le programme', body: 'Envoyez votre candidature en quelques secondes.' },
      { n: '02', title: 'Préparez votre premier Live', body: 'L\'équipe Vuvio vous accompagne et peut effectuer un test avec vous.' },
      { n: '03', title: 'Invitez votre communauté', body: 'Partagez votre lien personnalisé sur vos réseaux habituels.' },
      { n: '04', title: 'Diffusez et échangez en direct', body: 'Répondez aux questions de vos spectateurs en direct.' },
      { n: '05', title: 'Partagez votre expérience', body: 'Votre retour contribue directement à l\'amélioration de Vuvio.' },
    ],

    formTitle: 'Rejoindre le programme',
    formSubtitle: 'Envoyez-nous votre candidature. L\'équipe Vuvio vous recontactera.',
    firstName: 'Prénom',
    lastName: 'Nom',
    email: 'Adresse email',
    activity: 'Activité principale',
    activityPlaceholder: 'Ex : Guide de randonnée, menuisier, chef cuisinier…',
    social: 'Site Internet ou réseau social',
    socialPlaceholder: 'instagram.com/votre-profil, youtube.com/…',
    message: 'Ce que vous aimeriez partager sur Vuvio',
    messagePlaceholder: 'Racontez brièvement votre activité et ce que vos spectateurs pourraient découvrir…',
    consent: 'J\'accepte que Vuvio utilise ces informations pour étudier ma candidature et me contacter.',
    submit: 'Envoyer ma candidature',
    submitting: 'Envoi en cours…',
    successTitle: 'Candidature reçue !',
    successBody: 'Merci pour votre candidature ! L\'équipe Vuvio prendra contact avec vous pour vous présenter les prochaines étapes du programme.',
    errorRequired: 'Ce champ est requis.',
    errorEmail: 'Email invalide.',
    errorConsent: 'Vous devez accepter les conditions pour candidater.',
    errorGeneric: 'Une erreur est survenue. Réessayez dans un instant.',

    faqTitle: 'Questions fréquentes',
    faq: [
      { q: 'Dois-je posséder du matériel particulier ?', a: 'Non, un smartphone suffit pour commencer. Le guide du créateur vous donnera des conseils optionnels pour améliorer la qualité de vos lives.' },
      { q: 'Dois-je montrer mon visage ?', a: 'Non. Vuvio filme ce que vous voyez, pas qui vous êtes. La caméra est vos yeux, pas votre visage.' },
      { q: 'Dois-je avoir une communauté importante ?', a: 'Non. Nous recrutons des créateurs avec ou sans abonnés existants. Ce qui compte, c\'est l\'authenticité de votre activité.' },
      { q: 'Puis-je utiliser mon ordinateur pendant mon Live ?', a: 'Oui. Le Studio sur vuvio.app/studio vous permet de suivre les échanges et de répondre aux questions depuis votre ordinateur pendant que vous streamez depuis votre téléphone.' },
      { q: 'Puis-je faire une pause pendant ma diffusion ?', a: 'Oui. Vous pouvez interrompre temporairement votre diffusion et reprendre sans créer un nouvel événement.' },
      { q: 'Comment inviter mes spectateurs ?', a: 'Vuvio génère automatiquement vos publications Facebook, Instagram et Stories, avec votre lien personnalisé et les informations de votre événement.' },
      { q: 'Comment obtenir de l\'aide ?', a: 'L\'équipe Vuvio est disponible par email (hello@vuvio.app) et peut effectuer un test avec vous avant votre premier live.' },
    ],

    langToggle: 'EN',
  },
  en: {
    badge: 'Creator Pilot Program',
    heroTitle: 'Share your activity live on Vuvio.',
    heroSubtitle: 'Join the first Vuvio creators, share your know-how, interact with your community in real time and contribute to the evolution of the platform.',
    heroCta: 'Become a pilot creator',
    heroGuide: 'Discover the guide',

    benefitsTitle: 'What the program offers',
    benefits: [
      { title: 'Share your passion', body: 'Let people discover your activity authentically.' },
      { title: 'Stay natural', body: 'No editing, staging, or showing your face required.' },
      { title: 'Simple tools', body: 'Stream from your smartphone and interact with your community from the Studio on your computer.' },
      { title: 'Personalized support', body: 'The Vuvio team helps you prepare your first broadcast.' },
      { title: 'Shape Vuvio', body: 'Your feedback directly contributes to improving the platform.' },
    ],

    featuresTitle: 'Creator features',
    features: [
      'Live scheduling',
      'Public event page',
      'Personalized sharing link',
      'Viewer registrations and reminders',
      'Facebook and Instagram post generation',
      'Story generation',
      'Ready-to-share announcement texts',
      'Stream from a smartphone',
      'Studio on desktop',
      'Pause and resume your live',
      'Post-broadcast statistics',
    ],

    rhythmTitle: 'Your activity, your pace.',
    rhythmBody: 'You don\'t need to become a presenter. Continue your activity naturally, answer questions from time to time and use the Pause feature if you need to step away.',

    stepsTitle: 'How it works',
    steps: [
      { n: '01', title: 'Join the program', body: 'Send your application in a few seconds.' },
      { n: '02', title: 'Prepare your first live', body: 'The Vuvio team guides you and can run a test with you.' },
      { n: '03', title: 'Invite your community', body: 'Share your personalized link on your usual social channels.' },
      { n: '04', title: 'Stream and connect live', body: 'Answer your viewers\' questions in real time.' },
      { n: '05', title: 'Share your experience', body: 'Your feedback directly contributes to improving Vuvio.' },
    ],

    formTitle: 'Join the program',
    formSubtitle: 'Send us your application. The Vuvio team will get back to you.',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Email address',
    activity: 'Main activity',
    activityPlaceholder: 'E.g.: Hiking guide, woodworker, chef…',
    social: 'Website or social media',
    socialPlaceholder: 'instagram.com/your-profile, youtube.com/…',
    message: 'What you\'d like to share on Vuvio',
    messagePlaceholder: 'Briefly describe your activity and what your viewers could discover…',
    consent: 'I agree that Vuvio may use this information to review my application and contact me.',
    submit: 'Send my application',
    submitting: 'Sending…',
    successTitle: 'Application received!',
    successBody: 'Thank you for your application! The Vuvio team will contact you to present the next steps of the program.',
    errorRequired: 'This field is required.',
    errorEmail: 'Invalid email.',
    errorConsent: 'You must accept the terms to apply.',
    errorGeneric: 'An error occurred. Please try again.',

    faqTitle: 'Frequently asked questions',
    faq: [
      { q: 'Do I need special equipment?', a: 'No, a smartphone is enough to start. The creator guide will give you optional tips to improve your live quality.' },
      { q: 'Do I need to show my face?', a: 'No. Vuvio films what you see, not who you are. The camera is your eyes, not your face.' },
      { q: 'Do I need a large following?', a: 'No. We recruit creators with or without existing followers. What matters is the authenticity of your activity.' },
      { q: 'Can I use my computer during my live?', a: 'Yes. The Studio at vuvio.app/studio lets you follow exchanges and answer questions from your computer while you stream from your phone.' },
      { q: 'Can I pause during my broadcast?', a: 'Yes. You can temporarily pause your stream and resume without creating a new event.' },
      { q: 'How do I invite my viewers?', a: 'Vuvio automatically generates your Facebook posts, Instagram content and Stories, with your personalized link and event details.' },
      { q: 'How do I get help?', a: 'The Vuvio team is available by email (hello@vuvio.app) and can run a test with you before your first live.' },
    ],

    langToggle: 'FR',
  },
};

// ── Form ──────────────────────────────────────────────────────────────────────

function ApplicationForm({ t, lang }) {
  const [fields, setFields] = useState({ firstName: '', lastName: '', email: '', activity: '', social: '', message: '', consent: false });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  const set = (k, v) => setFields(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!fields.firstName.trim()) e.firstName = t.errorRequired;
    if (!fields.lastName.trim()) e.lastName = t.errorRequired;
    if (!fields.email.trim()) e.email = t.errorRequired;
    else if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(fields.email.trim())) e.email = t.errorEmail;
    if (!fields.activity.trim()) e.activity = t.errorRequired;
    if (!fields.consent) e.consent = t.errorConsent;
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setErrors({});
    setSubmitting(true);
    setSubmitError('');
    setAlreadySubmitted(false);
    try {
      const result = await submitCreatorApplication({
        firstName: fields.firstName,
        lastName: fields.lastName,
        email: fields.email,
        activity: fields.activity,
        social: fields.social,
        message: fields.message,
        lang: lang || 'fr',
        consent: fields.consent,
      });
      if (result.alreadySubmitted) {
        setAlreadySubmitted(true);
      } else {
        setSubmitted(true);
      }
    } catch (err) {
      console.error('[creator-pilot-application] error:', err);
      setSubmitError(t.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="cpr-form-success">
        <div className="cpr-form-success-check" aria-hidden="true">✓</div>
        <h3>{t.successTitle}</h3>
        <p>{t.successBody}</p>
      </div>
    );
  }

  if (alreadySubmitted) {
    return (
      <div className="cpr-form-success">
        <div className="cpr-form-success-check" style={{ background: 'rgba(255,209,100,0.15)', color: '#ffd164' }} aria-hidden="true">!</div>
        <h3>{lang === 'fr' ? 'Candidature déjà reçue' : 'Application already received'}</h3>
        <p>{lang === 'fr'
          ? 'Nous avons déjà reçu une candidature avec cet email. L\'équipe Vuvio vous recontactera prochainement.'
          : 'We already received an application with this email. The Vuvio team will contact you soon.'}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="cpr-form" noValidate>
      <div className="cpr-form-row">
        <Field label={t.firstName} error={errors.firstName}>
          <input type="text" value={fields.firstName} onChange={e => set('firstName', e.target.value)} autoComplete="given-name" />
        </Field>
        <Field label={t.lastName} error={errors.lastName}>
          <input type="text" value={fields.lastName} onChange={e => set('lastName', e.target.value)} autoComplete="family-name" />
        </Field>
      </div>
      <Field label={t.email} error={errors.email}>
        <input type="email" value={fields.email} onChange={e => set('email', e.target.value)} autoComplete="email" />
      </Field>
      <Field label={t.activity} error={errors.activity}>
        <input type="text" value={fields.activity} onChange={e => set('activity', e.target.value)} placeholder={t.activityPlaceholder} />
      </Field>
      <Field label={t.social}>
        <input type="text" value={fields.social} onChange={e => set('social', e.target.value)} placeholder={t.socialPlaceholder} />
      </Field>
      <Field label={t.message}>
        <textarea rows={3} value={fields.message} onChange={e => set('message', e.target.value)} placeholder={t.messagePlaceholder} />
      </Field>
      <label className={`cpr-form-consent ${errors.consent ? 'is-error' : ''}`}>
        <input type="checkbox" checked={fields.consent} onChange={e => set('consent', e.target.checked)} />
        <span>{t.consent}</span>
      </label>
      {errors.consent && <span className="cpr-form-error">{errors.consent}</span>}
      {submitError && <div className="cpr-form-submit-error">{submitError}</div>}
      <button type="submit" className="cpr-btn-primary" disabled={submitting}>
        {submitting ? t.submitting : t.submit}
      </button>
    </form>
  );
}

function Field({ label, error, children }) {
  return (
    <div className={`cpr-form-field ${error ? 'is-error' : ''}`}>
      <label className="cpr-form-label">{label}</label>
      {children}
      {error && <span className="cpr-form-error">{error}</span>}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function CreatorPilotRecruitmentPage() {
  const [lang, setLang] = useState(() => {
    const stored = localStorage.getItem('vuvio_lang');
    if (stored === 'en' || stored === 'fr') return stored;
    return navigator.language?.startsWith('fr') ? 'fr' : 'en';
  });
  const [openFaq, setOpenFaq] = useState(null);
  const formRef = useRef(null);
  const t = COPY[lang];

  const toggleLang = () => setLang(l => {
    const next = l === 'fr' ? 'en' : 'fr';
    localStorage.setItem('vuvio_lang', next);
    return next;
  });

  const scrollToForm = (e) => {
    e.preventDefault();
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="cpr-root">
      {/* Nav */}
      <nav className="cpr-nav" role="navigation">
        <div className="cpr-nav-start">
          <SettingsPageHeader variant="button" fallbackTo="/profile" className="cpr-nav-back" />
          <a href="/" className="cpr-nav-logo" aria-label="Vuvio">
          <img src="/assets/logo/vuvio-logo.png" alt="Vuvio" width="28" height="28" />
          <span>Vuvio</span>
          </a>
        </div>
        <div className="cpr-nav-actions">
          <button className="cpr-lang-toggle" onClick={toggleLang} aria-label={`Switch to ${t.langToggle}`}>
            {t.langToggle}
          </button>
          <a href="#apply" onClick={scrollToForm} className="cpr-nav-cta">{t.heroCta}</a>
        </div>
      </nav>

      {/* Hero */}
      <section className="cpr-hero" aria-labelledby="cpr-hero-title">
        <div className="cpr-hero-bg" aria-hidden="true" />
        <div className="cpr-hero-inner">
          <span className="cpr-badge" role="note">{t.badge}</span>
          <h1 id="cpr-hero-title" className="cpr-hero-title">{t.heroTitle}</h1>
          <p className="cpr-hero-subtitle">{t.heroSubtitle}</p>
          <div className="cpr-hero-buttons">
            <a href="#apply" onClick={scrollToForm} className="cpr-btn-primary">{t.heroCta}</a>
            <Link to="/creator-guide" className="cpr-btn-ghost">{t.heroGuide}</Link>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="cpr-section" aria-labelledby="cpr-benefits-title">
        <div className="cpr-container">
          <h2 id="cpr-benefits-title" className="cpr-section-title">{t.benefitsTitle}</h2>
          <div className="cpr-benefits-grid">
            {t.benefits.map((b, i) => (
              <div key={i} className="cpr-benefit-card">
                <strong>{b.title}</strong>
                <p>{b.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="cpr-section cpr-section--alt" aria-labelledby="cpr-features-title">
        <div className="cpr-container cpr-features-layout">
          <div className="cpr-features-text">
            <h2 id="cpr-features-title" className="cpr-section-title">{t.featuresTitle}</h2>
            <ul className="cpr-features-list" role="list">
              {t.features.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
          <div className="cpr-features-screen" aria-hidden="true">
            <div className="cpr-screen-placeholder">
              <span>Vuvio</span>
            </div>
          </div>
        </div>
      </section>

      {/* Rhythm */}
      <section className="cpr-section cpr-rhythm" aria-labelledby="cpr-rhythm-title">
        <div className="cpr-container cpr-rhythm-inner">
          <h2 id="cpr-rhythm-title" className="cpr-rhythm-title">{t.rhythmTitle}</h2>
          <p className="cpr-rhythm-body">{t.rhythmBody}</p>
        </div>
      </section>

      {/* Steps */}
      <section className="cpr-section" aria-labelledby="cpr-steps-title">
        <div className="cpr-container">
          <h2 id="cpr-steps-title" className="cpr-section-title">{t.stepsTitle}</h2>
          <ol className="cpr-steps" role="list">
            {t.steps.map((step, i) => (
              <li key={i} className="cpr-step">
                <span className="cpr-step-num" aria-hidden="true">{step.n}</span>
                <div>
                  <strong className="cpr-step-title">{step.title}</strong>
                  <p className="cpr-step-body">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Application Form */}
      <section id="apply" className="cpr-section cpr-section--form" aria-labelledby="cpr-form-title" ref={formRef}>
        <div className="cpr-container cpr-form-container">
          <h2 id="cpr-form-title" className="cpr-section-title">{t.formTitle}</h2>
          <p className="cpr-form-subtitle">{t.formSubtitle}</p>
          <ApplicationForm t={t} lang={lang} />
        </div>
      </section>

      {/* FAQ */}
      <section className="cpr-section" aria-labelledby="cpr-faq-title">
        <div className="cpr-container cpr-faq-container">
          <h2 id="cpr-faq-title" className="cpr-section-title">{t.faqTitle}</h2>
          <div className="cpr-faq" role="list">
            {t.faq.map((item, i) => (
              <div key={i} className="cpr-faq-item" role="listitem">
                <button
                  className={`cpr-faq-q ${openFaq === i ? 'is-open' : ''}`}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  aria-expanded={openFaq === i}
                >
                  <span>{item.q}</span>
                  <span className="cpr-faq-chevron" aria-hidden="true">{openFaq === i ? '−' : '+'}</span>
                </button>
                {openFaq === i && <p className="cpr-faq-a">{item.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="cpr-footer" role="contentinfo">
        <span>© {new Date().getFullYear()} Vuvio</span>
        <div className="cpr-footer-links">
          <Link to="/creator-guide">{lang === 'fr' ? 'Guide du créateur' : 'Creator guide'}</Link>
          <a href="mailto:hello@vuvio.app">hello@vuvio.app</a>
        </div>
      </footer>
    </div>
  );
}
