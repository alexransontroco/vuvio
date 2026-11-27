import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Sparkle, X } from 'lucide-react';
import { ACTIVITY_CATEGORIES } from '../../../data/activityCategories.js';
import ActivityTile from '../components/ActivityTile.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { ACTIVITY_IMAGES } from '../data/categoryImages.js';

// Build the full universe of activities with provenance.
function buildActivityUniverse(selectedCategoryIds, customActivities) {
  const out = [];
  const seen = new Set();
  // Selected-category subcategories first (prioritized).
  for (const cat of ACTIVITY_CATEGORIES) {
    if (!selectedCategoryIds.includes(cat.id)) continue;
    for (const sub of cat.subcategories) {
      const key = sub.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ name: sub, icon: cat.icon, color: cat.color, categoryId: cat.id });
    }
  }
  // Then rest.
  for (const cat of ACTIVITY_CATEGORIES) {
    if (selectedCategoryIds.includes(cat.id)) continue;
    for (const sub of cat.subcategories) {
      const key = sub.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ name: sub, icon: cat.icon, color: cat.color, categoryId: cat.id });
    }
  }
  // Custom (user-added) activities last.
  for (const name of customActivities) {
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, icon: Sparkle, color: 'var(--vuvio-cyan)', categoryId: null, custom: true });
  }
  return out;
}

function normalize(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export default function StepActivities({ draft, toggleActivity, addCustomActivity }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');

  const universe = useMemo(
    () => buildActivityUniverse(draft.selectedCategories, draft.customActivities),
    [draft.selectedCategories, draft.customActivities],
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return universe;
    const q = normalize(query);
    return universe.filter((a) => normalize(a.name).includes(q));
  }, [universe, query]);

  const canAddFree = query.trim().length >= 2
    && !universe.some((a) => normalize(a.name) === normalize(query));

  // Séparer sélectionnées et suggestions (non sélectionnées)
  const selectedActivities = useMemo(
    () => universe.filter((a) => draft.activities.includes(a.name)),
    [universe, draft.activities],
  );

  const suggestions = useMemo(() => {
    if (query.trim()) return filtered.filter((a) => !draft.activities.includes(a.name));
    return universe.filter((a) => !draft.activities.includes(a.name)).slice(0, 12);
  }, [universe, filtered, draft.activities, query]);

  return (
    <div className="ob-step">
      <header className="ob-step__header">
        <h2 className="ob-step__title">{t('onboarding.activities.title')}</h2>
        <p className="ob-step__sub">{t('onboarding.activities.subtitle')}</p>
      </header>

      <SearchBar
        value={query}
        onChange={setQuery}
        placeholder={t('onboarding.activities.searchPlaceholder')}
      />

      {canAddFree && (
        <button
          type="button"
          className="ob-act-add-free"
          onClick={() => {
            addCustomActivity(query.trim());
            setQuery('');
          }}
        >
          <Plus size={14} strokeWidth={2.5} />
          {t('onboarding.activities.addFree', { name: query.trim() })}
        </button>
      )}

      {/* Section : activités sélectionnées */}
      {selectedActivities.length > 0 && (
        <section className="ob-act-selected-section">
          <h3 className="ob-act-section__title">
            {t('onboarding.activities.myActivities', 'Mes activités')} ({selectedActivities.length})
          </h3>
          <div className="ob-act-selected-pills">
            {selectedActivities.map((a) => {
              const Icon = a.icon;
              return (
                <button
                  key={a.name}
                  type="button"
                  className="ob-act-selected-pill"
                  style={{ '--cat-color': a.color || 'var(--vuvio-cyan)' }}
                  onClick={() => toggleActivity(a.name)}
                  aria-pressed={true}
                >
                  {Icon && (
                    <span className="ob-act-selected-pill__icon" aria-hidden="true">
                      <Icon size={11} strokeWidth={2} />
                    </span>
                  )}
                  <span>{t(`onboarding.activityNames.${a.name}`, a.name)}</span>
                  <span className="ob-act-selected-pill__remove" aria-hidden="true">
                    <X size={12} strokeWidth={2.5} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Section : suggestions */}
      {suggestions.length > 0 ? (
        <section className="ob-act-suggestions-section">
          <h3 className="ob-act-section__title">
            {query.trim()
              ? t('onboarding.activities.searchResults', 'Résultats')
              : t('onboarding.activities.suggestions', 'Suggestions pour toi')}
          </h3>
          <div className="ob-act-sugg-grid">
            {suggestions.map((a) => (
              <ActivitySuggestionCard
                key={a.name}
                activity={a}
                onToggle={() => toggleActivity(a.name)}
              />
            ))}
          </div>
        </section>
      ) : !canAddFree && query.trim() ? (
        <p className="ob-step__empty">{t('onboarding.activities.noResults')}</p>
      ) : null}
    </div>
  );
}

// Mini card pour chaque suggestion d'activité
function ActivitySuggestionCard({ activity, onToggle }) {
  const { t } = useTranslation();
  const imgSrc = ACTIVITY_IMAGES[activity.name];
  const Icon = activity.icon;
  const displayName = t(`onboarding.activityNames.${activity.name}`, activity.name);

  return (
    <button
      type="button"
      className="ob-act-sugg-card"
      style={{ '--cat-color': activity.color || 'var(--vuvio-cyan)' }}
      onClick={onToggle}
    >
      <div className="ob-act-sugg-card__visual" aria-hidden="true">
        {imgSrc ? (
          <img src={imgSrc} alt="" className="ob-act-sugg-card__img" />
        ) : (
          <span className="ob-act-sugg-card__icon">
            {Icon && <Icon size={18} strokeWidth={1.8} />}
          </span>
        )}
        <span className="ob-act-sugg-card__overlay" />
      </div>
      <span className="ob-act-sugg-card__label">{displayName}</span>
    </button>
  );
}
