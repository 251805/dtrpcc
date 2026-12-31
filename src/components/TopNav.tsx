import { Shield, FileText, Smartphone, Monitor } from 'lucide-react';

interface TopNavProps {
  onOpenAdmin: () => void;
  onOpenReport: () => void;
}

export default function TopNav({ onOpenAdmin, onOpenReport }: TopNavProps) {
  const handleOpenKiosk = () => {
    window.open(`${window.location.origin}${window.location.pathname}?kiosk=true`, '_blank');
  };

  return (
    <header id="app-header" className="w-full bg-neutral-900 text-white border-b border-neutral-800 px-3 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4 shadow-md font-sans">
      <div className="flex items-center gap-3 w-full sm:w-auto min-w-0 justify-center sm:justify-start">
        <div className="p-1 bg-white rounded-lg flex items-center justify-center shadow-xs shrink-0">
          <img 
            src="https://raw.githubusercontent.com/251805/etcfile/main/PCCLogo.png" 
            alt="PCC Logo" 
            className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "https://github.com/251805/etcfile/blob/main/PCCLogo.png?raw=true";
            }}
          />
        </div>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-tight truncate">PCC DTR Tracking System</h1>
          <p className="text-[10px] text-gray-400 font-mono tracking-wide truncate">PAGBILAO COMMAND CENTER • GMT+8</p>
        </div>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto shrink-0">
        <button 
          id="btn-nav-kiosk"
          onClick={handleOpenKiosk}
          className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-[34px] bg-neutral-800 hover:bg-neutral-700 text-gray-300 hover:text-white text-xs font-semibold rounded-lg transition whitespace-nowrap shrink-0"
        >
          <Monitor size={14} className="shrink-0" />
          <span className="hidden sm:inline">QR Display</span>
          <span className="sm:hidden">QR</span>
        </button>
        <button 
          id="btn-nav-report"
          onClick={onOpenReport}
          className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-[34px] bg-neutral-800 hover:bg-neutral-700 text-gray-300 hover:text-white text-xs font-semibold rounded-lg transition whitespace-nowrap shrink-0"
        >
          <FileText size={14} className="shrink-0" />
          <span>Report</span>
        </button>
        <button 
          id="btn-nav-admin"
          onClick={onOpenAdmin}
          className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-[34px] bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition shadow-xs whitespace-nowrap shrink-0"
        >
          <Shield size={14} className="shrink-0" />
          <span>Admin Console</span>
        </button>
      </div>
    </header>
  );
}
