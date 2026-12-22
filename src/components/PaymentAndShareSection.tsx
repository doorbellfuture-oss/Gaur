import React, { useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, Share2, ShieldAlert, Upload } from 'lucide-react';
import type { SiteSettings } from '../types';
import { buildUpiUri, downloadQrFromContainer } from '../lib/utils';

interface PaymentAndShareSectionProps {
  settings: SiteSettings;
}

export const PaymentAndShareSection: React.FC<PaymentAndShareSectionProps> = ({ settings }) => {
  const [tokenAmount, setTokenAmount] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Payment reference submission state
  const [payerName, setPayerName] = useState('');
  const [payerMobile, setPayerMobile] = useState('');
  const [utrReference, setUtrReference] = useState('');
  const [propertyInterest, setPropertyInterest] = useState('');
  const [notes, setNotes] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [screenshotName, setScreenshotName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState('');
  const [payRefId, setPayRefId] = useState<string | null>(null);
  const [companyWebsite, setCompanyWebsite] = useState('');

  const upiQrRef = useRef<HTMLDivElement>(null);
  const webQrRef = useRef<HTMLDivElement>(null);
  const appQrRef = useRef<HTMLDivElement>(null);

  const siteUrl = typeof window !== 'undefined' ? window.location.origin : 'https://doorbell.realestate';
  const appInstallUrl = `${siteUrl}/?install=app`;

  const upiUri = useMemo(
    () => buildUpiUri(settings.upiId, settings.upiPayeeName, tokenAmount, 'Door Bell Token'),
    [settings.upiId, settings.upiPayeeName, tokenAmount]
  );

  const copyText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback silently if clipboard denied
    }
  };

  const handleNativeShare = async () => {
    const shareData = {
      title: `${settings.brandName} – Smart Real Estate`,
      text: `${settings.tagline} Explore curated plots, agricultural land, commercial shops, apartments & villas.`,
      url: siteUrl,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User canceled share sheet
      }
    }
    await copyText('link', siteUrl);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPayError('Please choose a JPEG, PNG, or WebP screenshot.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setPayError('Screenshot must be smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotDataUrl(reader.result);
        setScreenshotName(file.name);
        setPayError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payerName,
          mobile: payerMobile,
          amount: tokenAmount ? `₹${tokenAmount}` : 'Not specified',
          utrReference,
          propertyInterest,
          notes,
          screenshotDataUrl,
          companyWebsite,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data.error || 'Could not submit payment reference.');
        return;
      }
      setPayRefId(data.id);
      setPayerName('');
      setPayerMobile('');
      setUtrReference('');
      setPropertyInterest('');
      setNotes('');
      setScreenshotDataUrl('');
      setScreenshotName('');
    } catch {
      setPayError('Network error while saving your payment reference.');
    } finally {
      setSubmitting(false);
    }
  };

  const shareMessage = `${settings.brandName} — ${settings.tagline} ${siteUrl}`;

  return (
    <section id="payments" className="bg-[#F7F8FA] border-t border-slate-200 py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* UPI Token Payment QR & Manual Verification Form */}
        <div>
          <div className="pb-8 border-b border-slate-200">
            <p className="text-xs font-semibold text-[#8F6D22] tracking-wide">07. Token Payment &amp; Verification</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#0A1628]">
              UPI Scan &amp; Pay
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-2xl">
              Use the official UPI QR below only for approved token amounts discussed with your Door Bell advisor.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* UPI QR Display */}
            <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col items-center text-center">
              <div
                ref={upiQrRef}
                className="p-4 rounded-xl border border-slate-200 bg-white inline-flex items-center justify-center"
              >
                <QRCodeSVG
                  value={upiUri}
                  size={200}
                  level="M"
                  fgColor="#0A1628"
                  bgColor="#FFFFFF"
                />
              </div>

              <p className="mt-4 text-xs text-slate-500">Official UPI ID</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-sm sm:text-base font-semibold text-[#0A1628]">
                  {settings.upiId}
                </span>
                <button
                  type="button"
                  onClick={() => copyText('upi', settings.upiId)}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0A1628] hover:border-[#C9A24B] cursor-pointer"
                  aria-label="Copy UPI ID"
                >
                  {copiedKey === 'upi' ? (
                    <Check className="w-4 h-4 text-emerald-700" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              {copiedKey === 'upi' && (
                <p className="text-xs text-emerald-700 mt-1">UPI ID copied</p>
              )}

              <div className="mt-5 w-full text-left">
                <label htmlFor="upi-amount" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                  Optional Amount (INR)
                </label>
                <input
                  id="upi-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={tokenAmount}
                  onChange={(e) => setTokenAmount(e.target.value)}
                  placeholder="Enter amount to embed in QR"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-[#0A1628]"
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 w-full">
                <a
                  href={upiUri}
                  className="h-10 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#112240] flex items-center justify-center"
                >
                  Open UPI App
                </a>
                <button
                  type="button"
                  onClick={() => downloadQrFromContainer(upiQrRef.current, 'door-bell-upi-qr.png')}
                  className="h-10 rounded-lg border border-slate-300 text-[#0A1628] text-xs font-semibold hover:border-[#C9A24B] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save QR</span>
                </button>
              </div>

              <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-left flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 leading-relaxed">
                  Never share your UPI PIN, OTP, or banking password. Uploading a screenshot does not confirm payment — every transaction is independently verified by Door Bell admin.
                </p>
              </div>
            </div>

            {/* Reference Submission Form */}
            <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 sm:p-8">
              <h3 className="font-display text-2xl font-semibold text-[#0A1628]">
                Submit Payment Reference for Verification
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Receipts are stored privately and reviewed strictly by authorized administrators.
              </p>

              {payRefId ? (
                <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#0A1628]">
                    Reference Submitted — Pending Admin Verification
                  </p>
                  <p className="text-xs text-slate-600">
                    Tracking ID: <span className="font-mono font-semibold text-[#0A1628]">{payRefId}</span>
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Your booking payment is not marked received until independently confirmed against our bank statement.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPayRefId(null)}
                    className="mt-3 text-xs font-semibold text-[#8F6D22] underline cursor-pointer"
                  >
                    Submit another reference
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePaymentSubmit} className="mt-5 space-y-4">
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={companyWebsite}
                    onChange={(e) => setCompanyWebsite(e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />
                  {payError && (
                    <p className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-800" role="alert">
                      {payError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="pay-name" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Payer Full Name *
                      </label>
                      <input
                        id="pay-name"
                        type="text"
                        required
                        value={payerName}
                        onChange={(e) => setPayerName(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-[#0A1628]"
                      />
                    </div>
                    <div>
                      <label htmlFor="pay-mobile" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Mobile Number *
                      </label>
                      <input
                        id="pay-mobile"
                        type="tel"
                        required
                        value={payerMobile}
                        onChange={(e) => setPayerMobile(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm font-mono text-[#0A1628]"
                      />
                    </div>
                    <div>
                      <label htmlFor="pay-utr" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        UTR / Transaction Reference *
                      </label>
                      <input
                        id="pay-utr"
                        type="text"
                        required
                        value={utrReference}
                        onChange={(e) => setUtrReference(e.target.value)}
                        placeholder="12-digit UPI reference"
                        className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm font-mono text-[#0A1628]"
                      />
                    </div>
                    <div>
                      <label htmlFor="pay-prop" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                        Property / Location
                      </label>
                      <input
                        id="pay-prop"
                        type="text"
                        value={propertyInterest}
                        onChange={(e) => setPropertyInterest(e.target.value)}
                        placeholder="e.g. Greater Noida 100 sq yd plot"
                        className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-[#0A1628]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="pay-notes" className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                      Notes (Optional)
                    </label>
                    <input
                      id="pay-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Advisor name or token payment purpose"
                      className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-sm text-[#0A1628]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0A1628] mb-1.5">
                      Upload Payment Screenshot (Optional · JPEG/PNG/WebP, max 4 MB)
                    </label>
                    <label className="flex items-center justify-center gap-2 h-12 rounded-lg border border-dashed border-slate-300 hover:border-[#C9A24B] bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer px-4">
                      <Upload className="w-4 h-4 text-[#8F6D22]" />
                      <span className="truncate">
                        {screenshotName || 'Select screenshot for admin verification'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#0A1628] text-white text-sm font-semibold hover:bg-[#112240] disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit Reference (Pending Verification)'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Share Website & Permanent QR Codes */}
        <div id="share" className="pt-12 border-t border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#8F6D22] tracking-wide">08. Share &amp; Mobile QR</p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-[#0A1628]">
                  Share Door Bell Instantly
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Share our platform with family, partners, or co-investors using the native share sheet,
                  social channels, or scan the QR codes on any smartphone.
                </p>
              </div>

              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#C9A24B] text-[#0A1628] text-sm font-bold hover:bg-[#DFC070] cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Website</span>
              </button>

              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B]"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(siteUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B]"
                >
                  Facebook
                </a>
                <button
                  type="button"
                  onClick={() => copyText('instagram', shareMessage)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B] cursor-pointer"
                >
                  {copiedKey === 'instagram' ? 'Copied for Instagram' : 'Instagram'}
                </button>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(siteUrl)}&text=${encodeURIComponent(`${settings.brandName} – ${settings.tagline}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B]"
                >
                  Telegram
                </a>
                <a
                  href={`sms:?body=${encodeURIComponent(shareMessage)}`}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B]"
                >
                  SMS
                </a>
                <a
                  href={`mailto:?subject=${encodeURIComponent(`${settings.brandName} – Smart Real Estate`)}&body=${encodeURIComponent(shareMessage)}`}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B]"
                >
                  Email
                </a>
                <button
                  type="button"
                  onClick={() => copyText('link', siteUrl)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B] cursor-pointer"
                >
                  {copiedKey === 'link' ? 'Link Copied' : 'Copy Link'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col items-center text-center">
                <div ref={webQrRef} className="p-3 rounded-xl border border-slate-200 bg-white">
                  <QRCodeSVG value={siteUrl} size={148} level="M" fgColor="#0A1628" bgColor="#FFFFFF" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#0A1628]">
                  Website QR Code
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Scan on mobile to open Door Bell directly
                </p>
                <button
                  type="button"
                  onClick={() => downloadQrFromContainer(webQrRef.current, 'door-bell-website-qr.png')}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </button>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col items-center text-center">
                <div ref={appQrRef} className="p-3 rounded-xl border border-slate-200 bg-white">
                  <QRCodeSVG value={appInstallUrl} size={148} level="M" fgColor="#0A1628" bgColor="#FFFFFF" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-[#0A1628]">
                  App Install QR Code
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Open &amp; add Door Bell to your home screen
                </p>
                <button
                  type="button"
                  onClick={() => downloadQrFromContainer(appQrRef.current, 'door-bell-app-qr.png')}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0A1628] hover:border-[#C9A24B] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
