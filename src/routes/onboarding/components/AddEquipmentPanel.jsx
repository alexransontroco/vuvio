import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import SearchBar from './SearchBar.jsx';
import EquipmentSuggestionCard from './EquipmentSuggestionCard.jsx';
import InlineManualGearForm from './InlineManualGearForm.jsx';
import { UNIVERSAL_TABS, matchesUniversalTab } from '../data/universalEquipmentTabs.js';
import { getSuggestions } from '../data/gearSuggestions.js';
import { inferEquipmentVisualCategory } from '../data/equipmentIcons.js';
import { searchLocalProducts, searchProducts } from '../../../services/productSearchService.js';
import EquipmentVisual from '../../../components/equipment/EquipmentVisual.jsx';
import { persistentEquipmentImage } from '../../../data/equipmentVisual.js';

function normalize(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export default function AddEquipmentPanel({ open, onClose, draft, addEquipment, removeEquipment, hasEquipment, onCustomize }) {
  const { t } = useTranslation();
  const [activityTab, setActivityTab] = useState('all');
  const [universalTab, setUniversalTab] = useState('all');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const abortRef = useRef(null);
  const panelRef = useRef(null);

  // Reset state when panel opens
  useEffect(() => {
    if (open) {
      setQuery('');
      setSearchResults([]);
      setActivityTab('all');
      setUniversalTab('all');
      setManualOpen(false);
    }
  }, [open]);

  // Lock body scroll when panel is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  // Escape key to close
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  // visualViewport — réduit la hauteur du panneau quand le clavier mobile est ouvert
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      panelRef.current?.style.setProperty('--vvh', `${vv.height}px`);
    };
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    update();
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [open]);

  const activeActivities = useMemo(() => {
    if (activityTab === 'all') return draft.activities;
    return [activityTab];
  }, [activityTab, draft.activities]);

  const gearSuggestions = useMemo(() => {
    const raw = getSuggestions(activeActivities);
    if (universalTab === 'all') return raw;
    return raw.filter((s) => matchesUniversalTab(s, universalTab));
  }, [activeActivities, universalTab]);

  const activeTabs = useMemo(() =>
    UNIVERSAL_TABS.filter((tab) =>
      getSuggestions(activeActivities).some((item) => matchesUniversalTab(item, tab.id))
    ),
    [activeActivities]
  );

  // Debounced product search
  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    const local = searchLocalProducts(query, { limit: 10 });
    setSearchResults(local);
    setSearchError(false);
    if (query.trim().length < 3) {
      setSearching(false);
      return () => controller.abort();
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchProducts(query, { signal: controller.signal, limit: 10 });
        if (!controller.signal.aborted) setSearchResults(results);
      } catch {
        if (!controller.signal.aborted) { setSearchResults(local); setSearchError(true); }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  const addFromProduct = useCallback((p) => {
    if (hasEquipment(p.brand, p.name || p.model)) return;
    const preFilledData = {
      brand: p.brand || '',
      model: p.name || p.model || '',
      displayName: `${p.brand || ''} ${p.name || p.model || ''}`.trim(),
      category: p.category || 'activity',
      equipmentType: p.equipmentType || p.subcategory || p.type || 'Equipment',
      visualCategory: inferEquipmentVisualCategory(p),
      productId: p.id,
      sourceProductId: p.externalId || null,
      provider: p.provider || 'product-catalog',
      identificationStatus: 'identified',
      enrichmentStatus: p.provider === 'icecat' || p.enrichedBy === 'icecat' ? 'provider-data' : 'none',
      ...persistentEquipmentImage(p),
      associatedActivity: activityTab !== 'all' ? activityTab : null,
    };
    setQuery('');
    onClose(); // ferme le panneau, la fiche s'ouvre par-dessus l'écran principal
    onCustomize?.(preFilledData);
  }, [hasEquipment, onCustomize, onClose, activityTab]);

  const toggleFromSuggestion = useCallback((s) => {
    if (hasEquipment(s.brand, s.model)) {
      const existing = draft.selectedEquipment.find(
        (e) => normalize(e.brand) === normalize(s.brand) && normalize(e.model) === normalize(s.model),
      );
      if (existing) removeEquipment(existing.id);
      return;
    }
    onClose();
    onCustomize?.({
      brand: s.brand,
      model: s.model,
      displayName: `${s.brand} ${s.model}`.trim(),
      category: s.category,
      equipmentType: s.equipmentType,
      visualCategory: inferEquipmentVisualCategory(s),
      associatedActivity: activityTab !== 'all' ? activityTab : s.activities?.find((a) => draft.activities.includes(a)) || null,
      provider: 'user',
      identificationStatus: 'manual',
    });
  }, [hasEquipment, removeEquipment, onCustomize, onClose, activityTab, draft.activities, draft.selectedEquipment]);

  const handleManualSubmit = useCallback((payload) => {
    setManualOpen(false);
    onClose();
    onCustomize?.(payload);
  }, [onCustomize, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="ob-eq-panel" role="dialog" aria-modal="true" aria-label={t('onboarding.equipment.addEquipmentTitle', 'Ajouter un équipement')}>
      {/* Backdrop */}
      <div className="ob-eq-panel__backdrop" onClick={onClose} aria-hidden="true" />

      {/* Panel slides up from bottom (mobile) / from right (desktop) */}
      <motion.div
        ref={panelRef}
        className="ob-eq-panel__inner"
        initial={{ y: '100%', opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
      >
        {/* Handle (mobile) */}
        <div className="ob-eq-panel__handle" aria-hidden="true" />

        {/* Header */}
        <div className="ob-eq-panel__header">
          <h3 className="ob-eq-panel__title">
            {t('onboarding.equipment.addEquipmentTitle', 'Ajouter un équipement')}
          </h3>
          <button
            type="button"
            className="ob-eq-panel__close"
            onClick={onClose}
            aria-label={t('common.close', 'Fermer')}
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>


        {/* Scrollable content */}
        <div className="ob-eq-panel__content">
          {/* Search */}
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder={t('onboarding.equipment.searchPlaceholder')}
          />
          <p className="ob-eq-panel__search-hint">{t('onboarding.equipment.searchPlaceholderHint')}</p>

          {/* Search results */}
          {query.trim() && (
            <div className="ob-eq-search-results" role="listbox" aria-label={t('onboarding.equipment.searchResultsLabel')}>
              {searching && searchResults.length === 0 && (
                <p className="ob-step__empty">{t('common.loading')}</p>
              )}
              {!searching && searchResults.length === 0 && (
                <p className="ob-step__empty">{t('onboarding.equipment.searchEmpty')}</p>
              )}
              {searchError && (
                <p className="ob-step__empty" role="status">{t('onboarding.equipment.searchUnavailable')}</p>
              )}
              {searchResults.map((p) => {
                const added = hasEquipment(p.brand, p.name || p.model);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`ob-eq-result${added ? ' is-added' : ''}`}
                    onClick={() => addFromProduct(p)}
                    role="option"
                    aria-selected={added}
                  >
                    <div className="ob-eq-result__icon" aria-hidden="true">
                      <EquipmentVisual equipment={p} size={20} usage="search-preview" />
                    </div>
                    <div className="ob-eq-result__body">
                      {p.brand ? <p className="ob-eq-result__brand">{p.brand}</p> : null}
                      <p className="ob-eq-result__name">{p.name || p.model}</p>
                    </div>
                    <span className="ob-eq-result__add" aria-hidden="true">
                      <Plus size={16} strokeWidth={2.5} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Activity tabs — only when not searching and 2+ activities */}
          {!query.trim() && draft.activities.length >= 2 && (
            <div className="ob-eq-tabs" role="tablist" aria-label={t('onboarding.equipment.activitiesTabsLabel')}>
              <button
                type="button" role="tab"
                aria-selected={activityTab === 'all'}
                className={`ob-eq-tab${activityTab === 'all' ? ' is-active' : ''}`}
                onClick={() => { setActivityTab('all'); setUniversalTab('all'); }}
              >
                {t('onboarding.equipment.tabAll')}
              </button>
              {draft.activities.map((name) => (
                <button
                  key={name} type="button" role="tab"
                  aria-selected={activityTab === name}
                  className={`ob-eq-tab${activityTab === name ? ' is-active' : ''}`}
                  onClick={() => { setActivityTab(name); setUniversalTab('all'); }}
                >
                  {t(`onboarding.activityNames.${name}`, name)}
                </button>
              ))}
            </div>
          )}

          {/* Category filter tabs — only when not searching and suggestions exist */}
          {!query.trim() && gearSuggestions.length > 0 && activeTabs.length > 0 && (
            <div className="ob-eq-univ-tabs" role="tablist" aria-label={t('onboarding.equipment.categoriesTabsLabel')}>
              <button
                type="button" role="tab"
                aria-selected={universalTab === 'all'}
                className={`ob-eq-univ-tab${universalTab === 'all' ? ' is-active' : ''}`}
                onClick={() => setUniversalTab('all')}
              >
                {t('onboarding.equipment.universalTabs.all')}
              </button>
              {activeTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id} type="button" role="tab"
                    aria-selected={universalTab === tab.id}
                    className={`ob-eq-univ-tab${universalTab === tab.id ? ' is-active' : ''}`}
                    onClick={() => setUniversalTab(tab.id)}
                  >
                    <Icon size={14} strokeWidth={2} />
                    {t(tab.labelKey)}
                  </button>
                );
              })}
            </div>
          )}

          {/* Activity-matched suggestions */}
          {!query.trim() && gearSuggestions.length > 0 && (
            <section className="ob-eq-section">
              <h3 className="ob-eq-section__title">
                {activeActivities.length > 0 && activeActivities.length <= 3
                  ? t('onboarding.equipment.suggestionsFor', {
                      activities: activeActivities.map((a) => t(`onboarding.activityNames.${a}`, a)).join(', '),
                    })
                  : t('onboarding.equipment.suggestionsHeader')}
              </h3>
              <div className="ob-eq-grid">
                <AnimatePresence>
                  {gearSuggestions.map((s) => (
                    <motion.div
                      key={s.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.18 }}
                    >
                      <EquipmentSuggestionCard
                        item={s}
                        added={hasEquipment(s.brand, s.model)}
                        onToggle={() => toggleFromSuggestion(s)}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </section>
          )}

          {/* Empty state — no activities / no suggestions */}
          {!query.trim() && gearSuggestions.length === 0 && (
            <div className="ob-eq-empty">
              <p className="ob-eq-empty__title">{t('onboarding.equipment.emptyTitle')}</p>
              <p className="ob-eq-empty__sub">{t('onboarding.equipment.emptySub')}</p>
            </div>
          )}

          {/* Manual gear form */}
          <InlineManualGearForm
            open={manualOpen}
            onToggle={() => setManualOpen((o) => !o)}
            onSubmit={handleManualSubmit}
            activities={draft.activities}
            defaultActivity={activityTab !== 'all' ? activityTab : ''}
          />

          {/* Bottom spacer for keyboard/safe area */}
          <div className="ob-eq-panel__bottom-spacer" aria-hidden="true" />
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
