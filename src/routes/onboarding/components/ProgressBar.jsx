import { useTranslation } from 'react-i18next';
import { TOTAL_CONTENT_STEPS } from '../useOnboardingDraft.js';

// Labels for steps 1–5 (index 0 = step 1, index 4 = step 5)
const STEP_LABELS = {
  fr: ['Centres d\'intérêt', 'Activités', 'Équipement', 'Bio', 'Ton univers'],
  en: ['Interests', 'Activities', 'Equipment', 'Bio', 'Your world'],
};

function getStepLabel(step, lang) {
  const labels = STEP_LABELS[lang] || STEP_LABELS.en;
  return labels[step - 1] || '';
}

// Renders TOTAL_CONTENT_STEPS dots. step=0 (cover) renders nothing.
export default function ProgressBar({ step }) {
  const { t, i18n } = useTranslation();
  if (step === 0) return null;

  const activeIndex = step - 1; // 0-indexed
  const label = getStepLabel(step, i18n.language?.split('-')[0] || 'fr');

  return (
    <div
      className="ob-progress"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={TOTAL_CONTENT_STEPS}
      aria-valuenow={step}
      aria-label={t('onboarding.stepXofY', { step, total: TOTAL_CONTENT_STEPS })}
    >
      <div className="ob-progress__label">
        <span className="ob-progress__count">{step} / {TOTAL_CONTENT_STEPS}</span>
        {label && <span className="ob-progress__step-label"> — {label}</span>}
      </div>
      <div className="ob-progress__dots" aria-hidden="true">
        {Array.from({ length: TOTAL_CONTENT_STEPS }).map((_, i) => {
          const state = i < activeIndex ? 'done' : i === activeIndex ? 'active' : 'idle';
          return <span key={i} className={`ob-progress__dot is-${state}`} />;
        })}
      </div>
    </div>
  );
}
