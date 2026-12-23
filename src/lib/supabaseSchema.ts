export const REQUIRED_SUPABASE_TABLES = [
  'movies',
  'theaters',
  'studios',
  'showtimes',
  'seat_blocks',
  'fnb_items',
  'bookings',
  'booking_seats',
  'booking_fnbs',
] as const;

export const SUPABASE_SQL_SETUP_SCRIPT = `-- KINO Cinema Ticketing — Supabase PostgreSQL Setup Script
-- Jalankan script ini sekali di Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- 1. Movies (TMDB overrides & hero visibility)
create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  tmdb_id integer unique not null,
  title text not null,
  is_hero boolean not null default false,
  is_hidden boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. Theaters (Nationwide Indonesia)
create table if not exists public.theaters (
  id text primary key,
  name text not null,
  city text not null default 'Yogyakarta',
  address text,
  lat double precision,
  lng double precision
);

-- 3. Studios
create table if not exists public.studios (
  id text primary key,
  theater_id text not null references public.theaters(id) on delete cascade,
  name text not null,
  format text not null default '2D',
  rows integer not null default 8,
  cols integer not null default 10
);

-- 4. Showtimes
create table if not exists public.showtimes (
  id text primary key,
  movie_id integer not null references public.movies(tmdb_id) on delete cascade,
  studio_id text not null references public.studios(id) on delete cascade,
  start_time timestamptz not null,
  price integer not null check (price >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_showtimes_movie_start
  on public.showtimes (movie_id, start_time);

-- 5. Seat Blocks (Maintenance)
create table if not exists public.seat_blocks (
  id uuid primary key default gen_random_uuid(),
  studio_id text not null references public.studios(id) on delete cascade,
  seat_code text not null,
  reason text not null default 'Maintenance',
  created_at timestamptz not null default now(),
  unique (studio_id, seat_code)
);

-- 6. F&B Items
create table if not exists public.fnb_items (
  id text primary key,
  name text not null,
  category text not null check (category in ('Popcorn', 'Drinks', 'Combos', 'Snacks')),
  price integer not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  is_available boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 7. Bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text unique not null,
  showtime_id text not null references public.showtimes(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  user_email text,
  total_price integer not null check (total_price >= 0),
  payment_method text not null default 'QRIS',
  status text not null default 'Paid' check (status in ('Paid', 'Checked-In', 'Refunded')),
  created_at timestamptz not null default now()
);

create index if not exists idx_bookings_user_id
  on public.bookings (user_id);

-- 8. Booking Seats
create table if not exists public.booking_seats (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  seat_code text not null,
  unique (booking_id, seat_code)
);

create index if not exists idx_booking_seats_code
  on public.booking_seats (seat_code);

-- 9. Booking F&Bs
create table if not exists public.booking_fnbs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  fnb_item_id text not null references public.fnb_items(id) on delete restrict,
  qty integer not null check (qty > 0),
  price_at_purchase integer not null check (price_at_purchase >= 0)
);

-- Row Level Security (RLS)
alter table public.movies enable row level security;
alter table public.theaters enable row level security;
alter table public.studios enable row level security;
alter table public.showtimes enable row level security;
alter table public.seat_blocks enable row level security;
alter table public.fnb_items enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_seats enable row level security;
alter table public.booking_fnbs enable row level security;

-- Demo / App Access Policies (tighten write policies to authenticated admin role in production)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'movies','theaters','studios','showtimes',
    'seat_blocks','fnb_items','bookings','booking_seats','booking_fnbs'
  ] loop
    execute format('drop policy if exists "kino_public_read_%s" on public.%I', tbl, tbl);
    execute format('create policy "kino_public_read_%s" on public.%I for select using (true)', tbl, tbl);
    execute format('drop policy if exists "kino_public_insert_%s" on public.%I', tbl, tbl);
    execute format('create policy "kino_public_insert_%s" on public.%I for insert with check (true)', tbl, tbl);
    execute format('drop policy if exists "kino_public_update_%s" on public.%I', tbl, tbl);
    execute format('create policy "kino_public_update_%s" on public.%I for update using (true) with check (true)', tbl, tbl);
    execute format('drop policy if exists "kino_public_delete_%s" on public.%I', tbl, tbl);
    execute format('create policy "kino_public_delete_%s" on public.%I for delete using (true)', tbl, tbl);
  end loop;
end $$;

-- Seed Nationwide Indonesian Theaters (8 cities, 21 branches)
insert into public.theaters (id, name, city, address, lat, lng) values
  ('grand-indonesia-xxi', 'Grand Indonesia XXI', 'Jakarta', 'Jl. M.H. Thamrin No.1, Menteng, Jakarta Pusat', -6.1951, 106.8209),
  ('kota-kasablanka-premiere', 'Kota Kasablanka Premiere', 'Jakarta', 'Jl. Raya Casablanca Kav.88, Tebet, Jakarta Selatan', -6.2242, 106.8424),
  ('senayan-city-imax', 'Senayan City IMAX', 'Jakarta', 'Jl. Asia Afrika Lot.19, Senayan, Jakarta Pusat', -6.2273, 106.7975),
  ('paris-van-java-xxi', 'Paris Van Java XXI', 'Bandung', 'Jl. Sukajadi No.131-139, Cipedes, Bandung', -6.8897, 107.5958),
  ('braga-citywalk', 'Braga Citywalk', 'Bandung', 'Jl. Braga No.99-101, Sumur Bandung, Bandung', -6.9175, 107.6096),
  ('cihampelas-walk', 'Cihampelas Walk', 'Bandung', 'Jl. Cihampelas No.160, Cipaganti, Bandung', -6.8938, 107.6052),
  ('empire-xxi', 'Empire XXI', 'Yogyakarta', 'Jl. Urip Sumoharjo No.104, Gondokusuman, Yogyakarta', -7.7832, 110.3886),
  ('ambarrukmo-premiere', 'Ambarrukmo Premiere', 'Yogyakarta', 'Jl. Laksda Adisucipto No.80, Depok, Sleman, Yogyakarta', -7.7825, 110.4012),
  ('jogja-city-dolby', 'Jogja City Dolby', 'Yogyakarta', 'Jl. Magelang Km.6 No.18, Sinduadi, Mlati, Yogyakarta', -7.7529, 110.3608),
  ('pakuwon-mall-xxi', 'Pakuwon Mall XXI', 'Yogyakarta', 'Jl. Ring Road Utara, Kaliwaru, Depok, Yogyakarta', -7.7586, 110.3987),
  ('tunjungan-plaza-imax', 'Tunjungan Plaza IMAX', 'Surabaya', 'Jl. Jenderal Basuki Rachmat No.8-12, Tegalsari, Surabaya', -7.2624, 112.7393),
  ('pakuwon-mall-premiere-sby', 'Pakuwon Mall Premiere', 'Surabaya', 'Jl. Mayjen Yono Suwoyo No.2, Babatan, Surabaya', -7.2889, 112.6754),
  ('ciputra-world-xxi', 'Ciputra World XXI', 'Surabaya', 'Jl. Mayjen Sungkono No.89, Gn. Sari, Surabaya', -7.2916, 112.7198),
  ('paragon-mall-xxi', 'Paragon Mall XXI', 'Semarang', 'Jl. Pemuda No.118, Sekayu, Semarang Tengah', -6.9794, 110.4158),
  ('dp-mall-premiere', 'DP Mall Premiere', 'Semarang', 'Jl. Pemuda No.150, Sekayu, Semarang Tengah', -6.9822, 110.4137),
  ('beachwalk-xxi-kuta', 'Beachwalk XXI Kuta', 'Bali', 'Jl. Pantai Kuta, Kuta, Badung, Bali', -8.7155, 115.1695),
  ('trans-studio-mall-denpasar', 'Trans Studio Mall Denpasar', 'Bali', 'Jl. Imam Bonjol No.440, Pemecutan Klod, Denpasar', -8.7024, 115.1846),
  ('centre-point-imax', 'Centre Point IMAX', 'Medan', 'Jl. Jawa No.8, Gg. Buntu, Medan Timur, Medan', 3.5919, 98.6808),
  ('sun-plaza-xxi', 'Sun Plaza XXI', 'Medan', 'Jl. K.H. Zainul Arifin No.7, Madras Hulu, Medan', 3.5835, 98.6716),
  ('trans-studio-mall-xxi', 'Trans Studio Mall XXI', 'Makassar', 'Jl. Metro Tanjung Bunga, Maccini Sombala, Makassar', -5.1586, 119.3941),
  ('panakkukang-square', 'Panakkukang Square', 'Makassar', 'Jl. Adiyaksa No.1, Pandang, Panakkukang, Makassar', -5.1558, 119.4461)
on conflict (id) do nothing;

-- Seed Studios (1–4 per theater)
insert into public.studios (id, theater_id, name, format, rows, cols) values
  ('empire-xxi-studio-1', 'empire-xxi', 'Studio 1', 'IMAX', 8, 10),
  ('empire-xxi-studio-2', 'empire-xxi', 'Studio 2', '2D', 8, 10),
  ('empire-xxi-studio-3', 'empire-xxi', 'Studio 3', '2D', 8, 10),
  ('empire-xxi-studio-4', 'empire-xxi', 'Studio 4', '2D', 8, 10),
  ('ambarrukmo-premiere-studio-1', 'ambarrukmo-premiere', 'Studio 1', 'Premiere', 8, 10),
  ('ambarrukmo-premiere-studio-2', 'ambarrukmo-premiere', 'Studio 2', 'Premiere', 8, 10),
  ('ambarrukmo-premiere-studio-3', 'ambarrukmo-premiere', 'Studio 3', '2D', 8, 10),
  ('ambarrukmo-premiere-studio-4', 'ambarrukmo-premiere', 'Studio 4', '2D', 8, 10),
  ('jogja-city-dolby-studio-1', 'jogja-city-dolby', 'Studio 1', 'Dolby', 8, 10),
  ('jogja-city-dolby-studio-2', 'jogja-city-dolby', 'Studio 2', 'Dolby', 8, 10),
  ('jogja-city-dolby-studio-3', 'jogja-city-dolby', 'Studio 3', '2D', 8, 10),
  ('jogja-city-dolby-studio-4', 'jogja-city-dolby', 'Studio 4', '2D', 8, 10),
  ('pakuwon-mall-xxi-studio-1', 'pakuwon-mall-xxi', 'Studio 1', 'IMAX', 8, 10),
  ('pakuwon-mall-xxi-studio-2', 'pakuwon-mall-xxi', 'Studio 2', 'Premiere', 8, 10),
  ('pakuwon-mall-xxi-studio-3', 'pakuwon-mall-xxi', 'Studio 3', '2D', 8, 10),
  ('pakuwon-mall-xxi-studio-4', 'pakuwon-mall-xxi', 'Studio 4', '2D', 8, 10)
on conflict (id) do nothing;

-- Seed F&B Concessions
insert into public.fnb_items (id, name, category, price, stock, is_available) values
  ('con-caramel-popcorn', 'Caramel Popcorn (Large)', 'Popcorn', 48000, 42, true),
  ('con-salted-popcorn', 'Salted Butter Popcorn (Large)', 'Popcorn', 42000, 56, true),
  ('con-combo-duo', 'Combo Duo', 'Combos', 95000, 28, true),
  ('con-combo-solo', 'Combo Solo', 'Combos', 62000, 34, true),
  ('con-nachos', 'Warm Cheese Nachos', 'Snacks', 45000, 19, true),
  ('con-iced-tea', 'Lychee Iced Tea', 'Drinks', 28000, 60, true),
  ('con-lemon-tea', 'Iced Lemon Tea', 'Drinks', 25000, 54, true),
  ('con-mineral-water', 'Sparkling Mineral Water', 'Drinks', 20000, 72, true)
on conflict (id) do nothing;

-- Refresh PostgREST API schema cache so all 9 tables are immediately visible
notify pgrst, 'reload schema';
`;
