import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  CreditCard,
  FileCheck,
  MapPin,
  Network,
  PhoneCall,
  ShieldCheck,
  Star,
  Wifi,
  Wrench,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { CentralPaMap } from '../components/CentralPaMap';
import { CENTRAL_PA_HUBS, SEED_IMAGE_PATHS } from '../data/seedData';
import { useAppData } from '../context/AppDataContext';
import { computeAggregateRating } from '../utils/quotes';

const SERVICE_PILLARS = [
  {
    name: 'Structured Cabling',
    icon: Network,
    summary:
      'Cat6 / Cat6a plenum cabling, OM3/OM4 fiber backbones, patch panels, and certified Fluke test documentation.',
    specs: ['IDF / MDF Rack Cleanups', 'Fiber Optic Splicing', 'Certified Drop Testing'],
  },
  {
    name: 'CCTV Systems',
    icon: Camera,
    summary:
      '4K AI PoE turret & LPR cameras, rack-mount NVR storage, multi-site VMS, and encrypted mobile viewing.',
    specs: ['30–90 Day Retention', 'Night-Color & LPR Optics', 'Zero Monthly Cloud Tax'],
  },
  {
    name: 'VoIP Phone Systems',
    icon: PhoneCall,
    summary:
      'Cloud & on-prem PBX deployments, Yealink/Poly handsets, auto-attendant trees, and QoS voice VLANs.',
    specs: ['Number Porting & E911', 'Multi-Site Ring Groups', 'SIP Trunk Optimization'],
  },
  {
    name: 'POS Systems',
    icon: CreditCard,
    summary:
      'Toast, Clover & Square terminal cabling, kitchen KDS/printer drops, and PCI-compliant VLAN isolation.',
    specs: ['Segmented POS VLANs', 'Thermal Printer Drops', 'LTE Failover Cutover'],
  },
  {
    name: 'Network Solutions',
    icon: Wifi,
    summary:
      'Enterprise Wi-Fi 7 heatmapping, UniFi / Cisco / Meraki switching, dual-WAN firewalls, and outage recovery.',
    specs: ['Seamless Roaming Mesh', 'Dual-ISP Failover', 'Zero-Trust Guest VLANs'],
  },
];

const REVIEW_FILTERS = [
  'All',
  'Structured Cabling',
  'CCTV Systems',
  'VoIP Phone Systems',
  'POS Systems',
  'Network Solutions',
];

