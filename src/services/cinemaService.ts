import {
  BookedTicket,
  ConcessionCategory,
  ConcessionItem,
  ConcessionOrderItem,
  ManagedShowtime,
  Movie,
  MovieFormat,
  OperationsState,
  PaymentMethod,
  TicketStatus,
} from '../types';
import { getSupabaseClient } from '../lib/supabase';
import { TOTAL_SEATS_CAPACITY, INDONESIA_THEATERS } from '../data/movies';
import { DEFAULT_CONCESSIONS, makeStudioKey } from '../data/operations';

export class SeatConflictError extends Error {
  conflictingSeats: string[];

  constructor(conflictingSeats: string[]) {
    super(
      `Kursi ${conflictingSeats.join(', ')} baru saja dipesan atau diblokir. Silakan pilih kursi lain.`
    );
    this.name = 'SeatConflictError';
    this.conflictingSeats = conflictingSeats;
  }
}

export interface CinemaSnapshot {
  mode: 'supabase' | 'local';
  operations: OperationsState;
  tickets: BookedTicket[];
}

function toIsoStartTime(dateKey: string, time: string): string {
  // Store in WIB (+07:00) so Yogyakarta local schedule matches cleanly
  const safeTime = /^\d{2}:\d{2}$/.test(time) ? time : '19:00';
  return `${dateKey}T${safeTime}:00+07:00`;
}

function parseWibDateAndTime(isoString: string): { dateKey: string; time: string; dateLabel: string } {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { dateKey: isoString.slice(0, 10), time: '19:00', dateLabel: isoString.slice(0, 10) };
  }
  const wibFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const labelFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return {
    dateKey: wibFormatter.format(date),
    time: timeFormatter.format(date),
    dateLabel: labelFormatter.format(date).replace(',', ''),
  };
}

function parseStudioNumber(studioId: string): number {
  const match = studioId.match(/studio-(\d+)$/);
  return match ? Number(match[1]) : 1;
}

function parseTheaterIdFromStudio(studioId: string): string {
  return studioId.replace(/-studio-\d+$/, '');
}

export async function ensureMovieInSupabase(movie: Movie): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('movies').upsert(
    {
      tmdb_id: movie.id,
      title: movie.title,
    },
    { onConflict: 'tmdb_id', ignoreDuplicates: true }
  );
  if (error) {
    throw new Error(error.message || 'Gagal menyinkronkan film ke Supabase.');
  }
}

export async function ensureShowtimeInSupabase(params: {
  showtimeId: string;
  movie: Movie;
  theaterId: string;
  studio: number;
  format: MovieFormat;
  dateKey: string;
  time: string;
  priceIdr: number;
}): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await ensureMovieInSupabase(params.movie);
  const studioId = makeStudioKey(params.theaterId, params.studio);
  const { error: studioErr } = await client.from('studios').upsert(
    {
      id: studioId,
      theater_id: params.theaterId,
      name: `Studio ${params.studio}`,
      format: params.format,
      rows: 8,
      cols: 10,
    },
    { onConflict: 'id', ignoreDuplicates: true }
  );
  if (studioErr) {
    throw new Error(studioErr.message || 'Gagal menyinkronkan studio ke Supabase.');
  }

  const { error: showtimeErr } = await client.from('showtimes').upsert(
    {
      id: params.showtimeId,
      movie_id: params.movie.id,
      studio_id: studioId,
      start_time: toIsoStartTime(params.dateKey, params.time),
      price: params.priceIdr,
    },
    { onConflict: 'id' }
  );
  if (showtimeErr) {
    throw new Error(showtimeErr.message || 'Gagal menyinkronkan jadwal ke Supabase.');
  }
}

