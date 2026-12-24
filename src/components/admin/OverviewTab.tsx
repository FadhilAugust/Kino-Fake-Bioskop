import { useMemo } from 'react';
import { ArrowRight, CalendarClock, Popcorn, QrCode, Tag, Ticket } from 'lucide-react';
import { BookedTicket, Movie, OperationsState } from '../../types';
import {
  getEffectiveShowtimesForTheater,
  INDONESIA_CITIES,
  INDONESIA_THEATERS,
  TOTAL_SEATS_CAPACITY,
} from '../../data/movies';
import { formatIdr, generateDateOptions } from '../../utils/format';

export type AdminTabId =
  | 'overview'
  | 'showtimes'
  | 'seats'
  | 'concessions'
  | 'promos'
  | 'bookings'
  | 'hero';

interface OverviewTabProps {
  movies: Movie[];
  tickets: BookedTicket[];
  operations: OperationsState;
  onNavigateTab: (tab: AdminTabId) => void;
}

export function OverviewTab({
  movies,
  tickets,
  operations,
  onNavigateTab,
}: OverviewTabProps) {
  const today = useMemo(() => generateDateOptions(1)[0], []);

  const metrics = useMemo(() => {
    const activeTickets = tickets.filter((t) => t.status !== 'Refunded');
    const ticketRevenue = activeTickets.reduce(
      (sum, t) => sum + (t.subtotalIdr || 0) + (t.serviceFeeIdr || 0),
      0
    );
    const fbRevenue = activeTickets.reduce(
      (sum, t) => sum + (t.concessionsSubtotalIdr || 0),
      0
    );
    const totalRevenue = ticketRevenue + fbRevenue;

    const todayBookedTickets = activeTickets.filter(
      (t) => t.dateKey === today.key || (t.bookedAt || '').slice(0, 10) === today.key
    );
    const ticketsSoldToday = todayBookedTickets.reduce(
      (sum, t) => sum + (t.seats?.length || 0),
      0
    );

    const visibleNowPlaying = movies.filter(
      (m) =>
        m.status === 'now_showing' &&
        !operations.visibility.hiddenMovieIds.includes(m.id)
    );

    let activeShowtimesCount = 0;
    for (const movie of visibleNowPlaying) {
      for (const theater of INDONESIA_THEATERS) {
        const list = getEffectiveShowtimesForTheater(
          movie,
          theater,
          today.key,
          operations.customShowtimes,
          operations.deletedShowtimeIds
        );
        activeShowtimesCount += list.length;
      }
    }

    const totalBlocked = Object.values(operations.blockedSeatsByStudio).reduce(
      (sum, arr) => sum + arr.length,
      0
    );

    const effectiveCapacity = Math.max(
      1,
      activeShowtimesCount * TOTAL_SEATS_CAPACITY - totalBlocked
    );
    const occupancyPct =
      activeShowtimesCount > 0
        ? Math.min(100, (ticketsSoldToday / effectiveCapacity) * 100)
        : 0;

    return {
      totalRevenue,
      ticketRevenue,
      fbRevenue,
      ticketsSoldToday,
      activeShowtimesCount,
      occupancyPct,
      totalBlocked,
      activeOrderCount: activeTickets.length,
    };
  }, [movies, tickets, operations, today.key]);

  const recentBookings = tickets.slice(0, 6);

  return (
    <div className="space-y-8 animate-fade-up">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5">
          <p className="text-xs font-medium text-[#9CA3AF]">Total Revenue</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#F5F5F7] tabular-nums tracking-tight">
            {formatIdr(metrics.totalRevenue)}
          </p>
          <p className="mt-2 text-xs text-[#9CA3AF] tabular-nums">
            Tickets {formatIdr(metrics.ticketRevenue)} · F&amp;B{' '}
            {formatIdr(metrics.fbRevenue)}
          </p>
        </div>

        <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5">
          <p className="text-xs font-medium text-[#9CA3AF]">Tickets Sold Today</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#F5F5F7] tabular-nums tracking-tight">
            {metrics.ticketsSoldToday}
          </p>
          <p className="mt-2 text-xs text-[#9CA3AF] tabular-nums">
            {metrics.activeOrderCount} active booking
            {metrics.activeOrderCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5">
          <p className="text-xs font-medium text-[#9CA3AF]">Active Showtimes</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#F5F5F7] tabular-nums tracking-tight">
            {metrics.activeShowtimesCount}
          </p>
          <p className="mt-2 text-xs text-[#9CA3AF] tabular-nums">
            {today.label} · {INDONESIA_THEATERS.length} cinemas ({INDONESIA_CITIES.length} cities)
          </p>
        </div>

        <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5">
          <p className="text-xs font-medium text-[#9CA3AF]">Seat Occupancy Rate</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#F5F5F7] tabular-nums tracking-tight">
            {metrics.occupancyPct.toFixed(1)}%
          </p>
          <p className="mt-2 text-xs text-[#9CA3AF] tabular-nums">
            {metrics.totalBlocked} seat{metrics.totalBlocked === 1 ? '' : 's'} on
            maintenance
          </p>
        </div>
      </div>

      {/* Quick Actions & Recent Bookings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
            <h3 className="font-display text-sm font-semibold text-[#F5F5F7]">
              Recent Bookings
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('bookings')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#D1D5DB] hover:text-white transition-colors cursor-pointer"
            >
              <span>Manage all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentBookings.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <Ticket className="w-7 h-7 text-white/25 mx-auto mb-2.5" strokeWidth={1.5} />
              <p className="text-sm text-[#D1D5DB]">No bookings yet</p>
              <p className="mt-1 text-xs text-[#9CA3AF]">
                Completed customer checkouts will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/8 text-[#9CA3AF]">
                  <tr>
                    <th className="py-3 px-5 font-medium">Code</th>
                    <th className="py-3 px-3 font-medium">Movie</th>
                    <th className="py-3 px-3 font-medium">Seats</th>
                    <th className="py-3 px-3 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {recentBookings.map((ticket) => {
                    const status = ticket.status || 'Paid';
                    return (
                      <tr
                        key={ticket.id}
                        className="hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3 px-5 font-mono text-[#F5F5F7] tabular-nums whitespace-nowrap">
                          {ticket.bookingCode}
                        </td>
                        <td className="py-3 px-3 text-[#D1D5DB] max-w-[180px] truncate">
                          {ticket.movieTitle}
                        </td>
                        <td className="py-3 px-3 text-[#9CA3AF] tabular-nums whitespace-nowrap">
                          {ticket.seats.join(', ')}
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
                        <td className="py-3 px-5 text-right text-[#F5F5F7] font-medium tabular-nums whitespace-nowrap">
                          {formatIdr(ticket.totalIdr)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 flex flex-col gap-3">
          <h3 className="font-display text-sm font-semibold text-[#F5F5F7] mb-1">
            Quick Operations
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('bookings')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm text-[#F5F5F7]">
              <QrCode className="w-4 h-4 text-[#E5A93C]" />
              Validate Ticket Code
            </span>
            <ArrowRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('showtimes')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm text-[#F5F5F7]">
              <CalendarClock className="w-4 h-4 text-[#D1D5DB]" />
              Add or Edit Showtime
            </span>
            <ArrowRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('concessions')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm text-[#F5F5F7]">
              <Popcorn className="w-4 h-4 text-[#D1D5DB]" />
              Update F&amp;B Stock
            </span>
            <ArrowRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('promos')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm text-[#F5F5F7]">
              <Tag className="w-4 h-4 text-[#D1D5DB]" />
              Manage Partner Promos
            </span>
            <ArrowRight className="w-4 h-4 text-[#9CA3AF]" />
          </button>
        </div>
      </div>
    </div>
  );
}
