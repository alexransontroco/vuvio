import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X, Camera, Trash2, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { EQUIPMENT_VISUAL_CATEGORIES, inferEquipmentVisualCategory } from '../data/equipmentIcons.js';
import EquipmentVisual from '../../../components/equipment/EquipmentVisual.jsx';
import ImageCropModal from './ImageCropModal.jsx';

/**
 * GearCustomizeModal — fiche équipement unifiée.
 * mode='add'  → pré-rempli depuis une suggestion/recherche, bouton "Ajouter à mon équipement"
 * mode='edit' → item existant, bouton "Enregistrer", option "Supprimer"
 */
export default function GearCustomizeModal({ initialData = {}, mode = 'add', onConfirm, onCancel, onDelete }) {
  const { t } = useTranslation();
  const fileRef = useRef(null);

  const isUserPhoto = (url) => url && (url.startsWith('data:') || initialData.imageSource === 'user_upload');

  const [displayName, setDisplayName] = useState(initialData.displayName || '');
  const [brand, setBrand]             = useState(initialData.brand || '');
  const [model, setModel]             = useState(initialData.model || '');
  const [category, setCategory]       = useState(initialData.visualCategory || inferEquipmentVisualCategory(initialData) || 'other');
  const [notes, setNotes]             = useState(initialData.notes || '');
  const [photoDataUrl, setPhotoDataUrl] = useState(
    initialData.userPhotoDataUrl || (isUserPhoto(initialData.imageUrl) ? initialData.imageUrl : null)
  );
  const [catalogImageUrl]             = useState(
    !isUserPhoto(initialData.imageUrl) ? (initialData.imageUrl || initialData.thumbnailUrl || null) : null
  );
  const [cropSrc, setCropSrc]         = useState(null);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const reader = new FileReader();
    reader.onload = (ev) => setCropSrc(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleConfirm = () => {
    const finalDisplayName = displayName.trim() || `${brand.trim()} ${model.trim()}`.trim() || initialData.displayName || '';
    const finalVisualCategory = category || inferEquipmentVisualCategory({ displayName: finalDisplayName, brand, model });
    const hasNewUserPhoto = photoDataUrl && photoDataUrl !== (isUserPhoto(initialData.imageUrl) ? initialData.imageUrl : null);

    onConfirm({
      // preserve all original fields (productId, provider, rights, etc.)
      ...initialData,
      displayName: finalDisplayName,
      brand: brand.trim(),
      model: model.trim(),
      visualCategory: finalVisualCategory,
      notes: notes.trim() || null,
      // photo
      userPhotoDataUrl: photoDataUrl || null,
      imageUrl: photoDataUrl || catalogImageUrl || initialData.imageUrl || null,
      ...(hasNewUserPhoto ? {
        imageSource: 'user_upload',
        imageRightsStatus: 'authorized',
        imageAllowedUsages: ['persistent-gear', 'search-preview'],
        imageRightsSource: 'user',
      } : {}),
    });
  };

  const previewEquipment = {
    ...initialData,
    displayName,
    brand,
    model,
    visualCategory: category,
    imageUrl: photoDataUrl || catalogImageUrl || initialData.imageUrl || null,
    imageSource: photoDataUrl ? 'user_upload' : (initialData.imageSource || null),
    imageRightsStatus: photoDataUrl ? 'authorized' : (initialData.imageRightsStatus || null),
    imageAllowedUsages: photoDataUrl ? ['persistent-gear'] : (initialData.imageAllowedUsages || []),
    imageRightsSource: photoDataUrl ? 'user' : (initialData.imageRightsSource || null),
  };

  return createPortal(
    <>
      <div className="ob-edit-modal" role="dialog" aria-modal="true">
        <div className="ob-edit-modal__backdrop" onClick={onCancel} aria-hidden="true" />
        <motion.div
          className="ob-edit-modal__inner"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {/* Header */}
          <div className="ob-edit-modal__header">
            <h3 className="ob-edit-modal__title">
              {mode === 'add'
                ? t('onboarding.equipment.customizeTitle', 'Mon équipement')
                : t('onboarding.equipment.editTitle', 'Modifier l\'équipement')}
            </h3>
            <button type="button" className="ob-edit-modal__close" onClick={onCancel} aria-label={t('common.close')}>
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          {/* Invitation (add mode only) */}
          {mode === 'add' && (
            <p className="ob-edit-modal__invite">
              <Sparkles size={13} strokeWidth={2} />
              {t('onboarding.equipment.customizeInvite', 'C\'est ton matériel\u00a0! Personnalise sa fiche et ajoute une photo si tu le souhaites.')}
            </p>
          )}

          <div className="ob-edit-modal__body">
            {/* Photo */}
            <div className="ob-edit-modal__photo-row">
              <button
                type="button"
                className="ob-edit-modal__photo"
                onClick={() => fileRef.current?.click()}
                aria-label={t('onboarding.equipment.changePhoto', 'Ajouter une photo')}
              >
                <EquipmentVisual equipment={previewEquipment} size={32} usage="persistent-gear" />
                <span className={`ob-edit-modal__photo-overlay${!photoDataUrl ? ' ob-edit-modal__photo-overlay--always' : ''}`}>
                  <Camera size={18} strokeWidth={2} />
                </span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="ob-edit-modal__file-input"
                onChange={handlePhotoChange}
              />
              <div className="ob-edit-modal__photo-hint">
                <p>{photoDataUrl
                  ? t('onboarding.equipment.photoAdded', 'Photo ajoutée ✓')
                  : t('onboarding.equipment.photoHint', 'Ajoute une photo de ton équipement')
                }</p>
                {photoDataUrl && (
                  <button type="button" className="ob-edit-modal__photo-remove" onClick={() => setPhotoDataUrl(null)}>
                    {t('onboarding.equipment.removePhoto', 'Supprimer la photo')}
                  </button>
                )}
              </div>
            </div>

            {/* Nom */}
            <label className="ob-eq-manual__field">
              <span className="ob-eq-manual__label">{t('onboarding.equipment.manualForm.name')}</span>
              <input
                type="text"
                className="ob-eq-manual__input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={initialData.displayName || t('onboarding.equipment.manualForm.namePlaceholder')}
              />
            </label>

            {/* Marque + Modèle */}
            <div className="ob-eq-manual__row">
              <label className="ob-eq-manual__field">
                <span className="ob-eq-manual__label">
                  {t('onboarding.equipment.manualForm.brand')}
                  {mode === 'add' && <span className="ob-eq-manual__opt"> {t('onboarding.equipment.manualForm.optional')}</span>}
                </span>
                <input type="text" className="ob-eq-manual__input" value={brand} onChange={(e) => setBrand(e.target.value)} />
              </label>
              <label className="ob-eq-manual__field">
                <span className="ob-eq-manual__label">
                  {t('onboarding.equipment.manualForm.model')}
                  {mode === 'add' && <span className="ob-eq-manual__opt"> {t('onboarding.equipment.manualForm.optional')}</span>}
                </span>
                <input type="text" className="ob-eq-manual__input" value={model} onChange={(e) => setModel(e.target.value)} />
              </label>
            </div>

            {/* Catégorie */}
            <label className="ob-eq-manual__field">
              <span className="ob-eq-manual__label">
                {t('onboarding.equipment.manualForm.category')}
                <span className="ob-eq-manual__opt"> {t('onboarding.equipment.manualForm.optional')}</span>
              </span>
              <select className="ob-eq-manual__input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {EQUIPMENT_VISUAL_CATEGORIES.map((id) => (
                  <option key={id} value={id}>{id.charAt(0).toUpperCase() + id.slice(1)}</option>
                ))}
              </select>
            </label>

            {/* Notes */}
            <label className="ob-eq-manual__field">
              <span className="ob-eq-manual__label">
                {t('onboarding.equipment.manualForm.notes', 'Notes personnelles')}
                <span className="ob-eq-manual__opt"> {t('onboarding.equipment.manualForm.optional')}</span>
              </span>
              <textarea
                className="ob-eq-manual__input ob-eq-manual__notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('onboarding.equipment.manualForm.notesPlaceholder', 'Modèle exact, couleur, année…')}
                rows={2}
              />
            </label>
          </div>

          {/* Actions */}
          <div className="ob-edit-modal__actions">
            {mode === 'edit' && onDelete && (
              <button type="button" className="ob-edit-modal__delete" onClick={onDelete}>
                <Trash2 size={16} strokeWidth={2} />
                {t('common.delete', 'Supprimer')}
              </button>
            )}
            <div className="ob-edit-modal__actions-right">
              <button type="button" className="ob-eq-manual__cancel" onClick={onCancel}>
                {t('common.cancel')}
              </button>
              <button type="button" className="ob-eq-manual__submit" onClick={handleConfirm}>
                {mode === 'add'
                  ? t('onboarding.equipment.addToInventory', 'Ajouter à mon équipement')
                  : t('common.save', 'Enregistrer')}
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {cropSrc && (
          <ImageCropModal
            imageSrc={cropSrc}
            onConfirm={(url) => { setPhotoDataUrl(url); setCropSrc(null); }}
            onCancel={() => setCropSrc(null)}
          />
        )}
      </AnimatePresence>
    </>,
    document.body
  );
}
