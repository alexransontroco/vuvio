import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

function safeDiagnosticSource(src) {
  try {
    const url = new URL(src, window.location.href);
    return `${url.origin}${url.pathname}`;
  } catch {
    return 'invalid image URL';
  }
}

export default function LiveCoverImage({ src, alt = '', className = '', fallbackClassName = '', loading = 'lazy', onError, ...props }) {
  const { t } = useTranslation();
  const [failedSrc, setFailedSrc] = useState(null);
  const unavailableLabel = t('common.imageLoadFailed');

  useEffect(() => setFailedSrc(null), [src]);

  if (!src) return null;

  if (failedSrc === src) {
    return (
      <div
        className={`${fallbackClassName || className} live-cover-image__fallback`}
        role="img"
        aria-label={unavailableLabel}
        title={unavailableLabel}
        data-cover-error="load-failed"
        data-cover-source={safeDiagnosticSource(src)}
      >
        <ImageOff size={18} strokeWidth={1.7} aria-hidden="true" />
        <span>{unavailableLabel}</span>
      </div>
    );
  }

  return (
    <img
      {...props}
      className={className}
      src={src}
      alt={alt}
      loading={loading}
      onError={(event) => {
        console.error('[live-cover] Image request failed', { source: safeDiagnosticSource(src) });
        setFailedSrc(src);
        onError?.(event);
      }}
    />
  );
}
