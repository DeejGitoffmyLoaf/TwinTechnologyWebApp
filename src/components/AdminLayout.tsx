import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Repeat,
  Settings,
  Star,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAppData } from '../context/AppDataContext';

interface AdminLayoutProps {
  title: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/admin', label: 'Command Center', icon: LayoutDashboard, exact: true },
  { to: '/admin/orders', label: 'Work Orders', icon: ClipboardList },
  { to: '/admin/clients', label: 'Clients CRM', icon: Building2 },
  { to: '/admin/reviews', label: 'Reviews Hub', icon: Star },
  { to: '/admin/retainers', label: 'SLA Retainers', icon: Repeat },
  { to: '/admin/settings', label: 'Catalog & Settings', icon: Settings },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({ title, children }) => {
  const {
    authReady,
    isAdmin,
    isDemoMode,
    user,
    accessToken,
    enterDemoMode,
    signInGoogle,
    signOutUser,
  } = useAppData();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('demo') === '1' && !isAdmin && !isDemoMode) {
      enterDemoMode();
    }
  }, [searchParams, isAdmin, isDemoMode, enterDemoMode]);

  if (!authReady && searchParams.get('demo') !== '1') {
    return (
      <div className="min-h-screen bg-[#07090D] flex items-center justify-center text-sm text-[#94A3B8]">
        Initializing Twin Technologies Console...
      </div>
    );
  }

  if (!isAdmin && !isDemoMode && searchParams.get('demo') !== '1') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const renderSidebarLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? location.pathname === item.to
          : location.pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              active
                ? 'bg-[#0070F3]/15 text-white border border-[#0070F3]/35'
                : 'text-[#94A3B8] hover:text-white hover:bg-[#161C26]'
            }`}
          >
            <Icon className={`w-4 h-4 ${active ? 'text-[#38BDF8]' : 'text-[#64748B]'}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#07090D] text-[#E2E8F0] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-white/[0.08] bg-[#0B0E14]">
        <div className="h-16 px-4 flex items-center border-b border-white/[0.08]">
          <Link to="/admin">
            <BrandLogo variant="compact" />
          </Link>
        </div>

        {renderSidebarLinks()}

        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <div className="rounded-lg bg-[#07090D] border border-white/[0.06] p-3 text-xs">
            <div className="font-medium text-white truncate">
              {user?.displayName || (isDemoMode ? 'Demo Workspace Admin' : 'Admin')}
            </div>
            <div className="text-[#94A3B8] truncate mt-0.5">
              {user?.email || 'Sandbox Preview Mode'}
            </div>
            <div className="mt-2 font-mono text-[11px] text-[#38BDF8]">
              {accessToken ? 'Workspace OAuth Active' : isDemoMode ? 'Read/Preview Sandbox' : 'Auth Active'}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Site
            </Link>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[85vw] bg-[#0B0E14] border-r border-white/[0.1] flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08]">
              <BrandLogo variant="compact" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks()}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b border-white/[0.08] bg-[#07090D]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg bg-[#0F131A] border border-white/[0.08] text-white"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-lg font-semibold text-white truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isDemoMode && !isAdmin && (
              <button
                type="button"
                onClick={() => void signInGoogle()}
                className="px-3 py-1.5 rounded-lg bg-[#0070F3]/20 border border-[#0070F3]/40 text-xs font-medium text-[#7DD3FC] hover:bg-[#0070F3]/30 whitespace-nowrap"
              >
                <span className="hidden sm:inline">Connect Google Workspace</span>
                <span className="sm:hidden">Connect</span>
              </button>
            )}
            <Link
              to="/admin/orders"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F131A] border border-white/[0.08] hover:bg-[#161C26] text-xs font-medium text-[#CBD5E1]"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#00A3FF]" />
              Dispatch Board
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
