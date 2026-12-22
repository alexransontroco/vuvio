import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SettingsPageHeader from '../components/SettingsPageHeader.jsx';
import { CHAPTERS } from '../data/creatorPilotGuideChapters.js';
import { usePilotStatus } from '../hooks/usePilotStatus.js';
import '../styles/pages/creator-pilot-guide.css';

const COPY = {
  fr: {
    badge: 'Guide du Créateur',
    title: 'Créer et diffuser un Live sur Vuvio',
    subtitle: 'Avec Vuvio, vous n\'avez pas besoin de mettre en scène votre quotidien ou de vous transformer en présentateur. Partagez votre activité, transmettez votre savoir-faire et échangez en direct avec les personnes qui s\'y intéressent.',
    toc: 'Chapitres',
    langToggle: 'EN',
    back: '← Vuvio',
    stepsLabel: 'Étapes',
    tipLabel: 'Conseil',
    warningLabel: 'Important',
    formatsLabel: 'Formats disponibles',
    contactLabel: 'Contact',
    ctaTitle: 'Pas encore créateur pilote ?',
    ctaBody: 'Découvrez le programme et rejoignez les premiers créateurs Vuvio.',
    ctaButton: 'Devenir créateur pilote',
    ctaTitlePilot: 'Prêt à programmer votre premier Live ?',
    ctaBodyPilot: 'Accédez à votre profil pour programmer un événement et partager votre lien personnalisé.',
    ctaButtonPilot: 'Accéder à mon profil →',
    openStudio: 'Ouvrir le Studio →',
    chapters: CHAPTERS.fr,
  },
  en: {
    badge: 'Creator Guide',
    title: 'Creating and streaming a Live on Vuvio',
    subtitle: 'With Vuvio, you don\'t need to stage your daily life or become a presenter. Share your activity, pass on your know-how and interact live with people who are interested in it.',
    toc: 'Chapters',
    langToggle: 'FR',
    back: '← Vuvio',
    stepsLabel: 'Steps',
    tipLabel: 'Tip',
    warningLabel: 'Important',
    formatsLabel: 'Available formats',
    contactLabel: 'Contact',
    ctaTitle: 'Not a pilot creator yet?',
    ctaBody: 'Discover the program and join the first Vuvio creators.',
    ctaButton: 'Become a pilot creator',
    ctaTitlePilot: 'Ready to schedule your first Live?',
    ctaBodyPilot: 'Go to your profile to schedule an event and share your personalized link.',
    ctaButtonPilot: 'Go to my profile →',
    openStudio: 'Open Studio →',
    chapters: CHAPTERS.en,
  },
};

const GUIDE_SCREENSHOTS = {
  invitation: {
    src: '/assets/creator-guide/invitation-mobile.png',
    caption: { fr: 'Invitation personnelle', en: 'Personal invitation' },
  },
  signup: {
    src: '/assets/creator-guide/account-signup-mobile.png',
    caption: { fr: 'Création du compte', en: 'Account creation' },
  },
  onboarding: {
    src: '/assets/creator-guide/profile-onboarding-mobile.png',
    caption: { fr: 'Première étape du profil', en: 'First profile step' },
  },
  mobileApp: {
    src: '/assets/creator-guide/mobile-app-mobile.png',
    caption: { fr: 'Vuvio ouvert dans le navigateur mobile', en: 'Vuvio open in a mobile browser' },
  },
  schedule: {
    src: '/assets/creator-guide/schedule-form-mobile.png',
    caption: { fr: 'Programmation du Live', en: 'Scheduling a live' },
  },
  config: {
    src: '/assets/creator-guide/event-config-mobile.png',
    caption: { fr: 'Description, durée et visibilité', en: 'Description, duration and visibility' },
  },
  event: {
    src: '/assets/creator-guide/scheduled-event-mobile.png',
    caption: { fr: 'Page de l’événement avec le bouton Partager', en: 'Event page with the Share button' },
  },
  start: {
    src: '/assets/creator-guide/start-live-menu-mobile.png',
    caption: { fr: 'Actions de démarrage depuis le profil', en: 'Start actions from the profile' },
  },
  studio: {
    src: '/assets/creator-guide/studio-no-live-desktop.png',
    caption: { fr: 'Studio en attente d’un Live actif', en: 'Studio waiting for an active live' },
    wide: true,
  },
  recap: {
    src: '/assets/creator-guide/live-recap-demo-mobile.png',
    caption: { fr: 'Live Recap avec chiffres fictifs ; replay en attente', en: 'Live Recap with fictional figures; replay pending' },
  },
  feedback: {
    src: '/assets/creator-guide/feedback-mobile.png',
    caption: { fr: 'Questionnaire après un Live pilote', en: 'Feedback form after a pilot Live' },
  },
};

function GuideScreenshot({ name, lang }) {
  const names = Array.isArray(name) ? name : [name];
  const screenshots = names.map(key => GUIDE_SCREENSHOTS[key]).filter(Boolean);
  if (!screenshots.length) return null;
  return (
    <div className={`cpg-screenshot-gallery${screenshots.length > 1 ? ' cpg-screenshot-gallery--multiple' : ''}`}>
      {screenshots.map(screenshot => (
        <figure key={screenshot.src} className={`cpg-screenshot${screenshot.wide ? ' cpg-screenshot--wide' : ''}`}>
          <img src={screenshot.src} alt={screenshot.caption[lang]} loading="lazy" />
          <figcaption>{screenshot.caption[lang]}</figcaption>
        </figure>
      ))}
    </div>
  );
}

// ── Chapter component ─────────────────────────────────────────────────────────

