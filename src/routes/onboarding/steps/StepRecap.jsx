import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Pencil, User } from 'lucide-react';
import { ACTIVITY_CATEGORIES } from '../../../data/activityCategories.js';
import EquipmentVisual from '../../../components/equipment/EquipmentVisual.jsx';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut' } },
};

export default function StepRecap({ draft, onGoto }) {
  const { t } = useTranslation();

  const catsSelected = useMemo(
    () => ACTIVITY_CATEGORIES.filter((c) => draft.selectedCategories.includes(c.id)),
    [draft.selectedCategories],
  );

  const activityMeta = useMemo(() => {
    const map = {};
    for (const cat of ACTIVITY_CATEGORIES) {
      for (const sub of cat.subcategories) {
        map[sub] = { icon: cat.icon, color: cat.color };
      }
    }
    return map;
  }, []);

  // Sous-titre du profil : cat1 · cat2 · ...
  const catLine = catsSelected.map((c) => t(`onboarding.categories.${c.id}`, c.label)).join(' · ');
  const displayName = draft.displayName.trim() || null;
  const initials = displayName
    ? displayName.split(/\s+/).map((w) => w[0]).join('').toUpperCase().slice(0, 2)
    : null;

  const emptyText = t('onboarding.recap.empty', 'Non renseigné');

  return (
    <motion.div className="ob-step ob-step--recap" variants={container} initial="hidden" animate="show">
      {/* Grande carte profil synthèse */}
      <motion.div className="ob-recap-profile-card" variants={item}>
        <div className="ob-recap-profile-card__top">
          {draft.avatarPreview ? (
            <img src={draft.avatarPreview} className="ob-recap-profile-card__avatar" alt="" />
          ) : (
            <div className="ob-recap-profile-card__avatar ob-recap-profile-card__avatar--empty" aria-hidden="true">
              {initials
                ? <span className="ob-recap-profile-card__initials">{initials}</span>
                : <User size={22} strokeWidth={1.6} />}
            </div>
          )}
          <div className="ob-recap-profile-card__meta">
            <p className="ob-recap-profile-card__name">
              {displayName || t('onboarding.recap.nameFallback', 'Profil Vuvio')}
            </p>
            {catLine && <p className="ob-recap-profile-card__cats">{catLine}</p>}
          </div>
        </div>
      </motion.div>

      <motion.header className="ob-step__header" variants={item}>
        <h2 className="ob-step__title">{t('onboarding.recap.title', 'C\'est parti !')}</h2>
        <p className="ob-step__sub">{t('onboarding.recap.subtitle', 'Voici ton profil en un coup d\'œil.')}</p>
      </motion.header>

      {/* Centres d'intérêt — toujours affiché */}
      <motion.section className="ob-recap-section" variants={item}>
        <div className="ob-recap-section__head">
          <h3 className="ob-recap-section__title">{t('onboarding.recap.interests', 'Centres d\'intérêt')}</h3>
          <button type="button" className="ob-recap-edit" onClick={() => onGoto(1)}>
            <Pencil size={13} strokeWidth={2} /> {t('onboarding.recap.editBtn', 'Modifier')}
          </button>
        </div>
        {catsSelected.length > 0 ? (
          <div className="ob-recap-chips">
            {catsSelected.map((c) => {
              const Icon = c.icon;
              return (
                <span key={c.id} className="ob-recap-chip ob-recap-chip--cat" style={{ '--cat-color': c.color }}>
                  {Icon && <Icon size={13} strokeWidth={2} aria-hidden="true" />}
                  {t(`onboarding.categories.${c.id}`, c.label)}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="ob-recap-empty">{emptyText}</p>
        )}
      </motion.section>

      {/* Activités — toujours affiché */}
      <motion.section className="ob-recap-section" variants={item}>
        <div className="ob-recap-section__head">
          <h3 className="ob-recap-section__title">{t('onboarding.recap.activities', 'Activités')}</h3>
          <button type="button" className="ob-recap-edit" onClick={() => onGoto(2)}>
            <Pencil size={13} strokeWidth={2} /> {t('onboarding.recap.editBtn', 'Modifier')}
          </button>
        </div>
        {draft.activities.length > 0 ? (
          <div className="ob-recap-chips">
            {draft.activities.map((a) => {
              const meta = activityMeta[a] || {};
              const Icon = meta.icon;
              return (
                <span key={a} className="ob-recap-chip ob-recap-chip--cat" style={{ '--cat-color': meta.color || 'var(--vuvio-cyan)' }}>
                  {Icon && <Icon size={13} strokeWidth={2} aria-hidden="true" />}
                  {t(`onboarding.activityNames.${a}`, a)}
                </span>
              );
            })}
          </div>
        ) : (
          <p className="ob-recap-empty">{emptyText}</p>
        )}
      </motion.section>

      {/* Équipement — toujours affiché */}
      <motion.section className="ob-recap-section" variants={item}>
        <div className="ob-recap-section__head">
          <h3 className="ob-recap-section__title">
            {t('onboarding.recap.equipment', 'Équipement')}
            {draft.selectedEquipment.length > 0 && ` (${draft.selectedEquipment.length})`}
          </h3>
          <button type="button" className="ob-recap-edit" onClick={() => onGoto(3)}>
            <Pencil size={13} strokeWidth={2} /> {t('onboarding.recap.editBtn', 'Modifier')}
          </button>
        </div>
        {draft.selectedEquipment.length > 0 ? (
          <div className="ob-recap-eq">
            {draft.selectedEquipment.map((e) => {
              const name = e.brand && e.displayName?.toLowerCase().startsWith(`${e.brand.toLowerCase()} `)
                ? (e.model || e.displayName.slice(e.brand.length).trim())
                : (e.displayName || e.model);
              return (
                <div key={e.id} className="ob-recap-eq__item">
                  <div className="ob-recap-eq__thumb" aria-hidden="true">
                    <EquipmentVisual equipment={e} size={20} />
                  </div>
                  <div className="ob-recap-eq__meta">
                    {e.brand ? <span className="ob-recap-eq__brand">{e.brand}</span> : null}
                    <span className="ob-recap-eq__model">{name}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="ob-recap-empty">{emptyText}</p>
        )}
      </motion.section>

      {/* Bio — toujours affiché */}
      <motion.section className="ob-recap-section" variants={item}>
        <div className="ob-recap-section__head">
          <h3 className="ob-recap-section__title">{t('onboarding.recap.bio', 'Bio')}</h3>
          <button type="button" className="ob-recap-edit" onClick={() => onGoto(4)}>
            <Pencil size={13} strokeWidth={2} /> {t('onboarding.recap.editBtn', 'Modifier')}
          </button>
        </div>
        {draft.bio.trim() ? (
          <p className="ob-recap-bio">"{draft.bio}"</p>
        ) : (
          <p className="ob-recap-empty">{emptyText}</p>
        )}
      </motion.section>
    </motion.div>
  );
}
