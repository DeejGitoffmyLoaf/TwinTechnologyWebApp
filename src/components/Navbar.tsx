import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAppData } from '../context/AppDataContext';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { orders } = useAppData();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalModalOpen, setPortalModalOpen] = useState(false);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupError, setLookupError] = useState('');

  const handlePortalLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = lookupInput.trim();
    if (!raw) {
      setLookupError('Enter your Portal Token or Reference Code (e.g., TT-2026-0101).');
      return;
    }
    const matched = orders.find(
      (o) =>
        o.portalToken.toLowerCase() === raw.toLowerCase() ||
        o.referenceCode.toLowerCase() === raw.toLowerCase()
    );
    if (matched) {
      setPortalModalOpen(false);
      setLookupInput('');
      setLookupError('');
      navigate(`/portal/${matched.portalToken}`);
      return;
    }
    if (raw.length >= 24) {
      setPortalModalOpen(false);
      setLookupInput('');
      setLookupError('');
      navigate(`/portal/${encodeURIComponent(raw)}`);
      return;
    }
    setLookupError('No matching work order found. Try a valid token or reference like TT-2026-0101.');
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      active ? 'text-white' : 'text-[#94A3B8] hover:text-white'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07090D]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand */}
          <Link to="/" className="shrink-0 focus:outline-none">
            <BrandLogo variant="compact" />
          </Link>

          {/* Zone 2: Navigation Links (Desktop) */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-7">
            <a href="/#services" className={navLinkClass(false)}>
              Services
            </a>
            <a href="/#coverage" className={navLinkClass(false)}>
              Coverage
            </a>
            <Link to="/reviews" className={navLinkClass(location.pathname === '/reviews')}>
              Reviews
            </Link>
            <Link to="/request-job" className={navLinkClass(location.pathname === '/request-job')}>
              Request Job
            </Link>
            <Link to="/admin/login" className={navLinkClass(location.pathname.startsWith('/admin'))}>
              Admin
            </Link>
          </nav>

          {/* Zone 3: Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPortalModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-medium text-white shadow-[0_0_20px_rgba(0,112,243,0.35)] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-4 h-4" />
              Client Portal
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 rounded-lg border border-white/[0.08] bg-[#0F131A] text-[#E2E8F0]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-white/[0.08] bg-[#07090D] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5">
              <a
                href="/#services"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#CBD5E1] py-1.5"
              >
                Services
              </a>
              <a
                href="/#coverage"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#CBD5E1] py-1.5"
              >
                Central PA Coverage
              </a>
              <Link
                to="/reviews"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#CBD5E1] py-1.5"
              >
                Verified Reviews
              </Link>
              <Link
                to="/request-job"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#CBD5E1] py-1.5"
              >
                Request a Job / Quote
              </Link>
              <Link
                to="/admin/login"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#CBD5E1] py-1.5"
              >
                Admin Console
              </Link>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setPortalModalOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-medium text-white"
            >
              <KeyRound className="w-4 h-4" />
              Client Portal Login
            </button>
          </div>
        )}
      </header>

      {/* Client Portal Lookup Modal */}
      {portalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-lookup-title"
        >
          <div className="w-full max-w-md rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 id="portal-lookup-title" className="font-display text-lg font-semibold text-white">
                  Client Portal Access
                </h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Enter your magic-link token or work order reference code to view quotes, sign, pay, or inspect closeout files.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPortalModalOpen(false)}
                aria-label="Close portal lookup"
                className="text-[#94A3B8] hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePortalLookup} className="space-y-4">
              <div>
                <label htmlFor="portal-lookup-input" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Reference Code or Magic Token
                </label>
                <input
                  id="portal-lookup-input"
                  type="text"
                  value={lookupInput}
                  onChange={(e) => {
                    setLookupInput(e.target.value);
                    setLookupError('');
                  }}
                  placeholder="TT-2026-0101 or ttportal_..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm font-mono text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#00A3FF]"
                />
                {lookupError && <p className="text-xs text-rose-400 mt-1.5">{lookupError}</p>}
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-medium text-white hover:opacity-95 transition-opacity"
              >
                Open Client Portal
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-white/[0.08]">
              <p className="text-xs font-medium text-[#94A3B8] mb-2.5">
                Quick-Launch Sample Client Portals
              </p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setPortalModalOpen(false);
                    navigate('/portal/ttportal_hershey_bistro_quote_2026');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.06] hover:border-[#0070F3]/40 text-left transition-colors"
                >
                  <div>
                    <div className="text-xs font-mono text-[#38BDF8]">TT-2026-0101</div>
                    <div className="text-xs text-[#CBD5E1]">Susquehanna Hospitality · Quote &amp; E-Sign</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortalModalOpen(false);
                    navigate('/portal/ttportal_lancaster_voip_2026');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.06] hover:border-[#0070F3]/40 text-left transition-colors"
                >
                  <div>
                    <div className="text-xs font-mono text-emerald-400">TT-2026-0103</div>
                    <div className="text-xs text-[#CBD5E1]">Conestoga Dental · Closeout Vault &amp; Review</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
