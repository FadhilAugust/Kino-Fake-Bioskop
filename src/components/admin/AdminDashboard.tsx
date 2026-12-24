import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  LayoutDashboard,
  Lock,
  LogOut,
  Popcorn,
  QrCode,
  RefreshCw,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  AuthUser,
  BookedTicket,
  ConcessionItem,
  ManagedShowtime,
  Movie,
  OperationsState,
  PromoDeal,
} from '../../types';
import { AdminTabId, OverviewTab } from './OverviewTab';
import { ShowtimesTab } from './ShowtimesTab';
import { SeatMaintenanceTab } from './SeatMaintenanceTab';
import { ConcessionsTab } from './ConcessionsTab';
import { PromosTab } from './PromosTab';
import { BookingsTab } from './BookingsTab';
import { HeroVisibilityTab } from './HeroVisibilityTab';

interface AdminDashboardProps {
  currentUser: AuthUser;
  movies: Movie[];
  tickets: BookedTicket[];
  operations: OperationsState;
  dbMode: 'supabase' | 'local';
  dbLoading?: boolean;
  dbError?: string | null;
  onRetrySync?: () => Promise<void> | void;
  onExit: () => void;
  onLogout: () => void;
  onSaveShowtime: (showtime: ManagedShowtime, replacedShowtimeId?: string) => void;
  onDeleteShowtime: (showtimeId: string) => void;
  onToggleBlockedSeat: (studioKey: string, seatId: string) => void;
  onClearStudioBlocks: (studioKey: string) => void;
  onSaveConcession: (item: ConcessionItem) => void;
  onDeleteConcession: (itemId: string) => void;
  onToggleConcessionStock: (itemId: string) => void;
  onAdjustConcessionStock: (itemId: string, delta: number) => void;
  onSavePromo: (promo: PromoDeal) => void;
  onTogglePromoActive: (promoId: string) => void;
  onDeletePromo: (promoId: string) => void;
  onCheckInTicket: (bookingCode: string) => { ok: boolean; message: string };
  onRefundTicket: (ticketId: string) => void;
  onTogglePinHero: (movieId: number) => void;
  onToggleHideMovie: (movieId: number) => void;
}

const NAV_ITEMS: Array<{
  id: AdminTabId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'showtimes', label: 'Showtimes', icon: CalendarClock },
  { id: 'seats', label: 'Seat Locks', icon: Lock },
  { id: 'concessions', label: 'F&B Menu', icon: Popcorn },
  { id: 'promos', label: 'Promos', icon: Tag },
  { id: 'bookings', label: 'Check-In', icon: QrCode },
  { id: 'hero', label: 'Hero & Catalog', icon: Sparkles },
];

