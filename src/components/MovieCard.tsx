import { memo } from 'react';
import { Star } from 'lucide-react';
import { Movie } from '../types';
import { PosterImage } from './PosterImage';

interface MovieCardProps {
  movie: Movie;
  onSelect: (movie: Movie) => void;
  priority?: boolean;
}

export const MovieCard = memo(function MovieCard({
  movie,
  onSelect,
  priority = false,
}: MovieCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(movie)}
      className="group text-left flex flex-col w-full rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden transition-all duration-300 ease-out hover:bg-white/[0.06] hover:border-white/20 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer"
    >
      <div className="relative w-full aspect-[2/3] overflow-hidden bg-[#12151C]">
        <PosterImage
          src={movie.posterUrl}
          alt={`${movie.title} poster`}
          title={movie.title}
          subtitle={movie.releaseDate ? movie.releaseDate.slice(0, 4) : undefined}
          slot="grid-poster"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'auto' : 'low'}
          decoding="async"
          className="h-full w-full"
          imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        {/* Subtle bottom scrim only for crisp corner format readability */}
        <div
          className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B0D12]/65 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <span className="absolute top-3 left-3 text-[11px] font-semibold tracking-wider text-[#F5F5F7] bg-[#0B0D12]/70 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/12">
          {movie.format}
        </span>
      </div>

      <div className="flex flex-col justify-between gap-1.5 px-3.5 py-3.5 min-h-[70px]">
        <h3 className="font-display text-[15px] font-semibold text-[#F5F5F7] leading-snug line-clamp-1 group-hover:text-white transition-colors">
          {movie.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1 tabular-nums text-[#D1D5DB]">
            <Star className="w-3.5 h-3.5 fill-[#E5A93C] text-[#E5A93C]" />
            {movie.rating > 0 ? movie.rating.toFixed(1) : 'New'}
          </span>
          <span className="tabular-nums text-[#9CA3AF]">{movie.ageRating}</span>
        </div>
      </div>
    </button>
  );
});
