import { useEffect } from 'react';
import { Film, X } from 'lucide-react';
import { Movie } from '../types';

interface TrailerModalProps {
  movie: Movie | null;
  onClose: () => void;
}

export function TrailerModal({ movie, onClose }: TrailerModalProps) {
  useEffect(() => {
    if (!movie) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movie, onClose]);

  if (!movie) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0D12]/85 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`${movie.title} trailer`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-[#11141B]/95 border border-white/12 overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.75)] animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <div className="min-w-0">
            <p className="text-xs text-[#9CA3AF]">Official Trailer</p>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#F5F5F7] truncate">
              {movie.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          {movie.trailerKey ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${movie.trailerKey}?autoplay=1&rel=0&modestbranding=1`}
              title={`${movie.title} official trailer`}
              className="absolute inset-0 w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 bg-gradient-to-br from-[#161A23] to-[#0B0D12]">
              <Film className="w-10 h-10 text-white/30 mb-3" strokeWidth={1.3} />
              <p className="font-display text-base font-medium text-[#F5F5F7]">
                Trailer not available yet
              </p>
              <p className="mt-1.5 text-sm text-[#9CA3AF] max-w-md">
                {movie.title} does not have an embedded trailer listed yet. Please check back
                closer to release.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
