import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CreditCard,
  Loader2,
  QrCode,
  Smartphone,
  Tag,
  X,
} from 'lucide-react';
import {
  BookedTicket,
  ConcessionOrderItem,
  DateOption,
  Movie,
  PaymentMethod,
  PromoDeal,
  Seat,
  Showtime,
  Theater,
} from '../types';
import { formatIdr, formatRuntime, generateBookingCode } from '../utils/format';
import {
  calculateCheckoutPricing,
  findPromoByCode,
  isPromoExpired,
  normalizePromoCode,
} from '../utils/promos';
import { PosterImage } from './PosterImage';

interface CheckoutModalProps {
  movie: Movie;
  date: DateOption;
  theater: Theater;
  showtime: Showtime;
  seats: Seat[];
  concessions?: ConcessionOrderItem[];
  promos?: PromoDeal[];
  initialPromoCode?: string | null;
  onPromoCodeChange?: (code: string | null) => void;
  onBack: () => void;
  onClose: () => void;
  onConfirm: (ticket: BookedTicket) => Promise<void> | void;
}

const SERVICE_FEE_PER_SEAT = 3000;

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  caption: string;
  icon: typeof QrCode;
}> = [
  { id: 'QRIS', label: 'QRIS', caption: 'Instant scan', icon: QrCode },
  { id: 'GoPay', label: 'GoPay', caption: 'E-wallet', icon: Smartphone },
  { id: 'Card', label: 'Card', caption: 'Visa / Mastercard', icon: CreditCard },
];