export async function loadSupabaseSnapshot(
  movies: Movie[],
  fallbackOperations: OperationsState,
  fallbackTickets: BookedTicket[]
): Promise<CinemaSnapshot> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      mode: 'local',
      operations: fallbackOperations,
      tickets: fallbackTickets,
    };
  }

  const [moviesRes, showtimesRes, blocksRes, fnbRes, bookingsResInitial, seatsRes, bookingFnbsRes, studiosRes] =
    await Promise.all([
      client.from('movies').select('tmdb_id, title, is_hero, is_hidden'),
      client.from('showtimes').select('id, movie_id, studio_id, start_time, price'),
      client.from('seat_blocks').select('studio_id, seat_code'),
      client.from('fnb_items').select('id, name, category, price, stock, is_available').order('category'),
      client
        .from('bookings')
        .select('id, booking_code, showtime_id, user_id, user_email, total_price, payment_method, status, created_at')
        .order('created_at', { ascending: false }),
      client.from('booking_seats').select('booking_id, seat_code'),
      client.from('booking_fnbs').select('booking_id, fnb_item_id, qty, price_at_purchase'),
      client.from('studios').select('id, theater_id, name, format'),
    ]);

  // Backwards-compatible retry if older bookings table does not yet have user_id/user_email
  let bookingsData: Array<{
    id: string;
    booking_code: string;
    showtime_id: string;
    user_id?: string | null;
    user_email?: string | null;
    total_price: number;
    payment_method: string;
    status: string;
    created_at: string;
  }> | null = bookingsResInitial.data;
  let bookingsError = bookingsResInitial.error;

  if (
    bookingsError &&
    (bookingsError.code === '42703' ||
      String(bookingsError.message || '').toLowerCase().includes('user_id') ||
      String(bookingsError.message || '').toLowerCase().includes('user_email'))
  ) {
    const retry = await client
      .from('bookings')
      .select('id, booking_code, showtime_id, total_price, payment_method, status, created_at')
      .order('created_at', { ascending: false });
    bookingsData = retry.data;
    bookingsError = retry.error;
  }

  const anyError =
    moviesRes.error ||
    showtimesRes.error ||
    blocksRes.error ||
    fnbRes.error ||
    bookingsError ||
    seatsRes.error ||
    bookingFnbsRes.error ||
    studiosRes.error;

  if (anyError) {
    throw new Error(anyError.message || 'Gagal memuat data dari Supabase.');
  }

  // Visibility overrides
  let pinnedHeroMovieId: number | null = null;
  const hiddenMovieIds: number[] = [];
  for (const row of moviesRes.data || []) {
    if (row.is_hero && pinnedHeroMovieId === null) pinnedHeroMovieId = row.tmdb_id;
    if (row.is_hidden) hiddenMovieIds.push(row.tmdb_id);
  }

  // Studio map for format lookup
  const studioMap = new Map<string, { theaterId: string; format: MovieFormat }>();
  for (const st of studiosRes.data || []) {
    studioMap.set(st.id, {
      theaterId: st.theater_id,
      format: (st.format as MovieFormat) || '2D',
    });
  }

  // Showtimes
  const customShowtimes: ManagedShowtime[] = (showtimesRes.data || []).map((row) => {
    const parsed = parseWibDateAndTime(row.start_time);
    const studioMeta = studioMap.get(row.studio_id);
    return {
      id: row.id,
      movieId: row.movie_id,
      theaterId: studioMeta?.theaterId || parseTheaterIdFromStudio(row.studio_id),
      studio: parseStudioNumber(row.studio_id),
      format: studioMeta?.format || '2D',
      dateKey: parsed.dateKey,
      time: parsed.time,
      priceIdr: Number(row.price) || 45000,
      seatsAvailable: TOTAL_SEATS_CAPACITY,
      isCustom: true,
    };
  });

  // Seat blocks
  const blockedSeatsByStudio: Record<string, string[]> = {};
  for (const row of blocksRes.data || []) {
    if (!blockedSeatsByStudio[row.studio_id]) blockedSeatsByStudio[row.studio_id] = [];
    blockedSeatsByStudio[row.studio_id].push(row.seat_code);
  }

  // F&B items
  const concessions: ConcessionItem[] =
    (fnbRes.data || []).length > 0
      ? (fnbRes.data || []).map((row) => ({
          id: row.id,
          name: row.name,
          category: row.category as ConcessionCategory,
          priceIdr: Number(row.price) || 0,
          stock: Number(row.stock) || 0,
          inStock: Boolean(row.is_available) && Number(row.stock) > 0,
        }))
      : DEFAULT_CONCESSIONS;

  const fnbMap = new Map(concessions.map((c) => [c.id, c]));
  const movieMap = new Map(movies.map((m) => [m.id, m]));
  const showtimeMap = new Map(customShowtimes.map((s) => [s.id, s]));
  const theaterMap = new Map(INDONESIA_THEATERS.map((t) => [t.id, t]));

  // Group booking_seats and booking_fnbs by booking_id
  const seatsByBooking = new Map<string, string[]>();
  for (const bs of seatsRes.data || []) {
    const arr = seatsByBooking.get(bs.booking_id) || [];
    arr.push(bs.seat_code);
    seatsByBooking.set(bs.booking_id, arr);
  }

  const fnbsByBooking = new Map<string, ConcessionOrderItem[]>();
  for (const bf of bookingFnbsRes.data || []) {
    const fnb = fnbMap.get(bf.fnb_item_id);
    const arr = fnbsByBooking.get(bf.booking_id) || [];
    arr.push({
      itemId: bf.fnb_item_id,
      name: fnb?.name || bf.fnb_item_id,
      category: fnb?.category || 'Snacks',
      quantity: Number(bf.qty) || 1,
      unitPriceIdr: Number(bf.price_at_purchase) || 0,
    });
    fnbsByBooking.set(bf.booking_id, arr);
  }

  const tickets: BookedTicket[] = (bookingsData || []).map((b) => {
    const st = showtimeMap.get(b.showtime_id);
    const mv = st ? movieMap.get(st.movieId) : undefined;
    const th = st ? theaterMap.get(st.theaterId) : undefined;
    const seats = seatsByBooking.get(b.id) || [];
    const orderFnbs = fnbsByBooking.get(b.id) || [];
    const concessionsSubtotalIdr = orderFnbs.reduce(
      (sum, item) => sum + item.unitPriceIdr * item.quantity,
      0
    );
    const serviceFeeIdr = seats.length * 3000;
    const subtotalIdr = Math.max(0, Number(b.total_price) - concessionsSubtotalIdr - serviceFeeIdr);
    const parsedTime = st
      ? { dateKey: st.dateKey, time: st.time, dateLabel: parseWibDateAndTime(toIsoStartTime(st.dateKey, st.time)).dateLabel }
      : parseWibDateAndTime(b.created_at);

    return {
      id: b.id,
      bookingCode: b.booking_code,
      bookedAt: b.created_at,
      movieId: st?.movieId || 0,
      movieTitle: mv?.title || 'Film',
      posterUrl: mv?.posterUrl || '',
      backdropUrl: mv?.backdropUrl || '',
      ageRating: mv?.ageRating || '13+',
      runtimeMinutes: mv?.runtimeMinutes || 120,
      theaterId: st?.theaterId,
      theaterName: th?.name || st?.theaterId || 'Yogyakarta Cinema',
      theaterArea: th?.area || 'Yogyakarta',
      studio: st?.studio || 1,
      format: st?.format || '2D',
      dateLabel: parsedTime.dateLabel,
      dateKey: parsedTime.dateKey,
      time: parsedTime.time,
      seats,
      hasVipSeat: seats.some((s) => s.startsWith('H')),
      concessions: orderFnbs,
      paymentMethod: (b.payment_method as PaymentMethod) || 'QRIS',
      subtotalIdr,
      concessionsSubtotalIdr,
      serviceFeeIdr,
      totalIdr: Number(b.total_price) || 0,
      status: (b.status as TicketStatus) || 'Paid',
      userId: b.user_id || undefined,
      userEmail: b.user_email || undefined,
    };
  });

  return {
    mode: 'supabase',
    operations: {
      customShowtimes,
      deletedShowtimeIds: fallbackOperations.deletedShowtimeIds,
      blockedSeatsByStudio,
      concessions,
      visibility: {
        pinnedHeroMovieId,
        hiddenMovieIds,
      },
      promos: fallbackOperations.promos,
    },
    tickets,
  };
}

