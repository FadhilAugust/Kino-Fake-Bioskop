import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Tag,
} from 'lucide-react';
import { PromoDeal } from '../types';
import { resolvePromoImage } from '../data/promoAssets';
import { formatIdr } from '../utils/format';
import { formatPromoValidity, isPromoExpired } from '../utils/promos';

interface PartnerDealsSectionProps {
  promos: PromoDeal[];
  appliedPromoCode: string | null;
  onSelectPromo: (promo: PromoDeal) => void;
  onViewAll: () => void;
}

export function PartnerDealsSection({
  promos,
  appliedPromoCode,
  onSelectPromo,
  onViewAll,
}: PartnerDealsSectionProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visiblePromos = promos.filter(
    (p) => p.isActive && !isPromoExpired(p.validUntil)
  );

  const updateScrollButtons = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollButtons, { passive: true });
    window.addEventListener('resize', updateScrollButtons);
    return () => {
      el.removeEventListener('scroll', updateScrollButtons);
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [updateScrollButtons, visiblePromos.length]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(320, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const handleCopyCode = async (promo: PromoDeal) => {
    try {
      await navigator.clipboard.writeText(promo.code);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts; still show confirmation state
    }
    setCopiedId(promo.id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === promo.id ? null : current));
    }, 1800);
  };

  if (visiblePromos.length === 0) {
    return null;
  }

  return (
    <section
      id="partner-deals"
      aria-label="Partner Deals"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 scroll-mt-24"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F7]">
            Partner Deals
          </h2>
          <p className="mt-1.5 text-sm text-[#9CA3AF]">
            Exclusive bank, e-wallet, and seasonal discounts
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-end">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollCarousel('left')}
              disabled={!canScrollLeft}
              aria-label="Scroll partner deals left"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/[0.04] backdrop-blur-xl border border-white/10 text-[#F5F5F7] hover:bg-white/[0.1] hover:border-white/20 disabled:opacity-30 disabled:pointer-events-none transition-all duration-200 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel('right')}
              disabled={!canScrollRight}
              aria-label="Scroll partner deals right"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/[0.04] backdrop-blur-xl border border-white/10 text-[#F5F5F7] hover:bg-white/[0.1] hover:border-white/20 disabled:opacity-30 disabled:pointer-events-none transition-all duration-200 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#D1D5DB] hover:text-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Horizontal Editorial Carousel */}
      <div className="relative group/carousel">
        <div
          ref={scrollRef}
          className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-smooth pb-1"
        >
          {visiblePromos.map((promo) => {
            const imgSrc = resolvePromoImage(promo.imageKey, promo.customImageUrl);
            const imgFailed = Boolean(failedImages[promo.id]);
            const isCopied = copiedId === promo.id;
            const isApplied =
              appliedPromoCode?.toUpperCase() === promo.code.toUpperCase();

            return (
              <article
                key={promo.id}
                className="relative w-[86vw] sm:w-[460px] lg:w-[540px] shrink-0 snap-start aspect-[16/7] sm:aspect-[21/9] rounded-2xl overflow-hidden bg-white/[0.04] backdrop-blur-xl border border-white/10 hover:border-white/22 transition-all duration-300 group"
              >
                {/* Background Editorial Image (CLS-safe inside aspect-* container) */}
                {!imgFailed ? (
                  <img
                    src={imgSrc}
                    alt={`${promo.partner} — ${promo.title}`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [promo.id]: true }))
                    }
                    className="absolute inset-0 h-full w-full object-cover object-right transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div
                    className="absolute inset-0 bg-gradient-to-br from-[#171B24] via-[#11141C] to-[#0B0D12]"
                    aria-hidden="true"
                  />
                )}

                {/* Crisp Obsidian Scrim for High-Contrast Typography */}
                <div
                  className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/95 via-[#0B0D12]/82 to-[#0B0D12]/25 pointer-events-none"
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/70 via-transparent to-[#0B0D12]/20 pointer-events-none"
                  aria-hidden="true"
                />

                {/* Full-Card Action Button (Opens Deal Detail Modal) */}
                <button
                  type="button"
                  onClick={() => onSelectPromo(promo)}
                  aria-label={`View deal details: ${promo.title}`}
                  className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] rounded-2xl"
                />

                {/* Editorial Card Content */}
                <div className="relative z-10 h-full p-5 sm:p-6 flex flex-col justify-between pointer-events-none">
                  <div className="max-w-[76%] sm:max-w-[70%]">
                    {/* Crisp Badge + Quiet Partner Label */}
                    <div className="flex items-center gap-2 text-[11px] text-[#9CA3AF]">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/[0.08] backdrop-blur-md border border-white/14 font-semibold tracking-wider text-[#F5F5F7]">
                        {promo.badge}
                      </span>
                      <span aria-hidden="true" className="text-white/25">
                        ·
                      </span>
                      <span className="truncate text-[#D1D5DB]">{promo.partner}</span>
                      {isApplied && (
                        <>
                          <span aria-hidden="true" className="text-white/25">
                            ·
                          </span>
                          <span className="text-[#E5A93C] font-medium whitespace-nowrap">
                            Applied
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-2.5 font-display text-lg sm:text-[21px] font-bold tracking-tight text-[#F5F5F7] leading-snug text-balance line-clamp-2">
                      {promo.title}
                    </h3>

                    <p className="mt-1 text-xs text-[#9CA3AF] tabular-nums line-clamp-1">
                      {formatPromoValidity(promo.validUntil)}
                      {promo.minSpendIdr > 0 ? ` · Min. ${formatIdr(promo.minSpendIdr)}` : ''}
                    </p>
                  </div>

                  {/* Minimalist Copy-to-Clipboard Code Pill */}
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleCopyCode(promo);
                      }}
                      aria-label={`Copy promo code ${promo.code}`}
                      className="pointer-events-auto relative z-20 inline-flex items-center gap-2 h-8 px-3 rounded-lg bg-[#0B0D12]/75 backdrop-blur-xl border border-white/15 hover:border-white/30 hover:bg-[#0B0D12]/90 text-xs font-mono font-medium tracking-wider text-[#F5F5F7] transition-colors cursor-pointer"
                    >
                      <Tag className="w-3 h-3 text-[#E5A93C] shrink-0" strokeWidth={1.8} />
                      <span>{promo.code}</span>
                      <span className="h-3 w-px bg-white/15" aria-hidden="true" />
                      {isCopied ? (
                        <span className="inline-flex items-center gap-1 font-sans text-[11px] font-medium text-emerald-300">
                          <Check className="w-3 h-3" strokeWidth={2.4} />
                          Copied
                        </span>
                      ) : (
                        <Copy className="w-3 h-3 text-[#9CA3AF]" strokeWidth={1.8} />
                      )}
                    </button>

                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#D1D5DB]/85 group-hover:text-[#F5F5F7] transition-colors">
                      <span>Details</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
