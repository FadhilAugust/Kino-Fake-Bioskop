import { ManagedShowtime, Movie, MovieFormat, Seat, Showtime, Theater } from '../types';
import { createSeededRandom, hashString } from '../utils/format';

export const INDONESIA_CITIES = [
  'Jakarta',
  'Bandung',
  'Yogyakarta',
  'Surabaya',
  'Semarang',
  'Bali',
  'Medan',
  'Makassar',
] as const;

export type IndonesiaCity = (typeof INDONESIA_CITIES)[number];

export const INDONESIA_THEATERS: Theater[] = [
  // Jakarta
  {
    id: 'grand-indonesia-xxi',
    name: 'Grand Indonesia XXI',
    city: 'Jakarta',
    area: 'Grand Indonesia East Mall, Menteng',
    address: 'Jl. M.H. Thamrin No.1, Menteng, Jakarta Pusat',
    lat: -6.1951,
    lng: 106.8209,
    distanceKm: 2.1,
    supportedFormats: ['IMAX', 'Premiere', '2D'],
    studiosCount: 10,
  },
  {
    id: 'kota-kasablanka-premiere',
    name: 'Kota Kasablanka Premiere',
    city: 'Jakarta',
    area: 'Kota Kasablanka Mall, Tebet',
    address: 'Jl. Raya Casablanca Kav.88, Tebet, Jakarta Selatan',
    lat: -6.2242,
    lng: 106.8424,
    distanceKm: 5.4,
    supportedFormats: ['Premiere', 'Dolby', '2D'],
    studiosCount: 8,
  },
  {
    id: 'senayan-city-imax',
    name: 'Senayan City IMAX',
    city: 'Jakarta',
    area: 'Senayan City Mall, Tanah Abang',
    address: 'Jl. Asia Afrika Lot.19, Senayan, Jakarta Pusat',
    lat: -6.2273,
    lng: 106.7975,
    distanceKm: 4.8,
    supportedFormats: ['IMAX', 'Dolby', '2D'],
    studiosCount: 8,
  },

  // Bandung
  {
    id: 'paris-van-java-xxi',
    name: 'Paris Van Java XXI',
    city: 'Bandung',
    area: 'Paris Van Java, Sukajadi',
    address: 'Jl. Sukajadi No.131-139, Cipedes, Bandung',
    lat: -6.8897,
    lng: 107.5958,
    distanceKm: 3.1,
    supportedFormats: ['IMAX', '2D'],
    studiosCount: 8,
  },
  {
    id: 'braga-citywalk',
    name: 'Braga Citywalk',
    city: 'Bandung',
    area: 'Braga Citywalk, Sumur Bandung',
    address: 'Jl. Braga No.99-101, Sumur Bandung, Bandung',
    lat: -6.9175,
    lng: 107.6096,
    distanceKm: 1.6,
    supportedFormats: ['Dolby', '2D'],
    studiosCount: 6,
  },
  {
    id: 'cihampelas-walk',
    name: 'Cihampelas Walk',
    city: 'Bandung',
    area: 'Ciwalk Mall, Coblong',
    address: 'Jl. Cihampelas No.160, Cipaganti, Bandung',
    lat: -6.8938,
    lng: 107.6052,
    distanceKm: 2.5,
    supportedFormats: ['Premiere', '2D'],
    studiosCount: 7,
  },

  // Yogyakarta
  {
    id: 'empire-xxi',
    name: 'Empire XXI',
    city: 'Yogyakarta',
    area: 'Jl. Urip Sumoharjo, Gondokusuman',
    address: 'Jl. Urip Sumoharjo No.104, Gondokusuman, Yogyakarta',
    lat: -7.7832,
    lng: 110.3886,
    distanceKm: 1.8,
    supportedFormats: ['IMAX', '2D'],
    studiosCount: 6,
  },
  {
    id: 'ambarrukmo-premiere',
    name: 'Ambarrukmo Premiere',
    city: 'Yogyakarta',
    area: 'Plaza Ambarrukmo, Sleman',
    address: 'Jl. Laksda Adisucipto No.80, Depok, Sleman, Yogyakarta',
    lat: -7.7825,
    lng: 110.4012,
    distanceKm: 4.2,
    supportedFormats: ['Premiere', '2D'],
    studiosCount: 8,
  },
  {
    id: 'jogja-city-dolby',
    name: 'Jogja City Dolby',
    city: 'Yogyakarta',
    area: 'Jogja City Mall, Mlati',
    address: 'Jl. Magelang Km.6 No.18, Sinduadi, Mlati, Yogyakarta',
    lat: -7.7529,
    lng: 110.3608,
    distanceKm: 5.1,
    supportedFormats: ['Dolby', '2D'],
    studiosCount: 7,
  },
  {
    id: 'pakuwon-mall-xxi',
    name: 'Pakuwon Mall XXI',
    city: 'Yogyakarta',
    area: 'Pakuwon Mall Jogja, Depok',
    address: 'Jl. Ring Road Utara, Kaliwaru, Depok, Yogyakarta',
    lat: -7.7586,
    lng: 110.3987,
    distanceKm: 6.4,
    supportedFormats: ['IMAX', 'Premiere', '2D'],
    studiosCount: 9,
  },

  // Surabaya
  {
    id: 'tunjungan-plaza-imax',
    name: 'Tunjungan Plaza IMAX',
    city: 'Surabaya',
    area: 'Tunjungan Plaza 5, Tegalsari',
    address: 'Jl. Jenderal Basuki Rachmat No.8-12, Tegalsari, Surabaya',
    lat: -7.2624,
    lng: 112.7393,
    distanceKm: 1.9,
    supportedFormats: ['IMAX', 'Premiere', '2D'],
    studiosCount: 9,
  },
  {
    id: 'pakuwon-mall-premiere-sby',
    name: 'Pakuwon Mall Premiere',
    city: 'Surabaya',
    area: 'Pakuwon Mall, Lakarsantri',
    address: 'Jl. Mayjen Yono Suwoyo No.2, Babatan, Surabaya',
    lat: -7.2889,
    lng: 112.6754,
    distanceKm: 7.3,
    supportedFormats: ['Premiere', 'Dolby', '2D'],
    studiosCount: 8,
  },
  {
    id: 'ciputra-world-xxi',
    name: 'Ciputra World XXI',
    city: 'Surabaya',
    area: 'Ciputra World Surabaya, Dukuhpakis',
    address: 'Jl. Mayjen Sungkono No.89, Gn. Sari, Surabaya',
    lat: -7.2916,
    lng: 112.7198,
    distanceKm: 4.5,
    supportedFormats: ['Dolby', '2D'],
    studiosCount: 7,
  },

  // Semarang
  {
    id: 'paragon-mall-xxi',
    name: 'Paragon Mall XXI',
    city: 'Semarang',
    area: 'Pollux Mall Paragon, Semarang Tengah',
    address: 'Jl. Pemuda No.118, Sekayu, Semarang Tengah',
    lat: -6.9794,
    lng: 110.4158,
    distanceKm: 1.5,
    supportedFormats: ['IMAX', '2D'],
    studiosCount: 6,
  },
  {
    id: 'dp-mall-premiere',
    name: 'DP Mall Premiere',
    city: 'Semarang',
    area: 'DP Mall, Semarang Tengah',
    address: 'Jl. Pemuda No.150, Sekayu, Semarang Tengah',
    lat: -6.9822,
    lng: 110.4137,
    distanceKm: 2.0,
    supportedFormats: ['Premiere', 'Dolby', '2D'],
    studiosCount: 7,
  },

  // Bali
  {
    id: 'beachwalk-xxi-kuta',
    name: 'Beachwalk XXI Kuta',
    city: 'Bali',
    area: 'Beachwalk Shopping Center, Kuta',
    address: 'Jl. Pantai Kuta, Kuta, Badung, Bali',
    lat: -8.7155,
    lng: 115.1695,
    distanceKm: 3.4,
    supportedFormats: ['Premiere', '2D'],
    studiosCount: 6,
  },
  {
    id: 'trans-studio-mall-denpasar',
    name: 'Trans Studio Mall Denpasar',
    city: 'Bali',
    area: 'TSM Bali, Denpasar Barat',
    address: 'Jl. Imam Bonjol No.440, Pemecutan Klod, Denpasar',
    lat: -8.7024,
    lng: 115.1846,
    distanceKm: 2.8,
    supportedFormats: ['Dolby', '2D'],
    studiosCount: 6,
  },

  // Medan
  {
    id: 'centre-point-imax',
    name: 'Centre Point IMAX',
    city: 'Medan',
    area: 'Centre Point Mall, Medan Timur',
    address: 'Jl. Jawa No.8, Gg. Buntu, Medan Timur, Medan',
    lat: 3.5919,
    lng: 98.6808,
    distanceKm: 1.7,
    supportedFormats: ['IMAX', 'Premiere', '2D'],
    studiosCount: 8,
  },
  {
    id: 'sun-plaza-xxi',
    name: 'Sun Plaza XXI',
    city: 'Medan',
    area: 'Sun Plaza, Medan Polonia',
    address: 'Jl. K.H. Zainul Arifin No.7, Madras Hulu, Medan',
    lat: 3.5835,
    lng: 98.6716,
    distanceKm: 2.4,
    supportedFormats: ['Dolby', '2D'],
    studiosCount: 7,
  },

  // Makassar
  {
    id: 'trans-studio-mall-xxi',
    name: 'Trans Studio Mall XXI',
    city: 'Makassar',
    area: 'TSM Makassar, Tamalate',
    address: 'Jl. Metro Tanjung Bunga, Maccini Sombala, Makassar',
    lat: -5.1586,
    lng: 119.3941,
    distanceKm: 4.1,
    supportedFormats: ['Premiere', '2D'],
    studiosCount: 8,
  },
  {
    id: 'panakkukang-square',
    name: 'Panakkukang Square',
    city: 'Makassar',
    area: 'Panakkukang Square, Panakkukang',
    address: 'Jl. Adiyaksa No.1, Pandang, Panakkukang, Makassar',
    lat: -5.1558,
    lng: 119.4461,
    distanceKm: 3.2,
    supportedFormats: ['Dolby', '2D'],
    studiosCount: 6,
  },
];

