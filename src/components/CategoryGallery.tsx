import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, X } from 'lucide-react';
import type { CategoryPlan } from '../types';
import { SafeImage } from './SafeImage';

interface CategoryGalleryProps {
  plans: CategoryPlan[];
  onEnquire: (category: string) => void;
}

export const CategoryGallery: React.FC<CategoryGalleryProps> = ({ plans, onEnquire }) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (!autoPlay || lightboxOpen || plans.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % plans.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [autoPlay, lightboxOpen, plans.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveIdx((p) => (p + 1) % plans.length);
      if (e.key === 'ArrowLeft') setActiveIdx((p) => (p - 1 + plans.length) % plans.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, plans.length]);

  if (plans.length === 0) return null;
  const active = plans[activeIdx] || plans[0];

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 45) {
      if (dx < 0) setActiveIdx((p) => (p + 1) % plans.length);
      else setActiveIdx((p) => (p - 1 + plans.length) % plans.length);
    }
    touchStartX.current = null;
  };

  return (
    <section id="gallery" className="bg-[#0A1628] text-white py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/15">
          <div>
            <p className="text-xs font-semibold text-[#DFC070] tracking-wide">04. Property Gallery</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-white">
              Architectural Showcase
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/25 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{autoPlay ? 'Pause Slideshow' : 'Auto Slideshow'}</span>
            </button>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Full Screen</span>
            </button>
          </div>
        </div>

        {/* Main showcase split */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            className="lg:col-span-8 relative rounded-2xl overflow-hidden bg-[#112240] min-h-[300px] sm:min-h-[420px] lg:min-h-[460px]"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {plans.map((item, idx) => (
              <div
                key={item.id}
                className={`absolute inset-0 transition-opacity duration-[1200ms] ease-out ${
                  idx === activeIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <SafeImage
                  src={item.imageUrl}
                  alt={item.category}
                  fallbackTitle={item.category}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => setActiveIdx((p) => (p - 1 + plans.length) % plans.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0A1628]/70 border border-white/25 text-white flex items-center justify-center hover:bg-[#0A1628] cursor-pointer"
              aria-label="Previous gallery image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIdx((p) => (p + 1) % plans.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0A1628]/70 border border-white/25 text-white flex items-center justify-center hover:bg-[#0A1628] cursor-pointer"
              aria-label="Next gallery image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-[#112240] border border-white/10 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-mono tabular-nums text-[#DFC070]">
                {String(activeIdx + 1).padStart(2, '0')} / {String(plans.length).padStart(2, '0')}
              </p>
              <h3 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-white">
                {active.category}
              </h3>
              <p className="mt-2 text-xs text-slate-300">
                {active.sizeNote} · {active.startingPriceLabel}
              </p>
              <p className="mt-4 text-sm text-slate-200 leading-relaxed">{active.description}</p>
            </div>
            <div className="mt-6 pt-5 border-t border-white/10 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => onEnquire(active.category)}
                className="w-full py-3 rounded-lg bg-[#C9A24B] text-[#0A1628] text-sm font-bold hover:bg-[#DFC070] transition-colors cursor-pointer"
              >
                Enquire for {active.category}
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="w-full py-2.5 rounded-lg border border-white/20 text-white text-xs font-semibold hover:bg-white/10 transition-colors cursor-pointer"
              >
                Inspect Full-Screen Image
              </button>
            </div>
          </div>
        </div>

        {/* Thumbnail switcher strip */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {plans.map((item, idx) => (
            <button
              key={`thumb-${item.id}`}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`group rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                idx === activeIdx
                  ? 'border-[#C9A24B] ring-1 ring-[#C9A24B]'
                  : 'border-white/15 opacity-75 hover:opacity-100'
              }`}
            >
              <div className="aspect-[4/3] bg-[#112240]">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.category}
                  fallbackTitle={item.category}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-2.5 py-2 bg-[#112240]">
                <p className="text-[11px] font-medium text-white truncate">{item.category}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Full-screen Lightbox Viewer */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Full screen property gallery viewer"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 text-white hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Close full screen viewer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-full max-w-5xl max-h-[75vh] aspect-[16/10] relative flex items-center justify-center">
            <SafeImage
              src={active.imageUrl}
              alt={active.category}
              fallbackTitle={active.category}
              className="w-full h-full object-contain rounded-lg"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-center">
            <button
              type="button"
              onClick={() => setActiveIdx((p) => (p - 1 + plans.length) % plans.length)}
              className="px-4 py-2 rounded-lg border border-white/25 text-white text-xs font-semibold hover:bg-white/10 cursor-pointer"
            >
              Previous
            </button>
            <div>
              <p className="font-display text-lg text-white">{active.category}</p>
              <p className="text-xs text-slate-300">
                {active.startingPriceLabel} · {active.sizeNote}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveIdx((p) => (p + 1) % plans.length)}
              className="px-4 py-2 rounded-lg border border-white/25 text-white text-xs font-semibold hover:bg-white/10 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
