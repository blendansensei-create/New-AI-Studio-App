import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#1B4332] text-[#FFFDF9] text-xs font-semibold hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#FFFDF9] text-[#1B4332] text-xs font-semibold hover:bg-[#EBF1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Share className="w-3.5 h-3.5" />
        {isIOS ? 'Add to iPad' : 'Install App'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2621]/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ipad-install-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FFFDF9] border border-[#DED7C6] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="ipad-install-title" className="text-lg font-semibold text-[#1C2621]">
                  Add St Kieran&apos;s Math App to Home Screen
                </h3>
                <p className="text-xs text-[#526058] mt-1">
                  Works full-screen on classroom iPads and home tablets, even offline.
                </p>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526058] hover:bg-[#F7F4EC] cursor-pointer"
                aria-label="Close installation guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm text-[#1C2621]">
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-[#1B4332] bg-[#EBF1EC] w-6 h-6 rounded-md flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Open this page in <strong>Safari</strong> on your iPad or iPhone and tap the{' '}
                  <strong>Share</strong> button in the top toolbar.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-[#1B4332] bg-[#EBF1EC] w-6 h-6 rounded-md flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Scroll down the share sheet and select <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-[#1B4332] bg-[#EBF1EC] w-6 h-6 rounded-md flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  Tap <strong>Add</strong> in the top corner to place the St. Kieran&apos;s crest right on your iPad Home Screen.
                </span>
              </li>
            </ol>

            <button
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[#1B4332] text-[#FFFDF9] text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
