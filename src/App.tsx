import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, MapPin, RefreshCw, Search, Tag, Ticket, X } from 'lucide-react';
import {
  ActiveFlow,
  AuthUser,
  BookedTicket,
  ConcessionItem,
  ConcessionOrderItem,
  ManagedShowtime,
  Movie,
  OperationsState,
  PromoDeal,
} from './types';
import { INDONESIA_CITIES, PRELOADED_MOVIES } from './data/movies';
import {
  loadOperationsState,
  makeStudioKey,
  saveOperationsState,
  TICKETS_STORAGE_KEY,
} from './data/operations';
import { fetchTmdbIndonesiaCatalog, fetchTmdbMovieDetails } from './services/tmdb';
import {
  getCurrentSessionUser,
  signOutAccount,
  subscribeToAuthChanges,
} from './services/auth';
import {
  clearLegacySupabaseStorage,
  isSupabaseConfigured,
} from './lib/supabase';
import {
  clearStudioBlocksInSupabase,
  createBookingInSupabase,
  deleteFnbInSupabase,
  deleteShowtimeInSupabase,
  fetchLiveSeatState,
  loadSupabaseSnapshot,
  SeatConflictError,
  setSeatBlockInSupabase,
  updateBookingStatusInSupabase,
  updateMovieVisibilityInSupabase,
  upsertFnbInSupabase,
  upsertShowtimeInSupabase,
} from './services/cinemaService';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { MovieCard } from './components/MovieCard';
import { ShowtimeModal } from './components/ShowtimeModal';
import { SeatSelector } from './components/SeatSelector';
import { ConcessionModal } from './components/ConcessionModal';
import { CheckoutModal } from './components/CheckoutModal';
import { TicketPass } from './components/TicketPass';
import { MyTicketsDrawer } from './components/MyTicketsDrawer';
import { AdminAccessDenied } from './components/admin/AdminAccessDenied';
import { AuthModal, AuthModalMode } from './components/AuthModal';
import { LogoutConfirmModal } from './components/LogoutConfirmModal';
import { PosterImage } from './components/PosterImage';
import { PartnerDealsSection } from './components/PartnerDealsSection';
import { PromoDetailModal } from './components/PromoDetailModal';
import { FoodDrinksSpotlight } from './components/FoodDrinksSpotlight';
import { FoodMenuExplorerModal } from './components/FoodMenuExplorerModal';

const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({
    default: m.AdminDashboard,
  }))
);
const TheaterMapView = lazy(() =>
  import('./components/TheaterMapView').then((m) => ({
    default: m.TheaterMapView,
  }))
);
const TrailerModal = lazy(() =>
  import('./components/TrailerModal').then((m) => ({
    default: m.TrailerModal,
  }))
);