export const YOGYAKARTA_THEATERS: Theater[] = INDONESIA_THEATERS.filter(
  (t) => t.city === 'Yogyakarta'
);

export function getTheatersByCity(city: string): Theater[] {
  return INDONESIA_THEATERS.filter(
    (t) => t.city.toLowerCase() === city.trim().toLowerCase()
  );
}

export const PRELOADED_MOVIES: Movie[] = [
  {
    id: 693134,
    title: 'Dune: Part Two',
    overview:
      'Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8b8R8l88Qje9dn9OE8PY0SCNxl1.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/uhUO7vQQKvCTfQWubOt5MAKokbL.jpg',
    releaseDate: '2026-11-28',
    rating: 8.2,
    runtimeMinutes: 166,
    genres: ['Sci-Fi', 'Adventure'],
    format: 'IMAX',
    ageRating: '13+',
    director: 'Denis Villeneuve',
    cast: ['Timothée Chalamet', 'Zendaya', 'Rebecca Ferguson', 'Javier Bardem'],
    trailerKey: 'Way9Dexny3w',
    accentColor: '#C59A5B',
    status: 'now_showing',
    isFeatured: true,
  },
  {
    id: 558449,
    title: 'Gladiator II',
    overview:
      'Years after witnessing the death of the revered hero Maximus, Lucius is forced to enter the Colosseum after his home is conquered by the tyrannical emperors who now lead Rome.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/2cxhvwyEwRlysAmRH4iodkvo0z5.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/euYIwmwkmz95mnXvufEmbL6ovhZ.jpg',
    releaseDate: '2026-12-04',
    rating: 7.1,
    runtimeMinutes: 148,
    genres: ['Action', 'Drama'],
    format: 'IMAX',
    ageRating: '17+',
    director: 'Ridley Scott',
    cast: ['Paul Mescal', 'Pedro Pascal', 'Denzel Washington', 'Connie Nielsen'],
    trailerKey: '4rgMCZftwng',
    accentColor: '#B87A4B',
    status: 'now_showing',
    isFeatured: true,
  },
  {
    id: 426063,
    title: 'Nosferatu',
    overview:
      'A gothic tale of obsession between a haunted young woman and the terrifying vampire infatuated with her, causing untold horror in its wake across nineteenth-century Europe.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/5qGIxdEO841C0tdY8vOdLoRVrr0.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/uWOJbarUXfVf6B4o0368dh138eR.jpg',
    releaseDate: '2026-12-11',
    rating: 7.4,
    runtimeMinutes: 132,
    genres: ['Horror', 'Mystery'],
    format: 'Dolby',
    ageRating: '17+',
    director: 'Robert Eggers',
    cast: ['Bill Skarsgård', 'Lily-Rose Depp', 'Nicholas Hoult', 'Willem Dafoe'],
    trailerKey: 'kW78AVKt3WY',
    accentColor: '#6C8094',
    status: 'now_showing',
    isFeatured: true,
  },
  {
    id: 1184918,
    title: 'The Wild Robot',
    overview:
      'After a shipwreck, an intelligent robot called Roz is stranded on an uninhabited island. To survive the harsh environment, she bonds with the island animals and cares for an orphaned gosling.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/wTnV3PCVW5O92JMrFvvrRcV39RU.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/9mJ9dxCGpudxyBtlC0M9Y4pTyXN.jpg',
    releaseDate: '2026-12-06',
    rating: 8.4,
    runtimeMinutes: 102,
    genres: ['Animation', 'Family'],
    format: 'Dolby',
    ageRating: 'SU',
    director: 'Chris Sanders',
    cast: ["Lupita Nyong'o", 'Pedro Pascal', 'Kit Connor', 'Bill Nighy'],
    trailerKey: '67KuUOUNh1w',
    accentColor: '#5B8F8E',
    status: 'now_showing',
    isFeatured: true,
  },
  {
    id: 402431,
    title: 'Wicked',
    overview:
      'In the land of Oz, ostracized and misunderstood green-skinned Elphaba is forced to share a room with the gilded aristocrat Glinda. Their unlikely friendship is tested by power and destiny.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/xDGbZ0JJ3mYaGKy4Nzd9Kph6M9L.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/uVlUu174iiKhsUGqnOSy46eIIMU.jpg',
    releaseDate: '2026-11-22',
    rating: 7.7,
    runtimeMinutes: 160,
    genres: ['Musical', 'Fantasy'],
    format: 'Premiere',
    ageRating: 'SU',
    director: 'Jon M. Chu',
    cast: ['Cynthia Erivo', 'Ariana Grande', 'Jonathan Bailey', 'Michelle Yeoh'],
    trailerKey: '6COmYeLsz4c',
    accentColor: '#5F8F6E',
    status: 'now_showing',
  },
  {
    id: 1051896,
    title: 'Conclave',
    overview:
      'After the unexpected death of the Pope, Cardinal Lawrence is tasked with managing the covert and ancient ritual of electing a new pontiff inside the locked walls of the Vatican.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/m5x8D0bZ3eKqIVWZ5y7TnZ2oTVg.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/7T62GSduOWDMB0gGDBs9pmtLTSB.jpg',
    releaseDate: '2026-12-15',
    rating: 7.5,
    runtimeMinutes: 120,
    genres: ['Thriller', 'Drama'],
    format: 'Premiere',
    ageRating: '13+',
    director: 'Edward Berger',
    cast: ['Ralph Fiennes', 'Stanley Tucci', 'John Lithgow', 'Isabella Rossellini'],
    trailerKey: 'JX9jasdi3ic',
    accentColor: '#A84E43',
    status: 'now_showing',
  },
  {
    id: 872585,
    title: 'Oppenheimer',
    overview:
      'The story of American scientist J. Robert Oppenheimer and his role in leading the Manhattan Project, forever altering the balance of global power and the conscience of modern science.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/neeNHeXjMF5fXoCJRsOmkNGC7q.jpg',
    releaseDate: '2026-12-01',
    rating: 8.1,
    runtimeMinutes: 180,
    genres: ['History', 'Drama'],
    format: 'IMAX',
    ageRating: '17+',
    director: 'Christopher Nolan',
    cast: ['Cillian Murphy', 'Emily Blunt', 'Matt Damon', 'Robert Downey Jr.'],
    trailerKey: 'uYPbbksJxIg',
    accentColor: '#B57142',
    status: 'now_showing',
  },
  {
    id: 157336,
    title: 'Interstellar',
    overview:
      'Returning to IMAX for a limited theatrical run. As Earth becomes uninhabitable, a team of explorers travels through a wormhole near Saturn to secure humanity’s future.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg',
    releaseDate: '2026-12-18',
    rating: 8.6,
    runtimeMinutes: 169,
    genres: ['Sci-Fi', 'Drama'],
    format: 'IMAX',
    ageRating: '13+',
    director: 'Christopher Nolan',
    cast: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain', 'Michael Caine'],
    trailerKey: 'zSWdZVtXT7E',
    accentColor: '#8B7963',
    status: 'now_showing',
  },
  {
    id: 533535,
    title: 'Deadpool & Wolverine',
    overview:
      'A listless Wade Wilson toils away in civilian life until an existential threat to his homeworld forces him to suit up again alongside an even more reluctant Wolverine.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/ufpeVEM64uZHPpzzeiDNIAdaeOD.jpg',
    releaseDate: '2026-12-12',
    rating: 7.7,
    runtimeMinutes: 128,
    genres: ['Action', 'Comedy'],
    format: '2D',
    ageRating: '17+',
    director: 'Shawn Levy',
    cast: ['Ryan Reynolds', 'Hugh Jackman', 'Emma Corrin', 'Matthew Macfadyen'],
    trailerKey: 'cen0rBKLuYE',
    accentColor: '#9E3E3B',
    status: 'now_showing',
  },
  {
    id: 1022789,
    title: 'Inside Out 2',
    overview:
      'Riley enters adolescence and Headquarters undergoes a sudden demolition to make room for unexpected new emotions—Anxiety, Envy, Ennui, and Embarrassment.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/p5ozvmdgsmbWe0H8Xk7Rc8SCwAB.jpg',
    releaseDate: '2026-12-19',
    rating: 7.6,
    runtimeMinutes: 97,
    genres: ['Animation', 'Comedy'],
    format: '2D',
    ageRating: 'SU',
    director: 'Kelsey Mann',
    cast: ['Amy Poehler', 'Maya Hawke', 'Kensington Tallman', 'Phyllis Smith'],
    trailerKey: 'LEjhY15eCx0',
    accentColor: '#C4814D',
    status: 'now_showing',
  },
  // Coming Soon
  {
    id: 335984,
    title: 'Blade Runner 2049',
    overview:
      'A special anniversary restoration. Officer K unearths a long-buried secret that threatens to plunge society into chaos, leading him to search for former blade runner Rick Deckard.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/ilRyazdMJwN05exqhwK4tMKBYZs.jpg',
    releaseDate: '2027-01-08',
    rating: 8.0,
    runtimeMinutes: 164,
    genres: ['Sci-Fi', 'Noir'],
    format: 'IMAX',
    ageRating: '17+',
    director: 'Denis Villeneuve',
    cast: ['Ryan Gosling', 'Harrison Ford', 'Ana de Armas', 'Sylvia Hoeks'],
    trailerKey: 'gCcx85zbxz4',
    accentColor: '#B87A44',
    status: 'coming_soon',
  },
  {
    id: 933260,
    title: 'The Substance',
    overview:
      'A fading celebrity takes a black-market drug—a cell-replicating substance that temporarily creates a younger, better version of herself—with devastating rules attached.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/lqoMzCcZYEFK729d6qzt349fB4o.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/t98L9uphqBSNn2Mkvdm3xSFCQyi.jpg',
    releaseDate: '2027-01-15',
    rating: 7.3,
    runtimeMinutes: 141,
    genres: ['Horror', 'Sci-Fi'],
    format: 'Dolby',
    ageRating: '21+',
    director: 'Coralie Fargeat',
    cast: ['Demi Moore', 'Margaret Qualley', 'Dennis Quaid'],
    trailerKey: 'LNlrGhBpYjc',
    accentColor: '#9C6D58',
    status: 'coming_soon',
  },
  {
    id: 929590,
    title: 'Civil War',
    overview:
      'In a near-future fractured nation, a team of embedded military journalists races across the front lines toward Washington D.C. before rebel factions descend on the capital.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/sh7Rg8Er3tFcN9BpKIPOMvALgZd.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/vST6kIlOO2fJLtkonUErSpU83pk.jpg',
    releaseDate: '2027-01-22',
    rating: 7.1,
    runtimeMinutes: 109,
    genres: ['Action', 'Thriller'],
    format: 'Dolby',
    ageRating: '17+',
    director: 'Alex Garland',
    cast: ['Kirsten Dunst', 'Wagner Moura', 'Cailee Spaeny', 'Stephen McKinley Henderson'],
    trailerKey: '51Q_Id7Gsb4',
    accentColor: '#7A857C',
    status: 'coming_soon',
  },
  {
    id: 823219,
    title: 'Flow',
    overview:
      'A solitary black cat awakens in a world where humanity has vanished and a rising flood threatens every refuge. It must learn to navigate a drifting boat with a band of unlikely animals.',
    posterUrl: 'https://image.tmdb.org/t/p/w342/zME0Ul0w48MKkYBnFRn40M5qgLh.jpg',
    backdropUrl: 'https://image.tmdb.org/t/p/w1280/bqg14WkkZ5mK3G44h11n0wW3s2O.jpg',
    releaseDate: '2027-02-05',
    rating: 8.3,
    runtimeMinutes: 85,
    genres: ['Animation', 'Adventure'],
    format: '2D',
    ageRating: 'SU',
    director: 'Gints Zilbalodis',
    cast: ['Original Wordless Score'],
    trailerKey: '',
    accentColor: '#4E7D8B',
    status: 'coming_soon',
  },
];

