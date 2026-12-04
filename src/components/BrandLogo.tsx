import React from 'react';

interface BrandLogoProps {
  variant?: 'compact' | 'emblem' | 'full';
  className?: string;
}

/**
 * Faithful dark-mode vector adaptation of the official Twin Technologies emblem:
 * Metallic charcoal & electric-blue intertwined TT, orbiting RJ45 Ethernet swoosh,
 * and Pennsylvania keystone mountain silhouette.
 */
export const TwinTechMark: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 120 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="tt-left-steel" x1="12" y1="12" x2="58" y2="80" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#CBD5E1" />
        <stop offset="45%" stopColor="#64748B" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
      <linearGradient id="tt-right-blue" x1="56" y1="12" x2="96" y2="82" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#0070F3" />
        <stop offset="100%" stopColor="#033E8C" />
      </linearGradient>
      <linearGradient id="tt-swoosh-blue" x1="6" y1="68" x2="112" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0284C7" />
        <stop offset="55%" stopColor="#00A3FF" />
        <stop offset="100%" stopColor="#94A3B8" />
      </linearGradient>
      <linearGradient id="pa-mountain" x1="72" y1="54" x2="105" y2="82" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>

    {/* Orbiting Ethernet Cable Back Arc */}
    <path
      d="M28 24 C 50 4, 88 4, 102 20"
      stroke="url(#tt-swoosh-blue)"
      strokeWidth="3.5"
      strokeLinecap="round"
      opacity="0.85"
    />

    {/* Left Charcoal/Steel T */}
    <path
      d="M24 16 H64 L57 28 H47 V78 H33 V28 H24 V16 Z"
      fill="url(#tt-left-steel)"
      stroke="rgba(255,255,255,0.18)"
      strokeWidth="0.9"
    />

    {/* Right Electric Blue T */}
    <path
      d="M66 16 H102 L94 28 H81 V78 H67 V28 H59 L66 16 Z"
      fill="url(#tt-right-blue)"
      stroke="rgba(56,189,248,0.35)"
      strokeWidth="0.9"
    />

    {/* Pennsylvania State Silhouette with Mountain Ridge */}
    <path
      d="M75 56 H104 L107 62 L104 68 L107 73 L103 78 H75 V56 Z"
      fill="url(#pa-mountain)"
      stroke="#38BDF8"
      strokeWidth="1"
    />
    <path
      d="M77 75 L84 65 L90 71 L96 63 L103 75 Z"
      fill="#07090D"
      opacity="0.72"
    />

    {/* Front Orbiting Cat6 Cable Swoosh */}
    <path
      d="M26 28 C -2 48, 8 72, 48 62 C 78 55, 104 42, 107 24"
      stroke="url(#tt-swoosh-blue)"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M15 58 C 36 66, 78 52, 104 30"
      stroke="#E2E8F0"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.65"
    />

    {/* RJ45 Crystal Plug at Top Right */}
    <g transform="translate(101, 13) rotate(32)">
      <rect x="0" y="0" width="12" height="10" rx="1.8" fill="#0070F3" stroke="#7DD3FC" strokeWidth="1" />
      <rect x="8" y="1.5" width="6" height="7" rx="1" fill="#E2E8F0" />
      <line x1="10" y1="2.5" x2="10" y2="7.5" stroke="#F59E0B" strokeWidth="0.9" />
      <line x1="12" y1="2.5" x2="12" y2="7.5" stroke="#F59E0B" strokeWidth="0.9" />
    </g>
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'compact', className = '' }) => {
  if (variant === 'emblem') {
    return (
      <div className={`inline-flex flex-col items-center select-none ${className}`}>
        <TwinTechMark className="w-28 h-24" />
        <div className="mt-1 text-center">
          <div className="font-display text-2xl font-extrabold tracking-tight bg-gradient-to-r from-[#38BDF8] via-[#0070F3] to-[#94A3B8] bg-clip-text text-transparent leading-none">
            TWIN
          </div>
          <div className="font-display text-[11px] font-semibold tracking-[0.28em] text-[#E2E8F0] mt-1">
            TECHNOLOGIES
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'full') {
    return (
      <div className={`inline-flex items-center gap-4 select-none ${className}`}>
        <TwinTechMark className="w-16 h-14 shrink-0" />
        <div>
          <div className="font-display text-xl font-extrabold tracking-tight text-white leading-none">
            TWIN <span className="text-[#00A3FF]">TECHNOLOGIES</span>
          </div>
          <div className="text-xs text-[#94A3B8] mt-1 tracking-wide">
            Building Connections for a Smarter Tomorrow
          </div>
        </div>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <TwinTechMark className="w-8 h-7 shrink-0" />
      <span className="font-display text-base font-bold tracking-normal text-white whitespace-nowrap shrink-0">
        Twin Technologies
      </span>
    </span>
  );
};
