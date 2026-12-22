import { ChevronLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';

export default function SettingsPageHeader({ title, fallbackTo = '/profile', variant = 'header', className = '' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const goBack = () => {
    if (location.key === 'default') navigate(fallbackTo, { replace: true });
    else navigate(-1);
  };

  if (variant === 'button') {
    return (
      <button type="button" className={className} onClick={goBack} aria-label={t('common.back')}>
        <ChevronLeft size={20} strokeWidth={1.9} />
      </button>
    );
  }

  return (
    <header className="support-page-header">
      <button type="button" onClick={goBack} aria-label={t('common.back')}>
        <ChevronLeft size={20} strokeWidth={1.9} />
      </button>
      <h1>{title}</h1>
      <span aria-hidden="true" />
    </header>
  );
}