const FORMAT_BASE_PRICES: Record<MovieFormat, number> = {
  '2D': 45000,
  Dolby: 65000,
  IMAX: 75000,
  Premiere: 95000,
};

const TIME_SLOTS_BANK = [
  '11:15',
  '12:30',
  '13:45',
  '15:00',
  '16:15',
  '17:30',
  '18:45',
  '19:30',
  '20:15',
  '21:20',
  '22:00',
];

export function generateShowtimesForTheater(
  movie: Movie,
  theater: Theater,
  dateKey: string
): Showtime[] {
  const rand = createSeededRandom(`${movie.id}-${theater.id}-${dateKey}`);
  const day = new Date(dateKey + 'T00:00:00').getDay();
  const isWeekend = day === 0 || day === 6;

  // Pick 4 to 6 times per theater depending on movie status
  const slotCount = isWeekend ? 6 : 4 + Math.floor(rand() * 2);
  const pickedIndices = new Set<number>();
  while (pickedIndices.size < slotCount) {
    pickedIndices.add(Math.floor(rand() * TIME_SLOTS_BANK.length));
  }

  const sortedTimes = Array.from(pickedIndices)
    .sort((a, b) => a - b)
    .map((idx) => TIME_SLOTS_BANK[idx]);

  const preferredFormat: MovieFormat = theater.supportedFormats.includes(movie.format)
    ? movie.format
    : theater.supportedFormats[0];

  const baseWeekendDelta = isWeekend ? 5000 : 0;

  return sortedTimes.map((time, index) => {
    const useAltFormat =
      theater.supportedFormats.length > 1 && index === sortedTimes.length - 1 && rand() > 0.35;
    const format: MovieFormat = useAltFormat
      ? theater.supportedFormats.find((f) => f !== preferredFormat) || preferredFormat
      : preferredFormat;

    const rawPrice = FORMAT_BASE_PRICES[format] + baseWeekendDelta;
    const priceIdr = Math.min(100000, Math.max(45000, rawPrice));
    const studio = 1 + ((hashString(`${theater.id}-${movie.id}-${index}`) + index) % 4);
    const seatsAvailable = 14 + Math.floor(rand() * 54);

    return {
      id: `${movie.id}-${theater.id}-${dateKey}-${time.replace(':', '')}-${format}`,
      theaterId: theater.id,
      time,
      format,
      priceIdr,
      studio,
      seatsAvailable,
    };
  });
}

