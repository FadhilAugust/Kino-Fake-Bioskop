import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DateOption,
  ManagedShowtime,
  Movie,
  Showtime,
  Theater,
} from '../types';
import {
  getEffectiveShowtimesForTheater,
  INDONESIA_CITIES,
  INDONESIA_THEATERS,
} from '../data/movies';
import {
  calculateDistanceKm,
  formatIdr,
  generateDateOptions,
} from '../utils/format';
import { PosterImage } from './PosterImage';

interface UserCoordinates {
  lat: number;
  lng: number;
}

interface TheaterMapViewProps {
  selectedCity: string;
  onSelectCity: (city: string) => void;
  movies: Movie[];
  customShowtimes: ManagedShowtime[];
  deletedShowtimeIds: string[];
  userLocation: UserCoordinates | null;
  onUserLocationChange: (coords: UserCoordinates) => void;
  onClose: () => void;
  onBookAtTheater: (
    movie: Movie,
    date: DateOption,
    theater: Theater,
    showtime: Showtime
  ) => void;
}

const INDONESIA_CENTER: [number, number] = [-2.55, 113.8];
const INDONESIA_ZOOM = 5;

function createPinIcon(options: {
  selected: boolean;
  closest: boolean;
}): L.DivIcon {
  const { selected, closest } = options;
  const size = selected ? 30 : 22;
  const ring = selected
    ? 'border:2px solid #E5A93C;background:rgba(229,169,60,0.28);box-shadow:0 0 0 6px rgba(229,169,60,0.16),0 8px 20px rgba(0,0,0,0.65);'
    : closest
      ? 'border:2px solid #34D399;background:rgba(52,211,153,0.22);box-shadow:0 0 0 5px rgba(52,211,153,0.14),0 6px 16px rgba(0,0,0,0.55);'
      : 'border:1.5px solid rgba(255,255,255,0.45);background:rgba(11,13,18,0.82);backdrop-filter:blur(8px);box-shadow:0 6px 16px rgba(0,0,0,0.55);';
  const dotColor = selected ? '#E5A93C' : closest ? '#34D399' : '#F5F5F7';
  const dotSize = selected ? 10 : 7;

  return L.divIcon({
    className: 'kino-map-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;display:flex;align-items:center;justify-content:center;transition:transform 200ms ease;${ring}"><div style="width:${dotSize}px;height:${dotSize}px;border-radius:9999px;background:${dotColor};"></div></div>`,
  });
}

function createUserLocationIcon(): L.DivIcon {
  return L.divIcon({
    className: 'kino-map-pin',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    html: `<div style="width:20px;height:20px;border-radius:9999px;background:rgba(56,189,248,0.25);border:2px solid #38BDF8;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 6px rgba(56,189,248,0.15);"><div style="width:8px;height:8px;border-radius:9999px;background:#E0F2FE;"></div></div>`,
  });
}

