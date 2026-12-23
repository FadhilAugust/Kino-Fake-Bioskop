export type ImageSlot =
  | 'thumb'
  | 'grid-poster'
  | 'detail-poster'
  | 'modal-backdrop'
  | 'hero-backdrop'
  | 'ambient-backdrop';

export type TmdbPosterSize = 'w154' | 'w185' | 'w342' | 'w500';
export type TmdbBackdropSize = 'w300' | 'w780' | 'w1280';

export interface ResponsiveImageConfig {
  avifSrcSet?: string;
  webpSrcSet?: string;
  directSrcSet?: string;
  fallbackSrc: string;
  retryUrls: string[];
  sizes: string;
  width: number;
  height: number;
}

const TMDB_IMAGE_HOST = 'image.tmdb.org';
const TMDB_PATH_REGEX = /^https?:\/\/image\.tmdb\.org\/t\/p\/[^/]+(\/.+)$/i;
const PROXY_DISABLED_STORAGE_KEY = 'kino_media_proxy_disabled';

let proxyDisabledInMemory: boolean | null = null;

function isWebpProxyDisabled(): boolean {
  if (proxyDisabledInMemory !== null) return proxyDisabledInMemory;
  try {
    proxyDisabledInMemory =
      typeof window !== 'undefined' &&
      window.sessionStorage.getItem(PROXY_DISABLED_STORAGE_KEY) === '1';
  } catch {
    proxyDisabledInMemory = false;
  }
  return proxyDisabledInMemory;
}

/**
 * Circuit-breaker: if the WebP/AVIF proxy is blocked by network/CORS once,
 * disable it for the current session so subsequent images load directly from TMDB.
 */
export function disableMediaProxyForSession(): void {
  proxyDisabledInMemory = true;
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(PROXY_DISABLED_STORAGE_KEY, '1');
    }
  } catch {
    // Ignore storage errors
  }
}

export function isProxyUrl(url: string): boolean {
  return url.startsWith('https://wsrv.nl/');
}

export function extractTmdbFilePath(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(TMDB_PATH_REGEX);
  if (match && match[1]) return match[1];
  if (trimmed.startsWith('/') && /\.(jpe?g|png|webp|avif)$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function isTmdbImageUrl(url: string): boolean {
  return url.includes(TMDB_IMAGE_HOST) || extractTmdbFilePath(url) !== null;
}

/**
 * Rewrite any TMDB URL (including legacy `original` URLs) to an explicit responsive size.
 */
export function buildTmdbUrl(
  urlOrPath: string,
  size: TmdbPosterSize | TmdbBackdropSize
): string {
  const filePath = extractTmdbFilePath(urlOrPath);
  if (!filePath) return urlOrPath;
  return `https://image.tmdb.org/t/p/${size}${filePath}`;
}

/**
 * Wrap an external image URL through wsrv.nl for on-the-fly WebP/AVIF transcoding & compression.
 */
export function buildOptimizedProxyUrl(
  rawUrl: string,
  options: {
    width?: number;
    quality?: number;
    output?: 'webp' | 'avif';
  } = {}
): string {
  if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
    return rawUrl;
  }
  if (!/^https?:\/\//i.test(rawUrl) || isProxyUrl(rawUrl)) {
    return rawUrl;
  }

  const output = options.output || 'webp';
  const quality = options.quality ?? 78;
  const params = new URLSearchParams({
    url: rawUrl,
    output,
    q: String(quality),
    we: '',
    n: '-1',
  });
  if (options.width && options.width > 0) {
    params.set('w', String(Math.round(options.width)));
  }
  return `https://wsrv.nl/?${params.toString()}`;
}

interface SlotSpec {
  primarySize: TmdbPosterSize | TmdbBackdropSize;
  hiDpiSize: TmdbPosterSize | TmdbBackdropSize;
  fallbackSize: TmdbPosterSize | TmdbBackdropSize;
  width: number;
  height: number;
  hiDpiWidth: number;
  sizes: string;
  quality: number;
}

const SLOT_SPECS: Record<ImageSlot, SlotSpec> = {
  thumb: {
    primarySize: 'w154',
    hiDpiSize: 'w185',
    fallbackSize: 'w154',
    width: 154,
    height: 231,
    hiDpiWidth: 185,
    sizes: '(max-width: 640px) 64px, 80px',
    quality: 75,
  },
  'grid-poster': {
    primarySize: 'w342',
    hiDpiSize: 'w500',
    fallbackSize: 'w185',
    width: 342,
    height: 513,
    hiDpiWidth: 500,
    sizes: '(max-width: 640px) 46vw, (max-width: 1024px) 25vw, 220px',
    quality: 78,
  },
  'detail-poster': {
    primarySize: 'w342',
    hiDpiSize: 'w500',
    fallbackSize: 'w185',
    width: 342,
    height: 513,
    hiDpiWidth: 500,
    sizes: '(max-width: 640px) 112px, 144px',
    quality: 80,
  },
  'modal-backdrop': {
    primarySize: 'w780',
    hiDpiSize: 'w780',
    fallbackSize: 'w300',
    width: 780,
    height: 439,
    hiDpiWidth: 780,
    sizes: '(max-width: 768px) 100vw, 768px',
    quality: 76,
  },
  'hero-backdrop': {
    primarySize: 'w780',
    hiDpiSize: 'w1280',
    fallbackSize: 'w300',
    width: 1280,
    height: 720,
    hiDpiWidth: 1280,
    sizes: '100vw',
    quality: 80,
  },
  'ambient-backdrop': {
    primarySize: 'w300',
    hiDpiSize: 'w300',
    fallbackSize: 'w300',
    width: 300,
    height: 169,
    hiDpiWidth: 300,
    sizes: '100vw',
    quality: 55,
  },
};

function dedupe(urls: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const url of urls) {
    if (url && !seen.has(url)) {
      seen.add(url);
      out.push(url);
    }
  }
  return out;
}

