import { Pencil, Plus, Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import EquipmentVisual from '../../../components/equipment/EquipmentVisual.jsx';
import { inferEquipmentVisualCategory } from '../data/equipmentIcons.js';

export default function MyEquipmentStrip({ items = [], allItems = items, onRemove, onAdd, onEdit }) {
  const { t } = useTranslation();
  const reducedMotion = useReducedMotion();
  const knownIds = useRef(new Set(allItems.map((item) => item.id)));
  const [newestId, setNewestId] = useState(null);
  useEffect(() => {
    const added = allItems.find((item) => !knownIds.current.has(item.id));
    knownIds.current = new Set(allItems.map((item) => item.id));
    if (!added) return;
    setNewestId(added.id);
    const timer = setTimeout(() => setNewestId(null), 1300);
    return () => clearTimeout(timer);
  }, [allItems]);

  return (
    <div className="ob-eq-grid-inventory" role="list" aria-label={t('onboarding.equipment.myGear')}>
      {/* Bouton "+ Ajouter" — toujours en premier, style emplacement RPG vide */}
      <button
        type="button"
        className="ob-eq-grid-inventory__add"
        onClick={onAdd}
        role="listitem"
        aria-label={t('onboarding.equipment.addGear')}
      >
        <span className="ob-eq-grid-inventory__add-icon" aria-hidden="true">
          <Plus size={20} strokeWidth={2} />
        </span>
        <span className="ob-eq-grid-inventory__add-label">{t('onboarding.equipment.addGear')}</span>
      </button>

      <AnimatePresence initial={false}>
        {items.map((item) => {
          const primary = item.brand || item.model || item.displayName || '';
          const name = item.brand && item.displayName?.toLowerCase().startsWith(`${item.brand.toLowerCase()} `)
            ? (item.model || item.displayName.slice(item.brand.length).trim())
            : (item.displayName || item.model || item.equipmentType || '');
          return (
            <motion.div
              key={item.id}
              className={`ob-eq-grid-inventory__item${newestId === item.id ? ' is-new' : ''}`}
              role="listitem"
              layout={!reducedMotion}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
              transition={{ duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }}
            >
              {/* Supprimer — haut droite */}
              <button
                type="button"
                className="ob-eq-grid-inventory__remove"
                onClick={() => onRemove(item.id)}
                aria-label={`${t('common.remove', 'Supprimer')} ${primary}`.trim()}
              >
                <X size={10} strokeWidth={2.5} />
              </button>
              {/* Icône équipement */}
              <div className="ob-eq-grid-inventory__icon" aria-hidden="true">
                <EquipmentVisual equipment={item} size={24} />
              </div>
              {/* Texte */}
              {item.brand ? <p className="ob-eq-grid-inventory__brand">{item.brand}</p> : null}
              <p className="ob-eq-grid-inventory__model">{name}</p>
              {/* Éditer — bas droite */}
              {onEdit && (
                <button
                  type="button"
                  className="ob-eq-grid-inventory__edit"
                  onClick={() => onEdit(item.id)}
                  aria-label={`Modifier ${primary}`}
                >
                  <Pencil size={9} strokeWidth={2.5} />
                </button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Annonce accessible pour screen readers */}
      <span className="ob-eq-grid-inventory__announcement" role="status" aria-live="polite">
        {newestId && <><Sparkles size={14} /> {t('onboarding.equipment.addedToGear')}</>}
      </span>
    </div>
  );
}
