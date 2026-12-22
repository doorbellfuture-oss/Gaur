import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../lib/pwa';

interface PWAInstallButtonProps {
  variant?: 'navy' | 'gold' | 'outline';
  className?: string;
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'outline',
  className = '',
  label = 'Install App',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]';
  const styles =
    variant === 'gold'
      ? 'bg-[#C9A24B] text-[#0A1628] hover:bg-[#DFC070]'
      : variant === 'navy'
      ? 'bg-[#0A1628] text-white hover:bg-[#112240]'
      : 'border border-white/30 text-white hover:bg-white/10';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button type="button" onClick={handleClick} className={`${base} ${styles} ${className}`}>
        <Download className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Door Bell App"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white text-[#0A1628] p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0A1628] text-[#DFC070] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold">Install Door Bell App</h3>
                  <p className="text-xs text-slate-500">Add directly to your home screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 rounded-lg text-slate-500 hover:text-[#0A1628] hover:bg-slate-100 cursor-pointer"
                aria-label="Close installation guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-slate-700 leading-relaxed">
              {isIOS ? (
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2">
                  <p className="font-semibold text-[#0A1628]">On iPhone / iPad (Safari)</p>
                  <p className="flex items-center gap-2">
                    <span>1. Tap the</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0A1628]">
                      <Share className="w-4 h-4" /> Share
                    </span>
                    <span>icon in the browser bar.</span>
                  </p>
                  <p>2. Scroll down and select <strong>Add to Home Screen</strong>.</p>
                  <p>3. Tap <strong>Add</strong> in the top-right corner.</p>
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-1.5">
                    <p className="font-semibold text-[#0A1628]">On Android (Chrome / Edge)</p>
                    <p>Open the browser menu (three dots) and tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-1.5">
                    <p className="font-semibold text-[#0A1628]">On iPhone / iPad (Safari)</p>
                    <p>Tap <strong>Share</strong> in Safari, then select <strong>Add to Home Screen</strong>.</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-1.5">
                    <p className="font-semibold text-[#0A1628]">On Desktop (Chrome / Edge)</p>
                    <p>Click the install icon on the right side of the browser address bar.</p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-lg bg-[#0A1628] py-2.5 text-sm font-semibold text-white hover:bg-[#112240] transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
      role="status"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline mode — viewing cached listings</span>
    </div>
  );
};
