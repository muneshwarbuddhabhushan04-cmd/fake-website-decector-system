import { ImageIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

interface PrivatePhotoPreviewProps {
  photoId: string;
  alt: string;
  className?: string;
  fallbackSrc?: string;
}

const photoDataCache = new Map<string, string>();

export function setCachedPhotoDataUrl(photoId: string, dataUrl: string) {
  photoDataCache.set(photoId, dataUrl);
}

export function getCachedPhotoDataUrl(photoId: string): string | undefined {
  return photoDataCache.get(photoId);
}

export function PrivatePhotoPreview({
  photoId,
  alt,
  className = '',
  fallbackSrc,
}: PrivatePhotoPreviewProps) {
  const [src, setSrc] = useState<string>(photoDataCache.get(photoId) || fallbackSrc || '');
  const [loading, setLoading] = useState(!photoDataCache.get(photoId) && !fallbackSrc);

  useEffect(() => {
    const cached = photoDataCache.get(photoId);
    if (cached) {
      setSrc(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    apiRequest<{ dataUrl: string }>(`/api/v1/uploads/${encodeURIComponent(photoId)}`)
      .then((res) => {
        if (!cancelled && res.dataUrl) {
          photoDataCache.set(photoId, res.dataUrl);
          setSrc(res.dataUrl);
        }
      })
      .catch(() => {
        if (!cancelled && fallbackSrc) {
          setSrc(fallbackSrc);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [photoId, fallbackSrc]);

  if (loading) {
    return (
      <div className={`animate-pulse bg-[#EFE8DC] flex items-center justify-center ${className}`}>
        <ImageIcon className="w-5 h-5 text-[#8B5E4B]/50" />
      </div>
    );
  }

  if (!src) {
    return (
      <div className={`bg-[#F2ECE1] flex flex-col items-center justify-center p-4 text-center ${className}`}>
        <ImageIcon className="w-5 h-5 text-[#8B5E4B] mb-1" />
        <span className="text-xs text-[#57534E]">Re-upload photo if session restarted</span>
      </div>
    );
  }

  return <img src={src} alt={alt} referrerPolicy="no-referrer" className={className} />;
}
