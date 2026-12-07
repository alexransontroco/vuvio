import { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { Check, X } from 'lucide-react';
import { motion } from 'framer-motion';

async function getCroppedImg(imageSrc, pixelCrop) {
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });
  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(
    image,
    pixelCrop.x, pixelCrop.y,
    pixelCrop.width, pixelCrop.height,
    0, 0,
    pixelCrop.width, pixelCrop.height,
  );
  return canvas.toDataURL('image/jpeg', 0.88);
}

export default function ImageCropModal({ imageSrc, onConfirm, onCancel }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const onCropComplete = useCallback((_, areaPixels) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const handleConfirm = async () => {
    if (!croppedAreaPixels) return;
    const result = await getCroppedImg(imageSrc, croppedAreaPixels);
    onConfirm(result);
  };

  return (
    <div className="ob-crop-modal">
      <div className="ob-crop-modal__backdrop" onClick={onCancel} aria-hidden="true" />
      <motion.div
        className="ob-crop-modal__inner"
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        <div className="ob-crop-modal__header">
          <span className="ob-crop-modal__title">Cadrer la photo</span>
        </div>
        <div className="ob-crop-modal__stage">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            showGrid={false}
            cropShape="rect"
          />
        </div>
        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="ob-crop-modal__zoom"
          aria-label="Zoom"
        />
        <div className="ob-crop-modal__actions">
          <button type="button" className="ob-crop-modal__cancel" onClick={onCancel}>
            <X size={16} strokeWidth={2.2} />
            Annuler
          </button>
          <button type="button" className="ob-crop-modal__confirm" onClick={handleConfirm}>
            <Check size={16} strokeWidth={2.4} />
            Utiliser cette photo
          </button>
        </div>
      </motion.div>
    </div>
  );
}
