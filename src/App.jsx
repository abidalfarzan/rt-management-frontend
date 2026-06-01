import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Home as HomeIcon, 
  Users as UsersIcon, 
  DollarSign as DollarIcon, 
  FileText as FileIcon, 
  BarChart3 as ChartIcon, 
  Calendar as CalendarIcon,
  Bell,
  Menu,
  X,
  ChevronRight
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Houses from './pages/Houses/Houses';
import Residents from './pages/Residents/Residents';
import Payments from './pages/Payments/Payments';
import Expenses from './pages/Expenses/Expenses';
import Reports from './pages/Reports/Reports';

const NAV_ITEMS = [
  { id: 'dashboard',  label: 'Dashboard',              icon: LayoutDashboard },
  { id: 'houses',     label: 'Houses (Rumah)',          icon: HomeIcon },
  { id: 'residents',  label: 'Residents (Penghuni)',    icon: UsersIcon },
  { id: 'payments',   label: 'Collections (Iuran)',     icon: DollarIcon },
  { id: 'expenses',   label: 'Expenses',                icon: FileIcon },
  { id: 'reports',    label: 'Reports',                 icon: ChartIcon },
];

function App() {
  const [activeTab, setActiveTab]         = useState('dashboard');
  const [currentDate, setCurrentDate]     = useState('');
  const [toasts, setToasts]               = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

  useEffect(() => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    setCurrentDate(new Date().toLocaleDateString('id-ID', options));
  }, []);

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const triggerNotification = (message, type = 'success') => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  const getPageTitle = () => {
    const map = {
      dashboard: 'Dashboard Overview',
      houses:    'Neighborhood Houses',
      residents: 'Resident Registry',
      payments:  'Fee Collections (Iuran)',
      expenses:  'Expenditures Logs',
      reports:   'Financial Statements & Reports',
    };
    return map[activeTab] ?? 'RT Management';
  };

  const renderActivePage = () => {
    const props = { triggerNotification };
    switch (activeTab) {
      case 'dashboard': return <Dashboard setActiveTab={setActiveTab} {...props} />;
      case 'houses':    return <Houses {...props} />;
      case 'residents': return <Residents {...props} />;
      case 'payments':  return <Payments {...props} />;
      case 'expenses':  return <Expenses {...props} />;
      case 'reports':   return <Reports {...props} />;
      default:          return <Dashboard setActiveTab={setActiveTab} {...props} />;
    }
  };

  const handleTabSelect = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  /* ── Sidebar inner content (shared between desktop & mobile drawer) ── */
  const SidebarContent = ({ showLabels }) => (
    <>
      {/* Logo */}
      <div className="flex items-center justify-between mb-8 px-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-[40px] h-10 rounded-xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center shadow-lg shadow-indigo-600/30 shrink-0">
            RT
          </div>
          {showLabels && (
            <span className="font-bold text-white text-lg tracking-tight whitespace-nowrap">
              RT-Link
            </span>
          )}
        </div>
        {mobileMenuOpen && (
          <button
            className="text-slate-400 hover:text-white cursor-pointer lg:hidden ml-2"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Nav items */}
      <ul className="flex flex-col gap-1.5 flex-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <li key={id}>
              <button
                className={`w-full flex items-center gap-4 p-3 rounded-xl cursor-pointer transition-all duration-200 text-left ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
                onClick={() => handleTabSelect(id)}
                title={!showLabels ? label : undefined}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {showLabels && (
                  <span className="text-sm font-medium whitespace-nowrap">{label}</span>
                )}
                {showLabels && isActive && (
                  <ChevronRight className="w-4 h-4 ml-auto opacity-60" />
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Footer */}
      {showLabels && (
        <div className="mt-auto border-t border-slate-800 pt-4 text-center text-xs text-slate-500 whitespace-nowrap">
          <p>© {new Date().getFullYear()} RT-Link App</p>
          <p className="text-[10px] mt-1 opacity-70">Console v1.0.0</p>
        </div>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800 font-sans">

      {/* ── Toast Notifications ── */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2 max-w-sm w-full px-4 md:px-0 pointer-events-none">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 p-4 rounded-xl shadow-lg text-white text-sm font-medium animate-fade-in ${
              toast.type === 'success' ? 'bg-emerald-600' :
              toast.type === 'error'   ? 'bg-rose-600'    : 'bg-sky-600'
            }`}
          >
            <span>{toast.message}</span>
            <button
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="text-white hover:text-slate-200 cursor-pointer font-bold text-lg leading-none"
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* ── Mobile Backdrop ── */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ── MOBILE DRAWER (< lg) ── */}
      <aside
        className={`fixed top-0 left-0 h-screen z-50 flex flex-col bg-slate-900 text-slate-400 p-4 border-r border-slate-800 transition-transform duration-300 ease-in-out w-64 lg:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent showLabels={true} />
      </aside>

      {/* ── DESKTOP SIDEBAR (≥ lg) — hover to expand ── */}
      <aside
        className={`hidden lg:flex sticky top-0 h-screen flex-col bg-slate-900 text-slate-400 p-4 border-r border-slate-800 transition-all duration-300 ease-in-out shrink-0 overflow-hidden ${
          sidebarExpanded ? 'w-64' : 'w-[72px]'
        }`}
        onMouseEnter={() => setSidebarExpanded(true)}
        onMouseLeave={() => setSidebarExpanded(false)}
      >
        <SidebarContent showLabels={sidebarExpanded} />
      </aside>

      {/* ── Main Panel ── */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50 overflow-x-hidden">

        {/* Top bar */}
        <header className="sticky top-0 right-0 z-30 h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 shrink-0">
          <div className="flex items-center gap-3">
            {/* Hamburger — only on mobile/tablet */}
            <button
              className="text-slate-600 hover:text-slate-900 cursor-pointer lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-base sm:text-lg md:text-xl font-bold text-slate-800 tracking-tight truncate">
              {getPageTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-slate-50 border border-slate-200/60 rounded-xl py-1.5 px-3.5 text-xs font-semibold text-slate-500">
              <CalendarIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="hidden md:inline">{currentDate}</span>
              <span className="md:hidden">{new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>

            <button
              className="w-10 h-10 rounded-full flex items-center justify-center border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer relative"
              onClick={() => triggerNotification('Logged in as Administrator', 'info')}
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full flex-1">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}

export default App;
