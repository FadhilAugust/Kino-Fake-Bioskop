import { useEffect, useState } from 'react';
import { MapPin, Ticket, Trash2, X } from 'lucide-react';
import { BookedTicket } from '../types';
import { formatIdr } from '../utils/format';
import { PosterImage } from './PosterImage';

interface MyTicketsDrawerProps {
  isOpen: boolean;
  tickets: BookedTicket[];
  onClose: () => void;
  onSelectTicket: (ticket: BookedTicket) => void;
  onRemoveTicket: (ticketId: string) => void;
}

export function MyTicketsDrawer({
  isOpen,
  tickets,
  onClose,
  onSelectTicket,
  onRemoveTicket,
}: MyTicketsDrawerProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmDeleteId(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B0D12]/80 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="My Tickets"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-[#0E1117]/95 backdrop-blur-2xl border-l border-white/10 shadow-[-24px_0_80px_rgba(0,0,0,0.65)] flex flex-col animate-slide-in-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 h-16 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-base font-semibold text-[#F5F5F7]">
              My Tickets
            </h2>
            {tickets.length > 0 && (
              <span className="text-xs text-[#9CA3AF] tabular-nums">
                ({tickets.length})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tickets drawer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto kino-scroll p-5 sm:p-6">
          {tickets.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center mb-4">
                <Ticket className="w-5 h-5 text-[#9CA3AF]" strokeWidth={1.6} />
              </div>
              <p className="font-display text-base font-medium text-[#F5F5F7]">
                No tickets yet
              </p>
              <p className="mt-1.5 text-sm text-[#9CA3AF] max-w-[28ch]">
                Pick a movie playing in Yogyakarta and your digital passes will be saved here.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {tickets.map((ticket) => {
                const isConfirming = confirmDeleteId === ticket.id;
                return (
                  <div
                    key={ticket.id}
                    className="rounded-2xl bg-white/[0.04] border border-white/10 overflow-hidden transition-colors hover:border-white/20"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTicket(ticket)}
                      className="w-full p-3.5 flex gap-3.5 text-left cursor-pointer"
                    >
                      <div className="w-16 shrink-0 rounded-lg overflow-hidden border border-white/10 aspect-[2/3]">
                        <PosterImage
                          src={ticket.posterUrl}
                          alt={ticket.movieTitle}
                          title={ticket.movieTitle}
                          slot="thumb"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full"
                        />
                      </div>

                      <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-sm font-semibold text-[#F5F5F7] leading-snug line-clamp-1">
                              {ticket.movieTitle}
                            </h3>
                            <span className="text-[11px] text-[#E5A93C] font-medium shrink-0">
                              {ticket.format}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#9CA3AF] inline-flex items-center gap-1 truncate max-w-full">
                            <MapPin className="w-3 h-3 shrink-0" />
                            <span className="truncate">{ticket.theaterName}</span>
                          </p>
                          <p className="mt-0.5 text-xs text-[#D1D5DB] tabular-nums">
                            {ticket.dateLabel} · {ticket.time} WIB
                          </p>
                        </div>

                        <div className="mt-2 flex items-center justify-between text-xs tabular-nums">
                          <span className="text-[#F5F5F7] font-medium truncate pr-2">
                            Seats {ticket.seats.join(', ')}
                            {ticket.concessions && ticket.concessions.length > 0
                              ? ` · +${ticket.concessions.reduce((s, i) => s + i.quantity, 0)} F&B`
                              : ''}
                          </span>
                          <span className="text-[#9CA3AF] shrink-0">
                            {formatIdr(ticket.totalIdr)}
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="px-3.5 py-2 border-t border-white/8 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-2 text-[#9CA3AF] tabular-nums tracking-wide min-w-0">
                        <span className="truncate">
                          Code: <span className="text-[#D1D5DB] font-medium">{ticket.bookingCode}</span>
                        </span>
                        <span aria-hidden="true" className="text-white/20">·</span>
                        <span
                          className={`font-medium shrink-0 ${
                            ticket.status === 'Checked-In'
                              ? 'text-emerald-400'
                              : ticket.status === 'Refunded'
                                ? 'text-red-400'
                                : 'text-[#D1D5DB]'
                          }`}
                        >
                          {ticket.status || 'Paid'}
                        </span>
                      </div>

                      {isConfirming ? (
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[#9CA3AF] hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onRemoveTicket(ticket.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-red-400 font-medium hover:text-red-300 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ticket.id)}
                          aria-label={`Remove ticket for ${ticket.movieTitle}`}
                          className="inline-flex items-center gap-1 text-[#9CA3AF] hover:text-red-300 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