export async function fetchLiveSeatState(
  showtimeId: string,
  studioId: string
): Promise<{ bookedSeatIds: string[]; blockedSeatIds: string[] } | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const [blocksRes, bookingsRes] = await Promise.all([
    client.from('seat_blocks').select('seat_code').eq('studio_id', studioId),
    client
      .from('bookings')
      .select('id, status')
      .eq('showtime_id', showtimeId)
      .neq('status', 'Refunded'),
  ]);

  if (blocksRes.error || bookingsRes.error) {
    return null;
  }

  const bookingIds = (bookingsRes.data || []).map((b) => b.id);
  let bookedSeatIds: string[] = [];

  if (bookingIds.length > 0) {
    const seatsRes = await client
      .from('booking_seats')
      .select('seat_code')
      .in('booking_id', bookingIds);
    if (!seatsRes.error) {
      bookedSeatIds = (seatsRes.data || []).map((s) => s.seat_code);
    }
  }

  return {
    bookedSeatIds,
    blockedSeatIds: (blocksRes.data || []).map((r) => r.seat_code),
  };
}

export async function createBookingInSupabase(params: {
  ticket: BookedTicket;
  movie: Movie;
  theaterId: string;
  showtimeId: string;
}): Promise<BookedTicket> {
  const client = getSupabaseClient();
  if (!client) return params.ticket;

  const studioId = makeStudioKey(params.theaterId, params.ticket.studio);

  // Ensure parent movie/studio/showtime records exist before booking FK insert
  await ensureShowtimeInSupabase({
    showtimeId: params.showtimeId,
    movie: params.movie,
    theaterId: params.theaterId,
    studio: params.ticket.studio,
    format: params.ticket.format,
    dateKey: params.ticket.dateKey,
    time: params.ticket.time,
    priceIdr:
      params.ticket.seats.length > 0
        ? Math.round(params.ticket.subtotalIdr / params.ticket.seats.length)
        : 50000,
  });

  // Anti Double-Booking verification right before insert
  const liveSeats = await fetchLiveSeatState(params.showtimeId, studioId);
  if (liveSeats) {
    const unavailable = new Set([
      ...liveSeats.bookedSeatIds,
      ...liveSeats.blockedSeatIds,
    ]);
    const conflicts = params.ticket.seats.filter((code) => unavailable.has(code));
    if (conflicts.length > 0) {
      throw new SeatConflictError(conflicts);
    }
  }

  // Insert booking row (attaching authenticated user_id and user_email when available)
  const basePayload = {
    booking_code: params.ticket.bookingCode,
    showtime_id: params.showtimeId,
    total_price: params.ticket.totalIdr,
    payment_method: params.ticket.paymentMethod,
    status: 'Paid',
  };

  let { data: insertedBooking, error: bookingErr } = await client
    .from('bookings')
    .insert({
      ...basePayload,
      user_id: params.ticket.userId || null,
      user_email: params.ticket.userEmail || null,
    })
    .select('id, created_at')
    .single();

  if (
    bookingErr &&
    (bookingErr.code === 'PGRST204' ||
      bookingErr.code === '42703' ||
      String(bookingErr.message || '').toLowerCase().includes('user_id') ||
      String(bookingErr.message || '').toLowerCase().includes('user_email'))
  ) {
    const retry = await client
      .from('bookings')
      .insert(basePayload)
      .select('id, created_at')
      .single();
    insertedBooking = retry.data;
    bookingErr = retry.error;
  }

  if (bookingErr || !insertedBooking) {
    throw new Error(bookingErr?.message || 'Gagal menyimpan booking ke Supabase.');
  }

  // Insert booked seats
  const seatRows = params.ticket.seats.map((seatCode) => ({
    booking_id: insertedBooking.id,
    seat_code: seatCode,
  }));
  const { error: seatsErr } = await client.from('booking_seats').insert(seatRows);
  if (seatsErr) {
    throw new Error(seatsErr.message || 'Gagal menyimpan kursi ke Supabase.');
  }

  // Insert ordered F&Bs and decrement stock
  const orderedFnbs = params.ticket.concessions || [];
  if (orderedFnbs.length > 0) {
    const fnbRows = orderedFnbs.map((item) => ({
      booking_id: insertedBooking.id,
      fnb_item_id: item.itemId,
      qty: item.quantity,
      price_at_purchase: item.unitPriceIdr,
    }));
    const { error: fnbInsertErr } = await client.from('booking_fnbs').insert(fnbRows);
    if (fnbInsertErr) {
      throw new Error(fnbInsertErr.message || 'Gagal menyimpan F&B ke Supabase.');
    }

    for (const item of orderedFnbs) {
      const { data: current } = await client
        .from('fnb_items')
        .select('stock')
        .eq('id', item.itemId)
        .single();
      if (current) {
        const nextStock = Math.max(0, Number(current.stock) - item.quantity);
        await client
          .from('fnb_items')
          .update({
            stock: nextStock,
            is_available: nextStock > 0,
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.itemId);
      }
    }
  }

  return {
    ...params.ticket,
    id: insertedBooking.id,
    bookedAt: insertedBooking.created_at,
  };
}

// --- Admin CRUD operations mirrored directly to Supabase when live ---

export async function upsertShowtimeInSupabase(
  showtime: ManagedShowtime,
  movie: Movie
): Promise<void> {
  await ensureShowtimeInSupabase({
    showtimeId: showtime.id,
    movie,
    theaterId: showtime.theaterId,
    studio: showtime.studio,
    format: showtime.format,
    dateKey: showtime.dateKey,
    time: showtime.time,
    priceIdr: showtime.priceIdr,
  });
}

export async function deleteShowtimeInSupabase(showtimeId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('showtimes').delete().eq('id', showtimeId);
  if (error) {
    throw new Error(error.message || 'Gagal menghapus jadwal di Supabase.');
  }
}

export async function setSeatBlockInSupabase(
  studioId: string,
  seatCode: string,
  blocked: boolean
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  if (blocked) {
    const { error } = await client.from('seat_blocks').upsert(
      { studio_id: studioId, seat_code: seatCode, reason: 'Maintenance' },
      { onConflict: 'studio_id,seat_code' }
    );
    if (error) {
      throw new Error(error.message || 'Gagal memblokir kursi di Supabase.');
    }
  } else {
    const { error } = await client
      .from('seat_blocks')
      .delete()
      .eq('studio_id', studioId)
      .eq('seat_code', seatCode);
    if (error) {
      throw new Error(error.message || 'Gagal membuka blokir kursi di Supabase.');
    }
  }
}

export async function clearStudioBlocksInSupabase(studioId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('seat_blocks').delete().eq('studio_id', studioId);
  if (error) {
    throw new Error(error.message || 'Gagal mereset blokir kursi di Supabase.');
  }
}

export async function upsertFnbInSupabase(item: ConcessionItem): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('fnb_items').upsert(
    {
      id: item.id,
      name: item.name,
      category: item.category,
      price: item.priceIdr,
      stock: item.stock,
      is_available: item.inStock && item.stock > 0,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
  if (error) {
    throw new Error(error.message || 'Gagal menyimpan item F&B ke Supabase.');
  }
}

export async function deleteFnbInSupabase(itemId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('fnb_items').delete().eq('id', itemId);
  if (error) {
    throw new Error(error.message || 'Gagal menghapus item F&B di Supabase.');
  }
}

export async function updateMovieVisibilityInSupabase(
  movie: Movie,
  isHero: boolean,
  isHidden: boolean
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  if (isHero) {
    const { error: resetErr } = await client
      .from('movies')
      .update({ is_hero: false })
      .eq('is_hero', true);
    if (resetErr) {
      throw new Error(resetErr.message || 'Gagal memperbarui hero banner di Supabase.');
    }
  }

  const { error } = await client.from('movies').upsert(
    {
      tmdb_id: movie.id,
      title: movie.title,
      is_hero: isHero,
      is_hidden: isHidden,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'tmdb_id' }
  );
  if (error) {
    throw new Error(error.message || 'Gagal memperbarui visibilitas film di Supabase.');
  }
}

export async function updateBookingStatusInSupabase(
  bookingCode: string,
  status: TicketStatus,
  restoreFnbs?: ConcessionOrderItem[]
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const { error } = await client
    .from('bookings')
    .update({ status })
    .eq('booking_code', bookingCode);
  if (error) {
    throw new Error(error.message || 'Gagal memperbarui status booking di Supabase.');
  }

  if (status === 'Refunded' && restoreFnbs && restoreFnbs.length > 0) {
    for (const item of restoreFnbs) {
      const { data: current } = await client
        .from('fnb_items')
        .select('stock')
        .eq('id', item.itemId)
        .single();
      if (current) {
        const nextStock = Number(current.stock) + item.quantity;
        const { error: restoreErr } = await client
          .from('fnb_items')
          .update({
            stock: nextStock,
            is_available: nextStock > 0,
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.itemId);
        if (restoreErr) {
          throw new Error(restoreErr.message || 'Gagal mengembalikan stok F&B.');
        }
      }
    }
  }
}
