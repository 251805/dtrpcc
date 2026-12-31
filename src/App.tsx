import { useState, useEffect } from 'react';
import KioskView from './components/KioskView';
import TopNav from './components/TopNav';
import AttendanceCard from './components/AttendanceCard';
import AdminModal from './components/AdminModal';
import ReportModal from './components/ReportModal';
import OfflineIndicator from './components/OfflineIndicator';
import { getEmployees, getAttendanceSessions, seedEmployeesIfEmpty, testConnection } from './lib/firebase';
import { Employee } from './types';
import { Shield, Sparkles, User, Users, RefreshCw, AlertCircle } from 'lucide-react';

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const isKiosk = params.get('kiosk') === 'true';

  // Toggle state trackers for Admin / Reports views
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);

  // Active workforce counts
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [activeDutyCrew, setActiveDutyCrew] = useState<any[]>([]);
  const [loadingActiveList, setLoadingActiveList] = useState(false);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    // 1. Verify connection
    await testConnection();
    // 2. Force seed/sync initial employees inside Firestore
    await seedEmployeesIfEmpty(true);
    // 3. Load active data lists
    await handleRefreshAll();
  };

  const handleRefreshAll = async () => {
    setLoadingActiveList(true);
    try {
      const emps = await getEmployees();
      setEmployees(emps);

      const sessionsList = await getAttendanceSessions();
      
      // Filter sessions that have logout_at == null to track active crew
      const activeSess = sessionsList.filter((sess: any) => sess.logout_at === null);
      
      // Match names
      const matched = activeSess.map((sess: any) => {
        const empRecord = emps.find(e => e.eid === sess.employee_id);
        return {
          eid: sess.employee_id,
          name: empRecord ? empRecord.name : `Crew EID ${sess.employee_id}`,
          login_at: sess.login_at
        };
      });
      setActiveDutyCrew(matched);
    } catch (e) {
      console.warn("Refresh statistics matrix index failure:", e);
    } finally {
      setLoadingActiveList(false);
    }
  };

  if (isKiosk) {
    return <KioskView />;
  }

  return (
    <div id="app-viewport-root" className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans text-neutral-900 pb-8 sm:pb-12">
      <div className="w-full flex-col flex items-center">
        {/* Navigation Bar Header */}
        <TopNav 
          onOpenAdmin={() => setIsAdminOpen(true)} 
          onOpenReport={() => setIsReportOpen(true)} 
        />

        {/* Content workspace */}
        <main className="w-full max-w-6xl px-3 sm:px-6 py-5 sm:py-8 lg:py-10 flex flex-col lg:flex-row gap-5 sm:gap-6 lg:gap-8 items-center lg:items-start justify-center">
          {/* Main User Card column */}
          <div className="w-full max-w-2xl lg:flex-1 min-w-0 flex justify-center">
            <AttendanceCard onRefreshAll={handleRefreshAll} />
          </div>

          {/* Side panel displaying active personnel right now */}
          <div className="w-full max-w-2xl lg:w-[360px] xl:w-[400px] lg:shrink-0 bg-white p-4 sm:p-6 rounded-2xl border border-gray-100 shadow-md space-y-5 sm:space-y-6">
            <div className="flex justify-between items-center gap-2 pb-2 border-b border-gray-100">
              <h3 className="font-bold text-xs sm:text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2 min-w-0 truncate">
                <Users className="text-emerald-500 shrink-0" size={18} />
                <span className="truncate">Active Duty Crew ({activeDutyCrew.length})</span>
              </h3>
              <button 
                onClick={handleRefreshAll}
                className="p-2 hover:bg-slate-50 text-gray-500 rounded-lg transition shrink-0"
                title="Refresh logs"
              >
                <RefreshCw size={14} className={loadingActiveList ? "animate-spin" : ""} />
              </button>
            </div>

            {loadingActiveList ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-400 gap-2">
                <RefreshCw className="animate-spin text-emerald-500" size={24} />
                <span className="text-xs">Locating deployed personnel...</span>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] lg:max-h-[360px] overflow-y-auto pr-1">
                {activeDutyCrew.map((crew, k) => (
                  <div key={k} className="flex justify-between items-center gap-3 p-3 bg-slate-50 border border-gray-200 rounded-xl hover:shadow-xs transition min-w-0">
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <p className="font-bold text-sm text-neutral-900 truncate">{crew.name}</p>
                      <p className="font-mono text-xs text-indigo-600 font-bold truncate">EID: {crew.eid}</p>
                    </div>
                    <div className="text-right shrink-0 flex items-center gap-1.5 whitespace-nowrap">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                      <span className="text-[10px] sm:text-[11px] font-bold text-gray-500 font-mono tabular-nums">
                        IN: {crew.login_at instanceof Date ? crew.login_at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(crew.login_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
                {activeDutyCrew.length === 0 && (
                  <div className="flex flex-col items-center text-center py-8 text-slate-400 space-y-2">
                    <AlertCircle size={32} />
                    <p className="text-xs">No personnel currently logged in for shifts.</p>
                  </div>
                )}
              </div>
            )}

            <div className="p-3.5 sm:p-4 bg-indigo-50/50 border border-indigo-100 rounded-xl space-y-1.5">
              <span className="text-[10px] font-bold text-indigo-700 tracking-wider uppercase font-mono">Pairing Instructions</span>
              <p className="text-xs text-gray-600 leading-relaxed">
                Pair your smartphone with your Employee ID, then use your camera to scan the QR code to record logins.
              </p>
            </div>
          </div>
        </main>
      </div>

      {/* Admin console modal pop */}
      {isAdminOpen && (
        <AdminModal 
          onClose={() => setIsAdminOpen(false)} 
          onRefreshEmployeesList={handleRefreshAll}
        />
      )}

      {/* Monthly Report log metrics matrix modal pop */}
      {isReportOpen && (
        <ReportModal 
          onClose={() => setIsReportOpen(false)} 
        />
      )}

      {/* Offline status toast */}
      <OfflineIndicator />
    </div>
  );
}
