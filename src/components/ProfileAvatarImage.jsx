import { useEffect, useState } from 'react';
import { normalizeLiveCoverUrl } from '../services/liveCoverUrl.js';

const FALLBACK_AVATAR = '/assets/icons/icon-192.png';

export default function ProfileAvatarImage({ src, alt = '', className = '', ...props }) {
  const resolvedSrc = normalizeLiveCoverUrl(src) || FALLBACK_AVATAR;
  const [failedSrc, setFailedSrc] = useState(null);

  useEffect(() => setFailedSrc(null), [resolvedSrc]);

  const failed = failedSrc === resolvedSrc;
  return (
    <img
      {...props}
      className={className}
      src={failed ? FALLBACK_AVATAR : resolvedSrc}
      alt={alt}
      data-profile-image-error={failed ? 'load-failed' : undefined}
      onError={() => {
        if (!failed) {
          console.warn('[profile-image] Avatar request failed; using the Vuvio fallback.');
          setFailedSrc(resolvedSrc);
        }
      }}
    />
  );
}
