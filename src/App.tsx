import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Menu, Shield, X } from 'lucide-react';
import type { PublicBootstrap } from './types';
import { BrandLogoMark } from './components/BrandLogo';
import { HeroSlideshow } from './components/HeroSlideshow';
import { PropertyExplorer } from './components/PropertyExplorer';
import { CategoryGallery } from './components/CategoryGallery';
import { LocationMapSection } from './components/LocationMapSection';
import { EnquiryFormSection, type EnquiryPrefill } from './components/EnquiryFormSection';
import { PaymentAndShareSection } from './components/PaymentAndShareSection';
import { FloatingActions } from './components/FloatingActions';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { LegalModals, type LegalModalType } from './components/LegalModals';
import { AdminDashboard } from './components/AdminDashboard';
import { buildTelUrl } from './lib/utils';

export default function App() {
  const [data, setData] = useState<PublicBootstrap | null>(null);
  const [loadError, setLoadError] = useState('');
  const [adminOpen, setAdminOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Explorer filter states lifted for Hero quick search & map clicks
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [enquiryPrefill, setEnquiryPrefill] = useState<EnquiryPrefill | null>(null);

  const loadPublicData = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) throw new Error('Failed to load listings');
      const json = (await res.json()) as PublicBootstrap;
      setData(json);
      setLoadError('');
    } catch {
      setLoadError('Unable to load property catalog right now. Please refresh or call 9718087042.');
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  // Listen for Google Maps Platform demo key quota events
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Optional admin-configured Google Analytics tag (strictly validated format)
  useEffect(() => {
    const gaId = data?.settings.gaMeasurementId?.trim();
    if (!gaId || !/^G-[A-Z0-9]{4,20}$/.test(gaId)) return;
    if (document.getElementById('doorbell-ga-script')) return;
    const s = document.createElement('script');
    s.id = 'doorbell-ga-script';
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(s);
    const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
    w.dataLayer = w.dataLayer || [];
    w.gtag = (...args: unknown[]) => w.dataLayer?.push(args);
    w.gtag('js', new Date());
    w.gtag('config', gaId);
  }, [data?.settings.gaMeasurementId]);

  const jumpToEnquiry = (prefill?: EnquiryPrefill) => {
    if (prefill) setEnquiryPrefill({ ...prefill });
    setMobileMenuOpen(false);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickSearch = (locId: string, cat: string, query: string) => {
    setSelectedLocationId(locId);
    setSelectedCategory(cat);
    setSearchQuery(query);
    document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth' });
  };

  if (adminOpen) {
    return (
      <AdminDashboard
        onClose={() => setAdminOpen(false)}
        onDataUpdated={loadPublicData}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0A1628] pb-14 md:pb-0">
      {/* Tier 1/2 Google Maps Demo Key Quota Banner */}
      {mapsQuotaExceeded && !bannerDismissed && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm flex items-center justify-center gap-3">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            className="text-amber-800 hover:text-amber-950 cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#0A1628] whitespace-nowrap shrink-0"
          >
            <BrandLogoMark className="w-7 h-7 shrink-0" />
            <span>{data?.settings.brandName || 'DOOR BELL'}</span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#explore" className="hover:text-[#0A1628] transition-colors whitespace-nowrap shrink-0">
              Explore
            </a>
            <a href="#locations" className="hover:text-[#0A1628] transition-colors whitespace-nowrap shrink-0">
              Locations
            </a>
            <a href="#gallery" className="hover:text-[#0A1628] transition-colors whitespace-nowrap shrink-0">
              Gallery
            </a>
            <a href="#payments" className="hover:text-[#0A1628] transition-colors whitespace-nowrap shrink-0">
              Payments
            </a>
            <a href="#contact" className="hover:text-[#0A1628] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu trigger on < md) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => jumpToEnquiry()}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#112240] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
            >
              Enquire Now
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-[#0A1628] cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-2 shadow-lg">
            {[
              { href: '#explore', label: 'Explore Categories' },
              { href: '#listings', label: 'Featured Properties' },
              { href: '#locations', label: 'Locations & Map' },
              { href: '#gallery', label: 'Property Gallery' },
              { href: '#payments', label: 'UPI Payment & QR' },
              { href: '#contact', label: 'Client Enquiry' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-[#0A1628] border-b border-slate-100"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 flex flex-wrap gap-2">
              <PWAInstallButton variant="navy" label="Install App" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAdminOpen(true);
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0A1628] cursor-pointer"
              >
                Admin Login
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {loadError ? (
          <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
            <h1 className="font-display text-3xl font-semibold">DOOR BELL</h1>
            <p className="text-sm text-slate-600">{loadError}</p>
            <button
              type="button"
              onClick={loadPublicData}
              className="px-5 py-2.5 rounded-lg bg-[#0A1628] text-white text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : !data ? (
          <div className="min-h-[70vh] bg-[#0A1628] flex items-center justify-center text-white">
            <div className="text-center space-y-3">
              <BrandLogoMark className="w-12 h-12 mx-auto" />
              <p className="font-display text-2xl tracking-wide">DOOR BELL</p>
              <p className="text-xs text-[#DFC070]">Loading property catalog...</p>
            </div>
          </div>
        ) : (
          <>
            <HeroSlideshow
              plans={data.categoryPlans}
              locations={data.locations}
              settings={data.settings}
              onQuickSearch={handleQuickSearch}
              onOpenEnquiry={jumpToEnquiry}
            />

            <PropertyExplorer
              properties={data.properties}
              locations={data.locations}
              categoryPlans={data.categoryPlans}
              settings={data.settings}
              searchQuery={searchQuery}
              selectedLocationId={selectedLocationId}
              selectedCategory={selectedCategory}
              onChangeSearch={setSearchQuery}
              onChangeLocation={setSelectedLocationId}
              onChangeCategory={setSelectedCategory}
              onEnquireForProperty={(prefill) => jumpToEnquiry(prefill)}
            />

            <CategoryGallery
              plans={data.categoryPlans}
              onEnquire={(category) => jumpToEnquiry({ category })}
            />

            <LocationMapSection
              locations={data.locations}
              settings={data.settings}
              mapsQuotaExceeded={mapsQuotaExceeded}
              onSelectCorridor={(locId) => setSelectedLocationId(locId)}
            />

            <EnquiryFormSection
              locations={data.locations}
              settings={data.settings}
              prefill={enquiryPrefill}
              onOpenPrivacy={() => setLegalModal('privacy')}
            />

            <PaymentAndShareSection settings={data.settings} />
          </>
        )}
      </main>

      {/* Quiet Luxury Footer */}
      <footer className="bg-[#0A1628] text-slate-300 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <BrandLogoMark className="w-8 h-8" />
              <span className="font-display text-xl font-bold tracking-tight">
                {data?.settings.brandName || 'DOOR BELL'}
              </span>
            </div>
            <p className="text-sm text-[#DFC070]">
              {data?.settings.tagline || 'Your Property. Your Investment. Your Future.'}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Smart Real Estate · Property Investment · Digital Property Consultant.{' '}
              {data?.settings.address || 'Delhi – 110025, India'}
            </p>
          </div>

          <div className="md:col-span-4 space-y-2 text-xs">
            <p className="font-semibold text-white mb-2">Direct Advisory</p>
            <p>
              <a
                href={buildTelUrl(data?.settings.primaryPhone || '9718087042')}
                className="hover:text-[#DFC070]"
              >
                Primary Call: {data?.settings.primaryPhone || '9718087042'}
              </a>
            </p>
            <p>
              <a
                href={buildTelUrl(data?.settings.secondaryPhone || '8800997305')}
                className="hover:text-[#DFC070]"
              >
                Alternate Call: {data?.settings.secondaryPhone || '8800997305'}
              </a>
            </p>
            <p>
              <a
                href={`mailto:${data?.settings.email || 'doorbellfuture@gmail.com'}`}
                className="hover:text-[#DFC070]"
              >
                {data?.settings.email || 'doorbellfuture@gmail.com'}
              </a>
            </p>
            {data?.settings.googleBusinessProfileUrl && (
              <p className="pt-1">
                <a
                  href={data.settings.googleBusinessProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#DFC070] underline"
                >
                  <span>Google Business Profile</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            )}
          </div>

          <div className="md:col-span-3 space-y-2 text-xs">
            <p className="font-semibold text-white mb-2">Platform &amp; Legal</p>
            <div className="flex flex-col items-start gap-1.5">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="hover:text-white cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="hover:text-white cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
              {data?.settings.youtubeMusicUrl && (
                <a
                  href={data.settings.youtubeMusicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#DFC070]"
                >
                  <span>Background Music (YouTube)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#DFC070] hover:text-white pt-1 cursor-pointer font-semibold"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Portal</span>
              </button>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-[11px] text-slate-400 px-4">
          © {new Date().getFullYear()} {data?.settings.brandName || 'DOOR BELL'}. All rights reserved. Indicative pricing and booking terms are subject to individual project confirmation.
        </div>
      </footer>

      {data && (
        <>
          <FloatingActions settings={data.settings} onJumpEnquiry={() => jumpToEnquiry()} />
          <LegalModals
            active={legalModal}
            email={data.settings.email}
            address={data.settings.address}
            primaryPhone={data.settings.primaryPhone}
            onClose={() => setLegalModal(null)}
          />
        </>
      )}

      <OfflineIndicator />
    </div>
  );
}
