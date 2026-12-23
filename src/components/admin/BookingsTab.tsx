import { FormEvent, useMemo, useState } from 'react';
import { Check, QrCode, RotateCcw, Search } from 'lucide-react';
import { BookedTicket, TicketStatus } from '../../types';
import { formatIdr } from '../../utils/format';

interface BookingsTabProps {
  tickets: BookedTicket[];
  onCheckIn: (bookingCode: string) => {
    ok: boolean;
    message: string;
  };
  onRefundTicket: (ticketId: string) => void;
}

const STATUS_FILTERS: Array<'All' | TicketStatus> = [
  'All',
  'Paid',
  'Checked-In',
  'Refunded',
];

export function BookingsTab({
  tickets,
  onCheckIn,
  onRefundTicket,
}: BookingsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TicketStatus>('All');
  const [validateCode, setValidateCode] = useState('');
  const [toast, setToast] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );
  const [confirmRefundId, setConfirmRefundId] = useState<string | null>(null);

  const showToast = (type: 'ok' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleValidateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = validateCode.trim().toUpperCase();
    if (!cleaned) return;
    const res = onCheckIn(cleaned);
    showToast(res.ok ? 'ok' : 'error', res.message);
    if (res.ok) setValidateCode('');
  };

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const status: TicketStatus = t.status || 'Paid';
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.bookingCode.toLowerCase().includes(q) ||
        t.movieTitle.toLowerCase().includes(q) ||
        t.theaterName.toLowerCase().includes(q) ||
        t.seats.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [tickets, searchQuery, statusFilter]);

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Quick QR / Code Check-in Bar */}
      <form
        onSubmit={handleValidateSubmit}
        className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center gap-3.5"
      >
        <div className="flex-1 flex items-center relative">
          <QrCode className="w-4 h-4 text-[#E5A93C] absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={validateCode}
            onChange={(e) => setValidateCode(e.target.value.toUpperCase())}
            placeholder="Enter booking code to check in (e.g. KINO-8X4M2)"
            aria-label="Validate ticket booking code"
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] font-mono placeholder:font-sans placeholder:text-[#9CA3AF]/60 focus:border-white/30 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-sm font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>Validate Ticket</span>
        </button>
      </form>

      {toast && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-xs font-medium border animate-fade-in ${
            toast.type === 'ok'
              ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-200'
              : 'bg-red-500/12 border-red-500/30 text-red-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Searchable Bookings Table */}
      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code, movie, theater, seat..."
              aria-label="Search booked tickets"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#12151C] border border-white/12 text-xs text-[#F5F5F7] placeholder:text-[#9CA3AF]/60 focus:border-white/30 focus:outline-none"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 self-start lg:self-auto"
            role="tablist"
            aria-label="Filter bookings by status"
          >
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                role="tab"
                aria-selected={statusFilter === st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#F5F5F7] text-[#0B0D12]'
                    : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredTickets.length === 0 ? (
          <div className="px-5 py-14 text-center text-sm text-[#9CA3AF]">
            {tickets.length === 0
              ? 'No tickets booked yet. Complete a booking from the storefront to manage it here.'
              : 'No bookings match your search or status filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/8 text-[#9CA3AF]">
                <tr>
                  <th className="py-3 px-5 font-medium">Booking Code</th>
                  <th className="py-3 px-3 font-medium">Movie</th>
                  <th className="py-3 px-3 font-medium">Theater</th>
                  <th className="py-3 px-3 font-medium">Seats</th>
                  <th className="py-3 px-3 font-medium">F&amp;B Add-ons</th>
                  <th className="py-3 px-3 font-medium text-right">Total</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {filteredTickets.map((ticket) => {
                  const status: TicketStatus = ticket.status || 'Paid';
                  const fbSummary =
                    ticket.concessions && ticket.concessions.length > 0
                      ? ticket.concessions
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(', ')
                      : '—';
                  const isConfirming = confirmRefundId === ticket.id;

                  return (
                    <tr
                      key={ticket.id}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 px-5 font-mono text-[#F5F5F7] font-medium tabular-nums whitespace-nowrap">
                        {ticket.bookingCode}
                      </td>
                      <td className="py-3 px-3 text-[#F5F5F7] max-w-[160px] truncate">
                        {ticket.movieTitle}
                      </td>
                      <td className="py-3 px-3 text-[#9CA3AF] whitespace-nowrap">
                        {ticket.theaterName} · {ticket.time}
                      </td>
                      <td className="py-3 px-3 text-[#D1D5DB] tabular-nums whitespace-nowrap">
                        {ticket.seats.join(', ')}
                      </td>
                      <td className="py-3 px-3 text-[#9CA3AF] max-w-[180px] truncate">
                        {fbSummary}
                      </td>
                      <td className="py-3 px-3 text-right text-[#F5F5F7] font-medium tabular-nums whitespace-nowrap">
                        {formatIdr(ticket.totalIdr)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            status === 'Checked-In'
                              ? 'text-emerald-400'
                              : status === 'Refunded'
                                ? 'text-red-400'
                                : 'text-[#E5A93C]'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        {status === 'Refunded' ? (
                          <span className="text-[#9CA3AF]">Released</span>
                        ) : isConfirming ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmRefundId(null)}
                              className="text-[#9CA3AF] hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRefundTicket(ticket.id);
                                setConfirmRefundId(null);
                                showToast(
                                  'ok',
                                  `${ticket.bookingCode} refunded. Seats released and F&B stock restored.`
                                );
                              }}
                              className="text-red-300 font-semibold hover:text-red-200 cursor-pointer"
                            >
                              Confirm Refund
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {status === 'Paid' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = onCheckIn(ticket.bookingCode);
                                  showToast(res.ok ? 'ok' : 'error', res.message);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/22 transition-colors cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Check In
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setConfirmRefundId(ticket.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-[#9CA3AF] hover:text-red-300 hover:border-red-500/30 hover:bg-red-500/10 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Refund
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
