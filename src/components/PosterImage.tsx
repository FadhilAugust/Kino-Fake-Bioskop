import { useEffect, useMemo, useRef, useState } from 'react';
import { Film } from 'lucide-react';
import {
  buildPlaceholderDataUri,
  buildResponsiveImage,
  disableMediaProxyForSession,
  ImageSlot,
  isProxyUrl,
} from '../lib/media';

interface PosterImageProps {
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
  className?: string;
  imgClassName?: string;
  variant?: 'poster' | 'backdrop';
  slot?: ImageSlot;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  decoding?: 'async' | 'sync' | 'auto';
  sizes?: string;
}

export function PosterImage({
  src,
  alt,
  title,
  subtitle,
  className = '',
  imgClassName = '',
  variant = 'poster',
  slot,
  loading = 'lazy',
  fetchPriority = 'auto',
  decoding = 'async',
  sizes,
}: PosterImageProps) {
  const resolvedSlot: ImageSlot =
    slot || (variant === 'backdrop' ? 'hero-backdrop' : 'grid-poster');

  const imgRef = useRef<HTMLImageElement | null>(null);
  const [proxyBypassed, setProxyBypassed] = useState(false);
  const [retryIndex, setRetryIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const media = useMemo(
    () => buildResponsiveImage(src, resolvedSlot, { disableProxy: proxyBypassed }),
    [src, resolvedSlot, proxyBypassed]
  );

  // Ordered candidate URLs: primary sized TMDB -> alternate TMDB sizes
  const candidates = useMemo(
    () => (media.fallbackSrc ? [media.fallbackSrc, ...media.retryUrls] : []),
    [media.fallbackSrc, media.retryUrls]
  );

  useEffect(() => {
    setRetryIndex(0);
    // Instantly show images already hydrated in browser cache
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src, resolvedSlot]);

  const currentSrc = candidates[retryIndex] || '';
  const allFailed = !src || retryIndex >= candidates.length;
  const placeholderUri = useMemo(
    () => buildPlaceholderDataUri(variant),
    [variant]
  );

  const handleError = () => {
    if (!proxyBypassed && isProxyUrl(currentSrc)) {
      disableMediaProxyForSession();
      setProxyBypassed(true);
      setRetryIndex(0);
      setLoaded(false);
      return;
    }

    if (retryIndex + 1 < candidates.length) {
      setRetryIndex((idx) => idx + 1);
      setLoaded(false);
      return;
    }

    setRetryIndex(candidates.length);
  };

  if (allFailed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#1A1D26] via-[#12151C] to-[#0B0D12] text-center p-5 select-none ${className}`}
        style={{
          backgroundImage: `url("${placeholderUri}")`,
          backgroundSize: 'cover',
        }}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.6), transparent 55%)',
          }}
        />
        <Film
          className={`${variant === 'backdrop' ? 'w-10 h-10 mb-3' : 'w-8 h-8 mb-3'} text-white/30`}
          strokeWidth={1.25}
        />
        <p
          className={`font-display font-semibold text-white/80 tracking-tight leading-snug max-w-[16ch] ${
            variant === 'backdrop' ? 'text-lg' : 'text-sm'
          }`}
        >
          {title || alt}
        </p>
        {subtitle && (
          <p className="mt-1.5 text-xs text-white/40 tracking-wide">{subtitle}</p>
        )}
      </div>
    );
  }

  const resolvedSizes = sizes || media.sizes;
  const showProxyPicture = retryIndex === 0 && !proxyBypassed && Boolean(media.avifSrcSet || media.webpSrcSet);

  const imgEl = (
    <img
      ref={imgRef}
      src={currentSrc}
      srcSet={!showProxyPicture && retryIndex === 0 ? media.directSrcSet : undefined}
      alt={alt}
      width={media.width}
      height={media.height}
      sizes={resolvedSizes}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={handleError}
      className={`h-full w-full object-cover transition-opacity duration-300 ease-out ${
        loaded ? 'opacity-100' : 'opacity-0'
      } ${imgClassName}`}
    />
  );

  return (
    <div
      className={`relative overflow-hidden ${
        resolvedSlot === 'ambient-backdrop' ? 'bg-transparent' : 'bg-[#12151C]'
      } ${className}`}
    >
      {!loaded && resolvedSlot !== 'ambient-backdrop' && (
        <div
          className="absolute inset-0 kino-shimmer pointer-events-none"
          aria-hidden="true"
        />
      )}
      {showProxyPicture ? (
        <picture className="block h-full w-full">
          {media.avifSrcSet && (
            <source type="image/avif" srcSet={media.avifSrcSet} sizes={resolvedSizes} />
          )}
          {media.webpSrcSet && (
            <source type="image/webp" srcSet={media.webpSrcSet} sizes={resolvedSizes} />
          )}
          {imgEl}
        </picture>
      ) : (
        imgEl
      )}
    </div>
  );
}
