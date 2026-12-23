import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Lock, X } from 'lucide-react';
import { DateOption, Movie, Seat, Showtime, Theater } from '../types';
import { generateSeatMatrix, SEAT_ROWS } from '../data/movies';
import { formatIdr } from '../utils/format';

interface SeatSelectorProps {
  movie: Movie;
  date: DateOption;
  theater: Theater;
  showtime: Showtime;
  blockedSeatIds?: string[];
  bookedSeatIds?: string[];
  initialSeats?: Seat[];
  isLoadingSeats?: boolean;
  conflictNotice?: string | null;
  onDismissConflict?: () => void;
  onBack: () => void;
  onClose: () => void;
  onContinue: (seats: Seat[]) => void;
}

const MAX_SEATS = 8;

export function SeatSelector({
  movie,
  date,
  theater,
  showtime,
  blockedSeatIds = [],
  bookedSeatIds = [],
  initialSeats = [],
  isLoadingSeats = false,
  conflictNotice = null,
  onDismissConflict,
  onBack,
  onClose,
  onContinue,
}: SeatSelectorProps) {
  const allSeats = useMemo(
    () =>
      generateSeatMatrix(
        movie.id,
        theater.id,
        date.key,
        showtime.time,
        blockedSeatIds,
        bookedSeatIds
      ),
    [movie.id, theater.id, date.key, showtime.time, blockedSeatIds, bookedSeatIds]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialSeats.map((s) => s.id)
  );
  const [limitNotice, setLimitNotice] = useState(false);

  // Drop any seat that becomes blocked/occupied while the user is selecting
  useEffect(() => {
    setSelectedIds((prev) =>
      prev.filter((id) => {
        const seat = allSeats.find((s) => s.id === id);
        return seat && !seat.isOccupied && !seat.isBlocked;
      })
    );
  }, [allSeats]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const seatById = useMemo(() => {
    const map = new Map<string, Seat>();
    for (const s of allSeats) map.set(s.id, s);
    return map;
  }, [allSeats]);

  const toggleSeat = useCallback(
    (seatId: string) => {
      const seat = seatById.get(seatId);
      if (!seat || seat.isOccupied || seat.isBlocked) return;
      setLimitNotice(false);

      setSelectedIds((prev) => {
        if (prev.includes(seatId)) {
          return prev.filter((id) => id !== seatId);
        }
        if (prev.length >= MAX_SEATS) {
          setLimitNotice(true);
          return prev;
        }
        return [...prev, seatId];
      });
    },
    [seatById]
  );

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const selectedSeats = useMemo(
    () =>
      allSeats
        .filter((s) => selectedIdSet.has(s.id))
        .sort((a, b) =>
          a.row === b.row ? a.number - b.number : a.row.localeCompare(b.row)
        ),
    [allSeats, selectedIdSet]
  );

  const totalPrice = useMemo(
    () =>
      selectedSeats.reduce(
        (sum, seat) => sum + showtime.priceIdr + seat.priceSurcharge,
        0
      ),
    [selectedSeats, showtime.priceIdr]
  );

  const rows = useMemo(() => {
    return SEAT_ROWS.map((rowLetter) => {
      const rowSeats = allSeats.filter((s) => s.row === rowLetter);
      const mid = rowSeats.length / 2;
      return {
        rowLetter,
        isVip: rowLetter === 'H',
        left: rowSeats.slice(0, mid),
        right: rowSeats.slice(mid),
      };
    });
  }, [allSeats]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0D12] flex flex-col animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Select seats for ${movie.title}`}
    >
      {/* Subtle ambient light wash behind auditorium */}
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          background:
            'radial-gradient(ellipse 60% 35% at 50% 8%, rgba(255,255,255,0.22), transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Top bar */}
      <div className="relative z-10 border-b border-white/10 bg-[#0B0D12]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-[#D1D5DB] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Showtimes</span>
          </button>

          <div className="min-w-0 text-center">
            <h2 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7] truncate">
              {movie.title}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#9CA3AF] truncate tabular-nums">
              {theater.name} · {date.label} · {showtime.time} · {showtime.format}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close seat selection"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.05] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.12] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Auditorium Area */}
      <div className="relative z-10 flex-1 overflow-y-auto overflow-x-auto kino-scroll px-4 sm:px-6 pt-8 pb-36">
        {conflictNotice && (
          <div
            role="alert"
            className="mx-auto mb-6 max-w-xl rounded-2xl bg-[#1C1416]/90 backdrop-blur-xl border border-red-500/35 shadow-[0_14px_45px_rgba(0,0,0,0.55)] px-4 py-3 flex items-start gap-3 animate-fade-in"
          >
            <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-red-200">
                Kursi tidak lagi tersedia
              </p>
              <p className="mt-0.5 text-xs text-red-200/80 leading-relaxed">
                {conflictNotice}
              </p>
            </div>
            {onDismissConflict && (
              <button
                type="button"
                onClick={onDismissConflict}
                aria-label="Tutup peringatan"
                className="text-red-200/60 hover:text-red-200 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        <div className="mx-auto min-w-[540px] max-w-3xl flex flex-col items-center">
          {/* Curved Screen */}
          <div className="w-full max-w-xl mb-12 flex flex-col items-center">
            <svg
              viewBox="0 0 600 44"
              className="w-full h-auto overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="screenGlow" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(245,245,247,0.22)" />
                  <stop offset="100%" stopColor="rgba(245,245,247,0)" />
                </linearGradient>
              </defs>
              <path
                d="M 24 22 Q 300 -2 576 22 L 560 44 L 40 44 Z"
                fill="url(#screenGlow)"
              />
              <path
                d="M 24 22 Q 300 -2 576 22"
                fill="none"
                stroke="#F5F5F7"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.88"
              />
            </svg>
            <span className="text-[11px] tracking-[0.26em] uppercase text-[#9CA3AF] -mt-2">
              Screen · Studio {showtime.studio}
            </span>
          </div>

          {/* Seat Matrix A–H (or loading skeleton while refreshing live Supabase availability) */}
          {isLoadingSeats ? (
            <div className="w-full flex flex-col gap-2.5 sm:gap-3" aria-busy="true" aria-label="Loading seats">
              {SEAT_ROWS.map((rowLetter) => {
                const isVip = rowLetter === 'H';
                return (
                  <div
                    key={rowLetter}
                    className={`flex items-center justify-center gap-6 sm:gap-10 ${
                      isVip ? 'mt-3 pt-4 border-t border-white/8' : ''
                    }`}
                  >
                    <span className="w-5 text-xs font-medium text-[#9CA3AF]/50 text-center">
                      {rowLetter}
                    </span>
                    <div className="flex items-center gap-2 sm:gap-2.5">
                      {(isVip ? [0, 1] : [0, 1, 2, 3, 4]).map((i) => (
                        <div
                          key={i}
                          className={`${
                            isVip ? 'w-14 sm:w-[68px] h-9 sm:h-10' : 'w-8 sm:w-9 h-8 sm:h-9'
                          } rounded-t-lg rounded-b-sm bg-white/[0.06] border border-white/10 animate-pulse`}
                        />
                      ))}
                    </div>
                    <div className="w-3 sm:w-6 shrink-0" aria-hidden="true" />
                    <div className="flex items-center gap-2 sm:gap-2.5">
                      {(isVip ? [0, 1] : [0, 1, 2, 3, 4]).map((i) => (
                        <div
                          key={i}
                          className={`${
                            isVip ? 'w-14 sm:w-[68px] h-9 sm:h-10' : 'w-8 sm:w-9 h-8 sm:h-9'
                          } rounded-t-lg rounded-b-sm bg-white/[0.06] border border-white/10 animate-pulse`}
                        />
                      ))}
                    </div>
                    <span className="w-5 text-xs font-medium text-[#9CA3AF]/50 text-center">
                      {rowLetter}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="w-full flex flex-col gap-2.5 sm:gap-3">
              {rows.map(({ rowLetter, isVip, left, right }) => (
                <div
                  key={rowLetter}
                  className={`flex items-center justify-center gap-6 sm:gap-10 ${
                    isVip ? 'mt-3 pt-4 border-t border-white/8' : ''
                  }`}
                >
                  <span className="w-5 text-xs font-medium text-[#9CA3AF] text-center select-none shrink-0">
                    {rowLetter}
                  </span>

                  {/* Left Bank */}
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    {left.map((seat) => (
                      <SeatButton
                        key={seat.id}
                        seat={seat}
                        isSelected={selectedIdSet.has(seat.id)}
                        onToggle={toggleSeat}
                      />
                    ))}
                  </div>

                  {/* Center Aisle */}
                  <div className="w-3 sm:w-6 shrink-0" aria-hidden="true" />

                  {/* Right Bank */}
                  <div className="flex items-center gap-2 sm:gap-2.5">
                    {right.map((seat) => (
                      <SeatButton
                        key={seat.id}
                        seat={seat}
                        isSelected={selectedIdSet.has(seat.id)}
                        onToggle={toggleSeat}
                      />
                    ))}
                  </div>

                  <span className="w-5 text-xs font-medium text-[#9CA3AF] text-center select-none shrink-0">
                    {rowLetter}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Legend */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-[#9CA3AF]">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-white/10 border border-white/15 inline-block" />
              <span>Available</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#F5F5F7] border border-[#F5F5F7] inline-block" />
              <span>Selected</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-white/[0.03] border border-white/5 inline-block" />
              <span>Occupied</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-red-500/12 border border-red-500/35 inline-flex items-center justify-center">
                <Lock className="w-2.5 h-2.5 text-red-300" />
              </span>
              <span>Maintenance</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-5 rounded-md bg-[#E5A93C]/12 border border-[#E5A93C]/45 inline-block" />
              <span>
                Sweetbox VIP (+{formatIdr(20000)})
              </span>
            </div>
          </div>

          {limitNotice && (
            <p className="mt-4 text-xs text-[#E5A93C] animate-fade-in">
              You can select up to {MAX_SEATS} seats per booking.
            </p>
          )}
        </div>
      </div>

      {/* Floating Glass Summary Dock */}
      <div className="fixed bottom-0 inset-x-0 z-20 p-4 sm:p-5 pointer-events-none">
        <div className="mx-auto max-w-3xl pointer-events-auto rounded-2xl bg-[#12151C]/90 backdrop-blur-xl border border-white/12 shadow-[0_18px_60px_rgba(0,0,0,0.65)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center justify-between sm:justify-start gap-6 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] text-[#9CA3AF]">
                {selectedSeats.length > 0
                  ? `${selectedSeats.length} Seat${selectedSeats.length > 1 ? 's' : ''} Selected`
                  : 'Select your seats'}
              </p>
              <p className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7] truncate tabular-nums">
                {selectedSeats.length > 0
                  ? selectedSeats.map((s) => s.id).join(', ')
                  : 'Tap any available seat'}
              </p>
            </div>

            <span className="hidden sm:inline-block h-8 w-px bg-white/10" aria-hidden="true" />

            <div className="text-right sm:text-left shrink-0">
              <p className="text-[11px] text-[#9CA3AF]">Total</p>
              <p className="font-display text-base sm:text-lg font-bold text-[#F5F5F7] tabular-nums">
                {formatIdr(totalPrice)}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={selectedSeats.length === 0 || isLoadingSeats}
            onClick={() => onContinue(selectedSeats)}
            className={`inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 ${
              selectedSeats.length > 0 && !isLoadingSeats
                ? 'bg-[#F5F5F7] text-[#0B0D12] hover:bg-white active:scale-[0.98] cursor-pointer'
                : 'bg-white/[0.06] text-white/30 border border-white/10 cursor-not-allowed'
            }`}
          >
            <span>{isLoadingSeats ? 'Checking seats...' : 'Add Snacks & Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface SeatButtonProps {
  seat: Seat;
  isSelected: boolean;
  onToggle: (seatId: string) => void;
}

const SeatButton = memo(function SeatButton({
  seat,
  isSelected,
  onToggle,
}: SeatButtonProps) {
  const sizeClass = seat.isVip ? 'w-14 sm:w-[68px] h-9 sm:h-10' : 'w-8 sm:w-9 h-8 sm:h-9';
  const isDisabled = seat.isOccupied || Boolean(seat.isBlocked);

  let stateClass = '';
  if (seat.isBlocked) {
    stateClass =
      'bg-red-500/10 border-red-500/30 text-red-300/70 cursor-not-allowed';
  } else if (seat.isOccupied) {
    stateClass =
      'bg-white/[0.03] border-white/[0.05] text-white/20 cursor-not-allowed';
  } else if (isSelected && seat.isVip) {
    stateClass =
      'bg-[#E5A93C] border-[#E5A93C] text-[#0B0D12] font-semibold scale-[1.04] cursor-pointer';
  } else if (isSelected) {
    stateClass =
      'bg-[#F5F5F7] border-[#F5F5F7] text-[#0B0D12] font-semibold scale-[1.04] cursor-pointer';
  } else if (seat.isVip) {
    stateClass =
      'bg-[#E5A93C]/10 border-[#E5A93C]/40 text-[#E5A93C] hover:bg-[#E5A93C]/22 hover:border-[#E5A93C]/70 cursor-pointer';
  } else {
    stateClass =
      'bg-white/10 border-white/15 text-[#D1D5DB] hover:bg-white/20 hover:border-white/35 cursor-pointer';
  }

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={() => onToggle(seat.id)}
      title={seat.isBlocked ? `Seat ${seat.id} unavailable (maintenance)` : undefined}
      aria-label={`Seat ${seat.id}${seat.isVip ? ' Sweetbox VIP' : ''}${
        seat.isBlocked
          ? ' blocked for maintenance'
          : seat.isOccupied
            ? ' occupied'
            : isSelected
              ? ' selected'
              : ' available'
      }`}
      aria-pressed={isSelected}
      className={`${sizeClass} rounded-t-lg rounded-b-sm border text-[11px] font-medium flex items-center justify-center transition-all duration-150 tabular-nums select-none ${stateClass}`}
    >
      {seat.isBlocked ? <Lock className="w-3 h-3" strokeWidth={2} /> : seat.id}
    </button>
  );
});
