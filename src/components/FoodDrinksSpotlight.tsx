import { useMemo, useState } from 'react';
import { ArrowRight, Popcorn } from 'lucide-react';
import { ConcessionItem, ConcessionOrderItem } from '../types';
import { FOOD_DRINKS_SPOTLIGHT_IMAGE } from '../data/promoAssets';
import { formatIdr } from '../utils/format';

interface FoodDrinksSpotlightProps {
  concessions: ConcessionItem[];
  preselectedConcessions: ConcessionOrderItem[];
  onOpenMenu: () => void;
}

export function FoodDrinksSpotlight({
  concessions,
  preselectedConcessions,
  onOpenMenu,
}: FoodDrinksSpotlightProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const summary = useMemo(() => {
    const inStockItems = concessions.filter((item) => item.inStock && item.stock > 0);
    const minPrice =
      inStockItems.length > 0
        ? Math.min(...inStockItems.map((item) => item.priceIdr))
        : 20000;
    const preselectedCount = preselectedConcessions.reduce(
      (sum, entry) => sum + entry.quantity,
      0
    );
    return {
      availableCount: inStockItems.length,
      minPrice,
      preselectedCount,
    };
  }, [concessions, preselectedConcessions]);

  return (
    <section
      id="food-drinks"
      aria-label="Food and Drinks"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 scroll-mt-24"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F7]">
            Food &amp; Drinks
          </h2>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            Skip the queue — order snacks with your ticket
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#D1D5DB] hover:text-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 self-start sm:self-end cursor-pointer py-1"
        >
          <span>View Menu</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Editorial Full-Width Glass Spotlight Banner */}
      <div className="relative rounded-2xl overflow-hidden bg-[#12151C]/90 backdrop-blur-xl border border-white/10">
        {/* Desktop Full-Height Right Editorial Visual (zero vertical seam) */}
        <div className="relative aspect-[16/9] lg:aspect-auto lg:absolute lg:inset-y-0 lg:right-0 lg:w-[62%] overflow-hidden bg-[#0B0D12]">
          {!imgFailed ? (
            <img
              src={FOOD_DRINKS_SPOTLIGHT_IMAGE}
              alt="Curated cinema concessions including caramel popcorn, chilled iced tea, and warm cheese nachos"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-center lg:object-right"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#161922] via-[#10131A] to-[#0B0D12] p-8 text-center">
              <Popcorn className="w-9 h-9 text-[#E5A93C]/50 mb-3" strokeWidth={1.5} />
              <p className="font-display text-sm font-medium text-[#D1D5DB]">
                Curated Cinema Bar
              </p>
            </div>
          )}

          {/* Smooth Multi-Stop Obsidian Edge Blending */}
          <div
            className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#12151C] via-[#12151C]/60 via-32% to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="lg:hidden absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#12151C] via-[#12151C]/55 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/40 via-transparent to-[#0B0D12]/20 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        {/* Left Editorial Typography */}
        <div className="relative z-10 p-6 sm:p-8 lg:p-11 lg:w-[54%] lg:min-h-[340px] flex flex-col justify-center">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#E5A93C]">
            ORDER AHEAD
          </p>

          <h3 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F7] leading-[1.08] text-balance">
            Skip the Queue
          </h3>

          <p className="mt-3.5 text-sm sm:text-[15px] text-[#9CA3AF] leading-relaxed max-w-[44ch]">
            Pre-order glazed caramel popcorn, chilled lychee tea, and warm nachos directly with your seats for express pickup at the theater bar.
          </p>

          {/* Unboxed Live Inventory Metadata */}
          <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#D1D5DB] tabular-nums">
            <span>{summary.availableCount} items ready</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span>From {formatIdr(summary.minPrice)}</span>
            {summary.preselectedCount > 0 && (
              <>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span className="text-[#E5A93C] font-medium">
                  {summary.preselectedCount} queued for next booking
                </span>
              </>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenMenu}
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-sm font-semibold hover:bg-white transition-all duration-200 active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <span>Explore Menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
