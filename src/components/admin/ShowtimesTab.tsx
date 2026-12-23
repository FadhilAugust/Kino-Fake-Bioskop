import { FormEvent, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { ManagedShowtime, Movie, MovieFormat, Showtime } from '../../types';
import {
  getEffectiveShowtimesForTheater,
  getTheatersByCity,
  INDONESIA_CITIES,
  INDONESIA_THEATERS,
  TOTAL_SEATS_CAPACITY,
} from '../../data/movies';
import { formatIdr, generateDateOptions } from '../../utils/format';

interface ShowtimesTabProps {
  movies: Movie[];
  customShowtimes: ManagedShowtime[];
  deletedShowtimeIds: string[];
  onSaveShowtime: (showtime: ManagedShowtime, replacedShowtimeId?: string) => void;
  onDeleteShowtime: (showtimeId: string) => void;
}

const FORMAT_OPTIONS: MovieFormat[] = ['2D', 'IMAX', 'Premiere', 'Dolby'];
const STUDIO_OPTIONS = [1, 2, 3, 4];

export function ShowtimesTab({
  movies,
  customShowtimes,
  deletedShowtimeIds,
  onSaveShowtime,
  onDeleteShowtime,
}: ShowtimesTabProps) {
  const dateOptions = useMemo(() => generateDateOptions(7), []);
  const [filterMovieId, setFilterMovieId] = useState<number>(movies[0]?.id || 0);
  const [filterDateKey, setFilterDateKey] = useState<string>(dateOptions[0].key);
  const [filterCity, setFilterCity] = useState<string>('Yogyakarta');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [movieId, setMovieId] = useState<number>(movies[0]?.id || 0);
  const [formCity, setFormCity] = useState<string>('Yogyakarta');
  const [theaterId, setTheaterId] = useState<string>(
    getTheatersByCity('Yogyakarta')[0]?.id || INDONESIA_THEATERS[0].id
  );
  const [studio, setStudio] = useState<number>(1);
  const [format, setFormat] = useState<MovieFormat>('2D');
  const [dateKey, setDateKey] = useState<string>(dateOptions[0].key);
  const [time, setTime] = useState<string>('19:00');
  const [priceIdr, setPriceIdr] = useState<string>('55000');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const formCityTheaters = useMemo(() => getTheatersByCity(formCity), [formCity]);

  const activeFilterMovie =
    movies.find((m) => m.id === filterMovieId) || movies[0];

  const rows = useMemo(() => {
    if (!activeFilterMovie) return [];
    const targetTheaters =
      filterCity === 'All' ? INDONESIA_THEATERS : getTheatersByCity(filterCity);
    const list: Array<{
      theaterName: string;
      theaterCity: string;
      theaterId: string;
      showtime: Showtime;
    }> = [];
    for (const theater of targetTheaters) {
      const effective = getEffectiveShowtimesForTheater(
        activeFilterMovie,
        theater,
        filterDateKey,
        customShowtimes,
        deletedShowtimeIds
      );
      for (const st of effective) {
        list.push({
          theaterName: theater.name,
          theaterCity: theater.city,
          theaterId: theater.id,
          showtime: st,
        });
      }
    }
    return list.sort((a, b) => a.showtime.time.localeCompare(b.showtime.time));
  }, [activeFilterMovie, filterCity, filterDateKey, customShowtimes, deletedShowtimeIds]);

  const handleFormCityChange = (nextCity: string) => {
    setFormCity(nextCity);
    const first = getTheatersByCity(nextCity)[0];
    if (first) setTheaterId(first.id);
  };

  const resetForm = () => {
    const defaultCity = filterCity === 'All' ? 'Yogyakarta' : filterCity;
    setEditingId(null);
    setMovieId(activeFilterMovie?.id || movies[0]?.id || 0);
    setFormCity(defaultCity);
    setTheaterId(getTheatersByCity(defaultCity)[0]?.id || INDONESIA_THEATERS[0].id);
    setStudio(1);
    setFormat('2D');
    setDateKey(filterDateKey);
    setTime('19:00');
    setPriceIdr('55000');
  };

  const handleEdit = (rowTheaterId: string, rowCity: string, st: Showtime) => {
    if (!activeFilterMovie) return;
    setEditingId(st.id);
    setMovieId(activeFilterMovie.id);
    setFormCity(rowCity);
    setTheaterId(rowTheaterId);
    setStudio(Math.min(4, Math.max(1, st.studio)));
    setFormat(st.format);
    setDateKey(filterDateKey);
    setTime(st.time);
    setPriceIdr(String(st.priceIdr));
    setFormNotice(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(15000, Math.round(Number(priceIdr) || 0));
    if (!movieId || !time.trim()) return;

    const newShowtime: ManagedShowtime = {
      id: `custom-${movieId}-${theaterId}-${dateKey}-${time.replace(':', '')}-${Date.now()}`,
      movieId,
      theaterId,
      studio,
      format,
      dateKey,
      time: time.trim(),
      priceIdr: numericPrice,
      seatsAvailable: TOTAL_SEATS_CAPACITY,
      isCustom: true,
    };

    onSaveShowtime(newShowtime, editingId || undefined);
    setFilterMovieId(movieId);
    setFilterDateKey(dateKey);
    setFilterCity(formCity);
    setFormNotice(
      editingId
        ? 'Showtime updated and synced to customer view.'
        : 'Showtime added and live in customer booking modal.'
    );
    resetForm();
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Add / Edit Form (City → Theater → Studio) */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-sm sm:text-base font-semibold text-[#F5F5F7]">
            {editingId ? 'Edit Showtime & Pricing' : 'Add New Showtime'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Movie (from TMDB list)</span>
            <select
              value={movieId}
              onChange={(e) => setMovieId(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              {movies.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>City</span>
            <select
              value={formCity}
              onChange={(e) => handleFormCityChange(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              {INDONESIA_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Theater</span>
            <select
              value={theaterId}
              onChange={(e) => setTheaterId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              {formCityTheaters.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Studio (1–4)</span>
            <select
              value={studio}
              onChange={(e) => setStudio(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              {STUDIO_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  Studio {s}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Format</span>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as MovieFormat)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              {FORMAT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Date</span>
            <select
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] focus:border-white/30 focus:outline-none"
            >
              {dateOptions.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.isToday ? `Today (${d.label})` : d.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Time (WIB)</span>
            <input
              type="time"
              required
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] tabular-nums focus:border-white/30 focus:outline-none"
            />
          </label>

          <label className="space-y-1.5 text-xs text-[#9CA3AF]">
            <span>Price (IDR)</span>
            <input
              type="number"
              required
              min={15000}
              step={1000}
              value={priceIdr}
              onChange={(e) => setPriceIdr(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#12151C] border border-white/12 text-sm text-[#F5F5F7] tabular-nums focus:border-white/30 focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {formNotice ? (
            <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3.5 py-2">
              {formNotice}
            </p>
          ) : (
            <span className="text-xs text-[#9CA3AF]">
              Assigning to <strong className="text-[#D1D5DB]">{formCity}</strong>
            </span>
          )}
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-[#F5F5F7] text-[#0B0D12] text-sm font-semibold hover:bg-white transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{editingId ? 'Save Changes' : 'Add Showtime'}</span>
          </button>
        </div>
      </form>

      {/* Active Schedule Filter & Table */}
      <div className="rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display text-sm font-semibold text-[#F5F5F7]">
            Active Schedule ({rows.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter schedule by city"
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#12151C] border border-white/12 text-xs text-[#F5F5F7] focus:outline-none"
            >
              <option value="All">All Cities</option>
              {INDONESIA_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter schedule by movie"
              value={filterMovieId}
              onChange={(e) => setFilterMovieId(Number(e.target.value))}
              className="h-9 px-3 rounded-xl bg-[#12151C] border border-white/12 text-xs text-[#F5F5F7] focus:outline-none"
            >
              {movies.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter schedule by date"
              value={filterDateKey}
              onChange={(e) => setFilterDateKey(e.target.value)}
              className="h-9 px-3 rounded-xl bg-[#12151C] border border-white/12 text-xs text-[#F5F5F7] focus:outline-none"
            >
              {dateOptions.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.isToday ? `Today (${d.label})` : d.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-[#9CA3AF]">
            No showtimes scheduled for this selection. Add one above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/8 text-[#9CA3AF]">
                <tr>
                  <th className="py-3 px-5 font-medium">Time</th>
                  <th className="py-3 px-3 font-medium">City</th>
                  <th className="py-3 px-3 font-medium">Theater</th>
                  <th className="py-3 px-3 font-medium">Studio</th>
                  <th className="py-3 px-3 font-medium">Format</th>
                  <th className="py-3 px-3 font-medium text-right">Price</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {rows.map(({ theaterName, theaterCity, theaterId: rTheaterId, showtime }) => (
                  <tr
                    key={showtime.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3 px-5 font-display font-semibold text-[#F5F5F7] tabular-nums whitespace-nowrap">
                      {showtime.time} WIB
                    </td>
                    <td className="py-3 px-3 text-[#9CA3AF] whitespace-nowrap">
                      {theaterCity}
                    </td>
                    <td className="py-3 px-3 text-[#D1D5DB] whitespace-nowrap">
                      {theaterName}
                      {showtime.isCustom && (
                        <span className="ml-2 text-[10px] text-[#E5A93C] font-medium">
                          Custom
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-[#9CA3AF] tabular-nums whitespace-nowrap">
                      Studio {showtime.studio}
                    </td>
                    <td className="py-3 px-3 text-[#D1D5DB] whitespace-nowrap">
                      {showtime.format}
                    </td>
                    <td className="py-3 px-3 text-right text-[#F5F5F7] font-medium tabular-nums whitespace-nowrap">
                      {formatIdr(showtime.priceIdr)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(rTheaterId, theaterCity, showtime)}
                          aria-label={`Edit ${showtime.time} at ${theaterName}`}
                          className="p-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-[#D1D5DB] hover:text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteShowtime(showtime.id);
                            setFormNotice('Showtime removed from customer view.');
                          }}
                          aria-label={`Delete ${showtime.time} at ${theaterName}`}
                          className="p-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-[#9CA3AF] hover:text-red-300 hover:border-red-500/30 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
