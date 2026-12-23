import { useMemo, useState } from 'react';
import { Lock, RotateCcw } from 'lucide-react';
import {
  getTheatersByCity,
  INDONESIA_CITIES,
  INDONESIA_THEATERS,
  SEAT_ROWS,
  STANDARD_SEATS_PER_ROW,
  VIP_SEATS_PER_ROW,
} from '../../data/movies';
import { makeStudioKey } from '../../data/operations';

interface SeatMaintenanceTabProps {
  blockedSeatsByStudio: Record<string, string[]>;
  onToggleBlockedSeat: (studioKey: string, seatId: string) => void;
  onClearStudioBlocks: (studioKey: string) => void;
}

const STUDIOS = [1, 2, 3, 4];

export function SeatMaintenanceTab({
  blockedSeatsByStudio,
  onToggleBlockedSeat,
  onClearStudioBlocks,
}: SeatMaintenanceTabProps) {
  const [selectedCity, setSelectedCity] = useState<string>('Yogyakarta');
  const cityTheaters = useMemo(() => getTheatersByCity(selectedCity), [selectedCity]);
  const [theaterId, setTheaterId] = useState(
    getTheatersByCity('Yogyakarta')[0]?.id || INDONESIA_THEATERS[0].id
  );
  const [studio, setStudio] = useState(1);

  const handleCityChange = (nextCity: string) => {
    setSelectedCity(nextCity);
    const first = getTheatersByCity(nextCity)[0];
    if (first) setTheaterId(first.id);
  };

  const studioKey = makeStudioKey(theaterId, studio);
  const blockedSeats = useMemo(
    () => blockedSeatsByStudio[studioKey] || [],
    [blockedSeatsByStudio, studioKey]
  );
  const blockedSet = useMemo(() => new Set(blockedSeats), [blockedSeats]);

  const theater =
    INDONESIA_THEATERS.find((t) => t.id === theaterId) || INDONESIA_THEATERS[0];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Studio Picker */}
      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select city"
            value={selectedCity}
            onChange={(e) => handleCityChange(e.target.value)}
            className="h-10 px-3.5 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
          >
            {INDONESIA_CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>

          <select
            aria-label="Select theater"
            value={theaterId}
            onChange={(e) => setTheaterId(e.target.value)}
            className="h-10 px-3.5 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
          >
            {cityTheaters.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10"
            role="tablist"
            aria-label="Select studio"
          >
            {STUDIOS.map((num) => (
              <button
                key={num}
                type="button"
                role="tab"
                aria-selected={studio === num}
                onClick={() => setStudio(num)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  studio === num
                    ? 'bg-[#F5F5F7] text-[#0B0D12]'
                    : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
                }`}
              >
                Studio {num}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="text-[#9CA3AF] tabular-nums">
            <span className="text-[#F5F5F7] font-semibold">{blockedSeats.length}</span>{' '}
            blocked
          </span>
          <button
            type="button"
            disabled={blockedSeats.length === 0}
            onClick={() => onClearStudioBlocks(studioKey)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white/[0.05] border border-white/10 text-[#D1D5DB] hover:bg-white/[0.1] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Unblock All</span>
          </button>
        </div>
      </div>

      {/* Seat Maintenance Matrix */}
      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-8 overflow-x-auto kino-scroll">
        <div className="min-w-[520px] max-w-2xl mx-auto flex flex-col items-center">
          <p className="text-xs text-[#9CA3AF] mb-6 text-center">
            Click any seat in <span className="text-[#F5F5F7] font-medium">{theater.name} · Studio {studio}</span>{' '}
            to toggle Maintenance Lock. Blocked seats immediately disable in customer booking.
          </p>

          {/* Compact screen indicator */}
          <div className="w-4/5 h-1.5 rounded-full bg-white/50 mb-2" aria-hidden="true" />
          <span className="text-[10px] tracking-[0.24em] uppercase text-[#9CA3AF] mb-8">
            Screen
          </span>

          <div className="w-full flex flex-col gap-2.5">
            {SEAT_ROWS.map((row) => {
              const isVip = row === 'H';
              const count = isVip ? VIP_SEATS_PER_ROW : STANDARD_SEATS_PER_ROW;
              const mid = count / 2;
              const seatIds = Array.from({ length: count }, (_, i) => `${row}${i + 1}`);
              const left = seatIds.slice(0, mid);
              const right = seatIds.slice(mid);

              return (
                <div
                  key={row}
                  className={`flex items-center justify-center gap-6 ${
                    isVip ? 'mt-2 pt-3 border-t border-white/8' : ''
                  }`}
                >
                  <span className="w-4 text-xs text-[#9CA3AF] text-center select-none">
                    {row}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {left.map((id) => (
                      <MaintenanceSeatButton
                        key={id}
                        id={id}
                        isVip={isVip}
                        isBlocked={blockedSet.has(id)}
                        onClick={() => onToggleBlockedSeat(studioKey, id)}
                      />
                    ))}
                  </div>

                  <div className="w-4 shrink-0" aria-hidden="true" />

                  <div className="flex items-center gap-1.5">
                    {right.map((id) => (
                      <MaintenanceSeatButton
                        key={id}
                        id={id}
                        isVip={isVip}
                        isBlocked={blockedSet.has(id)}
                        onClick={() => onToggleBlockedSeat(studioKey, id)}
                      />
                    ))}
                  </div>

                  <span className="w-4 text-xs text-[#9CA3AF] text-center select-none">
                    {row}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-[#9CA3AF]">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-white/10 border border-white/15 inline-block" />
              <span>Open for booking</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-red-500/15 border border-red-500/40 inline-flex items-center justify-center">
                <Lock className="w-2.5 h-2.5 text-red-300" />
              </span>
              <span>Blocked / Maintenance</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-5 rounded-md bg-[#E5A93C]/12 border border-[#E5A93C]/40 inline-block" />
              <span>Sweetbox VIP</span>
            </div>
          </div>

          {blockedSeats.length > 0 && (
            <p className="mt-5 text-xs text-[#D1D5DB] tabular-nums text-center">
              Locked seats:{' '}
              <span className="text-red-300 font-medium">
                {[...blockedSeats].sort().join(', ')}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function MaintenanceSeatButton({
  id,
  isVip,
  isBlocked,
  onClick,
}: {
  id: string;
  isVip: boolean;
  isBlocked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isBlocked}
      aria-label={`Toggle maintenance lock for seat ${id}`}
      className={`${
        isVip ? 'w-14 h-9' : 'w-8 h-8'
      } rounded-t-lg rounded-b-sm border text-[10px] font-medium flex items-center justify-center transition-all duration-150 tabular-nums cursor-pointer ${
        isBlocked
          ? 'bg-red-500/18 border-red-500/50 text-red-200 hover:bg-red-500/28'
          : isVip
            ? 'bg-[#E5A93C]/10 border-[#E5A93C]/40 text-[#E5A93C] hover:bg-[#E5A93C]/22'
            : 'bg-white/10 border-white/15 text-[#D1D5DB] hover:bg-white/20'
      }`}
    >
      {isBlocked ? <Lock className="w-3 h-3" strokeWidth={2} /> : id}
    </button>
  );
}