/**
 * Resolve responsive AVIF/WebP `<picture>` sources, explicit dimensions (CLS-safe),
 * and an ordered error-fallback chain for any poster or backdrop URL.
 */
export function buildResponsiveImage(
  rawUrl: string,
  slot: ImageSlot,
  options?: { useProxy?: boolean; disableProxy?: boolean }
): ResponsiveImageConfig {
  const spec = SLOT_SPECS[slot];

  if (!rawUrl) {
    return {
      fallbackSrc: '',
      retryUrls: [],
      sizes: spec.sizes,
      width: spec.width,
      height: spec.height,
    };
  }

  const isTmdb = isTmdbImageUrl(rawUrl);
  const directPrimary = isTmdb ? buildTmdbUrl(rawUrl, spec.primarySize) : rawUrl;
  const directHiDpi = isTmdb ? buildTmdbUrl(rawUrl, spec.hiDpiSize) : rawUrl;
  const directFallback = isTmdb ? buildTmdbUrl(rawUrl, spec.fallbackSize) : rawUrl;

  // Direct TMDB edge CDN is dramatically faster and more reliable than routing
  // 20+ concurrent requests through a third-party on-the-fly AVIF transcoder.
  // Keep wsrv.nl strictly opt-in so initial load never stalls or times out.
  const canUseProxy =
    options?.useProxy === true &&
    !options?.disableProxy &&
    !isWebpProxyDisabled() &&
    /^https?:\/\//i.test(directPrimary) &&
    !rawUrl.startsWith('data:');

  let avifSrcSet: string | undefined;
  let webpSrcSet: string | undefined;
  let directSrcSet: string | undefined;

  if (canUseProxy) {
    if (spec.primarySize !== spec.hiDpiSize) {
      const avif1x = buildOptimizedProxyUrl(directPrimary, {
        width: spec.width,
        quality: Math.max(50, spec.quality - 8),
        output: 'avif',
      });
      const avif2x = buildOptimizedProxyUrl(directHiDpi, {
        width: spec.hiDpiWidth,
        quality: Math.max(50, spec.quality - 8),
        output: 'avif',
      });
      avifSrcSet = `${avif1x} ${spec.width}w, ${avif2x} ${spec.hiDpiWidth}w`;

      const webp1x = buildOptimizedProxyUrl(directPrimary, {
        width: spec.width,
        quality: spec.quality,
        output: 'webp',
      });
      const webp2x = buildOptimizedProxyUrl(directHiDpi, {
        width: spec.hiDpiWidth,
        quality: spec.quality,
        output: 'webp',
      });
      webpSrcSet = `${webp1x} ${spec.width}w, ${webp2x} ${spec.hiDpiWidth}w`;
    } else {
      avifSrcSet = buildOptimizedProxyUrl(directPrimary, {
        width: spec.width,
        quality: Math.max(50, spec.quality - 8),
        output: 'avif',
      });
      webpSrcSet = buildOptimizedProxyUrl(directPrimary, {
        width: spec.width,
        quality: spec.quality,
        output: 'webp',
      });
    }
  } else if (isTmdb && spec.primarySize !== spec.hiDpiSize) {
    directSrcSet = `${directPrimary} ${spec.width}w, ${directHiDpi} ${spec.hiDpiWidth}w`;
  }

  const fallbackSrc = canUseProxy
    ? buildOptimizedProxyUrl(directHiDpi, {
        width: spec.hiDpiWidth,
        quality: spec.quality,
        output: 'webp',
      })
    : directPrimary;

  const retryUrls = dedupe([
    directHiDpi,
    directFallback,
  ]).filter((url) => url !== fallbackSrc);

  return {
    avifSrcSet,
    webpSrcSet,
    directSrcSet,
    fallbackSrc,
    retryUrls,
    sizes: spec.sizes,
    width: spec.width,
    height: spec.height,
  };
}

/**
 * Lightweight inline SVG obsidian placeholder data URI (zero network cost).
 */
export function buildPlaceholderDataUri(variant: 'poster' | 'backdrop' = 'poster'): string {
  const w = variant === 'backdrop' ? 16 : 2;
  const h = variant === 'backdrop' ? 9 : 3;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#12151C"/></svg>`
  )}`;
}
