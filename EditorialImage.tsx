import { Sparkles } from 'lucide-react';
import { useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function EditorialImage({ src, alt, className = '', fallbackLabel }: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F2ECE1] via-[#E8DFD1] to-[#DFD2C0] text-[#57534E] p-6 text-center ${className}`}
      >
        <Sparkles className="w-6 h-6 text-[#8B5E4B] mb-2" />
        <span className="font-serif text-lg text-[#1C1917]">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
