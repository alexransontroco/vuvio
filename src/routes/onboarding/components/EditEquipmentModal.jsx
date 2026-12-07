import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Camera, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { EQUIPMENT_VISUAL_CATEGORIES, getEquipmentVisual } from '../data/equipmentIcons.js';
import EquipmentVisual from '../../../components/equipment/EquipmentVisual.jsx';
import ImageCropModal from './ImageCropModal.jsx';

export default function EditEquipmentModal({ item, onSave, onDelete, onClose }) {
  const { t } = useTranslation();
  const fileRef = useRef(null);

  const [displayName, setDisplayName] = useState(item.displayName || '');
  const [brand, setBrand] = useState(item.brand || '');
  const [model, setModel] = useState(item.model || '');
  const [category, setCategory] = useState(item.visualCategory || 'other');
  const [photoDataUrl, setPhotoDataUrl] = useState(item.userPhotoDataUrl || item.imageUrl || null);
  const [cropSrc, setCropSrc] = useState(null);

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const reader = new FileReader();
    reader.onload = (ev) => setCropSrc(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleCropConfirm = (croppedDataUrl) => {
    setPhotoDataUrl(croppedDataUrl);
    setCropSrc(null);
  };

  const handleSave = () => {
    const finalDisplayName = displayName.trim() || `${brand.trim()} ${model.trim()}`.trim() || item.displayName;
    const isNewUserPhoto = photoDataUrl && photoDataUrl !== (item.imageUrl || null) && photoDataUrl.startsWith('data:');
    onSave({
      displayName: finalDisplayName,
      brand: brand.trim(),
      model: model.trim(),
      visualCategory: category,
      userPhotoDataUrl: photoDataUrl,
      imageUrl: photoDataUrl || item.imageUrl || null,
      ...(isNewUserPhoto ? {
        imageSource: 'user_upload',
        imageRightsStatus: 'authorized',
        imageAllowedUsages: ['persistent-gear', 'search-preview'],
        imageRightsSource: 'user',
      } : {}),
    });
  };

  const PreviewIcon = getEquipmentVisual({ displayName, brand, model, visualCategory: category }).icon;

  return (
    <>
      <div className="ob-edit-modal" role="dialog" aria-modal="true">
        <div className="ob-edit-modal__backdrop" onClick={onClose} aria-hidden="true" />
        <motion.div
          className="ob-edit-modal__inner"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {/* Header */}
          <div className="ob-edit-modal__header">
            <h3 className="ob-edit-modal__title">{t('onboarding.equipment.editTitle', 'Modifier l\'équipement')}</h3>
            <button type="button" className="ob-edit-modal__close" onClick={onClose} aria-label={t('common.close')}>
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          <div className="ob-edit-modal__body">
            {/* Photo */}
            <div className="ob-edit-modal__photo-row">
              <button
                type="button"
                className="ob-edit-modal__photo"
                onClick={() => fileRef.current?.click()}
                aria-label={t('onboarding.equipment.changePhoto', 'Changer la photo')}
              >
                {photoDataUrl ? (
                  <img src={photoDataUrl} alt="" className="ob-edit-modal__photo-img" />
                ) : (
                  <EquipmentVisual equipment={{ ...item, visualCategory: category }} size={32} />
                )}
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
                aria-label={t('onboarding.equipment.uploadPhoto', 'Uploader une photo')}
              />
              <div className="ob-edit-modal__photo-hint">
                <p>{t('onboarding.equipment.photoHint', 'Ajoute une photo de ton équipement')}</p>
                {photoDataUrl && (
                  <button
                    type="button"
                    className="ob-edit-modal__photo-remove"
                    onClick={() => setPhotoDataUrl(null)}
                  >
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
                placeholder={item.displayName}
              />
            </label>

            {/* Marque + Modèle */}
            <div className="ob-eq-manual__row">
              <label className="ob-eq-manual__field">
                <span className="ob-eq-manual__label">{t('onboarding.equipment.manualForm.brand')}</span>
                <input type="text" className="ob-eq-manual__input" value={brand} onChange={(e) => setBrand(e.target.value)} />
              </label>
              <label className="ob-eq-manual__field">
                <span className="ob-eq-manual__label">{t('onboarding.equipment.manualForm.model')}</span>
                <input type="text" className="ob-eq-manual__input" value={model} onChange={(e) => setModel(e.target.value)} />
              </label>
            </div>

            {/* Catégorie */}
            <label className="ob-eq-manual__field">
              <span className="ob-eq-manual__label">{t('onboarding.equipment.manualForm.category')}</span>
              <select className="ob-eq-manual__input" value={category} onChange={(e) => setCategory(e.target.value)}>
                {EQUIPMENT_VISUAL_CATEGORIES.map((id) => (
                  <option key={id} value={id}>{id.charAt(0).toUpperCase() + id.slice(1)}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Actions */}
          <div className="ob-edit-modal__actions">
            <button type="button" className="ob-edit-modal__delete" onClick={onDelete}>
              <Trash2 size={16} strokeWidth={2} />
              {t('common.delete', 'Supprimer')}
            </button>
            <div className="ob-edit-modal__actions-right">
              <button type="button" className="ob-eq-manual__cancel" onClick={onClose}>
                {t('common.cancel')}
              </button>
              <button type="button" className="ob-eq-manual__submit" onClick={handleSave}>
                {t('common.save', 'Enregistrer')}
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {cropSrc && (
          <ImageCropModal
            imageSrc={cropSrc}
            onConfirm={handleCropConfirm}
            onCancel={() => setCropSrc(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
