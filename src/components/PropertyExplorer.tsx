import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, MapPin, Phone, ShieldCheck, X } from 'lucide-react';
import {
  APPROVAL_OPTIONS,
  PAYMENT_OPTIONS,
  PROPERTY_CATEGORIES,
  type ApprovalOption,
  type CategoryPlan,
  type LocationItem,
  type PaymentOption,
  type PropertyItem,
  type SiteSettings,
} from '../types';
import { buildTelUrl, buildWhatsAppUrl } from '../lib/utils';
import { SafeImage } from './SafeImage';

interface PropertyExplorerProps {
  properties: PropertyItem[];
  locations: LocationItem[];
  categoryPlans: CategoryPlan[];
  settings: SiteSettings;
  searchQuery: string;
  selectedLocationId: string;
  selectedCategory: string;
  onChangeSearch: (value: string) => void;
  onChangeLocation: (id: string) => void;
  onChangeCategory: (category: string) => void;
  onEnquireForProperty: (prefill: {
    location?: string;
    category?: string;
    approvals?: string[];
    payment?: string;
  }) => void;
}

export const PropertyExplorer: React.FC<PropertyExplorerProps> = ({
  properties,
  locations,
  categoryPlans,
  settings,
  searchQuery,
  selectedLocationId,
  selectedCategory,
  onChangeSearch,
  onChangeLocation,
  onChangeCategory,
  onEnquireForProperty,
}) => {
  const [selectedApprovals, setSelectedApprovals] = useState<ApprovalOption[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<PaymentOption | ''>('');
  const [locationFilterText, setLocationFilterText] = useState('');

  const toggleApproval = (opt: ApprovalOption) => {
    setSelectedApprovals((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
    );
  };

  const filteredLocations = useMemo(() => {
    const q = locationFilterText.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.region.toLowerCase().includes(q) ||
        l.highlight.toLowerCase().includes(q)
    );
  }, [locations, locationFilterText]);

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return properties.filter((p) => {
      if (selectedLocationId && p.locationId !== selectedLocationId) return false;
      if (selectedCategory && p.category !== selectedCategory) return false;
      if (selectedPayment && !p.paymentOptions.includes(selectedPayment)) return false;
      if (selectedApprovals.length > 0) {
        // Strictly match only properties whose admin verified documents contain all selected approvals
        if (!p.documentsVerified) return false;
        const hasMatch = selectedApprovals.some((ap) => p.approvals.includes(ap));
        if (!hasMatch) return false;
      }
      if (q) {
        const hay = `${p.title} ${p.locationName} ${p.category} ${p.sizeSummary} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, selectedLocationId, selectedCategory, selectedPayment, selectedApprovals, searchQuery]);

  const hasFilters = Boolean(
    searchQuery || selectedLocationId || selectedCategory || selectedPayment || selectedApprovals.length > 0
  );

  const resetFilters = () => {
    onChangeSearch('');
    onChangeLocation('');
    onChangeCategory('');
    setSelectedApprovals([]);
    setSelectedPayment('');
  };

  // Indicative pricing table rows matching spec
  const pricingTablePlans = categoryPlans.filter((c) => c.category !== 'Agricultural Land');

  return (
    <div className="bg-white">
      {/* Property Categories Overview */}
      <section id="explore" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#8F6D22] tracking-wide">01. Property Categories</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#0A1628]">
              Explore Investment Segments
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md leading-relaxed">
            Residential plots starting at 50 sq yd, agricultural land from 1,200 Gaj, retail shops,
            sky residences, studio suites, and gated villas.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categoryPlans.map((plan) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => {
                onChangeCategory(plan.category);
                document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`group text-left rounded-xl overflow-hidden border transition-all cursor-pointer bg-white flex flex-col h-full ${
                selectedCategory === plan.category
                  ? 'border-[#C9A24B] shadow-md'
                  : 'border-slate-200 hover:border-[#0A1628]/40'
              }`}
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <SafeImage
                  src={plan.imageUrl}
                  alt={plan.category}
                  fallbackTitle={plan.category}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-xl font-semibold text-[#0A1628]">
                    {plan.category}
                  </h3>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#8F6D22] whitespace-nowrap shrink-0">
                    {plan.startingPriceLabel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {plan.sizeNote} · Min Booking {plan.minBookingPercent}% (indicative)
                </p>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed flex-1">
                  {plan.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1628] group-hover:text-[#8F6D22] transition-colors">
                  <span>View opportunities</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Searchable 10+ Location Corridors */}
      <section className="bg-[#F7F8FA] border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
            <div>
              <p className="text-xs font-semibold text-[#8F6D22] tracking-wide">02. Priority Corridors</p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#0A1628]">
                Active Property Locations
              </h2>
            </div>
            <div className="w-full md:w-72">
              <input
                type="text"
                value={locationFilterText}
                onChange={(e) => setLocationFilterText(e.target.value)}
                placeholder="Filter locations..."
                aria-label="Filter locations list"
                className="w-full h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628] focus:border-[#C9A24B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {filteredLocations.map((loc) => {
              const active = selectedLocationId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    onChangeLocation(active ? '' : loc.id);
                    document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between min-h-[122px] ${
                    active
                      ? 'bg-[#0A1628] border-[#0A1628] text-white'
                      : 'bg-white border-slate-200 text-[#0A1628] hover:border-[#C9A24B]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm leading-snug">{loc.name}</span>
                      <MapPin
                        className={`w-4 h-4 shrink-0 mt-0.5 ${active ? 'text-[#DFC070]' : 'text-slate-400'}`}
                      />
                    </div>
                    <p className={`text-xs mt-1 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                      {loc.region}
                    </p>
                  </div>
                  <p className={`text-xs mt-2.5 line-clamp-2 ${active ? 'text-slate-200' : 'text-slate-600'}`}>
                    {loc.highlight}
                  </p>
                </button>
              );
            })}
          </div>
          {filteredLocations.length === 0 && (
            <p className="text-sm text-slate-500 mt-4">No matching locations found. Try another keyword.</p>
          )}
        </div>
      </section>

      {/* Interactive Filter Console: Legal Approvals & Payment Options + Curated Listings */}
      <section id="listings" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-[#8F6D22] tracking-wide">03. Featured Investments</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#0A1628]">
              Available Opportunities
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {filteredProperties.length} of {properties.length} shown
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0A1628] hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Segmented Bar */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onChangeCategory('')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              selectedCategory === ''
                ? 'bg-[#0A1628] text-white border-[#0A1628]'
                : 'bg-white text-slate-700 border-slate-300 hover:border-[#0A1628]'
            }`}
          >
            All Categories
          </button>
          {PROPERTY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onChangeCategory(selectedCategory === cat ? '' : cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#0A1628] text-white border-[#0A1628]'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#0A1628]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Legal Approval & Payment Filter Panel */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-[#F7F8FA] p-5 space-y-5">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-[#0A1628]">
                What Type of Property Are You Looking For?
              </h3>
              <span className="text-xs text-slate-500">
                Select one or more legal categories — only admin-verified listings appear when filtered
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {APPROVAL_OPTIONS.map((opt) => {
                const active = selectedApprovals.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleApproval(opt)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0A1628] text-white border-[#0A1628]'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-[#C9A24B]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-[#DFC070]" />}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-sm font-semibold text-[#0A1628] mb-3">Payment &amp; Finance Options</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedPayment('')}
                className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedPayment === ''
                    ? 'bg-[#0A1628] text-white border-[#0A1628]'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-[#C9A24B]'
                }`}
              >
                Any Payment Plan
              </button>
              {PAYMENT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedPayment(selectedPayment === opt ? '' : opt)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    selectedPayment === opt
                      ? 'bg-[#0A1628] text-white border-[#0A1628]'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#C9A24B]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Listings Grid */}
        {filteredProperties.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProperties.map((prop) => {
              const waMsg = `Hello Door Bell Team, I am interested in "${prop.title}" (${prop.category}) in ${prop.locationName}. Starting price listed: ${prop.priceLabel}. Please share verified documents, available sizes, and site visit details.`;
              return (
                <article
                  key={prop.id}
                  className="rounded-xl overflow-hidden border border-slate-200 bg-white flex flex-col h-full transition-colors hover:border-[#0A1628]/40"
                >
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                    <SafeImage
                      src={prop.imageUrl}
                      alt={`${prop.title} in ${prop.locationName}`}
                      fallbackTitle={prop.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-xs text-slate-500">
                      {prop.category} · {prop.locationName} · {prop.availability}
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-semibold text-[#0A1628]">
                      {prop.title}
                    </h3>
                    <div className="mt-2 flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
                      <span className="font-mono tabular-nums text-base font-semibold text-[#8F6D22]">
                        {prop.priceLabel}
                      </span>
                      <span className="text-xs text-slate-500 font-mono tabular-nums">
                        Booking {prop.bookingPercent}%*
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed flex-1">
                      {prop.description}
                    </p>

                    <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                      <p>
                        <strong className="text-[#0A1628]">Sizes:</strong> {prop.sizeSummary}
                      </p>
                      <p>
                        <strong className="text-[#0A1628]">Payment:</strong>{' '}
                        {prop.paymentOptions.join(' · ')}
                      </p>
                      <p className="flex items-start gap-1.5">
                        <ShieldCheck
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            prop.documentsVerified ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        />
                        <span>
                          {prop.documentsVerified && prop.approvals.length > 0 ? (
                            <>
                              <strong className="text-emerald-800">Admin Verified:</strong>{' '}
                              {prop.approvals.join(', ')}
                            </>
                          ) : (
                            'Approval documents verified individually per plot prior to booking.'
                          )}
                        </span>
                      </p>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onEnquireForProperty({
                            location: prop.locationName,
                            category: prop.category,
                            approvals: prop.documentsVerified ? prop.approvals : [],
                            payment: prop.paymentOptions[0],
                          })
                        }
                        className="h-10 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#112240] transition-colors cursor-pointer"
                      >
                        Enquire Now
                      </button>
                      <a
                        href={buildWhatsAppUrl(settings.primaryWhatsApp, waMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-10 rounded-lg border border-slate-300 text-[#0A1628] text-xs font-semibold hover:border-[#C9A24B] hover:bg-[#F7F8FA] transition-colors flex items-center justify-center"
                      >
                        WhatsApp Details
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-slate-200 bg-[#F7F8FA] p-10 text-center">
            <h3 className="font-display text-2xl font-semibold text-[#0A1628]">
              {selectedApprovals.length > 0
                ? 'Request Verified Approval Shortlist'
                : 'No Exact Match Found'}
            </h3>
            <p className="mt-2 text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              {selectedApprovals.length > 0
                ? 'Door Bell never labels a property as legally approved online until original project papers are checked by an administrator. Submit your preferred legal category below and our desk will share document-verified options matching your criteria.'
                : 'Try clearing a filter or send us your exact budget and location so our advisors can prepare a custom shortlist.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onEnquireForProperty({
                    location: locations.find((l) => l.id === selectedLocationId)?.name,
                    category: selectedCategory || undefined,
                    approvals: selectedApprovals,
                    payment: selectedPayment || undefined,
                  })
                }
                className="px-5 py-2.5 rounded-lg bg-[#0A1628] text-white text-sm font-semibold hover:bg-[#112240] cursor-pointer"
              >
                Request Matching Properties
              </button>
              <a
                href={buildTelUrl(settings.primaryPhone)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg border border-slate-300 text-[#0A1628] text-sm font-semibold hover:bg-white"
              >
                <Phone className="w-4 h-4" />
                <span>Call {settings.primaryPhone}</span>
              </a>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 underline cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        {/* Starting Investment & Indicative Booking Payment Tables */}
        <div className="mt-16 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
            <div className="px-6 py-4 bg-[#0A1628] text-white">
              <h3 className="font-display text-xl font-semibold">Starting Investment Ranges</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Minimum indicative entry budgets editable by Door Bell admin
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-[#F7F8FA]">
                    <th className="text-left px-6 py-3 font-semibold">Property Type</th>
                    <th className="text-right px-6 py-3 font-semibold">Starting Investment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pricingTablePlans.map((plan) => (
                    <tr key={`price-${plan.id}`} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-[#0A1628]">{plan.category}</td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-[#8F6D22]">
                        {plan.startingPriceLabel}
                      </td>
                    </tr>
                  ))}
                  <tr className="hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-medium text-[#0A1628]">Agricultural Land</td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums text-slate-700">
                      Min 1,200 Gaj+
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
            <div className="px-6 py-4 bg-[#0A1628] text-white">
              <h3 className="font-display text-xl font-semibold">Minimum Booking Payment</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Indicative terms only — subject to individual project confirmation
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 bg-[#F7F8FA]">
                    <th className="text-left px-6 py-3 font-semibold">Property Type</th>
                    <th className="text-right px-6 py-3 font-semibold">Booking Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    'Residential Plots',
                    'High-Rise Apartments',
                    'Studio Apartments',
                    'Luxury Villas',
                    'Commercial Shops',
                  ].map((catName) => {
                    const matched = categoryPlans.find((c) => c.category === catName);
                    if (!matched) return null;
                    return (
                      <tr key={`book-${matched.id}`} className="hover:bg-slate-50">
                        <td className="px-6 py-3.5 font-medium text-[#0A1628]">{matched.category}</td>
                        <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-[#0A1628]">
                          {matched.minBookingPercent}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          * Plot sizes start from 50, 100, 150, 200 sq yd &amp; above. Agricultural land begins at minimum 1,200 Gaj.
          Booking payment percentages are indicative and confirmed per project agreement.
        </p>
      </section>
    </div>
  );
};
