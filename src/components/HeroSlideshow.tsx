import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Phone, Play, Search } from 'lucide-react';
import type { CategoryPlan, LocationItem, SiteSettings } from '../types';
import { buildTelUrl } from '../lib/utils';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';

interface HeroSlideshowProps {
  plans: CategoryPlan[];
  locations: LocationItem[];
  settings: SiteSettings;
  onQuickSearch: (locationId: string, category: string, query: string) => void;
  onOpenEnquiry: (prefill?: { category?: string }) => void;
}

export const HeroSlideshow: React.FC<HeroSlideshowProps> = ({
  plans,
  locations,
  settings,
  onQuickSearch,
  onOpenEnquiry,
}) => {
  const slides = plans.length > 0 ? plans : [];
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!playing || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  const activeSlide = slides[index] || slides[0];

  const handleNext = () => setIndex((prev) => (prev + 1) % Math.max(1, slides.length));
  const handlePrev = () =>
    setIndex((prev) => (prev - 1 + Math.max(1, slides.length)) % Math.max(1, slides.length));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickSearch(selectedLocation, selectedCategory, searchText);
  };

  return (
    <section
      aria-label="Featured Real Estate Showcase"
      className="relative bg-[#0A1628] text-white overflow-hidden"
    >
      {/* Full-bleed cinematic slideshow backdrop */}
      <div
        className="relative min-h-[540px] sm:min-h-[600px] lg:min-h-[640px] flex items-end"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const delta = e.changedTouches[0].clientX - touchStartX.current;
          if (Math.abs(delta) > 48) {
            if (delta < 0) handleNext();
            else handlePrev();
          }
          touchStartX.current = null;
        }}
      >
        {slides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-[1600ms] ease-out ${
              idx === index ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none z-0'
            }`}
          >
            <SafeImage
              src={slide.imageUrl}
              alt={`${slide.category} – DOOR BELL real estate`}
              loading={idx === 0 ? 'eager' : 'lazy'}
              fallbackTitle={slide.category}
              className={`w-full h-full object-cover ${idx === index ? 'hero-ken-burns' : ''}`}
            />
          </div>
        ))}

        {/* Measured contrast scrim >= 4.5:1 */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#060E1A]/95 via-[#0A1628]/60 to-[#0A1628]/40"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <p className="text-xs sm:text-sm font-medium text-[#DFC070] tracking-wide mb-3">
                {settings.tagline}
                {activeSlide ? ` · ${activeSlide.category}` : ''}
              </p>
              <h1
                className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.1] tracking-tight text-white max-w-3xl"
                style={{ textWrap: 'balance' }}
              >
                {settings.heroHeading}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
                {settings.heroSubheading}
              </p>

              {/* Single clear primary CTA + quiet utility row */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenEnquiry({ category: activeSlide?.category })}
                  className="px-6 py-3 rounded-lg bg-[#C9A24B] text-[#0A1628] text-sm font-bold hover:bg-[#DFC070] transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  Schedule Site Visit
                </button>
                <a
                  href={buildTelUrl(settings.primaryPhone)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 backdrop-blur-sm border border-white/25 text-white text-sm font-semibold hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  <Phone className="w-4 h-4 text-[#DFC070]" />
                  <span>Call Now – {settings.primaryPhone}</span>
                </a>
                <PWAInstallButton variant="outline" label="Install App" />
              </div>
            </div>

            {/* Active slide caption & slideshow controls */}
            {activeSlide && (
              <div className="lg:col-span-4 flex flex-col lg:items-end justify-end gap-4">
                <div className="text-left lg:text-right">
                  <p className="text-xs text-slate-300">
                    {activeSlide.sizeNote}
                  </p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#DFC070] mt-0.5">
                    {activeSlide.startingPriceLabel}
                    <span className="text-slate-300 font-sans font-normal text-xs">
                      {' '}
                      · Indicative Booking {activeSlide.minBookingPercent}%
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="w-10 h-10 rounded-lg border border-white/25 bg-[#0A1628]/60 text-white hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Previous slide"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="w-10 h-10 rounded-lg border border-white/25 bg-[#0A1628]/60 text-white hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="w-10 h-10 rounded-lg border border-white/25 bg-[#0A1628]/60 text-white hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Next slide"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="ml-2 font-mono tabular-nums text-xs text-slate-300">
                    {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Slide selector strip */}
          <div className="mt-8 pt-4 border-t border-white/15 flex items-center gap-5 overflow-x-auto pb-1">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setIndex(idx)}
                className={`text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 pb-1.5 border-b-2 transition-colors cursor-pointer ${
                  idx === index
                    ? 'border-[#C9A24B] text-white'
                    : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                {slide.category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Full-width property search bar seated directly under the hero split */}
      <div className="bg-[#112240] border-t border-white/10">
        <form
          onSubmit={handleSubmit}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
        >
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search plot size, corridor, or project..."
              aria-label="Search properties"
              className="w-full h-11 pl-10 pr-4 rounded-lg bg-white text-[#0A1628] text-sm placeholder:text-slate-500 border border-transparent focus:border-[#C9A24B]"
            />
          </div>
          <div className="lg:col-span-3">
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              aria-label="Filter by location"
              className="w-full h-11 px-3.5 rounded-lg bg-white text-[#0A1628] text-sm border border-transparent focus:border-[#C9A24B]"
            >
              <option value="">All Locations ({locations.length})</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by property category"
              className="w-full h-11 px-3.5 rounded-lg bg-white text-[#0A1628] text-sm border border-transparent focus:border-[#C9A24B]"
            >
              <option value="">All Property Types</option>
              {plans.map((p) => (
                <option key={p.id} value={p.category}>
                  {p.category}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#C9A24B] text-[#0A1628] text-sm font-bold hover:bg-[#DFC070] transition-colors cursor-pointer whitespace-nowrap"
            >
              Find Property
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
