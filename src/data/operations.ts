import { ConcessionItem, OperationsState, PromoDeal } from '../types';

export const OPERATIONS_STORAGE_KEY = 'kino_operations_state';
export const TICKETS_STORAGE_KEY = 'kino_booked_tickets';

export const DEFAULT_CONCESSIONS: ConcessionItem[] = [
  {
    id: 'con-caramel-popcorn',
    name: 'Caramel Popcorn (Large)',
    category: 'Popcorn',
    priceIdr: 48000,
    stock: 42,
    inStock: true,
    description: 'Freshly glazed warm amber caramel kernels',
  },
  {
    id: 'con-salted-popcorn',
    name: 'Salted Butter Popcorn (Large)',
    category: 'Popcorn',
    priceIdr: 42000,
    stock: 56,
    inStock: true,
    description: 'Classic theater butter with sea salt',
  },
  {
    id: 'con-combo-duo',
    name: 'Combo Duo',
    category: 'Combos',
    priceIdr: 95000,
    stock: 28,
    inStock: true,
    description: '1 Large Popcorn (mixed) + 2 Regular Drinks',
  },
  {
    id: 'con-combo-solo',
    name: 'Combo Solo',
    category: 'Combos',
    priceIdr: 62000,
    stock: 34,
    inStock: true,
    description: '1 Medium Popcorn + 1 Regular Drink',
  },
  {
    id: 'con-nachos',
    name: 'Warm Cheese Nachos',
    category: 'Snacks',
    priceIdr: 45000,
    stock: 19,
    inStock: true,
    description: 'Crispy corn chips with cheddar & jalapeño dip',
  },
  {
    id: 'con-iced-tea',
    name: 'Lychee Iced Tea',
    category: 'Drinks',
    priceIdr: 28000,
    stock: 60,
    inStock: true,
    description: 'Chilled jasmine tea infused with lychee',
  },
  {
    id: 'con-lemon-tea',
    name: 'Iced Lemon Tea',
    category: 'Drinks',
    priceIdr: 25000,
    stock: 54,
    inStock: true,
    description: 'Freshly brewed black tea over ice',
  },
  {
    id: 'con-mineral-water',
    name: 'Sparkling Mineral Water',
    category: 'Drinks',
    priceIdr: 20000,
    stock: 72,
    inStock: true,
    description: 'Chilled 500ml bottle',
  },
];

