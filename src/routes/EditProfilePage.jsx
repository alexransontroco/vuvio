import { Camera, ChevronDown, ChevronLeft, Plus, Tag, Trash2, X } from 'lucide-react';
import { ACTIVITY_CATEGORIES } from '../data/activityCategories.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { normalizeProfile, readImageFile, saveOwnCreatorProfile } from '../services/profileService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { isValidSpotifyPlaylistUrl } from '../services/spotifyService.js';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../firebase.js';
import { normalizeLiveCoverUrl } from '../services/liveCoverUrl.js';
import ProfileAvatarImage from '../components/ProfileAvatarImage.jsx';
import LiveCoverImage from '../components/LiveCoverImage.jsx';

const languageOptionValues = ['French', 'English', 'Spanish', 'Italian', 'German', 'Portuguese', 'Arabic', 'Japanese', 'Other'];
const legacyCategoryValues = ['Craft', 'Cooking', 'Agriculture', 'Sport', 'Transport', 'Music', 'Nature', 'Science', 'Education', 'Construction', 'Creation', 'Other'];
function buildForm(profile) {
  return {
    ...profile,
    displayName: profile.displayName ?? profile.name ?? '',
    profession: profile.profession ?? '',
    city: profile.city ?? '',
    country: profile.country ?? '',
    bio: profile.bio ?? '',
    websiteUrl: profile.websiteUrl ?? '',
    instagramUrl: profile.instagramUrl ?? '',
    youtubeUrl: profile.youtubeUrl ?? '',
    avatarUrl: normalizeLiveCoverUrl(profile.avatarUrl ?? null),
    coverUrl: normalizeLiveCoverUrl(profile.coverUrl ?? null),
    languages: profile.languages ?? [],
    categories: profile.categories ?? [],
    playlists: profile.playlists ?? [],
  };
}

function EditProfileHeader({ canSave, saving, status, onBack, onSave }) {
  const { t } = useTranslation();
  return (
    <header className="edit-profile-header">
      <button type="button" onClick={onBack} aria-label={t('common.back')}>
        <ChevronLeft size={20} strokeWidth={1.9} />
      </button>
      <h1>{t('profile.editProfile')}</h1>
      <button type="button" className="edit-profile-header__save" disabled={!canSave || saving} onClick={onSave}>
        {saving ? t('common.saving') : t('common.save')}
      </button>
      {status ? <p className="edit-profile-header__status" role="alert">{status}</p> : null}
    </header>
  );
}

function ProfileImagesEditor({ form, onImageChange, onError, progress, saving }) {
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const { t } = useTranslation();

  const onFile = async (event, field) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const previewUrl = await readImageFile(file);
      onImageChange(field, previewUrl, file);
      onError('');
    } catch (error) {
      onError(error.message.startsWith('Unsupported format') ? t('editProfile.imageFormatInvalid') : error.message.startsWith('This image is too large') ? t('editProfile.imageTooLarge') : t('editProfile.imageReadFailed'));
    } finally {
      event.target.value = '';
    }
  };

  return (
    <section className="edit-image-editor" aria-label={t('editProfile.profileImages')}>
      <h2>{t('editProfile.profileImages')}</h2>
      <div className={`edit-image-editor__cover${form.coverUrl ? '' : ' edit-image-editor__cover--empty'}`}>
        {form.coverUrl ? <LiveCoverImage src={normalizeLiveCoverUrl(form.coverUrl)} className="edit-image-editor__cover-photo" fallbackClassName="edit-image-editor__cover-fallback" alt={t('editProfile.coverPreview')} loading="eager" /> : null}
        <div className="edit-image-editor__cover-actions">
          <button type="button" onClick={() => coverInputRef.current?.click()} disabled={saving}>
            <Camera size={15} strokeWidth={1.9} />
            {form.coverUrl ? t('editProfile.replaceCover') : t('editProfile.addCover')}
          </button>
          {form.coverUrl ? <button type="button" className="edit-image-editor__remove" onClick={() => onImageChange('coverUrl', null, null)} disabled={saving} aria-label={t('editProfile.removeCover')}><Trash2 size={15} /></button> : null}
        </div>
        {progress.coverUrl != null ? <div className="edit-image-editor__progress"><span>{t('editProfile.uploadingCover', { percent: progress.coverUrl })}</span><progress max="100" value={progress.coverUrl} /></div> : null}
      </div>
      <div className="edit-image-editor__avatar">
        <ProfileAvatarImage src={form.avatarUrl} alt={t('editProfile.avatarPreview')} />
        <button type="button" onClick={() => avatarInputRef.current?.click()} aria-label={t(form.avatarUrl ? 'editProfile.editAvatar' : 'editProfile.addAvatar')} disabled={saving}>
          <Camera size={15} strokeWidth={2} />
        </button>
        {form.avatarUrl ? <button type="button" className="edit-image-editor__avatar-remove" onClick={() => onImageChange('avatarUrl', null, null)} aria-label={t('editProfile.removeAvatar')} disabled={saving}><X size={13} /></button> : null}
      </div>
      {progress.avatarUrl != null ? <div className="edit-image-editor__avatar-progress">{t('editProfile.uploadingAvatar', { percent: progress.avatarUrl })}</div> : null}
      <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onFile(event, 'coverUrl')} />
      <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => onFile(event, 'avatarUrl')} />
    </section>
  );
}

