import { useTranslation } from 'react-i18next';
import { ACTIVITY_CATEGORIES } from '../../../data/activityCategories.js';
import CategoryCard from '../components/CategoryCard.jsx';

export default function StepInterests({ draft, toggleCategory }) {
  const { t } = useTranslation();
  const selectedCount = draft.selectedCategories.length;

  const counterLabel = selectedCount === 0
    ? t('onboarding.interests.counter_zero', 'Aucun sélectionné')
    : t(
        selectedCount === 1
          ? 'onboarding.interests.counter_one'
          : 'onboarding.interests.counter_other',
        { count: selectedCount },
      );

  return (
    <div className="ob-step">
      <header className="ob-step__header">
        <h2 className="ob-step__title">{t('onboarding.interests.title')}</h2>
        <p className="ob-step__sub">{t('onboarding.interests.subtitle')}</p>
      </header>

      <div className="ob-cat-grid">
        {ACTIVITY_CATEGORIES.map((cat) => (
          <CategoryCard
            key={cat.id}
            category={cat}
            label={t(`onboarding.categories.${cat.id}`, cat.label)}
            selected={draft.selectedCategories.includes(cat.id)}
            onToggle={toggleCategory}
          />
        ))}
      </div>

      <p className="ob-cat-counter" aria-live="polite">
        {counterLabel}
      </p>
    </div>
  );
}
