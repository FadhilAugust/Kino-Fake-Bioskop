import { useEffect, useMemo } from 'react';
import { Check, MapPin, X } from 'lucide-react';
import { BookedTicket } from '../types';
import { formatIdr, hashString } from '../utils/format';
import { PosterImage } from './PosterImage';

interface TicketPassProps {
  ticket: BookedTicket;
  isNew?: boolean;
  onClose: () => void;
  onOpenMyTickets: () => void;
}

/**
 * Generates a crisp deterministic 21x21 QR-style matrix SVG from a booking code.
 */
function SvgQrCode({ value }: { value: string }) {
  const cells = useMemo(() => {
    const size = 21;
    const grid: boolean[][] = Array.from({ length: size }, () =>
      Array<boolean>(size).fill(false)
    );

    const drawFinder = (startX: number, startY: number) => {
      for (let y = 0; y < 7; y += 1) {
        for (let x = 0; x < 7; x += 1) {
          const isBorder = x === 0 || y === 0 || x === 6 || y === 6;
          const isCore = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[startY + y][startX + x] = isBorder || isCore;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(size - 7, 0);
    drawFinder(0, size - 7);

    // Timing patterns
    for (let i = 8; i < size - 8; i += 1) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    let seed = hashString(value) || 42;
    const nextBit = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed & 0x80000000) !== 0;
    };

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const inTopLeft = x < 8 && y < 8;
        const inTopRight = x >= size - 8 && y < 8;
        const inBottomLeft = x < 8 && y >= size - 8;
        const onTiming = x === 6 || y === 6;
        if (!inTopLeft && !inTopRight && !inBottomLeft && !onTiming) {
          grid[y][x] = nextBit();
        }
      }
    }

    const rects: Array<{ x: number; y: number }> = [];
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (grid[y][x]) rects.push({ x, y });
      }
    }
    return rects;
  }, [value]);

  return (
    <svg
      viewBox="0 0 21 21"
      className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-lg bg-[#F5F5F7] p-2"
      role="img"
      aria-label={`QR code for booking ${value}`}
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={cell.x}
          y={cell.y}
          width={0.92}
          height={0.92}
          rx={0.14}
          fill="#0B0D12"
        />
      ))}
    </svg>
  );
}

