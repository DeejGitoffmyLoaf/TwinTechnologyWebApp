import React from 'react';
import { Link } from 'react-router-dom';
import { FileCheck, Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAppData } from '../context/AppDataContext';

export const Footer: React.FC = () => {
  const { settings } = useAppData();

  return (
    <footer className="border-t border-white/[0.08] bg-[#07090D] text-[#94A3B8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <BrandLogo variant="full" />
            <p className="text-sm text-[#94A3B8] max-w-md leading-relaxed">
              Central Pennsylvania&apos;s direct commercial &amp; residential low-voltage, cabling,
              CCTV, VoIP, POS, and enterprise networking contractor. 20+ years of hands-on
              infrastructure engineering with zero middleman markups.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#CBD5E1]">
              <a
                href={`tel:${settings.companyPhone.replace(/[^0-9+]/g, '')}`}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#00A3FF]" />
                {settings.companyPhone}
              </a>
              <a
                href={`mailto:${settings.companyEmail}`}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#00A3FF]" />
                {settings.companyEmail}
              </a>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#00A3FF]" />
                Mechanicsburg &amp; Harrisburg, PA
              </span>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-3">
              Core Infrastructure
            </h3>
            <ul className="space-y-2 text-sm">
              <li>Structured Cabling (Cat6/6a &amp; Fiber)</li>
              <li>4K IP CCTV &amp; Remote VMS</li>
              <li>Cloud &amp; On-Prem VoIP Systems</li>
              <li>PCI-Segmented POS Deployments</li>
              <li>Enterprise Wi-Fi &amp; Failover</li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-3">
              Direct Access
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/request-job" className="hover:text-white transition-colors">
                  Request a Job / Quote
                </Link>
              </li>
              <li>
                <Link to="/reviews" className="hover:text-white transition-colors">
                  Verified Client Reviews
                </Link>
              </li>
              <li>
                <a
                  href="/api/coi-document"
                  className="inline-flex items-center gap-1.5 text-[#38BDF8] hover:text-white transition-colors"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  Download Commercial COI
                </a>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-white transition-colors">
                  Dispatch &amp; Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B]">
          <div>
            &copy; {new Date().getFullYear()} Twin Technologies LLC · Central PA — Local. Trusted.
            Connected. · PA Reg #PA148920
          </div>
          <div>
            Maps integration subject to{' '}
            <a
              href="https://maps.google.com/help/terms_maps/"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#94A3B8]"
            >
              Google Maps Terms
            </a>{' '}
            &amp;{' '}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#94A3B8]"
            >
              Google Privacy Policy
            </a>
            .
          </div>
        </div>
      </div>
    </footer>
  );
};