export function TheaterMapView({
  selectedCity,
  onSelectCity,
  movies,
  customShowtimes,
  deletedShowtimeIds,
  userLocation,
  onUserLocationChange,
  onClose,
  onBookAtTheater,
}: TheaterMapViewProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);

  const [cityFilter, setCityFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTheaterId, setSelectedTheaterId] = useState<string | null>(() => {
    const firstInCity = INDONESIA_THEATERS.find((t) => t.city === selectedCity);
    return firstInCity?.id || INDONESIA_THEATERS[0].id;
  });
  const [scheduleTheaterId, setScheduleTheaterId] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const dateOptions = useMemo(() => generateDateOptions(7), []);
  const [selectedDateKey, setSelectedDateKey] = useState(dateOptions[0].key);
  const selectedDate =
    dateOptions.find((d) => d.key === selectedDateKey) || dateOptions[0];

  const enrichedTheaters = useMemo(() => {
    return INDONESIA_THEATERS.map((theater) => {
      const distanceKm = userLocation
        ? calculateDistanceKm(
            userLocation.lat,
            userLocation.lng,
            theater.lat,
            theater.lng
          )
        : null;
      return { theater, distanceKm };
    });
  }, [userLocation]);

  const closestTheaterId = useMemo(() => {
    if (!userLocation) return null;
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const entry of enrichedTheaters) {
      if (entry.distanceKm !== null && entry.distanceKm < bestDist) {
        bestDist = entry.distanceKm;
        bestId = entry.theater.id;
      }
    }
    return bestId;
  }, [userLocation, enrichedTheaters]);

  const filteredTheaters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedTheaters.filter(({ theater }) => {
      if (cityFilter !== 'All' && theater.city !== cityFilter) return false;
      if (q) {
        return (
          theater.name.toLowerCase().includes(q) ||
          theater.city.toLowerCase().includes(q) ||
          theater.address.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (userLocation) {
      return [...list].sort(
        (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
      );
    }
    return list;
  }, [enrichedTheaters, cityFilter, searchQuery, userLocation]);

  const selectedEntry = useMemo(
    () =>
      enrichedTheaters.find((e) => e.theater.id === selectedTheaterId) || null,
    [enrichedTheaters, selectedTheaterId]
  );

  const scheduleTheater = useMemo(
    () => INDONESIA_THEATERS.find((t) => t.id === scheduleTheaterId) || null,
    [scheduleTheaterId]
  );

  const branchMovies = useMemo(() => {
    if (!scheduleTheater) return [];
    const nowShowing = movies.filter((m) => m.status === 'now_showing');
    return nowShowing
      .map((movie) => ({
        movie,
        showtimes: getEffectiveShowtimesForTheater(
          movie,
          scheduleTheater,
          selectedDate.key,
          customShowtimes,
          deletedShowtimeIds
        ),
      }))
      .filter((item) => item.showtimes.length > 0);
  }, [scheduleTheater, movies, selectedDate.key, customShowtimes, deletedShowtimeIds]);

  // Initialize Leaflet Map once with CartoDB Dark Matter tiles
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: INDONESIA_CENTER,
      zoom: INDONESIA_ZOOM,
      minZoom: 4,
      maxZoom: 17,
      zoomControl: false,
      attributionControl: true,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Ensure tiles fill correctly after layout transition
    const t = window.setTimeout(() => map.invalidateSize(), 200);

    return () => {
      window.clearTimeout(t);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      userMarkerRef.current = null;
    };
  }, []);

  // Render & update theater pin markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    for (const { theater } of filteredTheaters) {
      const isSelected = theater.id === selectedTheaterId;
      const isClosest = theater.id === closestTheaterId;
      const marker = L.marker([theater.lat, theater.lng], {
        icon: createPinIcon({ selected: isSelected, closest: isClosest }),
        zIndexOffset: isSelected ? 1000 : isClosest ? 500 : 0,
      });

      marker.on('click', () => {
        setSelectedTheaterId(theater.id);
        setScheduleTheaterId(null);
        map.flyTo([theater.lat, theater.lng], Math.max(map.getZoom(), 12), {
          duration: 0.9,
        });
      });

      marker.addTo(layer);
    }
  }, [filteredTheaters, selectedTheaterId, closestTheaterId]);

  // Render user geolocation pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserLocationIcon(),
        zIndexOffset: 1200,
      }).addTo(map);
    }
  }, [userLocation]);

  const handleSelectCityChip = (city: string) => {
    setCityFilter(city);
    setScheduleTheaterId(null);
    const map = mapRef.current;
    if (!map) return;

    if (city === 'All') {
      map.flyTo(INDONESIA_CENTER, INDONESIA_ZOOM, { duration: 0.85 });
      return;
    }

    const cityBranches = INDONESIA_THEATERS.filter((t) => t.city === city);
    if (cityBranches.length > 0) {
      onSelectCity(city);
      setSelectedTheaterId(cityBranches[0].id);
      const bounds = L.latLngBounds(cityBranches.map((b) => [b.lat, b.lng]));
      map.flyToBounds(bounds.pad(0.45), { maxZoom: 12, duration: 0.85 });
    }
  };

  const handleSelectTheater = (theater: Theater) => {
    setSelectedTheaterId(theater.id);
    setScheduleTheaterId(null);
    const map = mapRef.current;
    if (map) {
      map.flyTo([theater.lat, theater.lng], 13, { duration: 0.9 });
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setGeoError(null);
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        onUserLocationChange(coords);
        setIsLocating(false);

        // Find nearest branch across Indonesia and zoom smoothly
        let nearest = INDONESIA_THEATERS[0];
        let minDist = Infinity;
        for (const t of INDONESIA_THEATERS) {
          const d = calculateDistanceKm(coords.lat, coords.lng, t.lat, t.lng);
          if (d < minDist) {
            minDist = d;
            nearest = t;
          }
        }
        setCityFilter('All');
        setSelectedTheaterId(nearest.id);
        onSelectCity(nearest.city);
        const map = mapRef.current;
        if (map) {
          const bounds = L.latLngBounds([
            [coords.lat, coords.lng],
            [nearest.lat, nearest.lng],
          ]);
          map.flyToBounds(bounds.pad(0.35), { maxZoom: 13, duration: 1.0 });
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Location access denied. Allow location permission to sort by distance.');
        } else {
          setGeoError('Unable to retrieve your location right now.');
        }
      },
      { enableHighAccuracy: true, timeout: 9000 }
    );
  };

  const handleOpenBranchShowtimes = (theater: Theater) => {
    onSelectCity(theater.city);
    setScheduleTheaterId(theater.id);
  };

  return (
    <div className="min-h-screen bg-[#0B0D12] text-[#F5F5F7] pt-20 sm:pt-24 flex flex-col lg:flex-row lg:h-screen lg:overflow-hidden">
      {/* Left Frosted-Glass Sidebar */}
      <aside className="w-full lg:w-[390px] xl:w-[410px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#0B0D12]/90 backdrop-blur-xl flex flex-col lg:h-full z-20">
        <div className="p-4 sm:p-5 border-b border-white/10 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-[#F5F5F7]">
                Indonesia Theaters
              </h1>
              <p className="text-xs text-[#9CA3AF] mt-0.5 tabular-nums">
                {INDONESIA_THEATERS.length} branches across {INDONESIA_CITIES.length} cities
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-medium text-[#D1D5DB] hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Movies</span>
            </button>
          </div>

          {/* Use My Location CTA */}
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLocating}
            className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-xs font-semibold hover:bg-white transition-colors cursor-pointer disabled:opacity-65"
          >
            {isLocating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Finding your location...</span>
              </>
            ) : (
              <>
                <Crosshair className="w-3.5 h-3.5" />
                <span>{userLocation ? 'Refresh My Location' : 'Use My Location'}</span>
              </>
            )}
          </button>

          {geoError && (
            <p className="text-[11px] text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
              {geoError}
            </p>
          )}

          {/* Search theaters */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.8}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search mall, city, or street..."
              className="w-full h-9 pl-9 pr-8 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-[#F5F5F7] placeholder:text-[#9CA3AF]/70 focus:bg-white/[0.08] focus:border-white/25 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-white cursor-pointer"
                aria-label="Clear theater search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* City Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(['All', ...INDONESIA_CITIES] as const).map((city) => {
              const active = cityFilter === city;
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleSelectCityChip(city)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F5F5F7] border-[#F5F5F7] text-[#0B0D12]'
                      : 'bg-white/[0.04] border-white/10 text-[#9CA3AF] hover:text-[#F5F5F7] hover:bg-white/[0.08]'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Theater Branch List */}
        <div className="max-h-[290px] lg:max-h-none lg:flex-1 overflow-y-auto kino-scroll p-3 space-y-2">
          {filteredTheaters.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#9CA3AF]">
              No cinemas matched your filter.
            </div>
          ) : (
            filteredTheaters.map(({ theater, distanceKm }) => {
              const active = theater.id === selectedTheaterId;
              const isClosest = theater.id === closestTheaterId;
              return (
                <button
                  key={theater.id}
                  type="button"
                  onClick={() => handleSelectTheater(theater)}
                  className={`w-full text-left rounded-2xl border p-3.5 transition-all duration-200 cursor-pointer ${
                    active
                      ? 'bg-white/[0.09] border-[#E5A93C]/50'
                      : 'bg-white/[0.03] border-white/8 hover:bg-white/[0.06] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display text-sm font-semibold text-[#F5F5F7] truncate">
                          {theater.name}
                        </span>
                        {isClosest && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-medium text-emerald-300">
                            <Sparkles className="w-2.5 h-2.5" />
                            Nearest
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5 truncate">
                        {theater.city} · {theater.area}
                      </p>
                    </div>
                    {distanceKm !== null && (
                      <span className="text-[11px] font-medium text-[#E5A93C] tabular-nums whitespace-nowrap shrink-0">
                        {distanceKm < 10
                          ? `${distanceKm.toFixed(1)} km`
                          : `${Math.round(distanceKm)} km`}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {theater.supportedFormats.map((fmt) => (
                      <span
                        key={fmt}
                        className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/8 text-[10px] font-medium text-[#D1D5DB]"
                      >
                        {fmt}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Interactive Map Viewport */}
      <div className="relative flex-1 min-h-[440px] lg:min-h-0 h-[56vh] lg:h-full overflow-hidden">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Discreet Map Legend Pill */}
        <div className="pointer-events-none hidden sm:flex items-center gap-4 px-3.5 py-2 rounded-xl bg-[#0B0D12]/80 backdrop-blur-xl border border-white/10 absolute top-4 left-4 z-10 text-[11px] text-[#D1D5DB]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E5A93C]" />
            Selected
          </span>
          {userLocation && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              Nearest
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F5F5F7]/80" />
            Branch
          </span>
          <button
            type="button"
            onClick={() => {
              setCityFilter('All');
              mapRef.current?.flyTo(INDONESIA_CENTER, INDONESIA_ZOOM, { duration: 0.85 });
            }}
            className="pointer-events-auto text-[#9CA3AF] hover:text-white transition-colors pl-2 border-l border-white/15 cursor-pointer"
          >
            Reset view
          </button>
        </div>

        {/* Floating Frosted-Glass Theater Detail Card */}
        {selectedEntry && !scheduleTheater && (
          <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[340px] z-10 rounded-2xl bg-[#0B0D12]/88 backdrop-blur-2xl border border-white/12 shadow-[0_24px_70px_rgba(0,0,0,0.75)] p-5 animate-fade-up">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E5A93C]">
                    <MapPin className="w-3 h-3" />
                    {selectedEntry.theater.city}
                  </span>
                  {selectedEntry.theater.id === closestTheaterId && (
                    <span className="text-[10px] font-medium text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-1.5 py-0.5 rounded-md">
                      Closest to you
                    </span>
                  )}
                </div>
                <h2 className="mt-1 font-display text-base sm:text-lg font-bold text-[#F5F5F7] leading-snug">
                  {selectedEntry.theater.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTheaterId(null)}
                aria-label="Dismiss theater card"
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white/[0.06] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="mt-2 text-xs text-[#9CA3AF] leading-relaxed">
              {selectedEntry.theater.address}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedEntry.theater.supportedFormats.map((fmt) => (
                  <span
                    key={fmt}
                    className="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[11px] font-medium text-[#F5F5F7]"
                  >
                    {fmt}
                  </span>
                ))}
              </div>

              {selectedEntry.distanceKm !== null && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#E5A93C] tabular-nums">
                  <Navigation className="w-3 h-3" />
                  {selectedEntry.distanceKm < 10
                    ? `${selectedEntry.distanceKm.toFixed(1)} km`
                    : `${Math.round(selectedEntry.distanceKm)} km`}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleOpenBranchShowtimes(selectedEntry.theater)}
              className="mt-4 w-full h-10 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-white transition-colors cursor-pointer"
            >
              <span>View Showtimes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Branch Showtimes Glass Drawer Overlay */}
        {scheduleTheater && (
          <div className="absolute inset-y-0 right-0 w-full sm:w-[420px] z-20 bg-[#0E1117]/95 backdrop-blur-2xl border-l border-white/12 shadow-[-20px_0_70px_rgba(0,0,0,0.65)] flex flex-col animate-slide-in-right">
            <div className="p-5 border-b border-white/10 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#E5A93C]">
                  {scheduleTheater.city}
                </p>
                <h2 className="font-display text-lg font-bold text-[#F5F5F7] leading-tight mt-0.5">
                  {scheduleTheater.name}
                </h2>
                <p className="text-xs text-[#9CA3AF] mt-1 truncate">
                  {scheduleTheater.address}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleTheaterId(null)}
                aria-label="Close branch showtimes"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.12] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Compact Date Strip */}
            <div className="px-5 py-3 border-b border-white/8 flex gap-2 overflow-x-auto no-scrollbar">
              {dateOptions.map((d) => {
                const active = d.key === selectedDate.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setSelectedDateKey(d.key)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F5F5F7] border-[#F5F5F7] text-[#0B0D12]'
                        : 'bg-white/[0.04] border-white/10 text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {d.isToday ? 'Today' : `${d.dayShort} ${d.dayNum}`}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto kino-scroll p-4 space-y-4">
              {branchMovies.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#9CA3AF]">
                  No screenings scheduled for this date.
                </div>
              ) : (
                branchMovies.map(({ movie, showtimes }) => (
                  <div
                    key={movie.id}
                    className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-3"
                  >
                    <div className="flex gap-3">
                      <div className="w-12 shrink-0 aspect-[2/3] rounded-lg overflow-hidden border border-white/10">
                        <PosterImage
                          src={movie.posterUrl}
                          alt={movie.title}
                          title={movie.title}
                          slot="thumb"
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-sm font-semibold text-[#F5F5F7] truncate">
                          {movie.title}
                        </h3>
                        <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                          {movie.genres.join(', ')} · {movie.ageRating}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {showtimes.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            onBookAtTheater(movie, selectedDate, scheduleTheater, st)
                          }
                          className="group flex flex-col gap-0.5 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 text-left hover:bg-[#F5F5F7] hover:border-[#F5F5F7] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#F5F5F7] group-hover:text-[#0B0D12] tabular-nums">
                              <Clock className="w-3 h-3 opacity-60" />
                              {st.time}
                            </span>
                            <span className="text-[10px] font-medium text-[#E5A93C] group-hover:text-[#0B0D12]/70">
                              {st.format}
                            </span>
                          </div>
                          <span className="text-[10px] text-[#9CA3AF] group-hover:text-[#0B0D12]/70 tabular-nums">
                            {formatIdr(st.priceIdr)} · Studio {st.studio}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