function Chapter({ chapter, index, t, lang }) {
  const renderBody = (text) =>
    text.split('\n\n').map((para, i) => {
      const html = para
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br/>');
      return <p key={i} className="cpg-para" dangerouslySetInnerHTML={{ __html: html }} />;
    });

  return (
    <article id={`ch-${chapter.id}`} className="cpg-chapter" aria-labelledby={`ch-title-${chapter.id}`}>
      <h2 id={`ch-title-${chapter.id}`} className="cpg-chapter-title">
        <span className="cpg-chapter-num" aria-label={`${lang === 'fr' ? 'Chapitre' : 'Chapter'} ${index + 1}`}>{String(index + 1).padStart(2, '0')}</span>
        {chapter.title}
      </h2>

      {renderBody(chapter.body)}

      {chapter.steps && (
        <div className="cpg-steps">
          <strong className="cpg-steps-label">{t.stepsLabel}</strong>
          <ol className="cpg-steps-list">
            {chapter.steps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </div>
      )}

      {chapter.formats && (
        <div className="cpg-formats">
          <strong className="cpg-steps-label">{t.formatsLabel}</strong>
          <ul className="cpg-formats-list" role="list">
            {chapter.formats.map((f, i) => (
              <li key={i}>
                <span className="cpg-format-label">{f.label}</span>
                <span className="cpg-format-size">{f.size}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {chapter.contacts && (
        <ul className="cpg-contacts" role="list">
          {chapter.contacts.map((c, i) => (
            <li key={i}>
              <span className="cpg-contact-key">{c.label}</span>
              <span className="cpg-contact-val">{c.value}</span>
            </li>
          ))}
        </ul>
      )}

      {chapter.tip && (
        <aside className="cpg-tip" role="note">
          <strong>{t.tipLabel}</strong>
          {chapter.tip}
        </aside>
      )}

      {chapter.warning && (
        <aside className="cpg-warning" role="alert">
          <strong>{t.warningLabel}</strong>
          {chapter.warning}
        </aside>
      )}

      <GuideScreenshot name={chapter.screenshot} lang={lang} />
    </article>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function CreatorPilotGuidePage() {
  const [lang, setLang] = useState(() => {
    const stored = localStorage.getItem('vuvio_lang');
    if (stored === 'en' || stored === 'fr') return stored;
    return navigator.language?.startsWith('fr') ? 'fr' : 'en';
  });
  const [activeChapter, setActiveChapter] = useState(null);
  const { isPilot } = usePilotStatus();
  const t = COPY[lang];

  const scrollToChapter = (id) => {
    const el = document.getElementById(`ch-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveChapter(id);
    }
  };

  // Track active chapter on scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter(e => e.isIntersecting);
        if (visible.length > 0) {
          const id = visible[0].target.id.replace('ch-', '');
          setActiveChapter(id);
        }
      },
      { rootMargin: '-20% 0px -70% 0px', threshold: 0 }
    );
    t.chapters.forEach(ch => {
      const el = document.getElementById(`ch-${ch.id}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [lang]);

  return (
    <div className="cpg-root">
      {/* Nav */}
      <nav className="cpg-nav" role="navigation" aria-label="Guide navigation">
        <div className="cpg-nav-start">
          <SettingsPageHeader variant="button" fallbackTo="/profile" className="cpg-nav-back" />
          <a href="/" className="cpg-nav-logo" aria-label="Vuvio">
          <img src="/assets/logo/vuvio-logo.png" alt="Vuvio" width="22" height="22" />
          <span>Vuvio</span>
          </a>
        </div>
        <span className="cpg-nav-title">{t.badge}</span>
        <button className="cpg-lang" onClick={() => setLang(l => {
          const next = l === 'fr' ? 'en' : 'fr';
          localStorage.setItem('vuvio_lang', next);
          return next;
        })} aria-label="Change language">
          {t.langToggle}
        </button>
      </nav>

      <div className="cpg-layout">
        {/* Sidebar TOC */}
        <aside className="cpg-toc" aria-label="Table des matières">
          <strong className="cpg-toc-label">{t.toc}</strong>
          <nav>
            {t.chapters.map((ch, i) => (
              <button
                key={ch.id}
                className={`cpg-toc-btn ${activeChapter === ch.id ? 'is-active' : ''}`}
                onClick={() => scrollToChapter(ch.id)}
              >
                <span className="cpg-toc-num">{String(i + 1).padStart(2, '0')}</span>
                <span>{ch.title}</span>
              </button>
            ))}
          </nav>
          <Link to="/studio" className="cpg-toc-studio">
            {t.openStudio}
          </Link>
        </aside>

        {/* Main */}
        <main className="cpg-main" id="cpg-main">
          <span className="cpg-badge" role="note">{t.badge}</span>
          <h1 className="cpg-title">{t.title}</h1>
          <p className="cpg-intro">{t.subtitle}</p>

          <div className="cpg-chapters">
            {t.chapters.map((ch, i) => (
              <Chapter key={ch.id} chapter={ch} index={i} t={t} lang={lang} />
            ))}
          </div>

          {/* CTA */}
          <div className="cpg-cta" role="complementary">
            {isPilot ? (
              <>
                <h2 className="cpg-cta-title">{t.ctaTitlePilot}</h2>
                <p className="cpg-cta-body">{t.ctaBodyPilot}</p>
                <Link to="/profile" className="cpg-cta-btn">{t.ctaButtonPilot}</Link>
              </>
            ) : (
              <>
                <h2 className="cpg-cta-title">{t.ctaTitle}</h2>
                <p className="cpg-cta-body">{t.ctaBody}</p>
                <Link to="/creators" className="cpg-cta-btn">{t.ctaButton}</Link>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
