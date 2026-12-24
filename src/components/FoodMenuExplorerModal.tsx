import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Minus, Plus, Popcorn, X } from 'lucide-react';
import {
  ConcessionCategory,
  ConcessionItem,
  ConcessionOrderItem,
} from '../types';
import { formatIdr } from '../utils/format';

interface FoodMenuExplorerModalProps {
  concessionItems: ConcessionItem[];
  initialOrder: ConcessionOrderItem[];
  onSavePreorder: (items: ConcessionOrderItem[], scrollToMovies: boolean) => void;
  onClose: () => void;
}

const CATEGORIES: Array<'All' | ConcessionCategory> = [
  'All',
  'Combos',
  'Popcorn',
  'Snacks',
  'Drinks',
];

export function FoodMenuExplorerModal({
  concessionItems,
  initialOrder,
  onSavePreorder,
  onClose,
}: FoodMenuExplorerModalProps) {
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const filteredItems = useMemo(() => {
    if (category === 'All') return concessionItems;
    return concessionItems.filter((item) => item.category === category);
  }, [concessionItems, category]);

  const selectedItems = useMemo<ConcessionOrderItem[]>(() => {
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

  const totalCount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const subtotalIdr = useMemo(
    () =>
      selectedItems.reduce(
        (sum, item) => sum + item.unitPriceIdr * item.quantity,
        0
      ),
    [selectedItems]
  );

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0D12]/85 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Food and Drinks Menu"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#11141B]/95 backdrop-blur-2xl border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.75)] animate-scale-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#F5F5F7]">
              Food &amp; Drinks Menu
            </h2>
            <p className="text-xs text-[#9CA3AF] mt-0.5">
              Synced live with theater bar inventory — pre-select items for your next booking.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close food and drinks menu"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-5 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-4">
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="Food and drink categories"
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

          <span className="hidden sm:inline text-xs text-[#9CA3AF] tabular-nums shrink-0">
            {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Menu Grid */}
        <div className="flex-1 overflow-y-auto kino-scroll px-5 sm:px-6 py-4">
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
                          <span className="tabular-nums">{item.stock} in stock</span>
                        ) : (
                          <span className="text-red-300 font-medium">Sold Out</span>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-sm sm:text-[15px] font-semibold text-[#F5F5F7] leading-snug truncate">
                        {item.name}
                      </h3>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-[#9CA3AF] line-clamp-1">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-2 font-display text-sm font-semibold text-[#E5A93C] tabular-nums">
                        {formatIdr(item.priceIdr)}
                      </p>
                    </div>

                    <div className="shrink-0">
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
                            aria-label={`Add ${item.name} to pre-order`}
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

        {/* Bottom Dock */}
        <div className="px-5 sm:px-6 py-4 border-t border-white/10 bg-[#0E1117]/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm">
            {totalCount > 0 ? (
              <div className="flex items-center gap-2.5">
                <span className="text-[#9CA3AF] tabular-nums">
                  {totalCount} item{totalCount === 1 ? '' : 's'} selected
                </span>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span className="font-display font-semibold text-[#F5F5F7] tabular-nums">
                  {formatIdr(subtotalIdr)}
                </span>
              </div>
            ) : (
              <p className="text-xs text-[#9CA3AF]">
                Add snacks now to pre-fill your next movie booking.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onSavePreorder(selectedItems, false)}
              className="h-10 px-4 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
            >
              {totalCount > 0 ? 'Save Selection' : 'Close'}
            </button>
            <button
              type="button"
              onClick={() => onSavePreorder(selectedItems, true)}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-xs sm:text-sm font-semibold hover:bg-white transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <span>{totalCount > 0 ? 'Pick a Film to Checkout' : 'Browse Now Showing'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
