import React, {useState} from 'react';
import {Sparkles} from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  loading?: 'lazy' | 'eager';
  style?: React.CSSProperties;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
  style,
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0e172a] via-[#090e1c] to-[#131d36] p-6 text-center border border-[#1d2b48] ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 30% 20%, rgba(212, 175, 55, 0.22), transparent 55%)',
          }}
        />
        <Sparkles className="mb-3 h-7 w-7 text-[#D4AF37]/80" strokeWidth={1.25} />
        <p className="font-display text-lg font-medium text-[#F4F6FA]">
          {fallbackTitle || alt}
        </p>
        <p className="mt-1 text-xs text-[#6C7C96]">White Horse Productions Archive</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      loading={loading}
      style={style}
    />
  );
};
