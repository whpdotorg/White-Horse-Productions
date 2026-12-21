import React from 'react';

export const BRAND_ASSETS = {
  logoWebp: '/assets/brand/white-horse-logo-gold.webp',
  logoPng: '/assets/brand/white-horse-logo-gold.png',
  logoSmallWebp: '/assets/brand/white-horse-logo-gold-sm.webp',
  logoSmallPng: '/assets/brand/white-horse-logo-gold-sm.png',
  emblemWebp: '/assets/brand/white-horse-emblem.webp',
  emblemPng: '/assets/brand/white-horse-emblem.png',
} as const;

export type BrandLogoVariant = 'full' | 'emblem';

export type BrandLogoSize =
  | 'hero'
  | 'header'
  | 'header-mobile'
  | 'footer'
  | 'sidebar'
  | 'auth'
  | 'loading'
  | 'empty'
  | 'eyebrow';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  alt?: string;
  decorative?: boolean;
  priority?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  hero: 'h-36 w-auto sm:h-48 md:h-56 lg:h-64',
  header: 'h-[46px] w-auto sm:h-[56px] md:h-[58px]',
  'header-mobile': 'h-12 w-auto',
  footer: 'h-16 w-auto min-[600px]:h-[72px] min-[1025px]:h-[84px]',
  sidebar: 'h-16 w-auto',
  auth: 'h-20 w-auto sm:h-24',
  loading: 'h-16 w-auto sm:h-20',
  empty: 'h-12 w-auto sm:h-14',
  eyebrow: 'h-5 w-5',
};

/**
 * Single official White Horse Productions logo component.
 * Renders the exact uploaded artwork with preserved proportions, transparency, and gold finish.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'full',
  size = 'header',
  alt = 'White Horse Productions',
  decorative = false,
  priority = false,
  className = '',
}) => {
  const isEmblem = variant === 'emblem';
  const useLarge =
    size === 'hero' || size === 'footer' || size === 'auth' || size === 'loading';

  const webpSrc = isEmblem
    ? BRAND_ASSETS.emblemWebp
    : useLarge
      ? BRAND_ASSETS.logoWebp
      : BRAND_ASSETS.logoSmallWebp;

  const pngSrc = isEmblem
    ? BRAND_ASSETS.emblemPng
    : useLarge
      ? BRAND_ASSETS.logoPng
      : BRAND_ASSETS.logoSmallPng;

  const intrinsicWidth = isEmblem ? 800 : useLarge ? 1200 : 600;
  const intrinsicHeight = isEmblem ? 800 : useLarge ? 601 : 300;

  return (
    <picture className="inline-flex shrink-0 items-center">
      <source srcSet={webpSrc} type="image/webp" />
      <img
        src={pngSrc}
        alt={decorative ? '' : alt}
        aria-hidden={decorative ? true : undefined}
        width={intrinsicWidth}
        height={intrinsicHeight}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
        loading={priority ? 'eager' : 'lazy'}
        draggable={false}
        className={`block select-none object-contain ${SIZE_CLASSES[size]} ${className}`}
      />
    </picture>
  );
};