export const DEFAULT_PROMOS: PromoDeal[] = [
  {
    id: 'promo-qris-12',
    badge: 'QRIS',
    partner: 'QRIS Instant Pay',
    title: 'Save Rp 12.000 via QRIS',
    subtitle: 'Instant checkout discount on any 2D, Dolby, or IMAX screening.',
    code: 'KINOQRIS12',
    discountType: 'fixed',
    discountValue: 12000,
    minSpendIdr: 50000,
    requiredPaymentMethod: 'QRIS',
    validUntil: '2027-01-31',
    terms: [
      'Valid for all QRIS payments across every KINO partner cinema in Indonesia.',
      'Minimum combined ticket & F&B subtotal of Rp 50.000 per booking.',
      'Auto-applies instantly at Checkout when QRIS is selected.',
      'Quota resets daily at 00:00 WIB and cannot be combined with other promo codes.',
    ],
    imageKey: 'qris',
    isActive: true,
  },
  {
    id: 'promo-bca-weekend',
    badge: 'VISA',
    partner: 'BCA Visa & Mastercard',
    title: 'Weekend 20% Off Premiere',
    subtitle: 'Up to Rp 25.000 off weekend seats & concessions with Card.',
    code: 'KINOWEEKEND20',
    discountType: 'percent',
    discountValue: 20,
    maxDiscountIdr: 25000,
    minSpendIdr: 80000,
    requiredPaymentMethod: 'Card',
    validUntil: '2027-02-28',
    terms: [
      'Applicable to Visa and Mastercard debit or credit card checkout.',
      '20% discount capped at Rp 25.000 with a minimum spend of Rp 80.000.',
      'Valid for Premiere, IMAX, Dolby Atmos, and Regular 2D studios.',
      'One redemption per cardholder per day while campaign quota lasts.',
    ],
    imageKey: 'weekend',
    isActive: true,
  },
  {
    id: 'promo-student-tuesday',
    badge: 'Limited',
    partner: 'Student Tuesday',
    title: 'Student Tuesday Rp 15.000 Off',
    subtitle: 'Flat campus savings for students on tickets & popcorn combos.',
    code: 'KINOSTUDENT15',
    discountType: 'fixed',
    discountValue: 15000,
    minSpendIdr: 40000,
    requiredPaymentMethod: 'Any',
    validUntil: '2027-03-31',
    terms: [
      'Valid for all payment methods (QRIS, GoPay, or Card) with minimum spend Rp 40.000.',
      'Present a valid student ID (KTM / Kartu Pelajar) at studio entrance if requested.',
      'Includes Yogyakarta campus-area cinemas: Empire XXI, Ambarrukmo, Jogja City, and Pakuwon.',
      'Non-transferable and valid for online pre-bookings via KINO.',
    ],
    imageKey: 'student',
    isActive: true,
  },
  {
    id: 'promo-gopay-night',
    badge: 'GoPay',
    partner: 'GoPay Cinema Night',
    title: 'Rp 10.000 Off with GoPay',
    subtitle: 'Direct savings for late-afternoon & evening screenings via GoPay.',
    code: 'KINOGOPAY10',
    discountType: 'fixed',
    discountValue: 10000,
    minSpendIdr: 45000,
    requiredPaymentMethod: 'GoPay',
    validUntil: '2027-01-20',
    terms: [
      'Exclusive to GoPay e-wallet transactions at KINO Checkout.',
      'Minimum subtotal of Rp 45.000 (tickets and/or Food & Drinks).',
      'Discount is deducted directly from your total before confirmation.',
      'Subject to daily campaign availability.',
    ],
    imageKey: 'gopay',
    isActive: true,
  },
];

export const DEFAULT_OPERATIONS_STATE: OperationsState = {
  customShowtimes: [],
  deletedShowtimeIds: [],
  blockedSeatsByStudio: {},
  concessions: DEFAULT_CONCESSIONS,
  visibility: {
    pinnedHeroMovieId: null,
    hiddenMovieIds: [],
  },
  promos: DEFAULT_PROMOS,
};

export function makeStudioKey(theaterId: string, studio: number): string {
  return `${theaterId}-studio-${studio}`;
}

export function loadOperationsState(): OperationsState {
  try {
    const raw = window.localStorage.getItem(OPERATIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_OPERATIONS_STATE;
    const parsed = JSON.parse(raw) as Partial<OperationsState>;
    return {
      customShowtimes: Array.isArray(parsed.customShowtimes)
        ? parsed.customShowtimes
        : [],
      deletedShowtimeIds: Array.isArray(parsed.deletedShowtimeIds)
        ? parsed.deletedShowtimeIds
        : [],
      blockedSeatsByStudio:
        parsed.blockedSeatsByStudio && typeof parsed.blockedSeatsByStudio === 'object'
          ? parsed.blockedSeatsByStudio
          : {},
      concessions:
        Array.isArray(parsed.concessions) && parsed.concessions.length > 0
          ? parsed.concessions
          : DEFAULT_CONCESSIONS,
      visibility: {
        pinnedHeroMovieId:
          typeof parsed.visibility?.pinnedHeroMovieId === 'number'
            ? parsed.visibility.pinnedHeroMovieId
            : null,
        hiddenMovieIds: Array.isArray(parsed.visibility?.hiddenMovieIds)
          ? parsed.visibility.hiddenMovieIds
          : [],
      },
      promos:
        Array.isArray(parsed.promos) && parsed.promos.length > 0
          ? parsed.promos
          : DEFAULT_PROMOS,
    };
  } catch {
    return DEFAULT_OPERATIONS_STATE;
  }
}

export function saveOperationsState(state: OperationsState): void {
  try {
    window.localStorage.setItem(OPERATIONS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
