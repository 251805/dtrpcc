import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Clock, Wifi } from 'lucide-react';

export default function KioskView() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayStr = time.toISOString().split('T')[0];
  const qrValue = `a10dance-daily-qr-${todayStr}`;

  return (
    <div id="kiosk-container" className="min-h-screen bg-neutral-900 text-white p-4 sm:p-6 md:p-8 flex flex-col items-center justify-center font-sans">
      <div id="kiosk-header" className="flex flex-col sm:flex-row justify-between items-center sm:items-center gap-4 w-full max-w-4xl mb-8 sm:mb-12 border-b border-neutral-800 pb-5 sm:pb-6">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <img 
            id="kiosk-logo"
            src="https://raw.githubusercontent.com/251805/etcfile/main/PCCLogo.png" 
            alt="PCC Logo" 
            className="h-12 sm:h-16 w-auto object-contain select-none shrink-0"
            referrerPolicy="no-referrer"
          />
          <h1 id="kiosk-title" className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight leading-tight">Pagbilao Command Center</h1>
        </div>
        <div id="system-status" className="flex items-center gap-2 text-green-400 bg-green-500/10 px-3 py-1.5 rounded-full border border-green-500/20 shrink-0 whitespace-nowrap">
          <Wifi size={16} className="animate-pulse shrink-0" />
          <span className="text-xs sm:text-sm font-semibold tracking-wide">Online</span>
        </div>
      </div>

      <div id="kiosk-main" className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 w-full max-w-4xl items-center">
        <div id="kiosk-clock-panel" className="space-y-3 sm:space-y-4 text-center md:text-left">
          <h2 id="kiosk-clock-label" className="text-gray-400 text-sm sm:text-base md:text-lg uppercase tracking-wider">Current Time</h2>
          <div id="kiosk-clock" className="text-[clamp(2.25rem,9vw,3.75rem)] leading-none font-mono font-bold tabular-nums whitespace-nowrap">
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <p id="kiosk-date" className="text-base sm:text-lg md:text-xl text-gray-300">
            {time.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div id="qr-panel" className="bg-white p-5 sm:p-6 rounded-2xl flex flex-col items-center w-full max-w-xs sm:max-w-sm mx-auto">
          <QRCodeSVG id="kiosk-qr" value={qrValue} size={256} className="w-full max-w-[220px] sm:max-w-[256px] h-auto" />
          <p id="qr-label" className="text-neutral-900 mt-4 text-xs sm:text-sm font-semibold text-center leading-snug">Please visit dtrpcc.vercel.app to bind your device.</p>
          <p id="qr-expiry" className="text-neutral-500 text-xs font-mono mt-1">{todayStr}</p>
        </div>
      </div>
    </div>
  );
}
