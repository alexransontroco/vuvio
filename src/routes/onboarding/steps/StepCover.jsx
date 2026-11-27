import { useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { readImageFile } from '../../../services/profileService.js';
import BrandMark from '../../../components/BrandMark.jsx';

// SVG silhouette de montagne pour le Screen 0
function MountainSilhouette() {
  return (
    <div className="ob-cover__mountain" aria-hidden="true">
      <svg
        viewBox="0 0 390 160"
        preserveAspectRatio="xMidYMax meet"
        xmlns="http://www.w3.org/2000/svg"
        className="ob-cover__mountain-svg"
      >
        <defs>
          <linearGradient id="mtGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d2d47" />
            <stop offset="100%" stopColor="#02101b" />
          </linearGradient>
        </defs>
        {/* Montagne principale */}
        <path
          d="M0,160 L0,110 L40,80 L70,95 L110,45 L150,75 L185,20 L220,65 L260,40 L300,70 L340,55 L370,85 L390,70 L390,160 Z"
          fill="url(#mtGrad)"
        />
        {/* Couche plus sombre au premier plan */}
        <path
          d="M0,160 L0,140 L50,120 L90,130 L130,105 L170,118 L200,98 L230,112 L270,100 L310,115 L350,108 L390,120 L390,160 Z"
          fill="#04131f"
          opacity="0.9"
        />
      </svg>
    </div>
  );
}

export default function StepCover({ draft, patch }) {
  const { t } = useTranslation();
  const fileRef = useRef(null);

  // Debounced firstName for the greeting bubble
  const rawFirstName = (draft.displayName || '').trim().split(/\s+/)[0] || '';
  const [debouncedFirstName, setDebouncedFirstName] = useState(rawFirstName);

  useEffect(() => {
    // If pre-filled on mount (rawFirstName already has length >= 2), show immediately
    if (rawFirstName === debouncedFirstName) return;
    const timer = setTimeout(() => {
      setDebouncedFirstName(rawFirstName);
    }, 600);
    return () => clearTimeout(timer);
  }, [rawFirstName]); // eslint-disable-line react-hooks/exhaustive-deps

  const showGreeting = debouncedFirstName.length >= 2;

  // Avatar initials fallback
  const initials = rawFirstName ? rawFirstName[0].toUpperCase() : '?';

  const handleSelectAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFile(file);
      patch({ avatarPreview: dataUrl, avatarDataUrl: dataUrl });
    } catch { /* ignore */ }
    e.target.value = '';
  };

  return (
    <div className="ob-step ob-step--cover">

      {/* Zone titre + sous-titre */}
      <div className="ob-cover__hero">
        <motion.h1
          className="ob-cover__title"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut', delay: 0.05 }}
        >
          {t('onboarding.cover.welcomeTitle')}
        </motion.h1>
        <motion.p
          className="ob-cover__subtitle"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut', delay: 0.15 }}
        >
          {t('onboarding.cover.welcomeSubtitle')}
        </motion.p>
      </div>

      {/* Champ identité */}
      <motion.div
        className="ob-cover__profile"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut', delay: 0.4 }}
      >
        <div className="ob-cover__avatar-wrap">
          <div className="ob-cover__avatar-container">
            <button
              type="button"
              className="ob-cover__avatar"
              onClick={() => fileRef.current?.click()}
              aria-label={t('onboarding.cover.addPhoto')}
            >
              {draft.avatarPreview ? (
                <>
                  <img src={draft.avatarPreview} alt="" />
                  <span className="ob-cover__avatar-edit" aria-hidden="true">
                    <Camera size={14} strokeWidth={2} />
                  </span>
                </>
              ) : (
                <Camera size={20} strokeWidth={1.8} className="ob-cover__avatar-cam" aria-hidden="true" />
              )}
            </button>
            {!draft.avatarPreview && (
              <span className="ob-cover__avatar-cam-badge" aria-hidden="true">+</span>
            )}
          </div>
          {!draft.avatarPreview && (
            <span className="ob-cover__avatar-hint" aria-hidden="true">
              {t('onboarding.cover.addPhoto')}
            </span>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: 'none' }}
          onChange={handleSelectAvatar}
        />
        <div className="ob-cover__name-field">
          <label className="ob-cover__name-label" htmlFor="ob-cover-name">
            {t('onboarding.cover.displayNameLabel')}
          </label>
          <input
            id="ob-cover-name"
            type="text"
            className="ob-cover__name-input"
            value={draft.displayName}
            onChange={(e) => patch({ displayName: e.target.value })}
            placeholder={t('onboarding.cover.displayNamePlaceholder')}
            autoComplete="name"
          />
        </div>
      </motion.div>

      {/* Animated greeting reply bubble */}
      <AnimatePresence>
        {showGreeting && (
          <motion.div
            className="ob-cover__greeting-bubble"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            <span className="ob-cover__companion-icon" aria-hidden="true">
              <BrandMark size={20} />
            </span>
            <span className="ob-cover__companion-text">
              {t('onboarding.cover.companionGreeting', { firstName: debouncedFirstName })}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Silhouette de montagne décorative */}
      <MountainSilhouette />
    </div>
  );
}