export const LandingPage: React.FC = () => {
  const { reviews, settings } = useAppData();
  const [selectedFilter, setSelectedFilter] = useState('All');

  const publishedReviews = useMemo(
    () => reviews.filter((r) => r.status === 'PUBLISHED'),
    [reviews]
  );

  const ratingSummary = useMemo(() => computeAggregateRating(reviews), [reviews]);

  const filteredReviews = useMemo(() => {
    if (selectedFilter === 'All') return publishedReviews;
    return publishedReviews.filter((r) => r.serviceCategory === selectedFilter);
  }, [publishedReviews, selectedFilter]);

  return (
    <div className="min-h-screen bg-[#07090D] text-[#E2E8F0] flex flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-white/[0.08]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[480px] rounded-full bg-[#0070F3]/15 blur-[130px]"
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 relative">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5 text-[#38BDF8] font-medium">
                    <MapPin className="w-3.5 h-3.5" />
                    Central PA — Local. Trusted. Connected.
                  </span>
                  <span aria-hidden="true" className="text-white/20">
                    /
                  </span>
                  <span>20+ Years Experience</span>
                  <span aria-hidden="true" className="text-white/20">
                    /
                  </span>
                  <a
                    href="#reviews"
                    className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 transition-colors"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-semibold">
                      {ratingSummary.average.toFixed(1)}/5
                    </span>
                    <span className="text-[#94A3B8]">
                      ({ratingSummary.count} Verified PA Reviews)
                    </span>
                  </a>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.06]">
                  Building Connections for a{' '}
                  <span className="bg-gradient-to-r from-[#38BDF8] via-[#00A3FF] to-[#E2E8F0] bg-clip-text text-transparent">
                    Smarter Tomorrow
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-[#94A3B8] max-w-2xl leading-relaxed">
                  Direct enterprise IT, structured cabling, 4K CCTV, VoIP, POS, and wireless
                  infrastructure engineering across Central Pennsylvania. Work directly with our
                  local senior technicians—zero marketplace markups, instant COI, and transparent
                  portal quoting.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    to="/request-job"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-semibold text-white shadow-[0_0_28px_rgba(0,112,243,0.4)] hover:opacity-95 transition-opacity"
                  >
                    Request a Job / Quote
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/portal/ttportal_hershey_bistro_quote_2026"
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg bg-[#0F131A] border border-white/[0.12] hover:bg-[#161C26] text-sm font-medium text-[#E2E8F0] transition-colors"
                  >
                    Preview Live Client Portal
                  </Link>
                </div>

                <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#94A3B8]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    $2M Commercial Liability &amp; Workers Comp
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#00A3FF]" />
                    Design · Install · Support
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <PhoneCall className="w-4 h-4 text-[#00A3FF]" />
                    Dispatch: {settings.companyPhone}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative rounded-2xl overflow-hidden border border-white/[0.1] bg-[#0F131A] shadow-2xl">
                  <img
                    src={SEED_IMAGE_PATHS.heroDatacenter}
                    alt="Twin Technologies structured network rack and fiber patch installation"
                    className="w-full h-[360px] object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07090D] via-[#07090D]/35 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-[#7DD3FC]">
                      <span>CENTRAL PA DISPATCH ACTIVE</span>
                      <span>PA #PA148920</span>
                    </div>
                    <div className="font-display text-base font-semibold text-white">
                      Harrisburg · Mechanicsburg · Hershey · Lancaster · York
                    </div>
                    <p className="text-xs text-[#CBD5E1]">
                      Same-week site surveys and priority commercial SLA dispatch across 7 counties.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5 Core Service Pillars & Lifecycle */}
        <section id="services" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#00A3FF] mb-2">
                Core Infrastructure Capabilities
              </p>
              <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                Design · Install · Support · And Much More
              </h2>
            </div>
            <p className="text-sm text-[#94A3B8] max-w-md">
              End-to-end low-voltage and IT systems engineered cleanly for commercial facilities,
              restaurants, clinics, warehouses, and smart estates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICE_PILLARS.map((service) => {
              const Icon = service.icon;
              return (
                <div
                  key={service.name}
                  className="rounded-xl bg-[#0F131A] border border-white/[0.08] hover:border-[#0070F3]/40 p-6 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="w-11 h-11 rounded-lg bg-[#0070F3]/15 border border-[#0070F3]/30 flex items-center justify-center text-[#00A3FF] mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white mb-2">
                      {service.name}
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed mb-4">
                      {service.summary}
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#CBD5E1] mb-6">
                      {service.specs.map((spec) => (
                        <li key={spec} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to={`/request-job?service=${encodeURIComponent(service.name)}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#38BDF8] hover:text-white transition-colors"
                  >
                    Request {service.name} Quote
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}

            {/* 6th Bento Tile: Priority Emergency & Retainers */}
            <div className="rounded-xl bg-gradient-to-br from-[#0F131A] to-[#0B1628] border border-[#0070F3]/30 p-6 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300 mb-4">
                  <Wrench className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-white mb-2">
                  Emergency Troubleshooting &amp; SLAs
                </h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed mb-4">
                  Down POS registers, switch loops, severed fiber, or dead camera NVRs? Our local
                  Central PA technicians dispatch rapidly with diagnostic gear on the truck.
                </p>
                <div className="rounded-lg bg-[#07090D]/80 border border-white/[0.06] p-3 text-xs text-[#CBD5E1] space-y-1">
                  <div className="font-mono text-amber-300">DIRECT DISPATCH ADVANTAGE</div>
                  <div>No Field Nation dispatch delays or out-of-state call centers.</div>
                </div>
              </div>
              <Link
                to="/request-job?service=Emergency%20Troubleshooting"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-amber-300 hover:text-amber-200 transition-colors"
              >
                Dispatch Emergency Tech
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Proof & Trust: Before / After Rack Slider */}
        <section className="border-y border-white/[0.08] bg-[#0B0E14]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-mono uppercase tracking-widest text-[#00A3FF]">
                  Craftsmanship Proof
                </p>
                <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                  From Tangled Closets to Certified Infrastructure
                </h2>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Messy closets cause mystery outages, overheating switches, and hours of wasted
                  troubleshooting. We remediate live racks cleanly—often after hours—delivering
                  port schedules, Fluke test reports, and photo closeout vaults inside your Client
                  Portal.
                </p>

                <div className="space-y-3 pt-2">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Licensed &amp; Insured (Instant COI Available)
                      </div>
                      <div className="text-xs text-[#94A3B8]">
                        $2M General Aggregate + Workers Comp verification downloadable on demand.
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-[#00A3FF] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Zero Subcontractor Guesswork
                      </div>
                      <div className="text-xs text-[#94A3B8]">
                        Every installation is handled by vetted Twin Technologies Central PA staff.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  <a
                    href="/api/coi-document"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F131A] border border-white/[0.12] hover:bg-[#161C26] text-xs font-medium text-white transition-colors"
                  >
                    <FileCheck className="w-4 h-4 text-[#00A3FF]" />
                    Download Commercial COI
                  </a>
                  <Link
                    to="/request-job?service=Structured%20Cabling"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0070F3]/15 border border-[#0070F3]/40 hover:bg-[#0070F3]/25 text-xs font-medium text-[#7DD3FC] transition-colors"
                  >
                    Schedule Rack Remediation
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                <BeforeAfterSlider
                  beforeSrc={SEED_IMAGE_PATHS.rackBefore}
                  afterSrc={SEED_IMAGE_PATHS.rackAfter}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Central PA Coverage Map */}
        <section id="coverage" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 space-y-5">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-[#00A3FF] mb-2">
                  Service Territory
                </p>
                <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                  Central PA On-Site Dispatch Coverage
                </h2>
                <p className="text-sm text-[#94A3B8] mt-3 leading-relaxed">
                  Dispatched locally from Mechanicsburg &amp; Harrisburg across Dauphin, Cumberland,
                  Lancaster, York, Lebanon, and Centre counties.
                </p>
              </div>

              <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] divide-y divide-white/[0.06]">
                {CENTRAL_PA_HUBS.map((hub) => (
                  <div
                    key={hub.name}
                    className="px-4 py-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-medium text-white">{hub.name}, PA</span>
                      <span className="text-[#64748B] ml-2">{hub.county} County</span>
                    </div>
                    <span className="font-mono text-[#38BDF8]">{hub.responseTime}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8">
              <CentralPaMap mode="hubs" heightClass="h-[460px]" />
            </div>
          </div>
        </section>

        {/* Client Reviews & Verified Testimonials */}
        <section id="reviews" className="border-t border-white/[0.08] bg-[#0B0E14]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-mono text-amber-300 mb-2">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>
                    {ratingSummary.average.toFixed(1)} OUT OF 5.0 · {ratingSummary.count} VERIFIED
                    CENTRAL PA REVIEWS
                  </span>
                </div>
                <h2 className="font-display text-3xl font-bold text-white tracking-tight">
                  Trusted by Local Businesses &amp; Facilities
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  to="/reviews"
                  className="px-4 py-2 rounded-lg border border-white/[0.1] bg-[#0F131A] hover:bg-[#161C26] text-xs font-medium text-white transition-colors"
                >
                  All Reviews
                </Link>
                <Link
                  to="/reviews#submit"
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-medium text-white hover:opacity-95 transition-opacity"
                >
                  Leave a Review
                </Link>
              </div>
            </div>

            {/* Interactive Service Filter Tabs */}
            <div className="flex flex-wrap gap-2 mb-8">
              {REVIEW_FILTERS.map((cat) => {
                const active = selectedFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#00A3FF]/60 bg-[#0070F3]/20 text-white'
                        : 'border-white/[0.08] bg-[#0F131A] text-[#94A3B8] hover:text-white hover:bg-[#161C26]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Review Cards Grid */}
            {filteredReviews.length === 0 ? (
              <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-8 text-center text-sm text-[#94A3B8]">
                No published reviews in this category yet. Select All to view all Central PA reviews.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredReviews.slice(0, 6).map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5 text-amber-400">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="w-4 h-4 fill-amber-400" />
                          ))}
                        </div>
                        <span className="text-[11px] font-mono text-[#38BDF8]">
                          {rev.serviceCategory}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-semibold text-white leading-snug">
                        {rev.title}
                      </h3>

                      <p className="text-sm text-[#CBD5E1] leading-relaxed">
                        &ldquo;{rev.body}&rdquo;
                      </p>

                      {rev.thumbnailUrl && (
                        <img
                          src={rev.thumbnailUrl}
                          alt={`${rev.companyName || rev.reviewerName} completed project`}
                          className="w-full h-32 object-cover rounded-lg border border-white/[0.06]"
                        />
                      )}

                      {rev.ownerReply && (
                        <div className="rounded-lg bg-[#07090D] border border-[#0070F3]/25 p-3 text-xs">
                          <div className="font-semibold text-[#38BDF8] mb-1">
                            Twin Technologies Owner Reply
                          </div>
                          <p className="text-[#94A3B8] leading-relaxed">{rev.ownerReply}</p>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-white">{rev.reviewerName}</div>
                        <div className="text-[#94A3B8]">
                          {rev.companyName ? `${rev.companyName} · ` : ''}
                          {rev.city}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-400">Verified</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Bottom Conversion Band */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="rounded-2xl bg-gradient-to-r from-[#0F131A] via-[#0E1A2F] to-[#0F131A] border border-[#0070F3]/35 p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Ready for Clean, Reliable Infrastructure in Central PA?
              </h2>
              <p className="text-sm text-[#CBD5E1]">
                Submit your site scope in under 3 minutes and get an instant client portal tracking
                link—no phone tag or marketplace friction.
              </p>
            </div>
            <Link
              to="/request-job"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-semibold text-white shadow-[0_0_24px_rgba(0,112,243,0.4)] hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              Start Job Request Wizard
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};