function ViewLoadingFallback({ fullscreen = true }: { fullscreen?: boolean }) {
  return (
    <div
      className={`${
        fullscreen ? 'min-h-screen' : 'fixed inset-0 z-50'
      } bg-[#0B0D12]/90 backdrop-blur-xl flex items-center justify-center`}
      role="status"
      aria-label="Loading view"
    >
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs text-[#9CA3AF]">
        <RefreshCw className="w-4 h-4 animate-spin text-[#E5A93C]" />
        <span>Loading…</span>
      </div>
    </div>
  );
}

const LEGACY_API_STORAGE_KEY = 'kino_tmdb_api_key';
const CITY_STORAGE_KEY = 'kino_selected_city';

function loadStoredCity(): string {
  try {
    const saved = window.localStorage.getItem(CITY_STORAGE_KEY);
    if (saved && (INDONESIA_CITIES as readonly string[]).includes(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'Yogyakarta';
}

function loadStoredTickets(): BookedTicket[] {
  try {
    const raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      status: item.status || 'Paid',
      concessions: Array.isArray(item.concessions) ? item.concessions : [],
      concessionsSubtotalIdr: item.concessionsSubtotalIdr || 0,
    }));
  } catch {
    return [];
  }
}

export default function App() {
  const [movies, setMovies] = useState<Movie[]>(PRELOADED_MOVIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>(() => loadStoredCity());
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/')
  );

  // Supabase Auth user session (persisted across refreshes via Supabase Auth)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => isSupabaseConfigured());
  const [authModalState, setAuthModalState] = useState<{
    isOpen: boolean;
    mode: AuthModalMode;
    reason: string | null;
    pendingCheckout: Extract<ActiveFlow, { type: 'checkout' }> | null;
  }>({
    isOpen: false,
    mode: 'signin',
    reason: null,
    pendingCheckout: null,
  });
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [tickets, setTickets] = useState<BookedTicket[]>(() => loadStoredTickets());
  const [operations, setOperations] = useState<OperationsState>(() =>
    loadOperationsState()
  );
  const [isTicketsDrawerOpen, setIsTicketsDrawerOpen] = useState(false);

  const [activeFlow, setActiveFlow] = useState<ActiveFlow>({ type: 'none' });
  const [isNewTicket, setIsNewTicket] = useState(false);
  const [loadingMovieDetailId, setLoadingMovieDetailId] = useState<number | null>(null);
  const [trailerMovie, setTrailerMovie] = useState<Movie | null>(null);

  // Mid-page Partner Deals & Food & Drinks explorer state
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(() => {
    try {
      return window.sessionStorage.getItem('kino_applied_promo') || null;
    } catch {
      return null;
    }
  });
  const [promoModalState, setPromoModalState] = useState<{
    isOpen: boolean;
    mode: 'detail' | 'all';
    promo: PromoDeal | null;
  }>({
    isOpen: false,
    mode: 'detail',
    promo: null,
  });
  const [isFoodMenuModalOpen, setIsFoodMenuModalOpen] = useState(false);
  const [preselectedConcessions, setPreselectedConcessions] = useState<ConcessionOrderItem[]>([]);

  // Supabase cloud persistence & anti double-booking state (falls back seamlessly to localStorage)
  const [dataMode, setDataMode] = useState<'supabase' | 'local'>('local');
  const [isDbLoading, setIsDbLoading] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [seatLoading, setSeatLoading] = useState(false);
  const [seatConflictNotice, setSeatConflictNotice] = useState<string | null>(null);
  const [liveShowtimeSeats, setLiveShowtimeSeats] = useState<{
    showtimeId: string;
    bookedSeatIds: string[];
    blockedSeatIds: string[];
  } | null>(null);

  const operationsRef = useRef(operations);
  const ticketsRef = useRef(tickets);
  const moviesRef = useRef(movies);

  useEffect(() => {
    operationsRef.current = operations;
  }, [operations]);
  useEffect(() => {
    ticketsRef.current = tickets;
  }, [tickets]);
  useEffect(() => {
    moviesRef.current = movies;
  }, [movies]);

  const refreshFromSupabase = useCallback(async (movieList?: Movie[]) => {
    if (!isSupabaseConfigured()) {
      setDataMode('local');
      setDbError(null);
      setIsDbLoading(false);
      return;
    }

    setIsDbLoading(true);
    try {
      const snapshot = await loadSupabaseSnapshot(
        movieList || moviesRef.current,
        operationsRef.current,
        ticketsRef.current
      );
      setDataMode(snapshot.mode);
      setOperations(snapshot.operations);
      setTickets(snapshot.tickets);
      setDbError(null);
    } catch (err) {
      setDataMode('local');
      setDbError(
        err instanceof Error
          ? `Supabase fallback to local mode: ${err.message}`
          : 'Gagal terhubung ke Supabase. Menggunakan mode lokal sementara.'
      );
    } finally {
      setIsDbLoading(false);
    }
  }, []);

  // Load initial snapshot from Supabase if configured
  useEffect(() => {
    void refreshFromSupabase();
  }, [refreshFromSupabase]);

  // Refresh live seat availability whenever entering seat selection in Supabase mode
  const activeSeatFlowShowtimeId =
    activeFlow.type === 'seats' ? activeFlow.showtime.id : null;
  const activeSeatFlowStudioKey =
    activeFlow.type === 'seats'
      ? makeStudioKey(activeFlow.theater.id, activeFlow.showtime.studio)
      : null;

  useEffect(() => {
    if (
      activeFlow.type !== 'seats' ||
      !activeSeatFlowShowtimeId ||
      !activeSeatFlowStudioKey ||
      dataMode !== 'supabase'
    ) {
      return;
    }

    let cancelled = false;
    setSeatLoading(true);
    void fetchLiveSeatState(activeSeatFlowShowtimeId, activeSeatFlowStudioKey)
      .then((res) => {
        if (!cancelled && res) {
          setLiveShowtimeSeats({
            showtimeId: activeSeatFlowShowtimeId,
            bookedSeatIds: res.bookedSeatIds,
            blockedSeatIds: res.blockedSeatIds,
          });
        }
      })
      .finally(() => {
        if (!cancelled) setSeatLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeFlow.type, activeSeatFlowShowtimeId, activeSeatFlowStudioKey, dataMode]);

  const runDbSync = useCallback((task: Promise<void>) => {
    void task.catch((err) => {
      setDbError(
        err instanceof Error
          ? err.message
          : 'Gagal menyinkronkan perubahan ke Supabase.'
      );
    });
  }, []);

  // Clean up any legacy client-stored API/Supabase keys
  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_API_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    clearLegacySupabaseStorage();
  }, []);

  // Hydrate and subscribe to Supabase Auth state changes across page refreshes
  useEffect(() => {
    let active = true;

    void getCurrentSessionUser()
      .then((user) => {
        if (active) setCurrentUser(user);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const unsubscribe = subscribeToAuthChanges((user) => {
      if (active) {
        setCurrentUser(user);
        setAuthLoading(false);
      }
    });

    const onPopState = () => {
      setIsAdminRoute(
        window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/')
      );
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Persist booked tickets to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(tickets));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [tickets]);

  // Persist Backoffice operations state to localStorage
  useEffect(() => {
    saveOperationsState(operations);
  }, [operations]);

  // Persist selected city across reloads
  useEffect(() => {
    try {
      window.localStorage.setItem(CITY_STORAGE_KEY, selectedCity);
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedCity]);

  // Silently fetch live TMDB Indonesia catalog via server proxy
  useEffect(() => {
    let cancelled = false;

    const loadCatalog = async () => {
      setIsSyncing(true);
      try {
        const result = await fetchTmdbIndonesiaCatalog();
        if (
          !cancelled &&
          result.configured &&
          (result.nowPlaying.length > 0 || result.upcoming.length > 0)
        ) {
          const nextMovies = [...result.nowPlaying, ...result.upcoming];
          setMovies(nextMovies);
          setIsLiveActive(true);
          setFeaturedIndex(0);
          if (isSupabaseConfigured()) {
            void refreshFromSupabase(nextMovies);
          }
        }
      } catch {
        // Keep pre-loaded catalog seamlessly on any transient error
      } finally {
        if (!cancelled) {
          setIsSyncing(false);
        }
      }
    };

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [refreshFromSupabase]);

  // Persist selected promo code across session refreshes
  useEffect(() => {
    try {
      if (appliedPromoCode) {
        window.sessionStorage.setItem('kino_applied_promo', appliedPromoCode);
      } else {
        window.sessionStorage.removeItem('kino_applied_promo');
      }
    } catch {
      // Ignore storage errors
    }
  }, [appliedPromoCode]);

  // Lock body scroll whenever a fullscreen customer modal or drawer is open
  useEffect(() => {
    const hasOverlay =
      !isAdminRoute &&
      (activeFlow.type !== 'none' ||
        isTicketsDrawerOpen ||
        trailerMovie !== null ||
        authModalState.isOpen ||
        isLogoutConfirmOpen ||
        promoModalState.isOpen ||
        isFoodMenuModalOpen);
    document.body.style.overflow = hasOverlay ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [
    isAdminRoute,
    activeFlow.type,
    isTicketsDrawerOpen,
    trailerMovie,
    authModalState.isOpen,
    isLogoutConfirmOpen,
    promoModalState.isOpen,
    isFoodMenuModalOpen,
  ]);

  const hiddenMovieSet = useMemo(
    () => new Set(operations.visibility.hiddenMovieIds),
    [operations.visibility.hiddenMovieIds]
  );

  const visibleCatalogMovies = useMemo(
    () => movies.filter((m) => !hiddenMovieSet.has(m.id)),
    [movies, hiddenMovieSet]
  );

  const featuredMovies = useMemo(() => {
    const nowPlaying = visibleCatalogMovies.filter((m) => m.status === 'now_showing');
    const flagged = nowPlaying.filter((m) => m.isFeatured);
    const baseList = flagged.length >= 2 ? flagged.slice(0, 5) : nowPlaying.slice(0, 5);

    const pinnedId = operations.visibility.pinnedHeroMovieId;
    if (pinnedId && !hiddenMovieSet.has(pinnedId)) {
      const pinned = visibleCatalogMovies.find((m) => m.id === pinnedId);
      if (pinned) {
        return [pinned, ...baseList.filter((m) => m.id !== pinned.id)].slice(0, 5);
      }
    }

    return baseList;
  }, [visibleCatalogMovies, operations.visibility.pinnedHeroMovieId, hiddenMovieSet]);

  // Reset hero index to 0 whenever the admin pins a movie to Hero
  useEffect(() => {
    setFeaturedIndex(0);
  }, [operations.visibility.pinnedHeroMovieId]);

  const activeFeaturedMovie =
    featuredMovies[featuredIndex % Math.max(1, featuredMovies.length)] ||
    visibleCatalogMovies[0] ||
    movies[0];

  // Auto-advance hero banner subtly unless user has an overlay open or pinned a hero movie
  useEffect(() => {
    if (
      isAdminRoute ||
      isMapOpen ||
      operations.visibility.pinnedHeroMovieId !== null ||
      featuredMovies.length <= 1 ||
      activeFlow.type !== 'none' ||
      trailerMovie !== null ||
      isTicketsDrawerOpen
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setFeaturedIndex((prev) => (prev + 1) % featuredMovies.length);
    }, 9000);
    return () => window.clearInterval(id);
  }, [
    isAdminRoute,
    isMapOpen,
    operations.visibility.pinnedHeroMovieId,
    featuredMovies.length,
    activeFlow.type,
    trailerMovie,
    isTicketsDrawerOpen,
  ]);

  const nowShowingMovies = useMemo(
    () => visibleCatalogMovies.filter((m) => m.status === 'now_showing'),
    [visibleCatalogMovies]
  );

  const comingSoonMovies = useMemo(
    () => visibleCatalogMovies.filter((m) => m.status === 'coming_soon'),
    [visibleCatalogMovies]
  );

  const searchMatchedMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return visibleCatalogMovies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.genres.some((g) => g.toLowerCase().includes(q)) ||
        (m.director && m.director.toLowerCase().includes(q)) ||
        m.format.toLowerCase().includes(q)
    );
  }, [visibleCatalogMovies, searchQuery]);

  // Enrich movie details (runtime, trailerKey, cast) via server proxy
  const hydrateMovieDetails = useCallback(
    async (movie: Movie): Promise<Movie> => {
      if (!isLiveActive) return movie;
      if (movie.trailerKey && movie.director) return movie;

      setLoadingMovieDetailId(movie.id);
      try {
        const extra = await fetchTmdbMovieDetails(movie.id);
        const merged: Movie = {
          ...movie,
          ...extra,
          runtimeMinutes: extra.runtimeMinutes || movie.runtimeMinutes,
          genres: extra.genres || movie.genres,
        };
        setMovies((prev) => prev.map((m) => (m.id === movie.id ? merged : m)));
        return merged;
      } catch {
        return movie;
      } finally {
        setLoadingMovieDetailId(null);
      }
    },
    [isLiveActive]
  );

  const handleOpenMovie = useCallback(
    async (movie: Movie) => {
      setActiveFlow({ type: 'showtimes', movie });
      if (isLiveActive) {
        const updated = await hydrateMovieDetails(movie);
        setActiveFlow((prev) =>
          prev.type === 'showtimes' && prev.movie.id === movie.id
            ? { type: 'showtimes', movie: updated }
            : prev
        );
      }
    },
    [isLiveActive, hydrateMovieDetails]
  );

  const handleWatchTrailer = useCallback(
    async (movie: Movie) => {
      setTrailerMovie(movie);
      if (!movie.trailerKey && isLiveActive) {
        const updated = await hydrateMovieDetails(movie);
        setTrailerMovie((prev) => (prev && prev.id === movie.id ? updated : prev));
      }
    },
    [isLiveActive, hydrateMovieDetails]
  );

  // Complete booking with anti double-booking verification, user ownership & automatic F&B stock deduction
  const handleConfirmBooking = async (ticket: BookedTicket) => {
    const ownedTicket: BookedTicket = currentUser
      ? {
          ...ticket,
          userId: currentUser.id,
          userEmail: currentUser.email,
        }
      : ticket;
    let savedTicket = ownedTicket;

    if (dataMode === 'supabase' && activeFlow.type === 'checkout') {
      const movieObj = activeFlow.movie;
      const theaterObj = activeFlow.theater;
      const showtimeObj = activeFlow.showtime;
      const dateObj = activeFlow.date;
      const previousSeats = activeFlow.seats;

      try {
        savedTicket = await createBookingInSupabase({
          ticket: ownedTicket,
          movie: movieObj,
          theaterId: theaterObj.id,
          showtimeId: showtimeObj.id,
        });
        setDbError(null);
      } catch (err) {
        if (err instanceof SeatConflictError) {
          const studioId = makeStudioKey(theaterObj.id, showtimeObj.studio);
          const fresh = await fetchLiveSeatState(showtimeObj.id, studioId);
          if (fresh) {
            setLiveShowtimeSeats({
              showtimeId: showtimeObj.id,
              bookedSeatIds: fresh.bookedSeatIds,
              blockedSeatIds: fresh.blockedSeatIds,
            });
          }
          const conflictSet = new Set(err.conflictingSeats);
          setSeatConflictNotice(err.message);
          setActiveFlow({
            type: 'seats',
            movie: movieObj,
            date: dateObj,
            theater: theaterObj,
            showtime: showtimeObj,
            initialSeats: previousSeats.filter((s) => !conflictSet.has(s.id)),
          });
          return;
        }
        throw err;
      }
    }

    setSeatConflictNotice(null);
    setTickets((prev) => [savedTicket, ...prev]);

    if (savedTicket.concessions && savedTicket.concessions.length > 0) {
      setOperations((prev) => ({
        ...prev,
        concessions: prev.concessions.map((item) => {
          const ordered = savedTicket.concessions?.find((o) => o.itemId === item.id);
          if (!ordered) return item;
          const nextStock = Math.max(0, item.stock - ordered.quantity);
          return {
            ...item,
            stock: nextStock,
            inStock: nextStock > 0 ? item.inStock : false,
          };
        }),
      }));
    }

    setPreselectedConcessions([]);
    setIsNewTicket(true);
    setActiveFlow({ type: 'ticket', ticket: savedTicket });
  };

  const handleRemoveTicket = (ticketId: string) => {
    setTickets((prev) => prev.filter((t) => t.id !== ticketId));
  };

  const navigateToStore = useCallback(() => {
    setIsAdminRoute(false);
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  }, []);

  const navigateToAdmin = useCallback(() => {
    setIsMapOpen(false);
    setIsAdminRoute(true);
    if (window.location.pathname !== '/admin') {
      window.history.pushState({}, '', '/admin');
    }
  }, []);

  const handleBrandClick = () => {
    setSearchQuery('');
    setIsMapOpen(false);
    setActiveFlow({ type: 'none' });
    navigateToStore();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Backoffice CRUD handlers (synced live with customer app & Supabase when active)
  const handleSaveShowtime = (
    showtime: ManagedShowtime,
    replacedShowtimeId?: string
  ) => {
    setOperations((prev) => {
      const filteredCustom = prev.customShowtimes.filter(
        (s) => s.id !== replacedShowtimeId && s.id !== showtime.id
      );
      const nextDeleted =
        replacedShowtimeId && !replacedShowtimeId.startsWith('custom-')
          ? Array.from(new Set([...prev.deletedShowtimeIds, replacedShowtimeId]))
          : prev.deletedShowtimeIds;

      return {
        ...prev,
        customShowtimes: [...filteredCustom, showtime],
        deletedShowtimeIds: nextDeleted,
      };
    });

    if (dataMode === 'supabase') {
      const movie = movies.find((m) => m.id === showtime.movieId);
      if (movie) {
        runDbSync(
          (async () => {
            if (replacedShowtimeId && replacedShowtimeId !== showtime.id) {
              await deleteShowtimeInSupabase(replacedShowtimeId);
            }
            await upsertShowtimeInSupabase(showtime, movie);
          })()
        );
      }
    }
  };

  const handleDeleteShowtime = (showtimeId: string) => {
    setOperations((prev) => {
      const isCustom = prev.customShowtimes.some((s) => s.id === showtimeId);
      return {
        ...prev,
        customShowtimes: prev.customShowtimes.filter((s) => s.id !== showtimeId),
        deletedShowtimeIds: isCustom
          ? prev.deletedShowtimeIds
          : Array.from(new Set([...prev.deletedShowtimeIds, showtimeId])),
      };
    });

    if (dataMode === 'supabase') {
      runDbSync(deleteShowtimeInSupabase(showtimeId));
    }
  };

  const handleToggleBlockedSeat = (studioKey: string, seatId: string) => {
    const currentlyBlocked = (operationsRef.current.blockedSeatsByStudio[studioKey] || []).includes(
      seatId
    );
    const nextBlocked = !currentlyBlocked;

    setOperations((prev) => {
      const current = prev.blockedSeatsByStudio[studioKey] || [];
      const exists = current.includes(seatId);
      const nextSeats = exists
        ? current.filter((id) => id !== seatId)
        : [...current, seatId];
      return {
        ...prev,
        blockedSeatsByStudio: {
          ...prev.blockedSeatsByStudio,
          [studioKey]: nextSeats,
        },
      };
    });

    if (dataMode === 'supabase') {
      runDbSync(setSeatBlockInSupabase(studioKey, seatId, nextBlocked));
    }
  };

  const handleClearStudioBlocks = (studioKey: string) => {
    setOperations((prev) => ({
      ...prev,
      blockedSeatsByStudio: {
        ...prev.blockedSeatsByStudio,
        [studioKey]: [],
      },
    }));

    if (dataMode === 'supabase') {
      runDbSync(clearStudioBlocksInSupabase(studioKey));
    }
  };

  const handleSaveConcession = (item: ConcessionItem) => {
    setOperations((prev) => {
      const exists = prev.concessions.some((c) => c.id === item.id);
      return {
        ...prev,
        concessions: exists
          ? prev.concessions.map((c) => (c.id === item.id ? item : c))
          : [item, ...prev.concessions],
      };
    });

    if (dataMode === 'supabase') {
      runDbSync(upsertFnbInSupabase(item));
    }
  };

  const handleDeleteConcession = (itemId: string) => {
    setOperations((prev) => ({
      ...prev,
      concessions: prev.concessions.filter((c) => c.id !== itemId),
    }));

    if (dataMode === 'supabase') {
      runDbSync(deleteFnbInSupabase(itemId));
    }
  };

  const handleToggleConcessionStock = (itemId: string) => {
    const existing = operationsRef.current.concessions.find((c) => c.id === itemId);
    let updatedItem: ConcessionItem | null = null;
    if (existing) {
      const turningOn = !existing.inStock;
      updatedItem = {
        ...existing,
        inStock: turningOn,
        stock: turningOn && existing.stock === 0 ? 10 : existing.stock,
      };
    }

    setOperations((prev) => ({
      ...prev,
      concessions: prev.concessions.map((c) => {
        if (c.id !== itemId) return c;
        const turningOn = !c.inStock;
        return {
          ...c,
          inStock: turningOn,
          stock: turningOn && c.stock === 0 ? 10 : c.stock,
        };
      }),
    }));

    if (dataMode === 'supabase' && updatedItem) {
      runDbSync(upsertFnbInSupabase(updatedItem));
    }
  };

  const handleAdjustConcessionStock = (itemId: string, delta: number) => {
    const existing = operationsRef.current.concessions.find((c) => c.id === itemId);
    let updatedItem: ConcessionItem | null = null;
    if (existing) {
      const nextStock = Math.max(0, existing.stock + delta);
      updatedItem = {
        ...existing,
        stock: nextStock,
        inStock: nextStock > 0 ? existing.inStock : false,
      };
    }

    setOperations((prev) => ({
      ...prev,
      concessions: prev.concessions.map((c) => {
        if (c.id !== itemId) return c;
        const nextStock = Math.max(0, c.stock + delta);
        return {
          ...c,
          stock: nextStock,
          inStock: nextStock > 0 ? c.inStock : false,
        };
      }),
    }));

    if (dataMode === 'supabase' && updatedItem) {
      runDbSync(upsertFnbInSupabase(updatedItem));
    }
  };

  const handleCheckInTicket = (bookingCode: string) => {
    const target = tickets.find(
      (t) => t.bookingCode.toUpperCase() === bookingCode.toUpperCase()
    );
    if (!target) {
      return { ok: false, message: `Booking code ${bookingCode} was not found.` };
    }
    if (target.status === 'Refunded') {
      return {
        ok: false,
        message: `${target.bookingCode} has been refunded and cannot be checked in.`,
      };
    }
    if (target.status === 'Checked-In') {
      return {
        ok: false,
        message: `${target.bookingCode} is already checked in.`,
      };
    }

    setTickets((prev) =>
      prev.map((t) =>
        t.id === target.id
          ? {
              ...t,
              status: 'Checked-In',
              checkedInAt: new Date().toISOString(),
            }
          : t
      )
    );

    if (dataMode === 'supabase') {
      runDbSync(updateBookingStatusInSupabase(target.bookingCode, 'Checked-In'));
    }

    return {
      ok: true,
      message: `${target.bookingCode} checked in · ${target.movieTitle} (${target.seats.join(', ')})`,
    };
  };

  const handleRefundTicket = (ticketId: string) => {
    const target = tickets.find((t) => t.id === ticketId);
    if (!target || target.status === 'Refunded') return;

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? {
              ...t,
              status: 'Refunded',
              refundedAt: new Date().toISOString(),
            }
          : t
      )
    );

    // Restore any ordered F&B stock back to inventory
    if (target.concessions && target.concessions.length > 0) {
      setOperations((prev) => ({
        ...prev,
        concessions: prev.concessions.map((item) => {
          const ordered = target.concessions?.find((o) => o.itemId === item.id);
          if (!ordered) return item;
          const nextStock = item.stock + ordered.quantity;
          return {
            ...item,
            stock: nextStock,
            inStock: nextStock > 0,
          };
        }),
      }));
    }

    if (dataMode === 'supabase') {
      runDbSync(
        updateBookingStatusInSupabase(target.bookingCode, 'Refunded', target.concessions)
      );
    }
  };

  const handleTogglePinHero = (movieId: number) => {
    const currentlyPinned = operationsRef.current.visibility.pinnedHeroMovieId === movieId;
    const nextPinned = !currentlyPinned;
    const isHidden = operationsRef.current.visibility.hiddenMovieIds.includes(movieId);

    setOperations((prev) => ({
      ...prev,
      visibility: {
        ...prev.visibility,
        pinnedHeroMovieId:
          prev.visibility.pinnedHeroMovieId === movieId ? null : movieId,
      },
    }));

    if (dataMode === 'supabase') {
      const movie = movies.find((m) => m.id === movieId);
      if (movie) {
        runDbSync(updateMovieVisibilityInSupabase(movie, nextPinned, isHidden));
      }
    }
  };

  const handleToggleHideMovie = (movieId: number) => {
    const prevHidden = operationsRef.current.visibility.hiddenMovieIds;
    const exists = prevHidden.includes(movieId);
    const nextIsHidden = !exists;
    const nextIsHero =
      nextIsHidden && operationsRef.current.visibility.pinnedHeroMovieId === movieId
        ? false
        : operationsRef.current.visibility.pinnedHeroMovieId === movieId;

    setOperations((prev) => {
      const hidden = prev.visibility.hiddenMovieIds;
      const alreadyHidden = hidden.includes(movieId);
      const nextHidden = alreadyHidden
        ? hidden.filter((id) => id !== movieId)
        : [...hidden, movieId];
      const nextPinned =
        !alreadyHidden && prev.visibility.pinnedHeroMovieId === movieId
          ? null
          : prev.visibility.pinnedHeroMovieId;

      return {
        ...prev,
        visibility: {
          pinnedHeroMovieId: nextPinned,
          hiddenMovieIds: nextHidden,
        },
      };
    });

    if (dataMode === 'supabase') {
      const movie = movies.find((m) => m.id === movieId);
      if (movie) {
        runDbSync(updateMovieVisibilityInSupabase(movie, nextIsHero, nextIsHidden));
      }
    }
  };

  // Backoffice Promos CRUD handlers (synced live with Discovery Home & Checkout)
  const handleSavePromo = (promo: PromoDeal) => {
    setOperations((prev) => {
      const exists = prev.promos.some((p) => p.id === promo.id);
      return {
        ...prev,
        promos: exists
          ? prev.promos.map((p) => (p.id === promo.id ? promo : p))
          : [promo, ...prev.promos],
      };
    });
  };

  const handleTogglePromoActive = (promoId: string) => {
    setOperations((prev) => ({
      ...prev,
      promos: prev.promos.map((p) =>
        p.id === promoId ? { ...p, isActive: !p.isActive } : p
      ),
    }));
  };

  const handleDeletePromo = (promoId: string) => {
    setOperations((prev) => ({
      ...prev,
      promos: prev.promos.filter((p) => p.id !== promoId),
    }));
  };

  const handleUsePromoFromModal = (promo: PromoDeal) => {
    setAppliedPromoCode(promo.code);
    setPromoModalState({ isOpen: false, mode: 'detail', promo: null });
    const nowShowingEl = document.getElementById('now-showing');
    if (nowShowingEl) {
      nowShowingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Compute live blocked and customer-booked seats for active SeatSelector
  const activeBlockedSeatIds = useMemo(() => {
    if (activeFlow.type !== 'seats') return [];
    const key = makeStudioKey(activeFlow.theater.id, activeFlow.showtime.studio);
    const localBlocked = operations.blockedSeatsByStudio[key] || [];
    if (
      dataMode === 'supabase' &&
      liveShowtimeSeats?.showtimeId === activeFlow.showtime.id
    ) {
      return Array.from(new Set([...localBlocked, ...liveShowtimeSeats.blockedSeatIds]));
    }
    return localBlocked;
  }, [activeFlow, operations.blockedSeatsByStudio, dataMode, liveShowtimeSeats]);

  const activeBookedSeatIds = useMemo(() => {
    if (activeFlow.type !== 'seats') return [];
    const localBooked = tickets
      .filter(
        (t) =>
          t.status !== 'Refunded' &&
          t.movieId === activeFlow.movie.id &&
          (t.theaterId === activeFlow.theater.id ||
            t.theaterName === activeFlow.theater.name) &&
          t.dateKey === activeFlow.date.key &&
          t.time === activeFlow.showtime.time
      )
      .flatMap((t) => t.seats);

    if (
      dataMode === 'supabase' &&
      liveShowtimeSeats?.showtimeId === activeFlow.showtime.id
    ) {
      return Array.from(new Set([...localBooked, ...liveShowtimeSeats.bookedSeatIds]));
    }
    return localBooked;
  }, [activeFlow, tickets, dataMode, liveShowtimeSeats]);

  // Filter "My Tickets" strictly to the currently signed-in customer
  const myTickets = useMemo(() => {
    if (!currentUser) return [];
    const emailLower = currentUser.email.toLowerCase();
    return tickets.filter(
      (t) =>
        (t.userId && t.userId === currentUser.id) ||
        (t.userEmail && t.userEmail.toLowerCase() === emailLower)
    );
  }, [tickets, currentUser]);

  const handleOpenAdmin = () => {
    navigateToAdmin();
  };

  const handleOpenAuth = () => {
    setAuthModalState({
      isOpen: true,
      mode: 'signin',
      reason: null,
      pendingCheckout: null,
    });
  };

  const handleOpenRegister = () => {
    setAuthModalState({
      isOpen: true,
      mode: 'signup',
      reason: null,
      pendingCheckout: null,
    });
  };

  const handleAuthenticated = (user: AuthUser) => {
    const pendingCheckout = authModalState.pendingCheckout;
    setCurrentUser(user);
    setAuthModalState({
      isOpen: false,
      mode: 'signin',
      reason: null,
      pendingCheckout: null,
    });

    if (user.role === 'admin' && (isAdminRoute || !pendingCheckout)) {
      setActiveFlow({ type: 'none' });
      setIsTicketsDrawerOpen(false);
      navigateToAdmin();
    } else if (pendingCheckout) {
      navigateToStore();
      setActiveFlow(pendingCheckout);
    }
  };

  const handleRequestLogout = () => {
    setIsLogoutConfirmOpen(true);
  };

  const handleConfirmLogout = () => {
    setIsLogoutConfirmOpen(false);
    setIsMapOpen(false);
    setCurrentUser(null);
    navigateToStore();
    setActiveFlow({ type: 'none' });
    setIsTicketsDrawerOpen(false);
    void signOutAccount().catch(() => {
      // Session cleared locally regardless
    });
  };

  // Protected /admin Backoffice route
  if (isAdminRoute) {
    if (authLoading) {
      return (
        <div className="min-h-screen bg-[#0B0D12] text-[#F5F5F7] flex items-center justify-center">
          <RefreshCw className="w-5 h-5 animate-spin text-[#9CA3AF]" />
        </div>
      );
    }

    if (!currentUser || currentUser.role !== 'admin') {
      return (
        <>
          <AdminAccessDenied
            currentUser={currentUser}
            onSignIn={() =>
              setAuthModalState({
                isOpen: true,
                mode: 'signin',
                reason: 'Sign in with an authorized administrator account.',
                pendingCheckout: null,
              })
            }
            onBackToStore={navigateToStore}
          />
          <AuthModal
            isOpen={authModalState.isOpen}
            initialMode={authModalState.mode}
            reason={authModalState.reason}
            onClose={() =>
              setAuthModalState({
                isOpen: false,
                mode: 'signin',
                reason: null,
                pendingCheckout: null,
              })
            }
            onAuthenticated={handleAuthenticated}
          />
        </>
      );
    }

    return (
      <>
        <Suspense fallback={<ViewLoadingFallback />}>
          <AdminDashboard
            currentUser={currentUser}
            movies={movies}
            tickets={tickets}
            operations={operations}
            dbMode={dataMode}
            dbLoading={isDbLoading}
            dbError={dbError}
            onRetrySync={() => refreshFromSupabase()}
            onExit={navigateToStore}
            onLogout={handleRequestLogout}
            onSaveShowtime={handleSaveShowtime}
            onDeleteShowtime={handleDeleteShowtime}
            onToggleBlockedSeat={handleToggleBlockedSeat}
            onClearStudioBlocks={handleClearStudioBlocks}
            onSaveConcession={handleSaveConcession}
            onDeleteConcession={handleDeleteConcession}
            onToggleConcessionStock={handleToggleConcessionStock}
            onAdjustConcessionStock={handleAdjustConcessionStock}
            onSavePromo={handleSavePromo}
            onTogglePromoActive={handleTogglePromoActive}
            onDeletePromo={handleDeletePromo}
            onCheckInTicket={handleCheckInTicket}
            onRefundTicket={handleRefundTicket}
            onTogglePinHero={handleTogglePinHero}
            onToggleHideMovie={handleToggleHideMovie}
          />
        </Suspense>
        <LogoutConfirmModal
          isOpen={isLogoutConfirmOpen}
          user={currentUser}
          onCancel={() => setIsLogoutConfirmOpen(false)}
          onConfirm={handleConfirmLogout}
        />
      </>
    );
  }

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div className="relative min-h-screen bg-[#0B0D12] text-[#F5F5F7] overflow-x-clip">
      {/* Subtle desaturated ambient backdrop glow (w300 WebP since heavily blurred) */}
      {activeFeaturedMovie?.backdropUrl && (
        <div
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
          aria-hidden="true"
        >
          <PosterImage
            key={activeFeaturedMovie.id}
            src={activeFeaturedMovie.backdropUrl}
            alt=""
            variant="backdrop"
            slot="ambient-backdrop"
            loading="eager"
            fetchPriority="low"
            decoding="async"
            className="w-full h-full bg-transparent"
            imgClassName="blur-[120px] saturate-[0.35] opacity-[0.18] scale-125 transition-opacity duration-1000"
          />
          <div className="absolute inset-0 bg-[#0B0D12]/65" />
        </div>
      )}

      {/* Floating Glass Navbar */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q.trim() && isMapOpen) {
            setIsMapOpen(false);
          }
        }}
        selectedCity={selectedCity}
        onSelectCity={(city) => {
          setSelectedCity(city);
        }}
        onOpenTheaterMap={() => {
          setActiveFlow({ type: 'none' });
          setIsMapOpen((prev) => !prev);
        }}
        isMapOpen={isMapOpen}
        onOpenTickets={() => setIsTicketsDrawerOpen(true)}
        onOpenAdmin={handleOpenAdmin}
        onOpenAuth={handleOpenAuth}
        onOpenRegister={handleOpenRegister}
        onLogout={handleRequestLogout}
        currentUser={currentUser}
        ticketCount={myTickets.length}
        onBrandClick={handleBrandClick}
      />

      {isMapOpen ? (
        <Suspense fallback={<ViewLoadingFallback />}>
          <TheaterMapView
            selectedCity={selectedCity}
            onSelectCity={(city) => setSelectedCity(city)}
            movies={visibleCatalogMovies}
            customShowtimes={operations.customShowtimes}
            deletedShowtimeIds={operations.deletedShowtimeIds}
            userLocation={userLocation}
            onUserLocationChange={setUserLocation}
            onClose={() => setIsMapOpen(false)}
            onBookAtTheater={(movie, date, theater, showtime) => {
              setSelectedCity(theater.city);
              setIsMapOpen(false);
              setSeatConflictNotice(null);
              setActiveFlow({
                type: 'seats',
                movie,
                date,
                theater,
                showtime,
              });
            }}
          />
        </Suspense>
      ) : (
        <main className="relative z-10">
          {isSearching ? (
            <section
              aria-label="Search results"
              className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-20 sm:pb-24"
            >
              <div className="mb-8">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F7]">
                  Search results
                </h2>
                <p className="mt-1.5 text-sm text-[#9CA3AF] tabular-nums">
                  {searchMatchedMovies.length} film
                  {searchMatchedMovies.length === 1 ? '' : 's'} matching “{searchQuery.trim()}”
                </p>
              </div>

              {searchMatchedMovies.length === 0 ? (
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 px-6 py-16 text-center">
                  <Search className="w-8 h-8 text-white/25 mx-auto mb-3" strokeWidth={1.5} />
                  <p className="font-display text-base font-medium text-[#F5F5F7]">
                    No films matched your search
                  </p>
                  <p className="mt-1.5 text-sm text-[#9CA3AF]">
                    Try a different title, genre, or format like IMAX.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mt-5 h-10 px-5 rounded-xl bg-white/[0.08] border border-white/12 text-xs font-medium text-[#F5F5F7] hover:bg-white/[0.14] transition-colors cursor-pointer"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                  {searchMatchedMovies.map((movie, index) => (
                    <MovieCard
                      key={movie.id}
                      movie={movie}
                      priority={index < 5}
                      onSelect={handleOpenMovie}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : (
            <>
              {/* Editorial Hero Banner */}
              {activeFeaturedMovie && (
                <HeroBanner
                  movie={activeFeaturedMovie}
                  featuredMovies={featuredMovies}
                  activeIndex={featuredIndex % Math.max(1, featuredMovies.length)}
                  onSelectFeatured={setFeaturedIndex}
                  onBookTickets={handleOpenMovie}
                  onWatchTrailer={handleWatchTrailer}
                />
              )}

              {/* Applied Promo Active Indicator */}
              {appliedPromoCode && (
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
                  <div className="rounded-xl bg-white/[0.04] backdrop-blur-xl border border-white/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Tag className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                      <span className="text-[#D1D5DB] truncate">
                        Promo{' '}
                        <span className="font-mono font-semibold text-[#F5F5F7]">
                          {appliedPromoCode}
                        </span>{' '}
                        is ready — it will auto-apply at Checkout.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAppliedPromoCode(null)}
                      aria-label="Clear applied promo"
                      className="inline-flex items-center gap-1 text-[#9CA3AF] hover:text-white transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Clear</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 1. Now Showing Grid */}
              <section
                id="now-showing"
                aria-label="Now Showing"
                className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-8 sm:pb-12 scroll-mt-24"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F7]">
                      Now Showing
                    </h2>
                    <p className="mt-1.5 text-sm text-[#9CA3AF] flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#E5A93C]" />
                      <span>
                        Playing across {selectedCity} cinemas ·{' '}
                        <span className="tabular-nums">{nowShowingMovies.length}</span> titles
                      </span>
                      {isSyncing && (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#9CA3AF] ml-1" />
                      )}
                    </p>
                  </div>

                  {/* Quick Section Jump Navigation */}
                  <nav
                    aria-label="Home sections"
                    className="flex items-center gap-4 text-xs sm:text-sm text-[#9CA3AF] self-start sm:self-end"
                  >
                    <a
                      href="#partner-deals"
                      className="hover:text-[#F5F5F7] transition-colors whitespace-nowrap"
                    >
                      Partner Deals
                    </a>
                    <span aria-hidden="true" className="text-white/20">
                      ·
                    </span>
                    <a
                      href="#food-drinks"
                      className="hover:text-[#F5F5F7] transition-colors whitespace-nowrap"
                    >
                      Food &amp; Drinks
                    </a>
                    <span aria-hidden="true" className="text-white/20">
                      ·
                    </span>
                    <a
                      href="#coming-soon"
                      className="hover:text-[#F5F5F7] transition-colors whitespace-nowrap"
                    >
                      Coming Soon ({comingSoonMovies.length})
                    </a>
                  </nav>
                </div>

                {nowShowingMovies.length === 0 ? (
                  <div className="rounded-2xl bg-white/[0.03] border border-white/10 px-6 py-16 text-center">
                    <Search className="w-8 h-8 text-white/25 mx-auto mb-3" strokeWidth={1.5} />
                    <p className="font-display text-base font-medium text-[#F5F5F7]">
                      No films visible in Now Showing
                    </p>
                    <p className="mt-1.5 text-sm text-[#9CA3AF]">
                      Show titles from KINO Backoffice to display them here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                    {nowShowingMovies.map((movie, index) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        priority={index < 5}
                        onSelect={handleOpenMovie}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* 2. Partner Deals Horizontal Banner Carousel */}
              <PartnerDealsSection
                promos={operations.promos}
                appliedPromoCode={appliedPromoCode}
                onSelectPromo={(promo) =>
                  setPromoModalState({ isOpen: true, mode: 'detail', promo })
                }
                onViewAll={() =>
                  setPromoModalState({ isOpen: true, mode: 'all', promo: null })
                }
              />

              {/* 3. Food & Drinks Full-Width Spotlight Banner */}
              <FoodDrinksSpotlight
                concessions={operations.concessions}
                preselectedConcessions={preselectedConcessions}
                onOpenMenu={() => setIsFoodMenuModalOpen(true)}
              />

              {/* 4. Coming Soon Section */}
              <section
                id="coming-soon"
                aria-label="Coming Soon"
                className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-20 sm:pb-24 scroll-mt-24"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F7]">
                      Coming Soon
                    </h2>
                    <p className="mt-1.5 text-sm text-[#9CA3AF] flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#E5A93C]" />
                      <span>
                        Upcoming theatrical releases arriving in {selectedCity} ·{' '}
                        <span className="tabular-nums">{comingSoonMovies.length}</span> titles
                      </span>
                    </p>
                  </div>
                </div>

                {comingSoonMovies.length === 0 ? (
                  <div className="rounded-2xl bg-white/[0.03] border border-white/10 px-6 py-14 text-center">
                    <p className="font-display text-base font-medium text-[#F5F5F7]">
                      No upcoming titles scheduled yet
                    </p>
                    <p className="mt-1.5 text-sm text-[#9CA3AF]">
                      Check back soon for the next theatrical slate.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
                    {comingSoonMovies.map((movie) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        priority={false}
                        onSelect={handleOpenMovie}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      )}

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-white/8 bg-[#0B0D12]/60 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9CA3AF]">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold tracking-[0.14em] text-[#F5F5F7]">
              KINO
            </span>
            <span aria-hidden="true" className="text-white/20">
              ·
            </span>
            <span>{selectedCity} · Indonesia Cinema Ticketing</span>
          </div>

          {currentUser && (
            <button
              type="button"
              onClick={() => setIsTicketsDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#F5F5F7] transition-colors cursor-pointer"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>My Tickets</span>
            </button>
          )}
        </div>
      </footer>

      {/* Active Booking Flow Overlays */}
      {activeFlow.type === 'showtimes' && (
        <ShowtimeModal
          movie={activeFlow.movie}
          selectedCity={selectedCity}
          userLocation={userLocation}
          customShowtimes={operations.customShowtimes}
          deletedShowtimeIds={operations.deletedShowtimeIds}
          isLoadingDetails={loadingMovieDetailId === activeFlow.movie.id}
          onClose={() => setActiveFlow({ type: 'none' })}
          onWatchTrailer={handleWatchTrailer}
          onSelectShowtime={(date, theater, showtime) => {
            setSeatConflictNotice(null);
            setActiveFlow({
              type: 'seats',
              movie: activeFlow.movie,
              date,
              theater,
              showtime,
            });
          }}
        />
      )}

      {activeFlow.type === 'seats' && (
        <SeatSelector
          movie={activeFlow.movie}
          date={activeFlow.date}
          theater={activeFlow.theater}
          showtime={activeFlow.showtime}
          blockedSeatIds={activeBlockedSeatIds}
          bookedSeatIds={activeBookedSeatIds}
          initialSeats={activeFlow.initialSeats}
          isLoadingSeats={seatLoading}
          conflictNotice={seatConflictNotice}
          onDismissConflict={() => setSeatConflictNotice(null)}
          onBack={() => {
            setSeatConflictNotice(null);
            setActiveFlow({ type: 'showtimes', movie: activeFlow.movie });
          }}
          onClose={() => {
            setSeatConflictNotice(null);
            setActiveFlow({ type: 'none' });
          }}
          onContinue={(seats) => {
            setSeatConflictNotice(null);
            setActiveFlow({
              type: 'concessions',
              movie: activeFlow.movie,
              date: activeFlow.date,
              theater: activeFlow.theater,
              showtime: activeFlow.showtime,
              seats,
              initialConcessions: preselectedConcessions,
            });
          }}
        />
      )}

      {activeFlow.type === 'concessions' && (
        <ConcessionModal
          movie={activeFlow.movie}
          date={activeFlow.date}
          theater={activeFlow.theater}
          showtime={activeFlow.showtime}
          seats={activeFlow.seats}
          concessionItems={operations.concessions}
          initialOrder={activeFlow.initialConcessions}
          onBack={() =>
            setActiveFlow({
              type: 'seats',
              movie: activeFlow.movie,
              date: activeFlow.date,
              theater: activeFlow.theater,
              showtime: activeFlow.showtime,
              initialSeats: activeFlow.seats,
            })
          }
          onClose={() => setActiveFlow({ type: 'none' })}
          onContinue={(concessions) => {
            const nextCheckout: Extract<ActiveFlow, { type: 'checkout' }> = {
              type: 'checkout',
              movie: activeFlow.movie,
              date: activeFlow.date,
              theater: activeFlow.theater,
              showtime: activeFlow.showtime,
              seats: activeFlow.seats,
              concessions,
            };

            if (!currentUser) {
              setAuthModalState({
                isOpen: true,
                mode: 'signin',
                reason: 'Sign in or create an account to complete your ticket booking.',
                pendingCheckout: nextCheckout,
              });
              return;
            }

            setActiveFlow(nextCheckout);
          }}
        />
      )}

      {activeFlow.type === 'checkout' && (
        <CheckoutModal
          movie={activeFlow.movie}
          date={activeFlow.date}
          theater={activeFlow.theater}
          showtime={activeFlow.showtime}
          seats={activeFlow.seats}
          concessions={activeFlow.concessions}
          promos={operations.promos}
          initialPromoCode={appliedPromoCode}
          onPromoCodeChange={setAppliedPromoCode}
          onBack={() =>
            setActiveFlow({
              type: 'concessions',
              movie: activeFlow.movie,
              date: activeFlow.date,
              theater: activeFlow.theater,
              showtime: activeFlow.showtime,
              seats: activeFlow.seats,
              initialConcessions: activeFlow.concessions,
            })
          }
          onClose={() => setActiveFlow({ type: 'none' })}
          onConfirm={handleConfirmBooking}
        />
      )}

      {activeFlow.type === 'ticket' && (
        <TicketPass
          ticket={activeFlow.ticket}
          isNew={isNewTicket}
          onClose={() => {
            setIsNewTicket(false);
            setActiveFlow({ type: 'none' });
          }}
          onOpenMyTickets={() => {
            setIsNewTicket(false);
            setActiveFlow({ type: 'none' });
            setIsTicketsDrawerOpen(true);
          }}
        />
      )}

      {/* Trailer Lightbox (code-split) */}
      {trailerMovie && (
        <Suspense fallback={<ViewLoadingFallback fullscreen={false} />}>
          <TrailerModal movie={trailerMovie} onClose={() => setTrailerMovie(null)} />
        </Suspense>
      )}

      {/* My Tickets Drawer (scoped to signed-in user) */}
      <MyTicketsDrawer
        isOpen={isTicketsDrawerOpen}
        tickets={myTickets}
        onClose={() => setIsTicketsDrawerOpen(false)}
        onSelectTicket={(ticket) => {
          setIsTicketsDrawerOpen(false);
          setIsNewTicket(false);
          setActiveFlow({ type: 'ticket', ticket });
        }}
        onRemoveTicket={handleRemoveTicket}
      />

      {/* Auth Modal (Email & Password — Supabase Auth) */}
      <AuthModal
        isOpen={authModalState.isOpen}
        initialMode={authModalState.mode}
        reason={authModalState.reason}
        onClose={() =>
          setAuthModalState({
            isOpen: false,
            mode: 'signin',
            reason: null,
            pendingCheckout: null,
          })
        }
        onAuthenticated={handleAuthenticated}
      />

      {/* Partner Deal Detail / All Deals Modal */}
      {promoModalState.isOpen && (
        <PromoDetailModal
          mode={promoModalState.mode}
          promo={promoModalState.promo}
          promos={operations.promos}
          appliedPromoCode={appliedPromoCode}
          onSelectPromo={(promo) =>
            setPromoModalState({ isOpen: true, mode: 'detail', promo })
          }
          onUsePromo={handleUsePromoFromModal}
          onClose={() =>
            setPromoModalState({ isOpen: false, mode: 'detail', promo: null })
          }
        />
      )}

      {/* Standalone Food & Drinks Menu Modal (synced with Supabase fnb_items / operations.concessions) */}
      {isFoodMenuModalOpen && (
        <FoodMenuExplorerModal
          concessionItems={operations.concessions}
          initialOrder={preselectedConcessions}
          onSavePreorder={(items, scrollToMovies) => {
            setPreselectedConcessions(items);
            setIsFoodMenuModalOpen(false);
            if (scrollToMovies) {
              const nowShowingEl = document.getElementById('now-showing');
              if (nowShowingEl) {
                nowShowingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }
          }}
          onClose={() => setIsFoodMenuModalOpen(false)}
        />
      )}

      {/* Logout Confirmation Modal */}
      <LogoutConfirmModal
        isOpen={isLogoutConfirmOpen}
        user={currentUser}
        onCancel={() => setIsLogoutConfirmOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
}
