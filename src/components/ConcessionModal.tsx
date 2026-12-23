import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, Popcorn, X } from 'lucide-react';
import {
  ConcessionCategory,
  ConcessionItem,
  ConcessionOrderItem,
  DateOption,
  Movie,
  Seat,
  Showtime,
  Theater,
} from '../types';
import { formatIdr } from '../utils/format';

interface ConcessionModalProps {
  movie: Movie;
  date: DateOption;
  theater: Theater;
  showtime: Showtime;
  seats: Seat[];
  concessionItems: ConcessionItem[];
  initialOrder?: ConcessionOrderItem[];
  onBack: () => void;
  onClose: () => void;
  onContinue: (order: ConcessionOrderItem[]) => void;
}

const CATEGORIES: Array<'All' | ConcessionCategory> = [
  'All',
  'Combos',
  'Popcorn',
  'Snacks',
  'Drinks',
];

export function ConcessionModal({
  movie,
  date,
  theater,
  showtime,
  seats,
  concessionItems,
  initialOrder = [],
  onBack,
  onClose,
  onContinue,
}: ConcessionModalProps) {
  const [category, setCategory] = useState<'All' | ConcessionCategory>('All');
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const entry of initialOrder) {
      const item = concessionItems.find((c) => c.id === entry.itemId);
      if (item && item.inStock && item.stock > 0) {
        init[entry.itemId] = Math.min(entry.quantity, item.stock);
      }
    }
    return init;
  });

  // Clamp quantities if admin reduces stock or marks an item Sold Out while modal is open
  useEffect(() => {
    setQuantities((prev) => {
      let changed = false;
      const next: Record<string, number> = {};
      for (const [itemId, qty] of Object.entries(prev)) {
        const item = concessionItems.find((c) => c.id === itemId);
        if (!item || !item.inStock || item.stock <= 0) {
          changed = true;
          continue;
        }
        const clamped = Math.min(qty, item.stock);
        if (clamped !== qty) changed = true;
        if (clamped > 0) next[itemId] = clamped;
      }
      return changed ? next : prev;
    });
  }, [concessionItems]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const ticketsSubtotal = useMemo(
    () => seats.reduce((sum, s) => sum + showtime.priceIdr + s.priceSurcharge, 0),
    [seats, showtime.priceIdr]
  );

  const orderItems = useMemo<ConcessionOrderItem[]>(() => {
    return concessionItems
      .map((item) => {
        const qty = quantities[item.id] || 0;
        if (qty <= 0 || !item.inStock || item.stock <= 0) return null;
        return {
          itemId: item.id,
          name: item.name,
          category: item.category,
          quantity: Math.min(qty, item.stock),
          unitPriceIdr: item.priceIdr,
        };
      })
      .filter((x): x is ConcessionOrderItem => x !== null);
  }, [concessionItems, quantities]);

  const snacksSubtotal = useMemo(
    () => orderItems.reduce((sum, entry) => sum + entry.unitPriceIdr * entry.quantity, 0),
    [orderItems]
  );

  const totalSnackCount = useMemo(
    () => orderItems.reduce((sum, entry) => sum + entry.quantity, 0),
    [orderItems]
  );

  const filteredItems = useMemo(() => {
    if (category === 'All') return concessionItems;
    return concessionItems.filter((item) => item.category === category);
  }, [concessionItems, category]);

  const updateQty = (item: ConcessionItem, delta: number) => {
    if (!item.inStock || item.stock <= 0) return;
    setQuantities((prev) => {
      const current = prev[item.id] || 0;
      const nextVal = Math.max(0, Math.min(item.stock, current + delta));
      const next = { ...prev };
      if (nextVal === 0) {
        delete next[item.id];
      } else {
        next[item.id] = nextVal;
      }
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0D12] flex flex-col animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Add snacks and drinks"
    >
      {/* Top Bar */}
      <div className="border-b border-white/10 bg-[#0B0D12]/85 backdrop-blur-xl">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-[#D1D5DB] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Seats</span>
          </button>

          <div className="min-w-0 text-center">
            <h2 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7] truncate">
              Food & Drinks
            </h2>
            <p className="text-[11px] sm:text-xs text-[#9CA3AF] truncate tabular-nums">
              {movie.title} · {theater.name} · {date.label} · {showtime.time}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close snacks selection"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.05] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.12] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto kino-scroll px-4 sm:px-6 pt-8 pb-36">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h3 className="font-display text-2xl font-bold tracking-tight text-[#F5F5F7]">
                Skip the concession line
              </h3>
              <p className="mt-1 text-sm text-[#9CA3AF]">
                Pre-order fresh popcorn and drinks to pick up right before your screening.
              </p>
            </div>

            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 overflow-x-auto no-scrollbar self-start sm:self-end"
              role="tablist"
              aria-label="Concession categories"
            >
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F5F5F7] text-[#0B0D12]'
                        : 'text-[#9CA3AF] hover:text-[#F5F5F7]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 px-6 py-14 text-center">
              <Popcorn className="w-8 h-8 text-white/25 mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-sm text-[#D1D5DB]">
                No items available in {category} right now.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredItems.map((item) => {
                const available = item.inStock && item.stock > 0;
                const qty = quantities[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 flex items-center justify-between gap-4 transition-colors ${
                      available
                        ? qty > 0
                          ? 'bg-white/[0.07] border-white/25'
                          : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.06]'
                        : 'bg-white/[0.02] border-white/6 opacity-60'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-[#9CA3AF]">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        {available ? (
                          <span className="tabular-nums">{item.stock} left</span>
                        ) : (
                          <span className="text-red-300 font-medium">Sold Out</span>
                        )}
                      </div>
                      <h4 className="mt-1 font-display text-sm sm:text-[15px] font-semibold text-[#F5F5F7] leading-snug truncate">
                        {item.name}
                      </h4>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-[#9CA3AF] line-clamp-1">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-2 font-display text-sm font-semibold text-[#E5A93C] tabular-nums">
                        {formatIdr(item.priceIdr)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {available ? (
                        qty > 0 ? (
                          <div className="inline-flex items-center gap-2 rounded-xl bg-white/[0.08] border border-white/15 p-1">
                            <button
                              type="button"
                              onClick={() => updateQty(item, -1)}
                              aria-label={`Remove one ${item.name}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#F5F5F7] hover:bg-white/10 transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-semibold text-[#F5F5F7] tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              disabled={qty >= item.stock}
                              onClick={() => updateQty(item, 1)}
                              aria-label={`Add one more ${item.name}`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#F5F5F7] hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateQty(item, 1)}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-medium text-[#F5F5F7] hover:bg-[#F5F5F7] hover:text-[#0B0D12] hover:border-[#F5F5F7] transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        )
                      ) : (
                        <span className="text-xs font-medium text-[#9CA3AF] px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/8">
                          Unavailable
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating Glass Summary Dock */}
      <div className="fixed bottom-0 inset-x-0 z-20 p-4 sm:p-5 pointer-events-none">
        <div className="mx-auto max-w-4xl pointer-events-auto rounded-2xl bg-[#12151C]/92 backdrop-blur-xl border border-white/12 shadow-[0_18px_60px_rgba(0,0,0,0.65)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center justify-between sm:justify-start gap-6 min-w-0">
            <div className="min-w-0">
              <p className="text-[11px] text-[#9CA3AF] tabular-nums">
                {seats.length} Seat{seats.length > 1 ? 's' : ''}
                {totalSnackCount > 0 ? ` · ${totalSnackCount} F&B Item${totalSnackCount > 1 ? 's' : ''}` : ''}
              </p>
              <p className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7] truncate tabular-nums">
                {seats.map((s) => s.id).join(', ')}
                {snacksSubtotal > 0 ? ` · +${formatIdr(snacksSubtotal)} snacks` : ''}
              </p>
            </div>

            <span className="hidden sm:inline-block h-8 w-px bg-white/10" aria-hidden="true" />

            <div className="text-right sm:text-left shrink-0">
              <p className="text-[11px] text-[#9CA3AF]">Subtotal</p>
              <p className="font-display text-base sm:text-lg font-bold text-[#F5F5F7] tabular-nums">
                {formatIdr(ticketsSubtotal + snacksSubtotal)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onContinue([])}
              className="h-12 px-4 rounded-xl bg-white/[0.06] border border-white/12 text-xs sm:text-sm font-medium text-[#D1D5DB] hover:bg-white/[0.12] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Skip Snacks
            </button>
            <button
              type="button"
              onClick={() => onContinue(orderItems)}
              className="inline-flex items-center justify-center gap-2 h-12 px-5 sm:px-6 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-xs sm:text-sm font-semibold hover:bg-white transition-all duration-200 active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <span>{totalSnackCount > 0 ? 'Continue to Payment' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
