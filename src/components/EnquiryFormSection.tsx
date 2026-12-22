import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import {
  APPROVAL_OPTIONS,
  PAYMENT_OPTIONS,
  PROPERTY_CATEGORIES,
  type LocationItem,
  type SiteSettings,
} from '../types';
import { buildTelUrl, buildWhatsAppUrl } from '../lib/utils';

export interface EnquiryPrefill {
  location?: string;
  category?: string;
  approvals?: string[];
  payment?: string;
}

interface EnquiryFormSectionProps {
  locations: LocationItem[];
  settings: SiteSettings;
  prefill?: EnquiryPrefill | null;
  onOpenPrivacy: () => void;
}

const PLOT_SIZE_PRESETS = [
  '50 sq yd',
  '100 sq yd',
  '150 sq yd',
  '200 sq yd & above',
  'Min 1,200 Gaj (Agri)',
  'Apartment / Retail Unit',
];

const BUDGET_PRESETS = [
  '₹15 Lakh – ₹30 Lakh',
  '₹30 Lakh – ₹50 Lakh',
  '₹50 Lakh – ₹1 Crore',
  '₹1 Crore – ₹2.5 Crore',
  '₹2.5 Crore+',
];

export const EnquiryFormSection: React.FC<EnquiryFormSectionProps> = ({
  locations,
  settings,
  prefill,
  onOpenPrivacy,
}) => {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState(locations[0]?.name || 'Greater Noida');
  const [propertyType, setPropertyType] = useState<string>('Residential Plots');
  const [plotSize, setPlotSize] = useState('100 sq yd');
  const [budget, setBudget] = useState('₹15 Lakh – ₹30 Lakh');
  const [approvalPreferences, setApprovalPreferences] = useState<string[]>([]);
  const [paymentPreference, setPaymentPreference] = useState<string>('Self Payment');
  const [siteVisit, setSiteVisit] = useState('This Weekend');
  const [message, setMessage] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  // Anti-spam honeypot field (kept hidden from human visitors)
  const [companyWebsite, setCompanyWebsite] = useState('');

  useEffect(() => {
    if (!prefill) return;
    if (prefill.location) setLocation(prefill.location);
    if (prefill.category) setPropertyType(prefill.category);
    if (prefill.approvals && prefill.approvals.length > 0) {
      setApprovalPreferences(prefill.approvals);
    }
    if (prefill.payment) setPaymentPreference(prefill.payment);
    setSubmittedRef(null);
    setStep(1);
  }, [prefill]);

  const toggleApproval = (opt: string) => {
    setApprovalPreferences((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
    );
  };

  const validateStep1 = () => {
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return false;
    }
    const digits = mobile.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return false;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address or leave it blank.');
      return false;
    }
    setError('');
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    setError('');
    setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!consentGiven) {
      setError('Please confirm consent to be contacted and agree to our Privacy Policy.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          mobile,
          whatsapp: whatsapp || mobile,
          email,
          location,
          propertyType,
          plotSize,
          budget,
          approvalPreferences,
          paymentPreference,
          siteVisit,
          message,
          consentGiven,
          companyWebsite,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to submit enquiry right now.');
        return;
      }
      setSubmittedRef(data.id || 'DB-ENQUIRY');
    } catch {
      setError('Network error while submitting your enquiry. Please try WhatsApp or call us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const summaryWhatsApp = `Hello Door Bell Team, I just submitted enquiry ${submittedRef || ''}.\nName: ${fullName}\nMobile: ${mobile}\nLocation: ${location}\nType: ${propertyType}\nSize: ${plotSize}\nBudget: ${budget}\nPayment: ${paymentPreference}\nSite Visit: ${siteVisit}`;

  const resetForm = () => {
    setSubmittedRef(null);
    setStep(1);
    setMessage('');
    setError('');
  };

  return (
    <section id="contact" className="bg-white py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Direct Advisory Contact Column */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#8F6D22] tracking-wide">06. Client Enquiry</p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#0A1628]">
                Speak With a Property Consultant
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                Share your preferred corridor, plot size, and budget. Our advisory team will respond
                with verified availability, pricing terms, and site visit scheduling.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <a
                href={buildTelUrl(settings.primaryPhone)}
                className="flex items-center justify-between gap-3 w-full px-5 py-4 rounded-xl bg-[#0A1628] text-white hover:bg-[#112240] transition-colors"
              >
                <span className="flex items-center gap-3 font-semibold text-sm">
                  <Phone className="w-4 h-4 text-[#DFC070]" />
                  <span>CALL NOW – {settings.primaryPhone}</span>
                </span>
                <span className="text-xs text-[#DFC070]">Primary</span>
              </a>

              <a
                href={buildTelUrl(settings.secondaryPhone)}
                className="flex items-center justify-between gap-3 w-full px-5 py-4 rounded-xl border border-slate-300 text-[#0A1628] hover:border-[#C9A24B] hover:bg-[#F7F8FA] transition-colors"
              >
                <span className="flex items-center gap-3 font-semibold text-sm">
                  <Phone className="w-4 h-4 text-[#8F6D22]" />
                  <span>ALTERNATE CALL – {settings.secondaryPhone}</span>
                </span>
                <span className="text-xs text-slate-500">Desk 2</span>
              </a>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-3 text-sm text-slate-600">
              <p className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#8F6D22] shrink-0 mt-0.5" />
                <a href={`mailto:${settings.email}`} className="hover:text-[#0A1628] break-all">
                  {settings.email}
                </a>
              </p>
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#8F6D22] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </p>
            </div>
          </div>

          {/* Multi-Step Form */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-[#F7F8FA] p-6 sm:p-8">
            {submittedRef ? (
              <div className="py-6 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#0A1628]">
                  Enquiry Received
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Thank you, <strong>{fullName}</strong>. Your enquiry has been saved securely under
                  reference{' '}
                  <span className="font-mono font-semibold text-[#0A1628]">{submittedRef}</span>. Our
                  team will reach out shortly.
                </p>
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <a
                    href={buildWhatsAppUrl(settings.primaryWhatsApp, summaryWhatsApp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0A1628] text-white text-sm font-semibold hover:bg-[#112240]"
                  >
                    <Send className="w-4 h-4 text-[#DFC070]" />
                    <span>Send Summary on WhatsApp</span>
                  </a>
                  <a
                    href={buildWhatsAppUrl(settings.secondaryWhatsApp, summaryWhatsApp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-[#0A1628] text-sm font-semibold hover:border-[#C9A24B]"
                  >
                    <span>Secondary WhatsApp</span>
                  </a>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-slate-500 underline cursor-pointer mt-2"
                >
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Honeypot input */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={companyWebsite}
                  onChange={(e) => setCompanyWebsite(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                {/* Step Progress Bar */}
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
                  {[
                    { num: 1, label: 'Contact Details' },
                    { num: 2, label: 'Property Needs' },
                    { num: 3, label: 'Legal & Visit' },
                  ].map((item) => (
                    <button
                      key={item.num}
                      type="button"
                      onClick={() => {
                        if (item.num < step || (item.num === 2 && validateStep1())) {
                          setStep(item.num);
                        }
                      }}
                      className={`flex items-center gap-2 text-xs font-semibold cursor-pointer ${
                        step === item.num
                          ? 'text-[#0A1628]'
                          : step > item.num
                          ? 'text-[#8F6D22]'
                          : 'text-slate-400'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] ${
                          step === item.num
                            ? 'bg-[#0A1628] text-white'
                            : step > item.num
                            ? 'bg-[#C9A24B] text-[#0A1628]'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {step > item.num ? <Check className="w-3.5 h-3.5" /> : item.num}
                      </span>
                      <span className="hidden sm:inline">{item.label}</span>
                    </button>
                  ))}
                </div>

                {error && (
                  <p
                    className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-800"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                {step === 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="enq-name" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="enq-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-mobile" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Mobile Number *
                      </label>
                      <input
                        id="enq-mobile"
                        type="tel"
                        required
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628] font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="enq-wa" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        WhatsApp Number
                      </label>
                      <input
                        id="enq-wa"
                        type="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="Same as mobile if blank"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628] font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="enq-email" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Email Address (Optional)
                      </label>
                      <input
                        id="enq-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="enq-loc" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Preferred Location
                      </label>
                      <select
                        id="enq-loc"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                      >
                        {locations.map((l) => (
                          <option key={l.id} value={l.name}>
                            {l.name}
                          </option>
                        ))}
                        <option value="Open to suggestions">Open to suggestions</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="enq-type" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Property Type
                      </label>
                      <select
                        id="enq-type"
                        value={propertyType}
                        onChange={(e) => setPropertyType(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                      >
                        {PROPERTY_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="enq-size" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Required Plot Size
                      </label>
                      <select
                        id="enq-size"
                        value={plotSize}
                        onChange={(e) => setPlotSize(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                      >
                        {PLOT_SIZE_PRESETS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="enq-budget" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Minimum Investment Budget
                      </label>
                      <select
                        id="enq-budget"
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                      >
                        {BUDGET_PRESETS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <div>
                      <span className="block text-xs font-semibold text-[#0A1628] mb-2">
                        Property Approval Preference
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {APPROVAL_OPTIONS.map((opt) => {
                          const selected = approvalPreferences.includes(opt);
                          return (
                            <button
                              key={`enq-ap-${opt}`}
                              type="button"
                              onClick={() => toggleApproval(opt)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#0A1628] text-white border-[#0A1628]'
                                  : 'bg-white text-slate-700 border-slate-300 hover:border-[#C9A24B]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="enq-pay" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                          Payment Preference
                        </label>
                        <select
                          id="enq-pay"
                          value={paymentPreference}
                          onChange={(e) => setPaymentPreference(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                        >
                          {PAYMENT_OPTIONS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="enq-visit" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                          Site Visit Requirement
                        </label>
                        <select
                          id="enq-visit"
                          value={siteVisit}
                          onChange={(e) => setSiteVisit(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                        >
                          <option value="This Weekend">This Weekend</option>
                          <option value="Weekday Visit">Weekday Visit</option>
                          <option value="Virtual Video Tour">Virtual Video Tour</option>
                          <option value="Share Details First">Share Details First</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="enq-msg" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Additional Message
                      </label>
                      <textarea
                        id="enq-msg"
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Share preferred sector, corner plot requirement, or callback timing..."
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-[#0A1628]"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentGiven}
                        onChange={(e) => setConsentGiven(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span>
                        I consent to Door Bell contacting me via phone, WhatsApp, or email regarding
                        this enquiry and accept the{' '}
                        <button
                          type="button"
                          onClick={onOpenPrivacy}
                          className="underline font-semibold text-[#0A1628] cursor-pointer"
                        >
                          Privacy Policy
                        </button>
                        .
                      </span>
                    </label>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between gap-3">
                  {step > 1 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => s - 1)}
                      className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-[#0A1628] hover:bg-slate-100 cursor-pointer"
                    >
                      Back
                    </button>
                  ) : (
                    <span />
                  )}

                  {step < 3 ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="px-6 py-2.5 rounded-lg bg-[#0A1628] text-white text-sm font-semibold hover:bg-[#112240] cursor-pointer"
                    >
                      Continue
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2.5 rounded-lg bg-[#C9A24B] text-[#0A1628] text-sm font-bold hover:bg-[#DFC070] disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? 'Submitting...' : 'Submit Enquiry'}
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