export function CheckoutModal({
  movie,
  date,
  theater,
  showtime,
  seats,
  concessions = [],
  promos = [],
  initialPromoCode = null,
  onPromoCodeChange,
  onBack,
  onClose,
  onConfirm,
}: CheckoutModalProps) {
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(
    () => (initialPromoCode ? normalizePromoCode(initialPromoCode) : null)
  );
  const [promoInput, setPromoInput] = useState<string>(
    () => (initialPromoCode ? normalizePromoCode(initialPromoCode) : '')
  );

  // Default payment method to match auto-applied promo if it requires a specific method
  const [method, setMethod] = useState<PaymentMethod>(() => {
    if (initialPromoCode) {
      const matched = findPromoByCode(promos, initialPromoCode);
      if (matched && matched.requiredPaymentMethod !== 'Any') {
        return matched.requiredPaymentMethod;
      }
    }
    return 'QRIS';
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isProcessing]);

  const subtotalIdr = seats.reduce(
    (sum, s) => sum + showtime.priceIdr + s.priceSurcharge,
    0
  );
  const concessionsSubtotalIdr = concessions.reduce(
    (sum, item) => sum + item.unitPriceIdr * item.quantity,
    0
  );
  const serviceFeeIdr = seats.length * SERVICE_FEE_PER_SEAT;

  const pricing = useMemo(
    () =>
      calculateCheckoutPricing({
        ticketsSubtotalIdr: subtotalIdr,
        concessionsSubtotalIdr,
        serviceFeeIdr,
        paymentMethod: method,
        promos,
        promoCode: appliedPromoCode,
      }),
    [
      subtotalIdr,
      concessionsSubtotalIdr,
      serviceFeeIdr,
      method,
      promos,
      appliedPromoCode,
    ]
  );

  const activePromos = useMemo(
    () => promos.filter((p) => p.isActive && !isPromoExpired(p.validUntil)),
    [promos]
  );

  const hasVip = seats.some((s) => s.isVip);

  const handleApplyPromoCode = (raw: string) => {
    const normalized = normalizePromoCode(raw);
    if (!normalized) {
      setAppliedPromoCode(null);
      onPromoCodeChange?.(null);
      return;
    }
    const matched = findPromoByCode(promos, normalized);
    if (matched && matched.requiredPaymentMethod !== 'Any') {
      setMethod(matched.requiredPaymentMethod);
    }
    setPromoInput(normalized);
    setAppliedPromoCode(normalized);
    onPromoCodeChange?.(normalized);
  };

  const handleClearPromo = () => {
    setPromoInput('');
    setAppliedPromoCode(null);
    onPromoCodeChange?.(null);
  };

  const handlePay = async () => {
    if (isProcessing) return;
    setSubmitError(null);
    setIsProcessing(true);

    try {
      const code = generateBookingCode();
      const ticket: BookedTicket = {
        id: `${Date.now()}-${code}`,
        bookingCode: code,
        bookedAt: new Date().toISOString(),
        movieId: movie.id,
        movieTitle: movie.title,
        posterUrl: movie.posterUrl,
        backdropUrl: movie.backdropUrl,
        ageRating: movie.ageRating,
        runtimeMinutes: movie.runtimeMinutes,
        theaterId: theater.id,
        theaterName: theater.name,
        theaterArea: theater.area,
        studio: showtime.studio,
        format: showtime.format,
        dateLabel: date.label,
        dateKey: date.key,
        time: showtime.time,
        seats: seats.map((s) => s.id),
        hasVipSeat: hasVip,
        concessions,
        paymentMethod: method,
        subtotalIdr,
        concessionsSubtotalIdr,
        serviceFeeIdr,
        promoCode: pricing.appliedPromo?.code,
        discountIdr: pricing.discountIdr > 0 ? pricing.discountIdr : undefined,
        totalIdr: pricing.totalIdr,
        status: 'Paid',
      };
      await onConfirm(ticket);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Gagal menyelesaikan pembayaran. Silakan coba lagi.'
      );
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0D12]/85 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
      onClick={() => !isProcessing && onClose()}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto kino-scroll rounded-2xl bg-[#11141B]/95 backdrop-blur-2xl border border-white/12 shadow-[0_32px_90px_rgba(0,0,0,0.75)] animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm text-[#D1D5DB] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Snacks</span>
          </button>

          <h2 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7]">
            Confirm Booking
          </h2>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            aria-label="Close checkout"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Movie & Screening Summary */}
          <div className="flex gap-4 items-start">
            <div className="w-20 shrink-0 rounded-xl overflow-hidden border border-white/10 aspect-[2/3]">
              <PosterImage
                src={movie.posterUrl}
                alt={`${movie.title} poster`}
                title={movie.title}
                slot="thumb"
                loading="eager"
                decoding="async"
                className="h-full w-full"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <h3 className="font-display text-lg font-semibold text-[#F5F5F7] leading-snug">
                {movie.title}
              </h3>
              <p className="text-xs text-[#9CA3AF]">
                {showtime.format} · {movie.ageRating} · {formatRuntime(movie.runtimeMinutes)}
              </p>
              <div className="pt-1 text-xs sm:text-sm text-[#D1D5DB] space-y-0.5">
                <p>
                  {theater.name} — Studio {showtime.studio}
                </p>
                <p className="text-[#9CA3AF] tabular-nums">
                  {date.label} · {showtime.time} WIB
                </p>
                <p className="text-[#F5F5F7] font-medium tabular-nums pt-0.5">
                  Seats: {seats.map((s) => s.id).join(', ')}
                  {hasVip ? ' (Sweetbox VIP)' : ''}
                </p>
              </div>
            </div>
          </div>

          <div className="h-px bg-white/10" />

          {/* Promo Code Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="checkout-promo-input"
                className="text-xs font-medium text-[#9CA3AF]"
              >
                Partner Promo Code
              </label>
              {pricing.appliedPromo && (
                <button
                  type="button"
                  onClick={handleClearPromo}
                  className="text-[11px] text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Tag
                  className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.8}
                />
                <input
                  id="checkout-promo-input"
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyPromoCode(promoInput);
                    }
                  }}
                  placeholder="Enter promo code (e.g. KINOQRIS12)"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs sm:text-sm font-mono uppercase text-[#F5F5F7] placeholder:font-sans placeholder:normal-case placeholder:text-[#9CA3AF]/60 focus:border-white/25 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => handleApplyPromoCode(promoInput)}
                className="h-10 px-4 rounded-xl bg-white/[0.08] border border-white/12 text-xs font-semibold text-[#F5F5F7] hover:bg-white/[0.15] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply
              </button>
            </div>

            {pricing.appliedPromo && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                  <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
                  <span>
                    {pricing.appliedPromo.code} applied · {pricing.appliedPromo.title}
                  </span>
                </span>
                <span className="font-semibold text-emerald-200 tabular-nums shrink-0">
                  -{formatIdr(pricing.discountIdr)}
                </span>
              </div>
            )}

            {pricing.promoError && appliedPromoCode && (
              <p className="text-xs text-[#E5A93C] leading-relaxed">
                {pricing.promoError}
              </p>
            )}

            {!pricing.appliedPromo && activePromos.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                {activePromos.slice(0, 3).map((deal) => (
                  <button
                    key={deal.id}
                    type="button"
                    onClick={() => handleApplyPromoCode(deal.code)}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-white/[0.04] border border-white/10 hover:bg-white/[0.09] hover:border-white/20 text-[11px] font-mono text-[#D1D5DB] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{deal.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="h-px bg-white/10" />

          {/* Price Breakdown */}
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-[#D1D5DB]">
              <span className="tabular-nums">
                Tickets ({seats.length}×)
              </span>
              <span className="tabular-nums">{formatIdr(subtotalIdr)}</span>
            </div>
            {concessions.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {concessions.map((item) => (
                  <div
                    key={item.itemId}
                    className="flex items-center justify-between text-xs text-[#9CA3AF]"
                  >
                    <span className="truncate pr-3">
                      {item.quantity}× {item.name}
                    </span>
                    <span className="tabular-nums shrink-0">
                      {formatIdr(item.unitPriceIdr * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between text-[#9CA3AF]">
              <span>Booking fee</span>
              <span className="tabular-nums">{formatIdr(serviceFeeIdr)}</span>
            </div>
            {pricing.discountIdr > 0 && pricing.appliedPromo && (
              <div className="flex items-center justify-between text-[#E5A93C]">
                <span className="truncate pr-3">
                  Promo ({pricing.appliedPromo.code})
                </span>
                <span className="tabular-nums font-medium shrink-0">
                  -{formatIdr(pricing.discountIdr)}
                </span>
              </div>
            )}
            <div className="h-px bg-white/10 my-1" />
            <div className="flex items-center justify-between text-[#F5F5F7] font-display font-semibold text-base">
              <span>Total</span>
              <span className="tabular-nums">{formatIdr(pricing.totalIdr)}</span>
            </div>
          </div>

          <div className="h-px bg-white/10" />

          {/* Payment Methods */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#9CA3AF]">Payment Method</p>
            <div className="grid grid-cols-3 gap-2.5">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMethod(opt.id)}
                    className={`relative flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all duration-200 cursor-pointer ${
                      active
                        ? 'bg-[#F5F5F7] border-[#F5F5F7] text-[#0B0D12]'
                        : 'bg-white/[0.04] border-white/10 text-[#F5F5F7] hover:bg-white/[0.08] hover:border-white/20'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between">
                      <Icon className="w-4 h-4" strokeWidth={1.8} />
                      {active && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                    </div>
                    <div>
                      <p className="font-display text-xs sm:text-sm font-semibold leading-tight">
                        {opt.label}
                      </p>
                      <p
                        className={`text-[10px] mt-0.5 leading-tight ${
                          active ? 'text-[#0B0D12]/70' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {opt.caption}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
              {method === 'QRIS'
                ? 'Demo checkout: no real charge is made. Your digital pass is issued immediately.'
                : method === 'GoPay'
                  ? 'Demo checkout: simulates an instant GoPay wallet confirmation and issues your pass.'
                  : 'Demo checkout: simulates card authorization without collecting card details.'}
            </p>
          </div>

          {submitError && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-3 flex items-start gap-2.5 text-xs text-red-200 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-300 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={isProcessing}
            onClick={handlePay}
            className="w-full h-12 rounded-xl bg-[#F5F5F7] text-[#0B0D12] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-white transition-all duration-200 active:scale-[0.98] disabled:opacity-70 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Issuing ticket...</span>
              </>
            ) : (
              <span>Confirm Payment · {formatIdr(pricing.totalIdr)}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
