import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  Ticket,
  UserPlus,
  X,
} from 'lucide-react';
import { AuthUser } from '../types';
import { INDONESIA_CITIES } from '../data/movies';

function getUserInitials(email: string, name?: string): string {
  const source = (name && name.trim()) || email.split('@')[0] || 'U';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  onOpenTheaterMap: () => void;
  isMapOpen?: boolean;
  onOpenTickets: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: () => void;
  onOpenRegister: () => void;
  onLogout: () => void;
  currentUser: AuthUser | null;
  ticketCount: number;
  onBrandClick: () => void;
}

export function Navbar({
  searchQuery,
  onSearchChange,
  selectedCity,
  onSelectCity,
  onOpenTheaterMap,
  isMapOpen = false,
  onOpenTickets,
  onOpenAdmin,
  onOpenAuth,
  onOpenRegister,
  onLogout,
  currentUser,
  ticketCount,
  onBrandClick,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cityMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      inputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (!cityMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (cityMenuRef.current && !cityMenuRef.current.contains(e.target as Node)) {
        setCityMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCityMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [cityMenuOpen]);

  return (
    <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 pointer-events-none">
      <div
        className={`mx-auto max-w-7xl pointer-events-auto rounded-2xl border transition-all duration-300 ease-out ${
          scrolled || isMapOpen
            ? 'bg-[#0B0D12]/85 backdrop-blur-xl border-white/12 shadow-[0_12px_40px_rgba(0,0,0,0.45)]'
            : 'bg-[#0B0D12]/45 backdrop-blur-xl border-white/10'
        }`}
      >
        <div className="flex items-center justify-between gap-3 sm:gap-5 px-4 sm:px-5 h-14 sm:h-16">
          {/* Brand + City Switcher + Map Link */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={onBrandClick}
              className="font-display text-lg sm:text-xl font-bold tracking-[0.14em] text-[#F5F5F7] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
            >
              KINO
            </button>

            <span className="hidden sm:inline-block h-4 w-px bg-white/15" aria-hidden="true" />

            {/* City Selector Pill Dropdown */}
            <div className="relative" ref={cityMenuRef}>
              <button
                type="button"
                onClick={() => setCityMenuOpen((prev) => !prev)}
                aria-expanded={cityMenuOpen}
                aria-haspopup="listbox"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D1D5DB] hover:text-[#F5F5F7] whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 transition-colors cursor-pointer"
                title="Switch city"
              >
                <MapPin className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" strokeWidth={1.8} />
                <span className="max-w-[82px] sm:max-w-none truncate">{selectedCity}</span>
                <ChevronDown
                  className={`w-3 h-3 text-[#9CA3AF] transition-transform duration-200 ${
                    cityMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {cityMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Select city"
                  className="absolute left-0 mt-2.5 w-52 rounded-2xl bg-[#11141B]/95 backdrop-blur-2xl border border-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.65)] p-1.5 animate-scale-in z-50"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCityMenuOpen(false);
                      onOpenTheaterMap();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#E5A93C] bg-[#E5A93C]/10 hover:bg-[#E5A93C]/18 border border-[#E5A93C]/20 transition-colors cursor-pointer mb-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" strokeWidth={1.8} />
                    <span>Find Nearest Theater</span>
                  </button>

                  <div className="h-px bg-white/8 my-1" />

                  <div className="max-h-64 overflow-y-auto kino-scroll space-y-0.5">
                    {INDONESIA_CITIES.map((city) => {
                      const active = city === selectedCity;
                      return (
                        <button
                          key={city}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            onSelectCity(city);
                            setCityMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#F5F5F7] text-[#0B0D12] font-semibold'
                              : 'text-[#D1D5DB] hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          <span>{city}</span>
                          {active && <Check className="w-3.5 h-3.5" strokeWidth={2.4} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Theaters / Map Link */}
            <button
              type="button"
              onClick={onOpenTheaterMap}
              className={`hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isMapOpen
                  ? 'bg-[#F5F5F7] text-[#0B0D12] border-[#F5F5F7]'
                  : 'bg-white/[0.04] border-white/10 text-[#D1D5DB] hover:text-[#F5F5F7] hover:bg-white/[0.09]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Theaters</span>
            </button>
          </div>

          {/* Search Input (Desktop) */}
          {!isMapOpen && (
            <div className="hidden lg:flex flex-1 max-w-sm items-center relative">
              <Search
                className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 pointer-events-none"
                strokeWidth={1.8}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search films, genres, directors..."
                aria-label="Search movies"
                className="w-full h-10 pl-10 pr-9 rounded-xl bg-white/[0.05] border border-white/10 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/80 focus:bg-white/[0.08] focus:border-white/25 focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 p-1 rounded-md text-[#9CA3AF] hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenTheaterMap}
              aria-label="Theaters map"
              title="Theaters map"
              className={`md:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                isMapOpen
                  ? 'bg-[#F5F5F7] text-[#0B0D12] border-[#F5F5F7]'
                  : 'bg-white/[0.05] border-white/10 text-[#F5F5F7] hover:bg-white/[0.1]'
              }`}
            >
              <MapIcon className="w-4 h-4" strokeWidth={1.8} />
            </button>

            {!isMapOpen && (
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                aria-label="Toggle movie search"
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/[0.05] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.1] transition-colors cursor-pointer"
              >
                {mobileSearchOpen ? (
                  <X className="w-4 h-4" strokeWidth={1.8} />
                ) : (
                  <Search className="w-4 h-4" strokeWidth={1.8} />
                )}
              </button>
            )}

            {currentUser && (
              <button
                type="button"
                onClick={onOpenTickets}
                className="inline-flex items-center justify-center h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-xl bg-white/[0.06] border border-white/10 text-[#F5F5F7] hover:bg-white/[0.12] hover:border-white/20 transition-colors cursor-pointer text-xs font-medium whitespace-nowrap shrink-0 gap-2"
              >
                <Ticket className="w-4 h-4" strokeWidth={1.8} />
                <span className="hidden sm:inline">My Tickets</span>
                {ticketCount > 0 && (
                  <span className="tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-[#F5F5F7] text-[#0B0D12] leading-none">
                    {ticketCount}
                  </span>
                )}
              </button>
            )}

            {currentUser?.role === 'admin' && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Open KINO Backoffice"
                title="Open KINO Backoffice"
                className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/[0.04] border border-white/10 text-[#9CA3AF] hover:text-[#F5F5F7] hover:bg-white/[0.1] hover:border-white/20 transition-colors cursor-pointer shrink-0"
              >
                <ShieldCheck className="w-4 h-4" strokeWidth={1.7} />
              </button>
            )}

            {currentUser ? (
              <div className="inline-flex items-center gap-2 pl-1.5 pr-1 h-9 sm:h-10 rounded-xl bg-white/[0.04] border border-white/10 shrink-0">
                <div
                  className="w-7 h-7 rounded-lg bg-[#E5A93C]/15 border border-[#E5A93C]/35 text-[#E5A93C] text-[11px] font-semibold flex items-center justify-center shrink-0 uppercase"
                  title={currentUser.email}
                >
                  {getUserInitials(currentUser.email, currentUser.name)}
                </div>
                <span className="hidden xl:inline text-xs text-[#D1D5DB] max-w-[130px] truncate">
                  {currentUser.email}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Sign Out"
                  title="Sign Out"
                  className="inline-flex items-center gap-1.5 h-8 px-2 rounded-lg text-xs font-medium text-[#9CA3AF] hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  aria-label="Create Account"
                  title="Create Account"
                  className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/[0.06] border border-white/12 text-[#F5F5F7] hover:bg-white/[0.12] hover:border-white/20 transition-colors shrink-0 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" strokeWidth={1.8} />
                </button>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  aria-label="Sign In"
                  title="Sign In"
                  className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#F5F5F7] text-[#0B0D12] hover:bg-white transition-colors shrink-0 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" strokeWidth={2} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Expandable Search */}
        {!isMapOpen && mobileSearchOpen && (
          <div className="lg:hidden px-4 pb-3.5 pt-1 border-t border-white/8 animate-fade-in">
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 pointer-events-none"
                strokeWidth={1.8}
              />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={`Search films in ${selectedCity}...`}
                aria-label="Search movies"
                className="w-full h-10 pl-10 pr-9 rounded-xl bg-white/[0.06] border border-white/10 text-sm text-[#F5F5F7] placeholder:text-[#9CA3AF]/80 focus:border-white/25 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 p-1 text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
