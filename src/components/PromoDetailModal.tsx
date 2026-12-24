import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  CreditCard,
  Tag,
  X,
} from 'lucide-react';
import { PromoDeal } from '../types';
import { resolvePromoImage } from '../data/promoAssets';
import { formatIdr } from '../utils/format';
import {
  formatPromoValidity,
  formatPromoValueLabel,
  isPromoExpired,
} from '../utils/promos';

interface PromoDetailModalProps {
  mode: 'detail' | 'all';
  promo: PromoDeal | null;
  promos: PromoDeal[];
  appliedPromoCode: string | null;
  onSelectPromo: (promo: PromoDeal) => void;
  onUsePromo: (promo: PromoDeal) => void;
  onClose: () => void;
}

export function PromoDetailModal({
  mode,
  promo,
  promos,
  appliedPromoCode,
  onSelectPromo,
  onUsePromo,
  onClose,
}: PromoDetailModalProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Ignore clipboard permission errors gracefully
    }
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((current) => (current === code ? null : current));
    }, 1800);
  };

  if (mode === 'all') {
    const activePromos = promos.filter(
      (p) => p.isActive && !isPromoExpired(p.validUntil)
    );

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0D12]/85 backdrop-blur-md animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-label="All partner deals"
        onClick={onClose}
      >
        <div
          className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-[#11141B]/95 backdrop-blur-2xl border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.75)] animate-scale-in overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#F5F5F7]">
                All Partner Deals
              </h2>
              <p className="text-xs text-[#9CA3AF] mt-0.5 tabular-nums">
                {activePromos.length} active promotion{activePromos.length === 1 ? '' : 's'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close partner deals"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto kino-scroll p-5 sm:p-6 space-y-3.5">
            {activePromos.length === 0 ? (
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 py-14 text-center">
                <Tag className="w-7 h-7 text-white/25 mx-auto mb-2.5" strokeWidth={1.5} />
                <p className="text-sm text-[#D1D5DB]">No active partner promotions right now.</p>
              </div>
            ) : (
              activePromos.map((item) => {
                const isApplied =
                  appliedPromoCode?.toUpperCase() === item.code.toUpperCase();
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white/[0.04] border border-white/10 hover:border-white/20 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                        <span className="px-2 py-0.5 rounded-md bg-white/[0.08] border border-white/12 text-[11px] font-semibold text-[#F5F5F7]">
                          {item.badge}
                        </span>
                        <span>{item.partner}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#E5A93C] font-medium">
                          {formatPromoValueLabel(item)}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#9CA3AF] leading-relaxed">
                        {item.subtitle} · {formatPromoValidity(item.validUntil)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectPromo(item)}
                        className="h-9 px-3.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-white/[0.12] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Terms
                      </button>
                      <button
                        type="button"
                        onClick={() => onUsePromo(item)}
                        className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isApplied
                            ? 'bg-[#E5A93C]/20 border border-[#E5A93C]/40 text-[#E5A93C]'
                            : 'bg-[#F5F5F7] text-[#0B0D12] hover:bg-white'
                        }`}
                      >
                        {isApplied ? 'Applied' : 'Use Promo'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!promo) return null;

  const isApplied =
    appliedPromoCode?.toUpperCase() === promo.code.toUpperCase();
  const isCopied = copiedCode === promo.code;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0D12]/85 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={promo.title}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-[#11141B]/95 backdrop-blur-2xl border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.75)] animate-scale-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Editorial Hero Banner */}
        <div className="relative aspect-[21/9] w-full overflow-hidden bg-[#0B0D12] shrink-0">
          <img
            src={resolvePromoImage(promo.imageKey, promo.customImageUrl)}
            alt={promo.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-right"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#11141B] via-[#11141B]/65 to-[#0B0D12]/25"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#11141B]/90 via-[#11141B]/45 to-transparent"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close deal details"
            className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#0B0D12]/70 backdrop-blur-md border border-white/15 text-[#F5F5F7] hover:bg-[#0B0D12]/90 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-5 right-5">
            <div className="flex items-center gap-2 text-xs text-[#D1D5DB]">
              <span className="px-2 py-0.5 rounded-md bg-white/[0.1] backdrop-blur-md border border-white/15 text-[11px] font-semibold text-[#F5F5F7]">
                {promo.badge}
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span>{promo.partner}</span>
            </div>
            <h2 className="mt-2 font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F5F5F7] leading-snug text-balance">
              {promo.title}
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto kino-scroll p-5 sm:p-6 space-y-5">
          <p className="text-sm text-[#D1D5DB] leading-relaxed">
            {promo.subtitle}
          </p>

          {/* Key Offer Details (Clean Hairline Grid) */}
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-white/[0.03] border border-white/10 p-4 text-xs">
            <div>
              <p className="text-[#9CA3AF]">Benefit</p>
              <p className="mt-1 font-display font-semibold text-[#E5A93C] tabular-nums">
                {formatPromoValueLabel(promo)}
              </p>
            </div>
            <div>
              <p className="text-[#9CA3AF]">Min. Transaction</p>
              <p className="mt-1 font-medium text-[#F5F5F7] tabular-nums">
                {promo.minSpendIdr > 0 ? formatIdr(promo.minSpendIdr) : 'No minimum'}
              </p>
            </div>
            <div>
              <p className="text-[#9CA3AF]">Payment Method</p>
              <p className="mt-1 font-medium text-[#F5F5F7] inline-flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#9CA3AF]" />
                {promo.requiredPaymentMethod === 'Any'
                  ? 'All methods'
                  : promo.requiredPaymentMethod}
              </p>
            </div>
            <div>
              <p className="text-[#9CA3AF]">Validity</p>
              <p className="mt-1 font-medium text-[#F5F5F7] tabular-nums">
                {formatPromoValidity(promo.validUntil).replace(/^Valid until /, '')}
              </p>
            </div>
          </div>

          {/* Promo Code Copy Box */}
          <div className="rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-[#9CA3AF]">Promo Code</p>
              <p className="mt-0.5 font-mono text-base font-semibold tracking-wider text-[#F5F5F7]">
                {promo.code}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(promo.code)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white/[0.06] border border-white/12 text-xs font-medium text-[#F5F5F7] hover:bg-white/[0.12] transition-colors cursor-pointer"
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#9CA3AF]" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          {/* Terms & Conditions */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#F5F5F7]">
              Terms & Conditions
            </h3>
            <ul className="space-y-2 text-xs text-[#9CA3AF] leading-relaxed">
              {promo.terms.map((term, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="text-[#E5A93C] tabular-nums font-medium shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{term}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Sticky Footer Action */}
        <div className="px-5 sm:px-6 py-4 border-t border-white/10 bg-[#0E1117]/90 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-xl bg-white/[0.05] border border-white/10 text-xs sm:text-sm font-medium text-[#D1D5DB] hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => onUsePromo(promo)}
            className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-xs sm:text-sm font-semibold hover:bg-white transition-all duration-200 active:scale-[0.98] cursor-pointer"
          >
            {isApplied ? (
              <>
                <Check className="w-4 h-4" strokeWidth={2.4} />
                <span>Applied for Checkout</span>
              </>
            ) : (
              <>
                <span>Use Promo</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
