import test from 'node:test';
import assert from 'node:assert/strict';
import { PromoDeal } from '../types';
import {
  calculateCheckoutPricing,
  evaluatePromoDiscount,
  findPromoByCode,
  isPromoExpired,
  normalizePromoCode,
} from './promos';

const SAMPLE_PROMOS: PromoDeal[] = [
  {
    id: 'promo-qris-12',
    badge: 'QRIS',
    partner: 'QRIS Instant Pay',
    title: 'Save Rp 12.000 via QRIS',
    subtitle: 'Instant potongan on any screening.',
    code: 'KINOQRIS12',
    discountType: 'fixed',
    discountValue: 12000,
    minSpendIdr: 50000,
    requiredPaymentMethod: 'QRIS',
    validUntil: '2027-01-31',
    terms: ['Valid for QRIS transactions.'],
    imageKey: 'qris',
    isActive: true,
  },
  {
    id: 'promo-bca-weekend',
    badge: 'VISA',
    partner: 'BCA Visa',
    title: 'Weekend 20% Off Premiere',
    subtitle: 'Up to Rp 25.000 off.',
    code: 'KINOWEEKEND20',
    discountType: 'percent',
    discountValue: 20,
    maxDiscountIdr: 25000,
    minSpendIdr: 80000,
    requiredPaymentMethod: 'Card',
    validUntil: '2027-02-28',
    terms: ['Valid for Card payments.'],
    imageKey: 'weekend',
    isActive: true,
  },
  {
    id: 'promo-paused',
    badge: 'Limited',
    partner: 'Paused Partner',
    title: 'Paused Deal',
    subtitle: 'Inactive.',
    code: 'PAUSED50',
    discountType: 'fixed',
    discountValue: 50000,
    minSpendIdr: 0,
    requiredPaymentMethod: 'Any',
    validUntil: '2027-06-01',
    terms: [],
    imageKey: 'student',
    isActive: false,
  },
];

test('normalizePromoCode trims, uppercases, and strips inner spaces', () => {
  assert.equal(normalizePromoCode('  kino qris 12 '), 'KINOQRIS12');
});

test('findPromoByCode matches case-insensitively', () => {
  const found = findPromoByCode(SAMPLE_PROMOS, 'kinoqris12');
  assert.equal(found?.id, 'promo-qris-12');
  assert.equal(findPromoByCode(SAMPLE_PROMOS, 'DOESNOTEXIST'), undefined);
});

test('isPromoExpired checks YYYY-MM-DD boundary against reference date', () => {
  const ref = new Date('2026-12-23T10:00:00Z');
  assert.equal(isPromoExpired('2026-12-23', ref), false);
  assert.equal(isPromoExpired('2027-01-01', ref), false);
  assert.equal(isPromoExpired('2026-12-22', ref), true);
});

test('evaluatePromoDiscount applies fixed QRIS discount when eligible', () => {
  const result = evaluatePromoDiscount({
    promo: SAMPLE_PROMOS[0],
    subtotalIdr: 90000,
    payableTotalIdr: 96000,
    paymentMethod: 'QRIS',
    referenceDate: new Date('2026-12-23T10:00:00Z'),
  });
  assert.equal(result.valid, true);
  assert.equal(result.discountIdr, 12000);
});

test('evaluatePromoDiscount rejects mismatched payment method and below minimum spend', () => {
  const wrongMethod = evaluatePromoDiscount({
    promo: SAMPLE_PROMOS[0],
    subtotalIdr: 90000,
    payableTotalIdr: 96000,
    paymentMethod: 'GoPay',
    referenceDate: new Date('2026-12-23T10:00:00Z'),
  });
  assert.equal(wrongMethod.valid, false);
  assert.match(wrongMethod.reason || '', /QRIS/);

  const lowSpend = evaluatePromoDiscount({
    promo: SAMPLE_PROMOS[0],
    subtotalIdr: 45000,
    payableTotalIdr: 48000,
    paymentMethod: 'QRIS',
    referenceDate: new Date('2026-12-23T10:00:00Z'),
  });
  assert.equal(lowSpend.valid, false);
  assert.match(lowSpend.reason || '', /Minimum spend/);
});

test('evaluatePromoDiscount caps percentage discount at maxDiscountIdr', () => {
  const capped = evaluatePromoDiscount({
    promo: SAMPLE_PROMOS[1],
    subtotalIdr: 200000,
    payableTotalIdr: 206000,
    paymentMethod: 'Card',
    referenceDate: new Date('2026-12-23T10:00:00Z'),
  });
  assert.equal(capped.valid, true);
  assert.equal(capped.discountIdr, 25000);

  const uncapped = evaluatePromoDiscount({
    promo: SAMPLE_PROMOS[1],
    subtotalIdr: 100000,
    payableTotalIdr: 106000,
    paymentMethod: 'Card',
    referenceDate: new Date('2026-12-23T10:00:00Z'),
  });
  assert.equal(uncapped.valid, true);
  assert.equal(uncapped.discountIdr, 20000);
});

test('evaluatePromoDiscount blocks inactive promos', () => {
  const inactive = evaluatePromoDiscount({
    promo: SAMPLE_PROMOS[2],
    subtotalIdr: 100000,
    payableTotalIdr: 106000,
    paymentMethod: 'QRIS',
    referenceDate: new Date('2026-12-23T10:00:00Z'),
  });
  assert.equal(inactive.valid, false);
  assert.match(inactive.reason || '', /inactive/i);
});

test('calculateCheckoutPricing combines tickets, concessions, fees, and promo discount', () => {
  const summary = calculateCheckoutPricing({
    ticketsSubtotalIdr: 100000,
    concessionsSubtotalIdr: 48000,
    serviceFeeIdr: 6000,
    paymentMethod: 'QRIS',
    promos: SAMPLE_PROMOS,
    promoCode: 'KINOQRIS12',
    referenceDate: new Date('2026-12-23T10:00:00Z'),
  });
  assert.equal(summary.preDiscountTotalIdr, 154000);
  assert.equal(summary.discountIdr, 12000);
  assert.equal(summary.totalIdr, 142000);
  assert.equal(summary.appliedPromo?.code, 'KINOQRIS12');
  assert.equal(summary.promoError, undefined);
});
