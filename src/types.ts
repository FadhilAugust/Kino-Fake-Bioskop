export type MovieFormat = 'IMAX' | 'Dolby' | 'Premiere' | '2D';
export type CatalogTab = 'now_showing' | 'coming_soon';
export type PaymentMethod = 'QRIS' | 'GoPay' | 'Card';
export type ConcessionCategory = 'Popcorn' | 'Drinks' | 'Combos' | 'Snacks';
export type TicketStatus = 'Paid' | 'Checked-In' | 'Refunded';
export type UserRole = 'user' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Movie {
  id: number;
  title: string;
  originalTitle?: string;
  overview: string;
  posterUrl: string;
  backdropUrl: string;
  releaseDate: string;
  rating: number;
  voteCount?: number;
  runtimeMinutes: number;
  genres: string[];
  format: MovieFormat;
  ageRating: 'SU' | '13+' | '17+' | '21+';
  director?: string;
  cast?: string[];
  trailerKey?: string;
  accentColor?: string;
  status: CatalogTab;
  isFeatured?: boolean;
}

export interface Theater {
  id: string;
  name: string;
  city: string;
  area: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
  supportedFormats: MovieFormat[];
  studiosCount: number;
}

export interface Showtime {
  id: string;
  theaterId: string;
  time: string;
  format: MovieFormat;
  priceIdr: number;
  studio: number;
  seatsAvailable: number;
  isCustom?: boolean;
}

export interface ManagedShowtime extends Showtime {
  movieId: number;
  dateKey: string;
}

export interface DateOption {
  key: string; // YYYY-MM-DD
  dayShort: string; // Wed
  dayNum: string; // 23
  monthShort: string; // Dec
  label: string; // Wed 23 Dec
  isToday: boolean;
}

export interface Seat {
  id: string; // e.g., D4
  row: string;
  number: number;
  isVip: boolean;
  isOccupied: boolean;
  isBlocked?: boolean;
  priceSurcharge: number;
}

export interface ConcessionItem {
  id: string;
  name: string;
  category: ConcessionCategory;
  priceIdr: number;
  stock: number;
  inStock: boolean;
  description?: string;
}

export interface ConcessionOrderItem {
  itemId: string;
  name: string;
  category: ConcessionCategory;
  quantity: number;
  unitPriceIdr: number;
}

export type PromoDiscountType = 'fixed' | 'percent';
export type PromoImageKey = 'qris' | 'weekend' | 'student' | 'gopay';

export interface PromoDeal {
  id: string;
  badge: string;
  partner: string;
  title: string;
  subtitle: string;
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  maxDiscountIdr?: number;
  minSpendIdr: number;
  requiredPaymentMethod: PaymentMethod | 'Any';
  validUntil: string; // YYYY-MM-DD
  terms: string[];
  imageKey: PromoImageKey;
  customImageUrl?: string;
  isActive: boolean;
}

export interface BookedTicket {
  id: string;
  bookingCode: string;
  bookedAt: string;
  movieId: number;
  movieTitle: string;
  posterUrl: string;
  backdropUrl: string;
  ageRating: string;
  runtimeMinutes: number;
  theaterId?: string;
  theaterName: string;
  theaterArea: string;
  studio: number;
  format: MovieFormat;
  dateLabel: string;
  dateKey: string;
  time: string;
  seats: string[];
  hasVipSeat: boolean;
  concessions?: ConcessionOrderItem[];
  paymentMethod: PaymentMethod;
  subtotalIdr: number;
  concessionsSubtotalIdr?: number;
  serviceFeeIdr: number;
  promoCode?: string;
  discountIdr?: number;
  totalIdr: number;
  status?: TicketStatus;
  userId?: string;
  userEmail?: string;
  checkedInAt?: string;
  refundedAt?: string;
}

export interface VisibilityOverrides {
  pinnedHeroMovieId: number | null;
  hiddenMovieIds: number[];
}

export interface OperationsState {
  customShowtimes: ManagedShowtime[];
  deletedShowtimeIds: string[];
  blockedSeatsByStudio: Record<string, string[]>;
  concessions: ConcessionItem[];
  visibility: VisibilityOverrides;
  promos: PromoDeal[];
}

export type ActiveFlow =
  | { type: 'none' }
  | { type: 'showtimes'; movie: Movie }
  | {
      type: 'seats';
      movie: Movie;
      date: DateOption;
      theater: Theater;
      showtime: Showtime;
      initialSeats?: Seat[];
    }
  | {
      type: 'concessions';
      movie: Movie;
      date: DateOption;
      theater: Theater;
      showtime: Showtime;
      seats: Seat[];
      initialConcessions?: ConcessionOrderItem[];
    }
  | {
      type: 'checkout';
      movie: Movie;
      date: DateOption;
      theater: Theater;
      showtime: Showtime;
      seats: Seat[];
      concessions: ConcessionOrderItem[];
    }
  | {
      type: 'ticket';
      ticket: BookedTicket;
    };
