import { ConcessionItem, OperationsState } from '../types';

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

export const DEFAULT_OPERATIONS_STATE: OperationsState = {
  customShowtimes: [],
  deletedShowtimeIds: [],
  blockedSeatsByStudio: {},
  concessions: DEFAULT_CONCESSIONS,
  visibility: {
    pinnedHeroMovieId: null,
    hiddenMovieIds: [],
  },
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
