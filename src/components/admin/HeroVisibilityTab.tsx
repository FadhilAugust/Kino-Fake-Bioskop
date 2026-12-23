import { Eye, EyeOff, Pin, Star } from 'lucide-react';
import { Movie, VisibilityOverrides } from '../../types';
import { PosterImage } from '../PosterImage';

interface HeroVisibilityTabProps {
  movies: Movie[];
  visibility: VisibilityOverrides;
  onTogglePinHero: (movieId: number) => void;
  onToggleHideMovie: (movieId: number) => void;
}

export function HeroVisibilityTab({
  movies,
  visibility,
  onTogglePinHero,
  onToggleHideMovie,
}: HeroVisibilityTabProps) {
  const hiddenSet = new Set(visibility.hiddenMovieIds);

  return (
    <div className="space-y-4 animate-fade-up">
      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5">
        <h3 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7]">
          Hero Banner &amp; Catalog Visibility
        </h3>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Pin any loaded TMDB title to the home page hero banner, or temporarily hide a film
          from the customer catalog and search results.
        </p>
      </div>

      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 divide-y divide-white/8 overflow-hidden">
        {movies.map((movie) => {
          const isPinned = visibility.pinnedHeroMovieId === movie.id;
          const isHidden = hiddenSet.has(movie.id);

          return (
            <div
              key={movie.id}
              className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                isHidden ? 'bg-white/[0.015] opacity-65' : 'hover:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 shrink-0 rounded-lg overflow-hidden border border-white/10 aspect-[2/3]">
                  <PosterImage
                    src={movie.posterUrl}
                    alt={movie.title}
                    title={movie.title}
                    slot="thumb"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-display text-sm font-semibold text-[#F5F5F7] truncate">
                      {movie.title}
                    </h4>
                    {isPinned && (
                      <span className="text-[10px] font-semibold text-[#E5A93C] shrink-0">
                        Pinned Hero
                      </span>
                    )}
                    {isHidden && (
                      <span className="text-[10px] font-medium text-red-300 shrink-0">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-[#9CA3AF]">
                    <span>
                      {movie.status === 'now_showing' ? 'Now Showing' : 'Coming Soon'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{movie.format}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="w-3 h-3 fill-[#E5A93C] text-[#E5A93C]" />
                      {movie.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isHidden}
                  onClick={() => onTogglePinHero(movie.id)}
                  className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                    isPinned
                      ? 'bg-[#F5F5F7] border-[#F5F5F7] text-[#0B0D12]'
                      : 'bg-white/[0.04] border-white/10 text-[#D1D5DB] hover:bg-white/[0.1] hover:text-white'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                  <span>{isPinned ? 'Unpin Hero' : 'Pin to Hero'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleHideMovie(movie.id)}
                  className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isHidden
                      ? 'bg-white/[0.08] border-white/20 text-[#F5F5F7] hover:bg-white/[0.14]'
                      : 'bg-white/[0.04] border-white/10 text-[#9CA3AF] hover:text-red-300 hover:border-red-500/30 hover:bg-red-500/10'
                  }`}
                >
                  {isHidden ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Show</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide from Catalog</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
