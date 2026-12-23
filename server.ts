import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleAdminSetup,
  handleAuthStatus,
  handleLogin,
  handleMe,
  handleRegister,
} from './server/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMG_POSTER_BASE = 'https://image.tmdb.org/t/p/w342';
const IMG_BACKDROP_BASE = 'https://image.tmdb.org/t/p/w1280';

const GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

type MovieFormat = 'IMAX' | 'Dolby' | 'Premiere' | '2D';
type CatalogTab = 'now_showing' | 'coming_soon';
type AgeRating = 'SU' | '13+' | '17+' | '21+';

interface TmdbMovieSummary {
  id: number;
  title: string;
  original_title?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  genre_ids?: number[];
  adult?: boolean;
}

interface TmdbListResponse {
  results?: TmdbMovieSummary[];
}

interface TmdbVideoResult {
  key: string;
  site: string;
  type: string;
  official?: boolean;
}

interface TmdbMovieDetailResponse {
  runtime?: number;
  genres?: Array<{ id: number; name: string }>;
  videos?: { results?: TmdbVideoResult[] };
  credits?: {
    cast?: Array<{ name: string }>;
    crew?: Array<{ name: string; job: string }>;
  };
}

function getTmdbKey(): string {
  const key = (process.env.TMDB_API_KEY || '').trim();
  if (!key || key === 'MY_TMDB_API_KEY') return '';
  return key;
}

function buildTmdbRequest(apiKey: string): { queryParam: string; headers: Record<string, string> } {
  if (apiKey.length > 50 || apiKey.startsWith('eyJ')) {
    return {
      queryParam: '',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
    };
  }
  return {
    queryParam: `&api_key=${encodeURIComponent(apiKey)}`,
    headers: {
      Accept: 'application/json',
    },
  };
}

function inferFormat(genreIds: number[], voteAverage: number): MovieFormat {
  if (genreIds.includes(878) || (genreIds.includes(28) && voteAverage >= 7.2)) {
    return 'IMAX';
  }
  if (genreIds.includes(27) || genreIds.includes(53)) {
    return 'Dolby';
  }
  if (genreIds.includes(18) && voteAverage >= 7.4) {
    return 'Premiere';
  }
  return '2D';
}

function inferAgeRating(genreIds: number[], adult?: boolean): AgeRating {
  if (adult) return '21+';
  if (genreIds.includes(27) || genreIds.includes(80)) return '17+';
  if (genreIds.includes(16) || genreIds.includes(10751)) return 'SU';
  return '13+';
}

function mapSummary(item: TmdbMovieSummary, status: CatalogTab, index: number) {
  const genreIds = Array.isArray(item.genre_ids) ? item.genre_ids : [];
  const genres = genreIds
    .slice(0, 2)
    .map((id) => GENRE_MAP[id])
    .filter(Boolean);

  return {
    id: item.id,
    title: item.title,
    originalTitle: item.original_title,
    overview: item.overview || 'No synopsis available yet for this theatrical release.',
    posterUrl: item.poster_path ? `${IMG_POSTER_BASE}${item.poster_path}` : '',
    backdropUrl: item.backdrop_path
      ? `${IMG_BACKDROP_BASE}${item.backdrop_path}`
      : item.poster_path
        ? `${IMG_BACKDROP_BASE}${item.poster_path}`
        : '',
    releaseDate: item.release_date || '',
    rating: Number((item.vote_average || 0).toFixed(1)),
    voteCount: item.vote_count || 0,
    runtimeMinutes: 118,
    genres: genres.length > 0 ? genres : ['Drama'],
    format: inferFormat(genreIds, item.vote_average || 0),
    ageRating: inferAgeRating(genreIds, item.adult),
    status,
    isFeatured: status === 'now_showing' && index < 4,
  };
}

