import { BookOpen, ChevronRight, FileText, Globe2, HelpCircle, Info, Languages, LogIn, Settings, UserPlus, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../context/LanguageContext.jsx';
import BrandMark from '../components/BrandMark.jsx';
import LanguageSheet from '../components/LanguageSheet.jsx';

const informationLinks = [
  { to: '/settings', label: 'common.settings', icon: Settings },
  { to: '/creator-guide', label: 'creatorPilot.guide', icon: BookOpen },
  {
    to: '/creators',
    label: 'creatorPilot.becomeCreator',
    fallbackLabel: { en: 'Become a Creator', fr: 'Devenir créateur' },
    icon: UserPlus,
  },
  { action: 'language', label: 'settings.items.appLanguage', icon: Languages },
  { to: '/help', label: 'settings.items.whatIsVuvio', icon: Info, state: { scrollTo: 'what-is-vuvio' } },
  { to: '/help', label: 'settings.items.helpCenter', icon: HelpCircle },
  { to: '/guidelines', label: 'settings.items.communityGuidelines', icon: BookOpen },
  { to: '/terms', label: 'settings.items.terms', icon: FileText },
  { to: '/privacy', label: 'settings.items.privacyPolicy', icon: Globe2 },
];

export default function GuestProfilePage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [showLanguageSheet, setShowLanguageSheet] = useState(false);

  return (
    <section className="screen-scroll guest-profile-screen" aria-label={t('profile.title')}>
      <header className="guest-profile-header">
        <BrandMark size={30} showName useLegacy />
        <h1>{t('profile.title')}</h1>
      </header>

      <div className="guest-profile-content">
        <div className="guest-profile-card">
          <div className="guest-profile-avatar" aria-hidden="true"><UserRound size={25} strokeWidth={1.7} /></div>
          <h2>{t('profile.guestTitle')}</h2>
          <p>{t('profile.guestBody')}</p>
          <div className="guest-profile-actions">
            <Link to="/signup" state={{ returnTo: '/profile' }} className="guest-profile-action guest-profile-action--primary">
              <UserPlus size={17} />
              <span>{t('auth.signup.title')}</span>
            </Link>
            <Link to="/login" state={{ returnTo: '/profile' }} className="guest-profile-action">
              <LogIn size={17} />
              <span>{t('auth.login.title')}</span>
            </Link>
          </div>
        </div>

        <nav className="guest-profile-links" aria-label={t('profile.informationLinks')}>
          {informationLinks.map(({ to, label, fallbackLabel, icon: Icon, state, action }) => {
            const translatedLabel = t(label, fallbackLabel ? { defaultValue: fallbackLabel[language] } : undefined);
            return action === 'language' ? (
            <button key={label} type="button" onClick={() => setShowLanguageSheet(true)}>
              <Icon size={18} />
              <span>{translatedLabel}</span>
              <ChevronRight className="guest-profile-link-chevron" size={16} aria-hidden="true" />
            </button>
          ) : (
            <Link key={label} to={to} state={state}>
              <Icon size={18} />
              <span>{translatedLabel}</span>
              <ChevronRight className="guest-profile-link-chevron" size={16} aria-hidden="true" />
            </Link>
            );
          })}
        </nav>
      </div>
      {showLanguageSheet ? <LanguageSheet onClose={() => setShowLanguageSheet(false)} /> : null}
    </section>
  );
}
