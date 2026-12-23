import { Movie } from '../types';

export interface TmdbCatalogResult {
  configured: boolean;
  nowPlaying: Movie[];
  upcoming: Movie[];
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const CATALOG_CACHE_KEY = 'kino_tmdb_catalog_v2';
const DETAIL_CACHE_PREFIX = 'kino_tmdb_detail_v2_';
const CATALOG_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const DETAIL_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const memoryCatalogCache: { entry: CacheEntry<TmdbCatalogResult> | null } = {
  entry: null,
};
const memoryDetailCache = new Map<number, CacheEntry<Partial<Movie>>>();
const inflightRequests = new Map<string, Promise<unknown>>();

function readStorageCache<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (!parsed || typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= Date.now()) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStorageCache<T>(key: string, value: T, ttlMs: number): CacheEntry<T> {
  const entry: CacheEntry<T> = {
    value,
    expiresAt: Date.now() + ttlMs,
  };
  try {
    window.localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Ignore localStorage quota errors gracefully
  }
  return entry;
}

export function clearTmdbCache(): void {
  memoryCatalogCache.entry = null;
  memoryDetailCache.clear();
  try {
    window.localStorage.removeItem(CATALOG_CACHE_KEY);
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(DETAIL_CACHE_PREFIX)) toRemove.push(k);
    }
    toRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchTmdbIndonesiaCatalog(
  options?: { forceRefresh?: boolean }
): Promise<TmdbCatalogResult> {
  if (!options?.forceRefresh) {
    if (memoryCatalogCache.entry && memoryCatalogCache.entry.expiresAt > Date.now()) {
      return memoryCatalogCache.entry.value;
    }
    const stored = readStorageCache<TmdbCatalogResult>(CATALOG_CACHE_KEY);
    if (stored && stored.value.configured) {
      memoryCatalogCache.entry = stored;
      return stored.value;
    }
  }

  const inflightKey = 'catalog';
  const existing = inflightRequests.get(inflightKey) as Promise<TmdbCatalogResult> | undefined;
  if (existing) return existing;

  const request = (async () => {
    const res = await fetch('/api/tmdb/catalog', {
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      throw new Error('Unable to load live movie listings.');
    }

    const data = (await res.json()) as TmdbCatalogResult;
    const normalized: TmdbCatalogResult = {
      configured: Boolean(data.configured),
      nowPlaying: Array.isArray(data.nowPlaying) ? data.nowPlaying : [],
      upcoming: Array.isArray(data.upcoming) ? data.upcoming : [],
    };

    if (
      normalized.configured &&
      (normalized.nowPlaying.length > 0 || normalized.upcoming.length > 0)
    ) {
      memoryCatalogCache.entry = writeStorageCache(
        CATALOG_CACHE_KEY,
        normalized,
        CATALOG_TTL_MS
      );
    }

    return normalized;
  })().finally(() => {
    inflightRequests.delete(inflightKey);
  });

  inflightRequests.set(inflightKey, request);
  return request;
}

export async function fetchTmdbMovieDetails(
  movieId: number
): Promise<Partial<Movie>> {
  const mem = memoryDetailCache.get(movieId);
  if (mem && mem.expiresAt > Date.now()) {
    return mem.value;
  }

  const storageKey = `${DETAIL_CACHE_PREFIX}${movieId}`;
  const stored = readStorageCache<Partial<Movie>>(storageKey);
  if (stored) {
    memoryDetailCache.set(movieId, stored);
    return stored.value;
  }

  const inflightKey = `detail:${movieId}`;
  const existing = inflightRequests.get(inflightKey) as Promise<Partial<Movie>> | undefined;
  if (existing) return existing;

  const request = (async () => {
    const res = await fetch(`/api/tmdb/movie/${encodeURIComponent(String(movieId))}`, {
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) return {};

    const data = (await res.json()) as Partial<Movie> & { configured?: boolean };
    if (!data.configured) return {};

    const details: Partial<Movie> = {
      runtimeMinutes: data.runtimeMinutes,
      genres: data.genres,
      trailerKey: data.trailerKey,
      director: data.director,
      cast: data.cast,
    };

    memoryDetailCache.set(
      movieId,
      writeStorageCache(storageKey, details, DETAIL_TTL_MS)
    );
    return details;
  })().finally(() => {
    inflightRequests.delete(inflightKey);
  });

  inflightRequests.set(inflightKey, request);
  return request;
}