export function AdminDashboard({
  currentUser,
  movies,
  tickets,
  operations,
  dbMode,
  dbLoading = false,
  dbError = null,
  onRetrySync,
  onExit,
  onLogout,
  onSaveShowtime,
  onDeleteShowtime,
  onToggleBlockedSeat,
  onClearStudioBlocks,
  onSaveConcession,
  onDeleteConcession,
  onToggleConcessionStock,
  onAdjustConcessionStock,
  onSavePromo,
  onTogglePromoActive,
  onDeletePromo,
  onCheckInTicket,
  onRefundTicket,
  onTogglePinHero,
  onToggleHideMovie,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const isSupabaseLive = dbMode === 'supabase';

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F5F5F7] flex">
      {/* Subtle monochrome top wash */}
      <div
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          background:
            'radial-gradient(ellipse 65% 40% at 50% -10%, rgba(255,255,255,0.14), transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-white/10 bg-[#0E1117]/85 backdrop-blur-xl sticky top-0 h-screen z-20">
        <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-base font-bold tracking-[0.14em] text-[#F5F5F7]">
              KINO
            </span>
            <span className="text-[11px] text-[#9CA3AF] font-medium">
              Backoffice
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3.5 space-y-1" aria-label="Backoffice navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 h-10 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#F5F5F7] text-[#0B0D12]'
                    : 'text-[#9CA3AF] hover:text-[#F5F5F7] hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-white/10 space-y-2">
          <div className="px-2 pb-1">
            <p className="text-xs font-medium text-[#F5F5F7] truncate">
              {currentUser.name}
            </p>
            <p className="text-[11px] text-[#9CA3AF] truncate">
              {currentUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="w-full inline-flex items-center justify-center gap-2 h-9 px-4 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 h-9 px-4 rounded-xl bg-white/[0.03] border border-white/8 text-xs font-medium text-[#9CA3AF] hover:text-red-300 hover:border-red-500/30 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Top Breadcrumb Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-white/10 bg-[#0B0D12]/80 backdrop-blur-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display text-sm font-bold tracking-[0.14em] text-[#F5F5F7] shrink-0">
              KINO
            </span>
            <span className="hidden sm:inline text-xs text-[#9CA3AF]">
              Backoffice
            </span>
            <span className="hidden sm:inline text-white/20">/</span>
            <h1 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7] truncate">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isSupabaseLive && (
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300/90 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20"
                title="Connected to live database"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Live</span>
              </span>
            )}
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-medium text-[#F5F5F7] hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Store</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign Out"
              title="Sign Out"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.04] border border-white/10 text-[#9CA3AF] hover:text-red-300 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile / Tablet Navigation Strip */}
        <div className="lg:hidden border-b border-white/8 bg-[#0E1117]/75 backdrop-blur-xl px-4 py-2.5 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 w-max">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F5F5F7] text-[#0B0D12]'
                      : 'text-[#9CA3AF] hover:text-[#F5F5F7] bg-white/[0.04] border border-white/8'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Workspace Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
          {/* Live Sync Error Retry Bar */}
          {dbError && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/25 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-200">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-300 mt-0.5" />
                <span className="leading-relaxed">{dbError}</span>
              </div>
              {onRetrySync && (
                <button
                  type="button"
                  onClick={onRetrySync}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/[0.08] border border-white/15 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {/* Subtle Loading indicator while syncing */}
          {dbLoading && (
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 flex items-center gap-3 text-xs text-[#9CA3AF]">
              <RefreshCw className="w-4 h-4 animate-spin text-[#D1D5DB] shrink-0" />
              <span>Syncing operations data...</span>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewTab
              movies={movies}
              tickets={tickets}
              operations={operations}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'showtimes' && (
            <ShowtimesTab
              movies={movies}
              customShowtimes={operations.customShowtimes}
              deletedShowtimeIds={operations.deletedShowtimeIds}
              onSaveShowtime={onSaveShowtime}
              onDeleteShowtime={onDeleteShowtime}
            />
          )}

          {activeTab === 'seats' && (
            <SeatMaintenanceTab
              blockedSeatsByStudio={operations.blockedSeatsByStudio}
              onToggleBlockedSeat={onToggleBlockedSeat}
              onClearStudioBlocks={onClearStudioBlocks}
            />
          )}

          {activeTab === 'concessions' && (
            <ConcessionsTab
              items={operations.concessions}
              onSaveItem={onSaveConcession}
              onDeleteItem={onDeleteConcession}
              onToggleInStock={onToggleConcessionStock}
              onAdjustStock={onAdjustConcessionStock}
            />
          )}

          {activeTab === 'promos' && (
            <PromosTab
              promos={operations.promos}
              onSavePromo={onSavePromo}
              onTogglePromoActive={onTogglePromoActive}
              onDeletePromo={onDeletePromo}
            />
          )}

          {activeTab === 'bookings' && (
            <BookingsTab
              tickets={tickets}
              onCheckIn={onCheckInTicket}
              onRefundTicket={onRefundTicket}
            />
          )}

          {activeTab === 'hero' && (
            <HeroVisibilityTab
              movies={movies}
              visibility={operations.visibility}
              onTogglePinHero={onTogglePinHero}
              onToggleHideMovie={onToggleHideMovie}
            />
          )}
        </main>
      </div>
    </div>
  );
}
