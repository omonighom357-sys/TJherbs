import React, { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';
import { isSafeUrl } from '../lib/format';
import { resolveMediaUrl } from '../lib/storeService';

interface SmartImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallbackTitle,
  loading = 'lazy',
}) => {
  const [resolved, setResolved] = useState<string>(() => (src && !src.startsWith('media:') && isSafeUrl(src) ? src : ''));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    if (!src) {
      setResolved('');
      return;
    }
    if (src.startsWith('media:')) {
      resolveMediaUrl(src).then((url) => {
        if (!cancelled) setResolved(url);
      });
    } else if (isSafeUrl(src)) {
      setResolved(src);
    } else {
      setResolved('');
    }
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!resolved || failed) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F3EFE6] to-[#E6DEC9] p-6 text-center text-[#143225]/70"
        role="img"
        aria-label={alt}
      >
        <Leaf className="mb-2 h-6 w-6 opacity-50" strokeWidth={1.4} />
        {fallbackTitle && (
          <span className="font-serif text-sm tracking-wide text-[#143225]/70">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