function Field({ id, label, value, onChange, error, required = false, optional = false, prefix, maxLength, multiline = false, type = 'text', placeholder = '' }) {
  const fieldId = id || label.toLowerCase().replaceAll(' ', '-');
  const Input = multiline ? 'textarea' : 'input';
  const { t } = useTranslation();

  return (
    <label className={error ? 'edit-field has-error' : 'edit-field'} htmlFor={fieldId}>
      <span>
        {label}
        {required ? <small> {t('editProfile.required')}</small> : null}
        {optional ? <small> {t('editProfile.optional')}</small> : null}
      </span>
      <div className="edit-field__control">
        {prefix ? <em>{prefix}</em> : null}
        <Input
          id={fieldId}
          type={multiline ? undefined : type}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      {maxLength ? <small className="edit-field__count">{value.length} / {maxLength}</small> : null}
      {error ? <strong>{error}</strong> : null}
    </label>
  );
}

function ChipSelector({ title, options, value, onChange, labelFor, countLabel, showCategoryStyle = false }) {
  const toggle = (item) => {
    onChange(value.includes(item) ? value.filter((current) => current !== item) : [...value, item]);
  };

  return (
    <details className="edit-form-section edit-collapsible">
      <summary><span>{title}</span><small>{countLabel}</small><ChevronDown size={16} aria-hidden="true" /></summary>
      <div className="edit-chip-row">
        {options.map((item) => {
          const key = typeof item === 'string' ? item : item.id;
          const active = value.includes(key);
          const Icon = typeof item === 'object' ? item.icon : null;
          return (
            <button
              key={key}
              type="button"
              className={active ? 'is-active' : ''}
              style={showCategoryStyle && typeof item === 'object' ? { '--edit-chip-color': item.color } : undefined}
              aria-pressed={active}
              onClick={() => toggle(key)}
            >
              {Icon ? <Icon size={14} strokeWidth={1.9} aria-hidden="true" /> : null}
              {labelFor ? labelFor(key, typeof item === 'object' ? item.label : item) : typeof item === 'object' ? item.label : item}
            </button>
          );
        })}
      </div>
    </details>
  );
}