export function getEffectiveShowtimesForTheater(
  movie: Movie,
  theater: Theater,
  dateKey: string,
  customShowtimes: ManagedShowtime[],
  deletedShowtimeIds: string[]
): Showtime[] {
  const deletedSet = new Set(deletedShowtimeIds);
  const base = generateShowtimesForTheater(movie, theater, dateKey).filter(
    (st) => !deletedSet.has(st.id)
  );
  const custom = customShowtimes
    .filter(
      (cs) =>
        cs.movieId === movie.id &&
        cs.theaterId === theater.id &&
        cs.dateKey === dateKey &&
        !deletedSet.has(cs.id)
    )
    .map((cs) => ({
      id: cs.id,
      theaterId: cs.theaterId,
      time: cs.time,
      format: cs.format,
      priceIdr: cs.priceIdr,
      studio: cs.studio,
      seatsAvailable: cs.seatsAvailable,
      isCustom: true,
    }));

  return [...base, ...custom].sort((a, b) => a.time.localeCompare(b.time));
}

export const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
export const STANDARD_SEATS_PER_ROW = 10; // 5 left aisle, 5 right aisle
export const VIP_SEATS_PER_ROW = 6; // Wider Sweetbox seats in Row H
export const TOTAL_SEATS_CAPACITY = 7 * STANDARD_SEATS_PER_ROW + VIP_SEATS_PER_ROW; // 76 seats

