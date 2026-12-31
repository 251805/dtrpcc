import { useState } from 'react';
import { Download, Share, PlusSquare, MoreVertical, X, Smartphone, Monitor } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export default function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        id="btn-nav-install"
        type="button"
        onClick={handleClick}
        className="flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-[34px] bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
        title="Install Pagbilao Command Center DTR app"
      >
        <Download size={14} className="shrink-0" />
        <span className="hidden lg:inline">Install App</span>
        <span className="lg:hidden">Install</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div
            className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl bg-white text-neutral-900 shadow-2xl border border-gray-200 p-5 sm:p-6 space-y-4 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl border border-gray-200 bg-white p-1 flex items-center justify-center shrink-0 shadow-xs">
                  <img
                    src="/pwa-192x192.png"
                    alt="PCC DTR Icon"
                    className="w-full h-full object-contain rounded-lg"
                  />
                </div>
                <div className="min-w-0">
                  <h3 id="pwa-guide-title" className="text-base sm:text-lg font-extrabold tracking-tight text-neutral-900 leading-tight">
                    Install PCC DTR
                  </h3>
                  <p className="text-xs text-gray-500 truncate">Pagbilao Command Center</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition shrink-0"
                aria-label="Close install guide"
              >
                <X size={18} />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-3 text-sm text-gray-700">
                <p className="text-xs text-gray-500 leading-relaxed">
                  On iPhone or iPad, install this app from Safari in two quick steps:
                </p>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-gray-200">
                  <Share size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm leading-snug">
                    1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-gray-200">
                  <PlusSquare size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm leading-snug">
                    2. Scroll down and tap <strong>Add to Home Screen</strong>, then confirm <strong>Add</strong>.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-gray-700">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-gray-200">
                  <Smartphone size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm leading-snug space-y-1 min-w-0">
                    <p className="font-bold text-neutral-900">Android (Google Chrome)</p>
                    <p className="text-gray-600">
                      Tap the menu icon <MoreVertical size={13} className="inline -mt-0.5 text-gray-700" /> in the top-right corner, then choose <strong>Install app</strong>.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-gray-200">
                  <Monitor size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm leading-snug space-y-1 min-w-0">
                    <p className="font-bold text-neutral-900">Desktop (Chrome / Edge)</p>
                    <p className="text-gray-600">
                      Click the <strong>Install</strong> icon on the right side of your browser&apos;s address bar.
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed pt-1">
                  If you only see &ldquo;Create shortcut&rdquo;, open the live site directly in its own browser tab (not inside a preview frame) over HTTPS.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold transition cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