// Lightweight in-memory cache to avoid redundant upstream TMDB calls
let catalogCache: {
  expiresAt: number;
  nowPlaying: ReturnType<typeof mapSummary>[];
  upcoming: ReturnType<typeof mapSummary>[];
} | null = null;

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  // Auth routes
  app.get('/api/auth/status', handleAuthStatus);
  app.post('/api/auth/admin/setup', handleAdminSetup);
  app.post('/api/auth/register', handleRegister);
  app.post('/api/auth/login', handleLogin);
  app.get('/api/auth/me', handleMe);

  app.get('/api/tmdb/catalog', async (_req: Request, res: Response) => {
    const apiKey = getTmdbKey();
    if (!apiKey) {
      res.status(200).json({ configured: false, nowPlaying: [], upcoming: [] });
      return;
    }

    if (catalogCache && Date.now() < catalogCache.expiresAt) {
      res.json({
        configured: true,
        nowPlaying: catalogCache.nowPlaying,
        upcoming: catalogCache.upcoming,
      });
      return;
    }

    try {
      const { queryParam, headers } = buildTmdbRequest(apiKey);
      const [nowRes, upRes] = await Promise.all([
        fetch(`${TMDB_BASE}/movie/now_playing?language=en-US&page=1&region=ID${queryParam}`, {
          headers,
        }),
        fetch(`${TMDB_BASE}/movie/upcoming?language=en-US&page=1&region=ID${queryParam}`, {
          headers,
        }),
      ]);

      if (!nowRes.ok || !upRes.ok) {
        const status = !nowRes.ok ? nowRes.status : upRes.status;
        res.status(502).json({
          configured: true,
          error: `Unable to load TMDB catalog (HTTP ${status}).`,
        });
        return;
      }

      const nowData = (await nowRes.json()) as TmdbListResponse;
      const upData = (await upRes.json()) as TmdbListResponse;

      const nowPlaying = (nowData.results || [])
        .filter((m) => Boolean(m.poster_path))
        .slice(0, 12)
        .map((item, idx) => mapSummary(item, 'now_showing', idx));

      const nowIds = new Set(nowPlaying.map((m) => m.id));
      const upcoming = (upData.results || [])
        .filter((m) => Boolean(m.poster_path) && !nowIds.has(m.id))
        .slice(0, 8)
        .map((item, idx) => mapSummary(item, 'coming_soon', idx));

      catalogCache = {
        expiresAt: Date.now() + 10 * 60 * 1000,
        nowPlaying,
        upcoming,
      };

      res.json({ configured: true, nowPlaying, upcoming });
    } catch {
      res.status(502).json({
        configured: true,
        error: 'Unable to reach TMDB service right now.',
      });
    }
  });

  app.get('/api/tmdb/movie/:id', async (req: Request, res: Response) => {
    const apiKey = getTmdbKey();
    if (!apiKey) {
      res.status(200).json({ configured: false });
      return;
    }

    const rawId = String(req.params.id || '');
    if (!/^\d{1,10}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid movie ID.' });
      return;
    }

    try {
      const { queryParam, headers } = buildTmdbRequest(apiKey);
      const upstream = await fetch(
        `${TMDB_BASE}/movie/${rawId}?language=en-US&append_to_response=videos,credits${queryParam}`,
        { headers }
      );

      if (!upstream.ok) {
        res.status(502).json({ error: 'Unable to load movie details.' });
        return;
      }

      const data = (await upstream.json()) as TmdbMovieDetailResponse;
      const videos = data.videos?.results || [];
      const trailer =
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
        videos.find((v) => v.site === 'YouTube');

      const director = data.credits?.crew?.find((c) => c.job === 'Director')?.name;
      const cast = data.credits?.cast?.slice(0, 4).map((c) => c.name);

      res.json({
        configured: true,
        runtimeMinutes: data.runtime || undefined,
        genres: data.genres?.slice(0, 2).map((g) => g.name) || undefined,
        trailerKey: trailer?.key || undefined,
        director: director || undefined,
        cast: cast && cast.length > 0 ? cast : undefined,
      });
    } catch {
      res.status(502).json({ error: 'Unable to reach TMDB service right now.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KINO server listening on http://localhost:${PORT}`);
  });
}

void startServer();
