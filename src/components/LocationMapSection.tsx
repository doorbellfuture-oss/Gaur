import React, { useMemo, useState } from 'react';
import { APIProvider, AdvancedMarker, InfoWindow, Map as GoogleMap, Pin } from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin } from 'lucide-react';
import type { LocationItem, SiteSettings } from '../types';

interface LocationMapSectionProps {
  locations: LocationItem[];
  settings: SiteSettings;
  mapsQuotaExceeded: boolean;
  onSelectCorridor: (locationId: string) => void;
}

const DELHI_OFFICE = {
  lat: 28.5672,
  lng: 77.2832,
  name: 'DOOR BELL Advisory Office',
};

export const LocationMapSection: React.FC<LocationMapSectionProps> = ({
  locations,
  settings,
  mapsQuotaExceeded,
  onSelectCorridor,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const [selectedLoc, setSelectedLoc] = useState<LocationItem | null>(null);
  const [showOfficeInfo, setShowOfficeInfo] = useState(false);

  const center = useMemo(() => {
    if (selectedLoc) return { lat: selectedLoc.lat, lng: selectedLoc.lng };
    return { lat: 28.58, lng: 77.48 };
  }, [selectedLoc]);

  const mapsDirUrl = (query: string) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return (
    <section id="locations" className="bg-[#F7F8FA] border-y border-slate-200 py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
          <div>
            <p className="text-xs font-semibold text-[#8F6D22] tracking-wide">05. Interactive Map</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#0A1628]">
              Corridors &amp; Delhi Office
            </h2>
          </div>
          <a
            href={mapsDirUrl(settings.address)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0A1628] hover:text-[#8F6D22] whitespace-nowrap"
          >
            <MapPin className="w-4 h-4 text-[#8F6D22]" />
            <span>{settings.address}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-4 flex flex-col gap-2 max-h-[460px] overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => {
                setSelectedLoc(null);
                setShowOfficeInfo(true);
              }}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                showOfficeInfo && !selectedLoc
                  ? 'bg-[#0A1628] text-white border-[#0A1628]'
                  : 'bg-white text-[#0A1628] border-slate-200 hover:border-[#C9A24B]'
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A24B]">Head Office</p>
              <p className="text-sm font-semibold mt-0.5">{settings.address}</p>
              <p className={`text-xs mt-0.5 ${showOfficeInfo && !selectedLoc ? 'text-slate-300' : 'text-slate-500'}`}>
                {settings.email}
              </p>
            </button>

            {locations.map((loc) => {
              const active = selectedLoc?.id === loc.id;
              return (
                <button
                  key={`map-list-${loc.id}`}
                  type="button"
                  onClick={() => {
                    setShowOfficeInfo(false);
                    setSelectedLoc(loc);
                  }}
                  className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0A1628] text-white border-[#0A1628]'
                      : 'bg-white text-[#0A1628] border-slate-200 hover:border-[#C9A24B]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{loc.name}</span>
                    <span className={`text-[11px] ${active ? 'text-[#DFC070]' : 'text-slate-400'}`}>
                      Pin
                    </span>
                  </div>
                  <p className={`text-xs mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {loc.region}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-slate-200 bg-white min-h-[460px] h-[460px] relative">
            {apiKey && !mapsQuotaExceeded ? (
              <APIProvider apiKey={apiKey} language="en" region="IN">
                <GoogleMap
                  defaultCenter={center}
                  defaultZoom={8}
                  mapId="DEMO_MAP_ID"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  gestureHandling="greedy"
                  className="w-full h-full"
                >
                  <AdvancedMarker
                    position={{ lat: DELHI_OFFICE.lat, lng: DELHI_OFFICE.lng }}
                    title={DELHI_OFFICE.name}
                    onClick={() => {
                      setSelectedLoc(null);
                      setShowOfficeInfo(true);
                    }}
                  >
                    <Pin background="#C9A24B" borderColor="#0A1628" glyphColor="#0A1628" />
                  </AdvancedMarker>

                  {locations.map((loc) => (
                    <AdvancedMarker
                      key={`pin-${loc.id}`}
                      position={{ lat: loc.lat, lng: loc.lng }}
                      title={loc.name}
                      onClick={() => {
                        setShowOfficeInfo(false);
                        setSelectedLoc(loc);
                      }}
                    >
                      <Pin
                        background={selectedLoc?.id === loc.id ? '#C9A24B' : '#0A1628'}
                        borderColor="#FFFFFF"
                        glyphColor="#FFFFFF"
                      />
                    </AdvancedMarker>
                  ))}

                  {showOfficeInfo && (
                    <InfoWindow
                      position={{ lat: DELHI_OFFICE.lat, lng: DELHI_OFFICE.lng }}
                      onCloseClick={() => setShowOfficeInfo(false)}
                    >
                      <div className="p-1 max-w-[220px] text-[#0A1628]">
                        <p className="font-semibold text-sm">{DELHI_OFFICE.name}</p>
                        <p className="text-xs text-slate-600 mt-1">{settings.address}</p>
                        <a
                          href={mapsDirUrl(settings.address)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block mt-2 text-xs font-semibold text-[#8F6D22] underline"
                        >
                          Open in Google Maps
                        </a>
                      </div>
                    </InfoWindow>
                  )}

                  {selectedLoc && (
                    <InfoWindow
                      position={{ lat: selectedLoc.lat, lng: selectedLoc.lng }}
                      onCloseClick={() => setSelectedLoc(null)}
                    >
                      <div className="p-1 max-w-[240px] text-[#0A1628]">
                        <p className="font-semibold text-sm">{selectedLoc.name}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{selectedLoc.region}</p>
                        <p className="text-xs text-slate-700 mt-1.5">{selectedLoc.highlight}</p>
                        <div className="mt-2.5 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectCorridor(selectedLoc.id);
                              document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="text-xs font-semibold text-[#0A1628] underline cursor-pointer"
                          >
                            Filter Listings
                          </button>
                          <a
                            href={mapsDirUrl(`${selectedLoc.name}, India`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-[#8F6D22] underline"
                          >
                            Directions
                          </a>
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0A1628] to-[#1A3158] text-white">
                <MapPin className="w-10 h-10 text-[#DFC070] mb-3" />
                <h3 className="font-display text-2xl font-semibold">
                  {selectedLoc ? selectedLoc.name : settings.address}
                </h3>
                <p className="mt-2 text-sm text-slate-200 max-w-md">
                  {selectedLoc
                    ? selectedLoc.highlight
                    : 'Interactive map preview is temporarily unavailable. Open any Door Bell location corridor directly in Google Maps below.'}
                </p>
                <a
                  href={mapsDirUrl(selectedLoc ? `${selectedLoc.name}, India` : settings.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C9A24B] text-[#0A1628] text-sm font-bold hover:bg-[#DFC070]"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Map pins represent approximate regional corridors across NCR, Mathura–Vrindavan, Saharanpur, and
          Dehradun. Exact plot coordinates are shared during scheduled site visits.
        </p>
      </div>
    </section>
  );
};
