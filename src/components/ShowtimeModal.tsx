import { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Play, Star, X } from 'lucide-react';
import { DateOption, ManagedShowtime, Movie, MovieFormat, Showtime, Theater } from '../types';
import {
  getEffectiveShowtimesForTheater,
  getTheatersByCity,
  INDONESIA_THEATERS,
} from '../data/movies';
import {
  calculateDistanceKm,
  formatIdr,
  formatReleaseDate,
  formatRuntime,
  generateDateOptions,
} from '../utils/format';
import { PosterImage } from './PosterImage';

interface ShowtimeModalProps {
  movie: Movie;
  selectedCity: string;
  userLocation?: { lat: number; lng: number } | null;
  customShowtimes: ManagedShowtime[];
  deletedShowtimeIds: string[];
  isLoadingDetails?: boolean;
  onClose: () => void;
  onWatchTrailer: (movie: Movie) => void;
  onSelectShowtime: (date: DateOption, theater: Theater, showtime: Showtime) => void;
}

const FORMAT_FILTERS: Array<'All' | MovieFormat> = ['All', 'IMAX', 'Dolby', 'Premiere', '2D'];

export function ShowtimeModal({
  movie,
  selectedCity,
  userLocation = null,
  customShowtimes,
  deletedShowtimeIds,
  isLoadingDetails = false,
  onClose,
  onWatchTrailer,
  onSelectShowtime,
}: ShowtimeModalProps) {
  const dateOptions = useMemo(() => generateDateOptions(7), []);
  const [selectedDateKey, setSelectedDateKey] = useState(dateOptions[0].key);
  const [formatFilter, setFormatFilter] = useState<'All' | MovieFormat>('All');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const selectedDate =
    dateOptions.find((d) => d.key === selectedDateKey) || dateOptions[0];

  const cityTheaters = useMemo(() => {
    const matches = getTheatersByCity(selectedCity);
    return matches.length > 0 ? matches : INDONESIA_THEATERS.slice(0, 4);
  }, [selectedCity]);

  const theaterSchedule = useMemo(() => {
    const entries = cityTheaters
      .map((theater) => {
        const showtimes = getEffectiveShowtimesForTheater(
          movie,
          theater,
          selectedDate.key,
          customShowtimes,
          deletedShowtimeIds
        );
        const filtered =
          formatFilter === 'All'
            ? showtimes
            : showtimes.filter((s) => s.format === formatFilter);
        const distanceKm = userLocation
          ? calculateDistanceKm(
              userLocation.lat,
              userLocation.lng,
              theater.lat,
              theater.lng
            )
          : theater.distanceKm;
        return { theater, showtimes: filtered, distanceKm };
      })
      .filter((entry) => entry.showtimes.length > 0);

    return userLocation
      ? entries.sort((a, b) => a.distanceKm - b.distanceKm)
      : entries;
  }, [cityTheaters, movie, selectedDate.key, formatFilter, customShowtimes, deletedShowtimeIds, userLocation]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B0D12]/80 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`${movie.title} details and showtimes`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl h-full bg-[#0E1117]/95 backdrop-blur-2xl border-l border-white/10 shadow-[-24px_0_80px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto kino-scroll">
          {/* Backdrop Header */}
          <div className="relative h-56 sm:h-68 w-full overflow-hidden">
            <PosterImage
              src={movie.backdropUrl || movie.posterUrl}
              alt={`${movie.title} backdrop`}
              title={movie.title}
              variant="backdrop"
              slot="modal-backdrop"
              loading="eager"
              decoding="async"
              className="h-full w-full"
              imgClassName="object-[50%_25%]"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0E1117] via-[#0E1117]/55 to-[#0E1117]/30"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close movie details"
              className="absolute top-4 right-4 sm:top-5 sm:right-5 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0B0D12]/65 backdrop-blur-md border border-white/15 text-[#F5F5F7] hover:bg-[#0B0D12]/90 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Movie Info Summary */}
          <div className="px-5 sm:px-8 -mt-20 relative z-10 pb-8">
            <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-start">
              <div className="w-28 sm:w-36 shrink-0 rounded-xl overflow-hidden border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.6)] aspect-[2/3]">
                <PosterImage
                  src={movie.posterUrl}
                  alt={`${movie.title} poster`}
                  title={movie.title}
                  slot="detail-poster"
                  loading="eager"
                  decoding="async"
                  className="h-full w-full"
                />
              </div>

              <div className="flex-1 min-w-0 pt-1 sm:pt-8">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#D1D5DB]">
                  <span className="font-semibold text-[#F5F5F7]">{movie.format}</span>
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
                  <span className="tabular-nums">{movie.ageRating}</span>
                  <span className="text-white/30" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-[#F5F5F7]">
                    <Star className="w-3.5 h-3.5 fill-[#E5A93C] text-[#E5A93C]" />
                    {movie.rating.toFixed(1)}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F7] text-balance">
                  {movie.title}
                </h2>

                <p className="mt-3 text-sm text-[#9CA3AF] leading-relaxed">
                  {movie.overview}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#9CA3AF]">
                  {movie.director && (
                    <span>
                      Director:{' '}
                      <span className="text-[#E5E7EB] font-medium">{movie.director}</span>
                    </span>
                  )}
                  {movie.status === 'coming_soon' && movie.releaseDate && (
                    <span className="inline-flex items-center gap-1.5 text-[#E5A93C]">
                      <Calendar className="w-3.5 h-3.5" />
                      Releases {formatReleaseDate(movie.releaseDate)}
                    </span>
                  )}
                  {isLoadingDetails && (
                    <span className="text-[#9CA3AF]">Refreshing film details...</span>
                  )}
                </div>

                {movie.cast && movie.cast.length > 0 && (
                  <p className="mt-2 text-xs text-[#9CA3AF]">
                    Cast:{' '}
                    <span className="text-[#D1D5DB]">{movie.cast.join(', ')}</span>
                  </p>
                )}

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => onWatchTrailer(movie)}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/[0.06] border border-white/12 text-xs sm:text-sm font-medium text-[#F5F5F7] hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Watch Trailer</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-white/10 my-7" />

            {/* Dynamic Date Strip */}
            <section aria-label="Select date">
              <div className="flex items-center justify-between gap-4 mb-3.5">
                <h3 className="font-display text-sm font-semibold text-[#F5F5F7]">
                  Select Date
                </h3>
                <span className="text-xs text-[#9CA3AF] inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#E5A93C]" />
                  {selectedCity}
                </span>
              </div>

              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
                {dateOptions.map((d) => {
                  const isActive = d.key === selectedDate.key;
                  return (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => setSelectedDateKey(d.key)}
                      className={`flex flex-col items-center justify-center min-w-[78px] h-[68px] rounded-xl border transition-all duration-200 cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-[#F5F5F7] border-[#F5F5F7] text-[#0B0D12]'
                          : 'bg-white/[0.04] border-white/10 text-[#F5F5F7] hover:bg-white/[0.08] hover:border-white/20'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-medium ${
                          isActive ? 'text-[#0B0D12]/70' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {d.isToday ? 'Today' : d.dayShort}
                      </span>
                      <span className="font-display text-lg font-bold leading-tight tabular-nums">
                        {d.dayNum}
                      </span>
                      <span
                        className={`text-[11px] ${
                          isActive ? 'text-[#0B0D12]/75' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {d.monthShort}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Format Filter Tabs */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-sm font-semibold text-[#F5F5F7]">
                {movie.status === 'coming_soon'
                  ? `Advance Screenings in ${selectedCity}`
                  : `Cinemas & Showtimes · ${selectedCity}`}
              </h3>

              <div
                className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 overflow-x-auto no-scrollbar"
                role="tablist"
                aria-label="Filter by format"
              >
                {FORMAT_FILTERS.map((fmt) => {
                  const active = formatFilter === fmt;
                  return (
                    <button
                      key={fmt}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFormatFilter(fmt)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#F5F5F7] text-[#0B0D12]'
                          : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
                      }`}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theater List */}
            <div className="mt-4 space-y-4">
              {theaterSchedule.length === 0 ? (
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 px-5 py-8 text-center">
                  <p className="text-sm text-[#D1D5DB]">
                    No {formatFilter} screenings scheduled on {selectedDate.label}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFormatFilter('All')}
                    className="mt-3 text-xs font-medium text-[#F5F5F7] underline underline-offset-4 hover:text-white cursor-pointer"
                  >
                    Show all formats
                  </button>
                </div>
              ) : (
                theaterSchedule.map(({ theater, showtimes, distanceKm }) => (
                  <div
                    key={theater.id}
                    className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="min-w-0">
                        <h4 className="font-display text-base font-semibold text-[#F5F5F7]">
                          {theater.name}
                        </h4>
                        <p className="mt-0.5 text-xs text-[#9CA3AF] truncate">
                          {theater.area}
                        </p>
                      </div>
                      <span className="text-xs text-[#9CA3AF] tabular-nums whitespace-nowrap shrink-0">
                        {distanceKm < 10 ? `${distanceKm.toFixed(1)} km` : `${Math.round(distanceKm)} km`}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {showtimes.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onSelectShowtime(selectedDate, theater, st)}
                          className="group flex flex-col items-start gap-1 rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 text-left transition-all duration-200 hover:bg-[#F5F5F7] hover:border-[#F5F5F7] active:scale-[0.98] cursor-pointer"
                        >
                          <div className="w-full flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[#F5F5F7] group-hover:text-[#0B0D12] tabular-nums">
                              <Clock className="w-3.5 h-3.5 opacity-60" />
                              {st.time}
                            </span>
                            <span className="text-[11px] font-medium text-[#E5A93C] group-hover:text-[#0B0D12]/70">
                              {st.format}
                            </span>
                          </div>
                          <div className="w-full flex items-center justify-between gap-2 text-[11px] text-[#9CA3AF] group-hover:text-[#0B0D12]/70 tabular-nums">
                            <span>{formatIdr(st.priceIdr)}</span>
                            <span>Studio {st.studio}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
