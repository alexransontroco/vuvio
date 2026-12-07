import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, Wifi } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import MyEquipmentStrip from '../components/MyEquipmentStrip.jsx';
import EquipmentSuggestionCard from '../components/EquipmentSuggestionCard.jsx';
import InlineManualGearForm from '../components/InlineManualGearForm.jsx';
import AddEquipmentPanel from '../components/AddEquipmentPanel.jsx';
import GearCustomizeModal from '../components/GearCustomizeModal.jsx';
import { getSuggestions, LIVE_STREAMING_GEAR } from '../data/gearSuggestions.js';
import { inferEquipmentVisualCategory } from '../data/equipmentIcons.js';
import EquipmentVisual from '../../../components/equipment/EquipmentVisual.jsx';
import { searchLocalProducts } from '../../../services/productSearchService.js';
import { persistentEquipmentImage } from '../../../data/equipmentVisual.js';

function normalize(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const MAX_PREVIEW = 3;

export default function StepEquipment({ draft, addEquipment, removeEquipment, updateEquipment, hasEquipment, onPanelOpenChange }) {
  const { t } = useTranslation();

  // Panel d'ajout (recherche + suggestions)
  const [panelOpen, setPanelOpen] = useState(false);

  // Fiche de personnalisation avant ajout (mode 'add')
  const [pendingGear, setPendingGear] = useState(null);

  // Fiche de modification d'un item existant (mode 'edit')
  const [editingId, setEditingId] = useState(null);
  const editingItem = draft.selectedEquipment.find((e) => e.id === editingId) ?? null;

  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const manualRef = useRef(null);

  useEffect(() => {
    if (!manualOpen) return;
    const timer = setTimeout(() => {
      manualRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
    return () => clearTimeout(timer);
  }, [manualOpen]);

  const openPanel = useCallback(() => {
    setPanelOpen(true);
    onPanelOpenChange?.(true);
  }, [onPanelOpenChange]);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
    onPanelOpenChange?.(false);
  }, [onPanelOpenChange]);

  // Ouvre la fiche de personnalisation avant ajout
  const openCustomize = useCallback((preFilledData) => {
    setPendingGear(preFilledData);
    // Fermer le panneau si ouvert (la fiche prend le dessus)
    if (panelOpen) {
      setPanelOpen(false);
      onPanelOpenChange?.(false);
    }
  }, [panelOpen, onPanelOpenChange]);

  const allSuggestions = useMemo(() => getSuggestions(draft.activities), [draft.activities]);

  const catalogFallback = useMemo(() => {
    if (allSuggestions.length > 0 || draft.activities.length === 0) return [];
    const seen = new Set();
    const results = [];
    for (const activity of draft.activities) {
      for (const p of searchLocalProducts(activity, { limit: 6 })) {
        const key = `${p.brand}::${p.name}`;
        if (!seen.has(key)) { seen.add(key); results.push(p); }
      }
    }
    return results.slice(0, MAX_PREVIEW);
  }, [allSuggestions.length, draft.activities]);

  const previewSuggestions = useMemo(
    () => (showAllSuggestions ? allSuggestions : allSuggestions.slice(0, MAX_PREVIEW)),
    [allSuggestions, showAllSuggestions]
  );
  const hasMore = allSuggestions.length > MAX_PREVIEW && !showAllSuggestions;

  const hasAnySuggestions = previewSuggestions.length > 0 || catalogFallback.length > 0;
  const [streamingOpen, setStreamingOpen] = useState(!hasAnySuggestions);

  // Depuis une suggestion statique — ouvre la fiche au lieu d'ajouter directement
  const handleSuggestionClick = useCallback((s) => {
    if (hasEquipment(s.brand, s.model)) {
      const existing = draft.selectedEquipment.find(
        (e) => normalize(e.brand) === normalize(s.brand) && normalize(e.model) === normalize(s.model),
      );
      if (existing) removeEquipment(existing.id);
      return;
    }
    openCustomize({
      brand: s.brand,
      model: s.model,
      displayName: `${s.brand} ${s.model}`.trim(),
      category: s.category,
      equipmentType: s.equipmentType,
      visualCategory: inferEquipmentVisualCategory(s),
      associatedActivity: s.activities?.find((a) => draft.activities.includes(a)) || null,
      provider: 'user',
      identificationStatus: 'manual',
    });
  }, [draft.activities, draft.selectedEquipment, hasEquipment, removeEquipment, openCustomize]);

  return (
    <div className="ob-step">
      <header className="ob-step__header">
        <p className="ob-step__eyebrow">{t('onboarding.stepLabel', { n: 3 })}</p>
        <h2 className="ob-step__title">{t('onboarding.equipment.title')}</h2>
        <p className="ob-step__sub">{t('onboarding.equipment.subtitle')}</p>
      </header>

      {/* ── Inventaire ── */}
      <section className="ob-eq-section ob-eq-section--mine">
        <h3 className="ob-eq-section__title">
          {t('onboarding.equipment.myEquipmentHeader', { count: draft.selectedEquipment.length })}
        </h3>
        <MyEquipmentStrip
          items={draft.selectedEquipment}
          allItems={draft.selectedEquipment}
          onRemove={removeEquipment}
          onAdd={openPanel}
          onEdit={(id) => setEditingId(id)}
        />
      </section>

      {/* ── Suggestions contextuelles (3 max) ── */}
      {previewSuggestions.length > 0 && (
        <section className="ob-eq-section">
          <h3 className="ob-eq-section__title">
            {draft.activities.length > 0 && draft.activities.length <= 3
              ? t('onboarding.equipment.suggestionsFor', {
                  activities: draft.activities.map((a) => t(`onboarding.activityNames.${a}`, a)).join(', '),
                })
              : t('onboarding.equipment.suggestionsHeader')}
          </h3>
          <div className="ob-eq-grid">
            <AnimatePresence>
              {previewSuggestions.map((s) => (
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
                    onToggle={() => handleSuggestionClick(s)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {hasMore && (
            <button type="button" className="ob-eq-see-more" onClick={() => setShowAllSuggestions(true)}>
              {t('onboarding.equipment.seeMoreSuggestions', 'Voir plus de suggestions')}
              <ChevronDown size={14} strokeWidth={2} />
            </button>
          )}
        </section>
      )}

      {/* ── Fallback catalogue ── */}
      {catalogFallback.length > 0 && (
        <section className="ob-eq-section">
          <h3 className="ob-eq-section__title">
            {t('onboarding.equipment.suggestionsFromCatalog', 'Depuis notre catalogue')}
          </h3>
          <div className="ob-eq-search-results" role="listbox">
            {catalogFallback.map((p) => {
              const added = hasEquipment(p.brand, p.name);
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`ob-eq-result${added ? ' is-added' : ''}`}
                  onClick={() => {
                    if (added) return;
                    openCustomize({
                      brand: p.brand || '',
                      model: p.name || p.model || '',
                      displayName: `${p.brand || ''} ${p.name || p.model || ''}`.trim(),
                      category: p.category || 'activity',
                      equipmentType: p.equipmentType || p.subcategory || 'Equipment',
                      visualCategory: inferEquipmentVisualCategory(p),
                      productId: p.id,
                      sourceProductId: p.externalId || null,
                      provider: p.provider || 'product-catalog',
                      identificationStatus: 'identified',
                      enrichmentStatus: p.provider === 'icecat' ? 'provider-data' : 'none',
                      ...persistentEquipmentImage(p),
                      associatedActivity: null,
                    });
                  }}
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
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Matériel de diffusion ── */}
      <div className={`ob-eq-streaming${streamingOpen ? ' is-open' : ''}`}>
        <button
          type="button"
          className="ob-eq-streaming__toggle"
          onClick={() => setStreamingOpen((o) => !o)}
          aria-expanded={streamingOpen}
        >
          <Wifi size={15} strokeWidth={2} />
          <span>{t('onboarding.equipment.streamingGearHeader', 'Matériel de diffusion')}</span>
          <ChevronDown size={14} className="ob-eq-streaming__chevron" strokeWidth={2} aria-hidden="true" />
        </button>
        <AnimatePresence>
          {streamingOpen && (
            <motion.div
              className="ob-eq-streaming__body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeInOut' }}
              style={{ overflow: 'hidden' }}
            >
              <p className="ob-eq-streaming__hint">
                {t('onboarding.equipment.streamingHint', 'Ton smartphone suffit pour diffuser sur Vuvio.')}
              </p>
              <div className="ob-eq-grid">
                {LIVE_STREAMING_GEAR.map((s) => (
                  <EquipmentSuggestionCard
                    key={s.id}
                    item={s}
                    added={hasEquipment(s.brand, s.model)}
                    onToggle={() => handleSuggestionClick(s)}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Ajout manuel ── */}
      <div ref={manualRef} className="ob-eq-manual-anchor">
        <InlineManualGearForm
          open={manualOpen}
          onToggle={() => setManualOpen((o) => !o)}
          onSubmit={(payload) => {
            setManualOpen(false);
            openCustomize(payload);
          }}
          activities={draft.activities}
          defaultActivity=""
        />
      </div>

      {/* ── Fiche de personnalisation avant ajout ── */}
      <AnimatePresence>
        {pendingGear && (
          <GearCustomizeModal
            initialData={pendingGear}
            mode="add"
            onConfirm={(payload) => { addEquipment(payload); setPendingGear(null); }}
            onCancel={() => setPendingGear(null)}
          />
        )}
      </AnimatePresence>

      {/* ── Fiche de modification d'un item existant ── */}
      <AnimatePresence>
        {editingItem && (
          <GearCustomizeModal
            initialData={editingItem}
            mode="edit"
            onConfirm={(patch) => { updateEquipment(editingId, patch); setEditingId(null); }}
            onDelete={() => { removeEquipment(editingId); setEditingId(null); }}
            onCancel={() => setEditingId(null)}
          />
        )}
      </AnimatePresence>

      {/* ── Panneau d'ajout (recherche + suggestions) ── */}
      <AnimatePresence>
        {panelOpen && (
          <AddEquipmentPanel
            open={panelOpen}
            onClose={closePanel}
            draft={draft}
            addEquipment={addEquipment}
            removeEquipment={removeEquipment}
            hasEquipment={hasEquipment}
            onCustomize={openCustomize}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