function PlaylistsEditor({ playlists, onChange }) {
  const [newPlaylistUrl, setNewPlaylistUrl] = useState('');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistCategory, setNewPlaylistCategory] = useState(null);
  const [addError, setAddError] = useState('');
  const { t } = useTranslation();

  const handleAdd = () => {
    setAddError('');

    const nameError = !newPlaylistName.trim()
      ? t('editProfile.playlistNameRequired')
      : newPlaylistName.trim().length > 100
        ? t('editProfile.playlistNameTooLong')
        : '';

    if (nameError) {
      setAddError(nameError);
      return;
    }

    if (!newPlaylistUrl.trim()) {
      setAddError(t('editProfile.playlistUrlRequired'));
      return;
    }

    if (!isValidSpotifyPlaylistUrl(newPlaylistUrl)) {
      setAddError(t('editProfile.playlistUrlInvalid'));
      return;
    }

    const updated = [
      ...playlists,
      {
        id: `playlist-${Date.now()}`,
        name: newPlaylistName.trim(),
        spotifyUrl: newPlaylistUrl.trim(),
        platform: 'Spotify',
        category: newPlaylistCategory,
      },
    ];

    onChange(updated);
    setNewPlaylistName('');
    setNewPlaylistUrl('');
    setNewPlaylistCategory(null);
  };

  const handleRemove = (id) => {
    onChange(playlists.filter((p) => p.id !== id));
  };

  return (
    <details className="edit-form-section edit-collapsible">
      <summary><span>{t('editProfile.playlists')}</span><small>{t('editProfile.itemsCount', { count: playlists.length })}</small><ChevronDown size={16} aria-hidden="true" /></summary>
      <p className="edit-section-description">
        {t('editProfile.playlistsDescription')}
      </p>

      {addError && <p style={{ color: '#ff6b6b', marginBottom: '12px', fontSize: '13px' }}>{addError}</p>}

      <div style={{ overflowX: 'auto', display: 'flex', gap: '8px', paddingBottom: '4px', marginBottom: '16px', scrollbarWidth: 'none' }}>
        <button
          type="button"
          onClick={() => setNewPlaylistCategory(null)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '5px',
            padding: '6px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: '600',
            whiteSpace: 'nowrap', cursor: 'pointer', border: '0.5px solid',
            borderColor: newPlaylistCategory === null ? 'rgba(43,217,200,0.5)' : 'rgba(255,255,255,0.1)',
            background: newPlaylistCategory === null ? 'rgba(43,217,200,0.1)' : 'rgba(255,255,255,0.04)',
            color: newPlaylistCategory === null ? '#2bd9c8' : 'rgba(242,247,246,0.55)',
          }}
        >
          {t('editProfile.playlistCategories.general')}
        </button>
        {ACTIVITY_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setNewPlaylistCategory(cat.id)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '5px',
              padding: '6px 12px', borderRadius: '999px', fontSize: '12px', fontWeight: '600',
              whiteSpace: 'nowrap', cursor: 'pointer', border: '0.5px solid',
              borderColor: newPlaylistCategory === cat.id ? 'rgba(43,217,200,0.5)' : 'rgba(255,255,255,0.1)',
              background: newPlaylistCategory === cat.id ? 'rgba(43,217,200,0.1)' : 'rgba(255,255,255,0.04)',
              color: newPlaylistCategory === cat.id ? '#2bd9c8' : 'rgba(242,247,246,0.55)',
            }}
          >
            <cat.icon size={13} strokeWidth={1.8} style={{ color: newPlaylistCategory === cat.id ? cat.color : 'rgba(242,247,246,0.4)' }} />
            {t(`onboarding.categories.${cat.id}`, cat.label)}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gap: '12px', marginBottom: '20px' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '13px', fontWeight: '600', color: 'rgba(242, 247, 246, 0.92)' }}>{t('editProfile.playlistName')}</span>
          <input
            type="text"
            value={newPlaylistName}
            onChange={(e) => setNewPlaylistName(e.target.value)}
            placeholder={t('editProfile.playlistNamePlaceholder')}
            maxLength={100}
            style={{
              padding: '12px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '0.5px solid rgba(43, 217, 200, 0.2)',
              color: 'rgba(242, 247, 246, 0.92)',
              fontSize: '14px',
            }}
            onKeyPress={(e) => e.key === 'Enter' && handleAdd()}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '13px', fontWeight: '600', color: 'rgba(242, 247, 246, 0.92)' }}>{t('editProfile.playlistUrl')}</span>
          <input
            type="url"
            value={newPlaylistUrl}
            onChange={(e) => setNewPlaylistUrl(e.target.value)}
            placeholder={t('editProfile.playlistUrlPlaceholder')}
            style={{
              padding: '12px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '0.5px solid rgba(43, 217, 200, 0.2)',
              color: 'rgba(242, 247, 246, 0.92)',
              fontSize: '14px',
            }}
            onKeyPress={(e) => e.key === 'Enter' && handleAdd()}
          />
        </label>
        <button
          type="button"
          onClick={handleAdd}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            justifyContent: 'center',
            padding: '12px',
            borderRadius: '8px',
            background: 'rgba(43, 217, 200, 0.12)',
            border: '0.5px solid rgba(43, 217, 200, 0.3)',
            color: '#2bd9c8',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 150ms ease',
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'rgba(43, 217, 200, 0.18)';
            e.target.style.borderColor = 'rgba(43, 217, 200, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'rgba(43, 217, 200, 0.12)';
            e.target.style.borderColor = 'rgba(43, 217, 200, 0.3)';
          }}
        >
          <Plus size={16} strokeWidth={2} />
          {t('editProfile.playlistAdd')}
        </button>
      </div>

      {playlists.length > 0 && (
        <div style={{ display: 'grid', gap: '8px' }}>
          {playlists.map((playlist) => (
            <div
              key={playlist.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: 'rgba(30, 215, 96, 0.06)',
                border: '0.5px solid rgba(30, 215, 96, 0.2)',
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
                <circle cx="12" cy="12" r="12" fill="#1ED760" />
                <path d="M7 9.5c2.8-1 6.4-.8 8.8.8" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M7.5 12c2.4-.8 5.5-.6 7.5.8" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
                <path d="M8 14.5c1.9-.6 4.3-.4 5.8.6" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: 'rgba(242, 247, 246, 0.95)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {playlist.name}
                </p>
                {(() => {
                  const cat = playlist.category ? ACTIVITY_CATEGORIES.find((c) => c.id === playlist.category) : null;
                  return cat ? (
                    <p style={{ margin: '2px 0 0', fontSize: '11px', color: cat.color, fontWeight: 500, display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <cat.icon size={10} strokeWidth={2} />
                      {t(`onboarding.categories.${cat.id}`, cat.label)}
                    </p>
                  ) : (
                    <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#1ED760', fontWeight: 500 }}>{t('editProfile.spotify')}</p>
                  );
                })()}
              </div>
              <button
                type="button"
                onClick={() => handleRemove(playlist.id)}
                style={{
                  flexShrink: 0,
                  padding: '6px',
                  background: 'transparent',
                  border: 'none',
                  borderRadius: '6px',
                  color: 'rgba(242, 247, 246, 0.3)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'color 150ms ease',
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#ff6b6b'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(242, 247, 246, 0.3)'}
              >
                <Trash2 size={15} strokeWidth={2} />
              </button>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}

function SocialLinksFields({ form, update, errors }) {
  const { t } = useTranslation();
  return (
    <details className="edit-form-section edit-collapsible">
      <summary><span>{t('editProfile.links')}</span><small>{t('editProfile.socialLinksCount', { count: [form.websiteUrl, form.instagramUrl, form.youtubeUrl].filter(Boolean).length })}</small><ChevronDown size={16} aria-hidden="true" /></summary>
      <Field id="website-url" label={t('editProfile.website')} value={form.websiteUrl} onChange={(value) => update('websiteUrl', value)} error={errors.websiteUrl} type="url" optional placeholder={t('editProfile.websitePlaceholder')} />
      <Field id="instagram-url" label="Instagram" value={form.instagramUrl} onChange={(value) => update('instagramUrl', value)} error={errors.instagramUrl} optional placeholder={t('editProfile.instagramPlaceholder')} />
      <Field id="youtube-url" label="YouTube" value={form.youtubeUrl} onChange={(value) => update('youtubeUrl', value)} error={errors.youtubeUrl} optional placeholder={t('editProfile.youtubePlaceholder')} />
    </details>
  );
}

function UnsavedChangesDialog({ onCancel, onDiscard }) {
  const { t } = useTranslation();
  return (
    <div className="edit-confirm" role="dialog" aria-modal="true" aria-label={t('editProfile.discardTitle')}>
      <div className="edit-confirm__panel">
        <button type="button" className="edit-confirm__close" onClick={onCancel} aria-label={t('common.close')}>
          <X size={16} strokeWidth={2} />
        </button>
        <h2>{t('editProfile.discardTitle')}</h2>
        <p>{t('editProfile.discardBody')}</p>
        <button type="button" onClick={onCancel}>{t('editProfile.keepEditing')}</button>
        <button type="button" className="is-danger" onClick={onDiscard}>{t('editProfile.discard')}</button>
      </div>
    </div>
  );
}

function isValidOptionalUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (!/^https?:\/\//i.test(trimmed)) return /^[^\s]+\.[^\s]+$/.test(trimmed);

  try {
    const url = new URL(trimmed);
    return ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
}

function isValidInstagram(value) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (/^https?:\/\//i.test(trimmed)) return isValidOptionalUrl(trimmed);
  return /^@?[a-zA-Z0-9._]{1,30}$/.test(trimmed);
}

export default function EditProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, userProfile, profileLoading, setLocalUserProfile } = useAuth();

  const [form, setForm] = useState(() => buildForm({}));
  const [initialSnapshot, setInitialSnapshot] = useState('');
  const [hasInitialized, setHasInitialized] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [toast, setToast] = useState('');
  const [imageError, setImageError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const pendingFilesRef = useRef({});

  useEffect(() => {
    if (!profileLoading && userProfile && !hasInitialized) {
      const built = buildForm(userProfile);
      setForm(built);
      setInitialSnapshot(JSON.stringify(built));
      setHasInitialized(true);
    }
  }, [profileLoading, userProfile, hasInitialized]);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const errors = {
    displayName: form.displayName.trim().length < 2 || form.displayName.trim().length > 50
      ? t('editProfile.displayNameInvalid')
      : '',
    websiteUrl: isValidOptionalUrl(form.websiteUrl) ? '' : t('editProfile.invalidUrl'),
    instagramUrl: isValidInstagram(form.instagramUrl) ? '' : t('editProfile.invalidInstagram'),
    youtubeUrl: isValidOptionalUrl(form.youtubeUrl) ? '' : t('editProfile.invalidUrl'),
  };

  const dirty = JSON.stringify(form) !== initialSnapshot;
  const canSave = dirty && !Object.values(errors).some(Boolean) && !saving;

  useEffect(() => {
    const onBeforeUnload = (event) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const back = () => {
    if (dirty) {
      setShowConfirm(true);
      return;
    }
    navigate('/profile');
  };

  const handleImageChange = (field, previewUrl, file) => {
    pendingFilesRef.current[field] = file || null;
    update(field, previewUrl);
  };

  const categoryOptions = useMemo(() => {
    const categoryIds = new Set(ACTIVITY_CATEGORIES.map((category) => category.id));
    const savedLegacy = form.categories
      .filter((category) => typeof category === 'string' && !categoryIds.has(category))
      .map((id) => ({ id, label: t(`editProfile.legacyCategories.${id}`, id), icon: Tag, color: '#91a4b8' }));
    return [...ACTIVITY_CATEGORIES, ...savedLegacy];
  }, [form.categories, t]);

  const uploadProfileImage = async (value, file, field) => {
    if (!value) return null;
    if (!file && !value.startsWith('data:')) return normalizeLiveCoverUrl(value);
    const uploadFile = file || await (await fetch(value)).blob();
    const ext = uploadFile.type === 'image/png' ? 'png' : uploadFile.type === 'image/webp' ? 'webp' : 'jpg';
    const uploadId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const objectRef = storageRef(storage, `users/${user.uid}/profile/${field}-${uploadId}.${ext}`);
    const task = uploadBytesResumable(objectRef, uploadFile, { contentType: uploadFile.type });
    await new Promise((resolve, reject) => {
      task.on('state_changed', (snapshot) => {
        const percent = snapshot.totalBytes ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100) : 0;
        setUploadProgress((current) => ({ ...current, [`${field}Url`]: percent }));
      }, reject, resolve);
    });
    return normalizeLiveCoverUrl(await getDownloadURL(objectRef));
  };

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    setSaveError('');
    setUploadProgress({});
    try {
      const [avatarUrl, coverUrl] = await Promise.all([
        uploadProfileImage(form.avatarUrl, pendingFilesRef.current.avatarUrl, 'avatar'),
        uploadProfileImage(form.coverUrl, pendingFilesRef.current.coverUrl, 'cover'),
      ]);
      const updated = await saveOwnCreatorProfile({
        ...form,
        avatarUrl,
        coverUrl,
        id: user?.uid || form.id,
        uid: user?.uid || form.uid,
        name: form.displayName,
      });
      const built = buildForm(updated);
      pendingFilesRef.current = {};
      setForm(built);
      setInitialSnapshot(JSON.stringify(built));
      setLocalUserProfile?.(updated);
      setUploadProgress({});
      setToast(t('editProfile.saved'));
      window.setTimeout(() => navigate('/profile'), 450);
    } catch (err) {
      console.error('[EditProfile] Save failed', { code: err?.code, message: err?.message });
      setSaveError(err?.code?.startsWith('storage/') ? t('editProfile.uploadFailed') : t('editProfile.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  if (profileLoading) {
    return (
      <div className="edit-profile-layout" aria-label={t('profile.editProfile')}>
        <EditProfileHeader canSave={false} saving={true} onBack={() => navigate('/profile')} onSave={() => {}} />
        <section className="screen-scroll edit-profile-screen">
          <div className="edit-profile-loading">{t('editProfile.loading')}</div>
        </section>
      </div>
    );
  }

  return (
    <div className="edit-profile-layout" aria-label={t('profile.editProfile')}>
      <EditProfileHeader canSave={canSave} saving={saving} status={saveError} onBack={back} onSave={save} />
      <section className="screen-scroll edit-profile-screen">
        <ProfileImagesEditor form={form} onImageChange={handleImageChange} onError={setImageError} progress={uploadProgress} saving={saving} />
        {imageError ? <p className="edit-profile-error">{imageError}</p> : null}

        <section className="edit-form-section">
          <h2>{t('editProfile.publicInformation')}</h2>
          <Field id="display-name" label={t('editProfile.displayName')} value={form.displayName} onChange={(value) => update('displayName', value)} error={errors.displayName} required placeholder={t('editProfile.displayNamePlaceholder')} />
          <Field id="profession" label={t('editProfile.profession')} value={form.profession} onChange={(value) => update('profession', value)} optional placeholder={t('editProfile.professionPlaceholder')} />
          <Field id="city" label={t('editProfile.city')} value={form.city} onChange={(value) => update('city', value)} optional placeholder={t('editProfile.cityPlaceholder')} />
          <Field id="country" label={t('editProfile.country')} value={form.country} onChange={(value) => update('country', value)} optional placeholder={t('editProfile.countryPlaceholder')} />
          <Field id="bio" label={t('editProfile.bio')} value={form.bio} onChange={(value) => update('bio', value)} maxLength={160} multiline optional placeholder={t('editProfile.bioPlaceholder')} />
        </section>

        <ChipSelector title={t('editProfile.spokenLanguages')} options={languageOptionValues} value={form.languages} onChange={(value) => update('languages', value)} labelFor={(key) => t(`editProfile.languages.${key}`, key)} countLabel={t('editProfile.selectedCount', { count: form.languages.length })} />
        <ChipSelector title={t('editProfile.categories')} options={categoryOptions} value={form.categories} onChange={(value) => update('categories', value)} labelFor={(key, fallback) => t(`onboarding.categories.${key}`, t(`editProfile.legacyCategories.${key}`, fallback))} countLabel={t('editProfile.selectedCount', { count: form.categories.length })} showCategoryStyle />
        <PlaylistsEditor playlists={form.playlists} onChange={(value) => update('playlists', value)} />
        <SocialLinksFields form={form} update={update} errors={errors} />

        {showConfirm ? <UnsavedChangesDialog onCancel={() => setShowConfirm(false)} onDiscard={() => navigate('/profile')} /> : null}
        {toast ? <div className="profile-toast" role="status">{toast}</div> : null}
      </section>
    </div>
  );
}
