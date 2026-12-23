import { ChevronLeft, ChevronRight, Play, Star, Ticket } from 'lucide-react';
import { Movie } from '../types';
import { formatRuntime } from '../utils/format';
import { PosterImage } from './PosterImage';

interface HeroBannerProps {
  movie: Movie;
  featuredMovies: Movie[];
  activeIndex: number;
  onSelectFeatured: (index: number) => void;
  onBookTickets: (movie: Movie) => void;
  onWatchTrailer: (movie: Movie) => void;
}

export function HeroBanner({
  movie,
  featuredMovies,
  activeIndex,
  onSelectFeatured,
  onBookTickets,
  onWatchTrailer,
}: HeroBannerProps) {
  const handlePrev = () => {
    const next = (activeIndex - 1 + featuredMovies.length) % featuredMovies.length;
    onSelectFeatured(next);
  };

  const handleNext = () => {
    const next = (activeIndex + 1) % featuredMovies.length;
    onSelectFeatured(next);
  };

  return (
    <section
      aria-label="Featured film"
      className="relative w-full min-h-[76vh] sm:min-h-[82vh] max-h-[860px] flex items-end overflow-hidden"
    >
      {/* Full-bleed widescreen backdrop */}
      <div className="absolute inset-0">
        <PosterImage
          key={movie.id}
          src={movie.backdropUrl || movie.posterUrl}
          alt={`${movie.title} backdrop`}
          title={movie.title}
          variant="backdrop"
          slot="hero-backdrop"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full"
          imgClassName="object-center sm:object-[50%_28%] scale-[1.01] transition-transform duration-700"
        />

        {/* Editorial obsidian vignettes ensuring crisp text legibility */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/55 to-[#0B0D12]/25"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/90 via-[#0B0D12]/45 to-transparent"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0B0D12]/70 to-transparent"
          aria-hidden="true"
        />
      </div>

      {/* Hero Content */}
      <div className="relative z-10 w-full mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 lg:pb-20 pt-32">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div key={movie.id} className="max-w-2xl animate-fade-up">
            {/* Unboxed typographic metadata strip */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#D1D5DB] mb-4">
              <span className="font-semibold text-[#F5F5F7] tracking-wide">
                {movie.format === 'Dolby' ? 'Dolby Atmos' : movie.format}
              </span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span>{movie.genres.join(', ')}</span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{formatRuntime(movie.runtimeMinutes)}</span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#F5F5F7]">
                <Star className="w-3.5 h-3.5 fill-[#E5A93C] text-[#E5A93C]" />
                {movie.rating.toFixed(1)}
              </span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{movie.ageRating}</span>
            </div>

            <h1 className="font-display font-bold text-[#F5F5F7] text-[clamp(2.4rem,5.2vw,4.5rem)] leading-[1.03] tracking-[-0.03em] text-balance">
              {movie.title}
            </h1>

            <p className="mt-4 sm:mt-5 text-[15px] sm:text-base text-[#D1D5DB]/90 leading-relaxed max-w-[56ch] line-clamp-3">
              {movie.overview}
            </p>

            {/* Primary & Secondary Actions */}
            <div className="mt-7 sm:mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onBookTickets(movie)}
                className="inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-sm font-semibold hover:bg-white transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Ticket className="w-4 h-4" strokeWidth={2} />
                <span>Book Tickets</span>
              </button>

              <button
                type="button"
                onClick={() => onWatchTrailer(movie)}
                className="inline-flex items-center justify-center gap-2.5 h-12 px-6 rounded-xl bg-white/[0.08] backdrop-blur-xl border border-white/15 text-[#F5F5F7] text-sm font-medium hover:bg-white/[0.14] hover:border-white/25 transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" strokeWidth={1.8} />
                <span>Watch Trailer</span>
              </button>
            </div>
          </div>

          {/* Minimal Featured Switcher */}
          {featuredMovies.length > 1 && (
            <div className="flex items-center gap-4 self-start lg:self-end">
              <div className="flex items-center gap-2">
                {featuredMovies.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectFeatured(idx)}
                      aria-label={`Feature ${item.title}`}
                      className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'w-8 bg-[#F5F5F7]'
                          : 'w-2.5 bg-white/30 hover:bg-white/55'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous featured film"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/[0.06] backdrop-blur-xl border border-white/12 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next featured film"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/[0.06] backdrop-blur-xl border border-white/12 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
