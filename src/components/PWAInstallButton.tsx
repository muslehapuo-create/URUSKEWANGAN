import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[40px] px-3 py-2 text-xs font-semibold text-[#173b35] bg-[#e9f2ed] hover:bg-[#dcebe3] rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[40px] px-3 py-2 text-xs font-semibold text-[#173b35] bg-[#e9f2ed] hover:bg-[#dcebe3] rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Pasang iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-[#dce5e0] shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#182420]">
                  Pasang di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup"
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#5b6b63] hover:bg-[#f0f4f1]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#47564f]">
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#173b35]">1.</span>
                  <span>
                    Tekan butang <strong className="inline-flex items-center gap-1">Kongsi <Share className="w-3.5 h-3.5" /></strong> di bar Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#173b35]">2.</span>
                  <span>
                    Tatal ke bawah dan pilih <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#173b35] text-white text-sm font-semibold hover:bg-[#1f4d45]"
              >
                Faham
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
