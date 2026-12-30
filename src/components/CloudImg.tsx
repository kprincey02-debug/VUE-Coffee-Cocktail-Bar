import { useEffect, useState, type ImgHTMLAttributes } from 'react';
import {
  getCachedCloudMediaUrl,
  isCloudMediaUrl,
  resolveCloudMediaUrl,
} from '../lib/cloudMedia';

type CloudImgProps = ImgHTMLAttributes<HTMLImageElement>;

/**
 * Drop-in <img> replacement that seamlessly resolves permanent Cloud Firestore
 * photo references (`/media/...`) while passing normal URLs through unchanged.
 */
export function CloudImg({ src = '', onError, ...rest }: CloudImgProps) {
  const isCloud = isCloudMediaUrl(src);
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    isCloud ? getCachedCloudMediaUrl(src) : src
  );

  useEffect(() => {
    if (!src) {
      setResolvedSrc('');
      return;
    }
    if (!isCloudMediaUrl(src)) {
      setResolvedSrc(src);
      return;
    }

    const cached = getCachedCloudMediaUrl(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }

    let cancelled = false;
    setResolvedSrc('');
    void resolveCloudMediaUrl(src).then((url) => {
      if (cancelled) return;
      if (url) {
        setResolvedSrc(url);
      } else if (onError) {
        onError(new Event('error') as unknown as React.SyntheticEvent<HTMLImageElement, Event>);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [src, onError]);

  if (!resolvedSrc) {
    return null;
  }

  return <img {...rest} src={resolvedSrc} onError={onError} />;
}