export function generateSeatMatrix(
  movieId: number,
  theaterId: string,
  dateKey: string,
  time: string,
  blockedSeatIds: string[] = [],
  bookedSeatIds: string[] = []
): Seat[] {
  const rand = createSeededRandom(`seats-${movieId}-${theaterId}-${dateKey}-${time}`);
  const blockedSet = new Set(blockedSeatIds);
  const bookedSet = new Set(bookedSeatIds);
  const seats: Seat[] = [];

  for (const row of SEAT_ROWS) {
    const isVip = row === 'H';
    const count = isVip ? VIP_SEATS_PER_ROW : STANDARD_SEATS_PER_ROW;

    // Slight natural clustering in prime middle rows (D-F)
    const baseOccupancy =
      row === 'D' || row === 'E' || row === 'F'
        ? 0.42
        : row === 'A' || row === 'B'
          ? 0.14
          : 0.28;

    let occupiedRun = 0;
    for (let num = 1; num <= count; num += 1) {
      let isOccupied = false;
      if (occupiedRun > 0 && occupiedRun < 2 && rand() < 0.65) {
        isOccupied = true;
        occupiedRun += 1;
      } else if (rand() < baseOccupancy) {
        isOccupied = true;
        occupiedRun = 1;
      } else {
        occupiedRun = 0;
      }

      const id = `${row}${num}`;
      const isBlocked = blockedSet.has(id);
      const isBookedByCustomer = bookedSet.has(id);

      seats.push({
        id,
        row,
        number: num,
        isVip,
        isOccupied: isOccupied || isBookedByCustomer,
        isBlocked,
        priceSurcharge: isVip ? 20000 : 0,
      });
    }
  }

  return seats;
}
