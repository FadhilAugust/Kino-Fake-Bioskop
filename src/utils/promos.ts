import { PaymentMethod, PromoDeal } from '../types';
import { formatIdr } from './format';

export interface PromoEvaluationResult {
  valid: boolean;
  discountIdr: number;
  reason?: string;
  promo?: PromoDeal;
}

export interface CheckoutPricingSummary {
  ticketsSubtotalIdr: number;
  concessionsSubtotalIdr: number;
  serviceFeeIdr: number;
  preDiscountTotalIdr: number;
  discountIdr: number;
  totalIdr: number;
  appliedPromo?: PromoDeal;
  promoError?: string;
}

export function normalizePromoCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, '');
}

export function isPromoExpired(validUntil: string, referenceDate?: Date): boolean {
  if (!validUntil || !/^\d{4}-\d{2}-\d{2}$/.test(validUntil)) {
    return false;
  }
  const ref = referenceDate ? new Date(referenceDate) : new Date();
  const yyyy = ref.getFullYear();
  const mm = String(ref.getMonth() + 1).padStart(2, '0');
  const dd = String(ref.getDate()).padStart(2, '0');
  const todayKey = `${yyyy}-${mm}-${dd}`;
  return validUntil < todayKey;
}

export function formatPromoValidity(validUntil: string): string {
  if (!validUntil) return 'Ongoing';
  const parsed = new Date(`${validUntil}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return validUntil;
  return `Valid until ${parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
}

export function formatPromoValueLabel(promo: Pick<PromoDeal, 'discountType' | 'discountValue' | 'maxDiscountIdr'>): string {
  if (promo.discountType === 'percent') {
    const cap = promo.maxDiscountIdr ? ` (max ${formatIdr(promo.maxDiscountIdr)})` : '';
    return `${promo.discountValue}% off${cap}`;
  }
  return `${formatIdr(promo.discountValue)} off`;
}

export function findPromoByCode(promos: PromoDeal[], rawCode: string): PromoDeal | undefined {
  const normalized = normalizePromoCode(rawCode);
  if (!normalized) return undefined;
  return promos.find((p) => normalizePromoCode(p.code) === normalized);
}

export function evaluatePromoDiscount(params: {
  promo: PromoDeal | undefined;
  subtotalIdr: number;
  payableTotalIdr: number;
  paymentMethod: PaymentMethod;
  referenceDate?: Date;
}): PromoEvaluationResult {
  const { promo, subtotalIdr, payableTotalIdr, paymentMethod, referenceDate } = params;

  if (!promo) {
    return {
      valid: false,
      discountIdr: 0,
      reason: 'Promo code not recognized.',
    };
  }

  if (!promo.isActive) {
    return {
      valid: false,
      discountIdr: 0,
      promo,
      reason: `${promo.code} is currently inactive.`,
    };
  }

  if (isPromoExpired(promo.validUntil, referenceDate)) {
    return {
      valid: false,
      discountIdr: 0,
      promo,
      reason: `${promo.code} expired on ${promo.validUntil}.`,
    };
  }

  if (promo.requiredPaymentMethod !== 'Any' && promo.requiredPaymentMethod !== paymentMethod) {
    return {
      valid: false,
      discountIdr: 0,
      promo,
      reason: `Switch payment method to ${promo.requiredPaymentMethod} to use ${promo.code}.`,
    };
  }

  if (subtotalIdr < promo.minSpendIdr) {
    return {
      valid: false,
      discountIdr: 0,
      promo,
      reason: `Minimum spend of ${formatIdr(promo.minSpendIdr)} required for ${promo.code}.`,
    };
  }

  let rawDiscount = 0;
  if (promo.discountType === 'fixed') {
    rawDiscount = Math.max(0, Math.round(promo.discountValue));
  } else {
    const pct = Math.max(0, Math.min(100, promo.discountValue));
    rawDiscount = Math.round((subtotalIdr * pct) / 100);
    if (promo.maxDiscountIdr && promo.maxDiscountIdr > 0) {
      rawDiscount = Math.min(rawDiscount, promo.maxDiscountIdr);
    }
  }

  const clampedDiscount = Math.min(Math.max(0, payableTotalIdr), rawDiscount);

  return {
    valid: true,
    discountIdr: clampedDiscount,
    promo,
  };
}

export function calculateCheckoutPricing(params: {
  ticketsSubtotalIdr: number;
  concessionsSubtotalIdr: number;
  serviceFeeIdr: number;
  paymentMethod: PaymentMethod;
  promos: PromoDeal[];
  promoCode?: string | null;
  referenceDate?: Date;
}): CheckoutPricingSummary {
  const {
    ticketsSubtotalIdr,
    concessionsSubtotalIdr,
    serviceFeeIdr,
    paymentMethod,
    promos,
    promoCode,
    referenceDate,
  } = params;

  const subtotalBeforeFees = ticketsSubtotalIdr + concessionsSubtotalIdr;
  const preDiscountTotalIdr = subtotalBeforeFees + serviceFeeIdr;
  const trimmedCode = promoCode ? normalizePromoCode(promoCode) : '';

  if (!trimmedCode) {
    return {
      ticketsSubtotalIdr,
      concessionsSubtotalIdr,
      serviceFeeIdr,
      preDiscountTotalIdr,
      discountIdr: 0,
      totalIdr: preDiscountTotalIdr,
    };
  }

  const matched = findPromoByCode(promos, trimmedCode);
  const evaluation = evaluatePromoDiscount({
    promo: matched,
    subtotalIdr: subtotalBeforeFees,
    payableTotalIdr: preDiscountTotalIdr,
    paymentMethod,
    referenceDate,
  });

  if (!evaluation.valid) {
    return {
      ticketsSubtotalIdr,
      concessionsSubtotalIdr,
      serviceFeeIdr,
      preDiscountTotalIdr,
      discountIdr: 0,
      totalIdr: preDiscountTotalIdr,
      promoError: evaluation.reason,
    };
  }

  return {
    ticketsSubtotalIdr,
    concessionsSubtotalIdr,
    serviceFeeIdr,
    preDiscountTotalIdr,
    discountIdr: evaluation.discountIdr,
    totalIdr: Math.max(0, preDiscountTotalIdr - evaluation.discountIdr),
    appliedPromo: evaluation.promo,
  };
}
