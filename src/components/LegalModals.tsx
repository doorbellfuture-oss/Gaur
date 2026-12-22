import React from 'react';
import { X } from 'lucide-react';

export type LegalModalType = 'privacy' | 'terms' | null;

interface LegalModalsProps {
  active: LegalModalType;
  email: string;
  address: string;
  primaryPhone: string;
  onClose: () => void;
}

export const LegalModals: React.FC<LegalModalsProps> = ({
  active,
  email,
  address,
  primaryPhone,
  onClose,
}) => {
  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={active === 'privacy' ? 'Privacy Policy' : 'Terms and Conditions'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white text-[#0A1628] p-6 sm:p-8 shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-2xl font-semibold">
              {active === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">DOOR BELL · {address}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#0A1628] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {active === 'privacy' ? (
          <div className="mt-5 space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>
              DOOR BELL respects your privacy and collects personal information only when you voluntarily submit
              an enquiry, schedule a site visit, or send a token payment reference for verification.
            </p>
            <h3 className="font-semibold text-[#0A1628]">Information We Collect</h3>
            <p>
              Enquiry details may include your full name, mobile/WhatsApp number, optional email address, preferred
              location, budget range, property type, payment preference, and any message you include. Payment
              reference submissions are stored privately and visible only to authorized administrators.
            </p>
            <h3 className="font-semibold text-[#0A1628]">Sensitive Financial Credentials</h3>
            <p>
              We never collect, store, or ask for UPI PINs, OTPs, net-banking passwords, or card CVVs through this
              website, WhatsApp, or the AI Property Assistant.
            </p>
            <h3 className="font-semibold text-[#0A1628]">Third-Party Services</h3>
            <p>
              Interactive maps are powered by Google Maps Platform and are subject to the Google Privacy Policy and
              Google Maps End User Terms. Optional background music loads only after you manually enable it.
            </p>
            <h3 className="font-semibold text-[#0A1628]">Contact & Data Requests</h3>
            <p>
              To update or request deletion of your enquiry data, contact us at{' '}
              <a href={`mailto:${email}`} className="underline text-[#0A1628] font-medium">
                {email}
              </a>{' '}
              or call {primaryPhone}.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>
              DOOR BELL provides real estate advisory and property discovery services across Delhi NCR, Mathura–Vrindavan,
              Saharanpur, and Dehradun. All listings, starting prices, plot dimensions, and booking percentages are
              indicative and subject to availability and individual project agreements.
            </p>
            <h3 className="font-semibold text-[#0A1628]">Legal Approvals & Due Diligence</h3>
            <p>
              Properties are never automatically marked as RERA, 80C, Section 143, Authority, Freehold, or Abadi
              approved without independent admin review of project documents. Buyers are encouraged to inspect original
              title deeds and statutory approvals prior to executing any agreement.
            </p>
            <h3 className="font-semibold text-[#0A1628]">Token Payments & Verification</h3>
            <p>
              Submitting a UTR reference or uploading a payment screenshot does not confirm receipt of funds. All
              payments remain in <strong>Pending Verification</strong> status until independently reconciled with our
              bank account by the DOOR BELL accounts team.
            </p>
            <h3 className="font-semibold text-[#0A1628]">AI Property Assistant</h3>
            <p>
              The built-in property assistant summarizes information from our current catalog only. It does not issue
              legal opinions, binding price quotes, or allotment commitments.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#0A1628] text-white text-sm font-semibold hover:bg-[#112240] cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};