export function TicketPass({
  ticket,
  isNew = false,
  onClose,
  onOpenMyTickets,
}: TicketPassProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0D12]/88 backdrop-blur-md animate-fade-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Digital ticket for ${ticket.movieTitle}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md my-auto animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Confirmation Label */}
        <div className="flex items-center justify-between mb-4 px-1">
          <div className="flex items-center gap-2 text-sm text-[#F5F5F7]">
            {isNew && (
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#E5A93C] text-[#0B0D12]">
                <Check className="w-3.5 h-3.5" strokeWidth={2.6} />
              </span>
            )}
            <span className="font-display font-medium">
              {isNew ? 'Booking confirmed' : 'Digital Ticket Pass'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket pass"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Perforated Cinema Stub Card */}
        <article className="relative rounded-3xl overflow-hidden bg-[#13161E] border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
          {/* Upper Poster Strip */}
          <div className="relative h-44 w-full overflow-hidden">
            <PosterImage
              src={ticket.backdropUrl || ticket.posterUrl}
              alt={ticket.movieTitle}
              title={ticket.movieTitle}
              variant="backdrop"
              slot="modal-backdrop"
              loading="eager"
              decoding="async"
              className="h-full w-full"
              imgClassName="object-[50%_25%]"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#13161E] via-[#13161E]/45 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span className="font-display text-xs font-bold tracking-[0.2em] text-[#F5F5F7]">
                KINO
              </span>
              <span className="text-[11px] font-semibold tracking-wider text-[#F5F5F7] bg-[#0B0D12]/65 backdrop-blur-md px-2.5 py-0.5 rounded-md border border-white/15">
                {ticket.format}
              </span>
            </div>
            <div className="absolute bottom-3 left-5 right-5 flex items-end gap-3.5">
              <div className="w-12 rounded-lg overflow-hidden border border-white/20 aspect-[2/3] shrink-0 shadow-lg">
                <PosterImage
                  src={ticket.posterUrl}
                  alt={ticket.movieTitle}
                  title={ticket.movieTitle}
                  slot="thumb"
                  loading="eager"
                  decoding="async"
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 pb-0.5">
                <h3 className="font-display text-lg font-bold text-[#F5F5F7] leading-tight line-clamp-2">
                  {ticket.movieTitle}
                </h3>
                <p className="mt-0.5 text-xs text-[#D1D5DB] inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#E5A93C]" />
                  {ticket.theaterName}
                </p>
              </div>
            </div>
          </div>

          {/* Ticket Details Grid */}
          <div className="px-6 pt-5 pb-6 grid grid-cols-3 gap-y-4 gap-x-3 text-left">
            <div>
              <p className="text-[11px] text-[#9CA3AF]">Date</p>
              <p className="mt-0.5 text-sm font-medium text-[#F5F5F7] tabular-nums">
                {ticket.dateLabel}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#9CA3AF]">Showtime</p>
              <p className="mt-0.5 text-sm font-medium text-[#F5F5F7] tabular-nums">
                {ticket.time} WIB
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#9CA3AF]">Studio</p>
              <p className="mt-0.5 text-sm font-medium text-[#F5F5F7] tabular-nums">
                Studio {ticket.studio}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-[11px] text-[#9CA3AF]">
                Seats{ticket.hasVipSeat ? ' · Sweetbox VIP' : ''}
              </p>
              <p className="mt-0.5 font-display text-base font-bold text-[#E5A93C] tabular-nums">
                {ticket.seats.join(', ')}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#9CA3AF]">Paid</p>
              <p className="mt-0.5 text-sm font-medium text-[#F5F5F7] tabular-nums">
                {formatIdr(ticket.totalIdr)}
              </p>
            </div>
            {ticket.concessions && ticket.concessions.length > 0 && (
              <div className="col-span-3 pt-2 border-t border-white/8">
                <p className="text-[11px] text-[#9CA3AF] mb-1">Food & Drinks</p>
                <p className="text-xs text-[#E5E7EB] leading-relaxed">
                  {ticket.concessions
                    .map((item) => `${item.quantity}× ${item.name}`)
                    .join(' · ')}
                </p>
              </div>
            )}
          </div>

          {/* Perforated Tear Line with Semicircular Notches */}
          <div className="relative flex items-center" aria-hidden="true">
            <span className="absolute -left-3 w-6 h-6 rounded-full bg-[#0B0D12] border-r border-white/12" />
            <div className="w-full border-t-2 border-dashed border-white/15 mx-4" />
            <span className="absolute -right-3 w-6 h-6 rounded-full bg-[#0B0D12] border-l border-white/12" />
          </div>

          {/* Lower Stub: QR + Booking Code */}
          <div className="px-6 py-6 flex items-center justify-between gap-5">
            <div className="space-y-3 min-w-0">
              <div>
                <p className="text-[11px] text-[#9CA3AF]">Booking Code</p>
                <p className="mt-0.5 font-display text-xl font-bold tracking-wider text-[#F5F5F7] tabular-nums">
                  {ticket.bookingCode}
                </p>
              </div>
              <div className="text-xs text-[#9CA3AF] space-y-0.5">
                <p>
                  Status:{' '}
                  <span
                    className={`font-medium ${
                      ticket.status === 'Checked-In'
                        ? 'text-emerald-400'
                        : ticket.status === 'Refunded'
                          ? 'text-red-400'
                          : 'text-[#F5F5F7]'
                    }`}
                  >
                    {ticket.status || 'Paid'}
                  </span>
                </p>
                <p>Paid via {ticket.paymentMethod}</p>
                {ticket.promoCode && ticket.discountIdr ? (
                  <p className="text-[#E5A93C] tabular-nums">
                    Promo {ticket.promoCode} (-{formatIdr(ticket.discountIdr)})
                  </p>
                ) : null}
                <p className="text-[#D1D5DB]">Scan at studio entrance</p>
              </div>
            </div>

            <SvgQrCode value={ticket.bookingCode} />
          </div>
        </article>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMyTickets}
            className="flex-1 h-11 rounded-xl bg-white/[0.06] border border-white/12 text-sm font-medium text-[#F5F5F7] hover:bg-white/[0.12] transition-colors cursor-pointer"
          >
            View All Tickets
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-11 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
