import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  FileText,
  KeyRound,
  Upload,
  X,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { AddressAutocompleteInput } from '../components/CentralPaMap';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import type { MediaAsset, ServicePhase, ServicePillar } from '../types/domain';

const ALL_SERVICES: ServicePillar[] = [
  'Structured Cabling',
  'CCTV Systems',
  'VoIP Phone Systems',
  'POS Systems',
  'Network Solutions',
  'Emergency Troubleshooting',
];

const SERVICE_PHASES: ServicePhase[] = [
  'Design & Consult',
  'New Installation',
  'Upgrade / Rack Cleanup',
  'Ongoing Support',
];

const PROPERTY_TYPES = [
  'Commercial / Office',
  'Commercial / Restaurant',
  'Warehouse / Industrial',
  'Medical / Clinic',
  'Retail / Multi-Site',
  'Residential / Smart Home',
];

const TIMELINES = [
  'Emergency / ASAP',
  'Within 1-2 Weeks',
  'Within 30 Days',
  'Planning / Budget Quote',
];

const COUNTIES = ['Dauphin', 'Cumberland', 'Lancaster', 'York', 'Lebanon', 'Centre', 'Adams', 'Perry'];

const step1Schema = z.object({
  contactName: z.string().min(2, 'Contact name is required.'),
  email: z.string().email('Valid email address is required.'),
  phone: z.string().min(7, 'Phone number is required.'),
  address: z.string().min(4, 'Site street address is required.'),
  city: z.string().min(2, 'City is required.'),
  county: z.string().min(2, 'County is required.'),
});

export const RequestJobPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { submitJobOrder } = useAppData();
  const { pushToast } = useToast();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [contactName, setContactName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [propertyType, setPropertyType] = useState(PROPERTY_TYPES[0]);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [county, setCounty] = useState('Cumberland');

  const [services, setServices] = useState<ServicePillar[]>(['Structured Cabling']);
  const [servicePhase, setServicePhase] = useState<ServicePhase>('New Installation');
  const [timeline, setTimeline] = useState(TIMELINES[1]);

  const [cableDrops, setCableDrops] = useState('12');
  const [ceilingHeight, setCeilingHeight] = useState('10ft Drop Ceiling');
  const [cameras, setCameras] = useState('4');
  const [phones, setPhones] = useState('8');
  const [posTerminals, setPosTerminals] = useState('3');
  const [description, setDescription] = useState('');
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [uploading, setUploading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdPortal, setCreatedPortal] = useState<{
    orderId: string;
    referenceCode: string;
    portalToken: string;
  } | null>(null);

  useEffect(() => {
    const preselected = searchParams.get('service');
    if (preselected && ALL_SERVICES.includes(preselected as ServicePillar)) {
      setServices([preselected as ServicePillar]);
    }
  }, [searchParams]);

  const toggleService = (svc: ServicePillar) => {
    setServices((prev) =>
      prev.includes(svc)
        ? prev.length > 1
          ? prev.filter((s) => s !== svc)
          : prev
        : [...prev, svc]
    );
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, 5)) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/uploads', { method: 'POST', body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Upload failed');
        setMediaAssets((prev) => [
          ...prev,
          {
            id: `intake-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            fileUrl: data.fileUrl,
            fileName: data.fileName,
            fileType: data.fileType,
            category: 'INTAKE',
            showInClientPortal: true,
            showInPortfolio: false,
            uploadedAt: new Date().toISOString(),
          },
        ]);
      }
      pushToast({ title: 'Site File Uploaded', tone: 'success' });
    } catch (err: any) {
      pushToast({
        title: 'Upload failed',
        description: err?.message || 'Only JPG, PNG, WEBP, and PDF up to 10MB are allowed.',
        tone: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  const goNext = () => {
    setErrorMsg('');
    if (step === 1) {
      const check = step1Schema.safeParse({
        contactName,
        email,
        phone,
        address,
        city,
        county,
      });
      if (!check.success) {
        setErrorMsg(check.error.issues[0]?.message || 'Please complete required site details.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (services.length === 0) {
        setErrorMsg('Select at least one service pillar.');
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (description.trim().length < 10) {
        setErrorMsg('Please describe your scope or site conditions (at least 10 characters).');
        return;
      }
      setStep(4);
    }
  };

  const handleSubmitOrder = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const scopeDetails: Record<string, string | number | boolean> = {};
      if (services.includes('Structured Cabling')) {
        scopeDetails.cableDrops = Number(cableDrops) || 0;
        scopeDetails.ceilingHeight = ceilingHeight;
      }
      if (services.includes('CCTV Systems')) scopeDetails.cameras = Number(cameras) || 0;
      if (services.includes('VoIP Phone Systems')) scopeDetails.phones = Number(phones) || 0;
      if (services.includes('POS Systems')) scopeDetails.posTerminals = Number(posTerminals) || 0;

      const res = await submitJobOrder({
        contactName,
        companyName,
        email,
        phone,
        propertyType,
        address,
        city,
        county,
        services,
        servicePhase,
        timeline,
        scopeDetails,
        description,
        mediaAssets,
      });
      setCreatedPortal(res);
      pushToast({
        title: `Work Order ${res.referenceCode} Created`,
        description: 'Your dedicated Client Portal link is ready.',
        tone: 'success',
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to submit job order.');
    } finally {
      setSubmitting(false);
    }
  };

  const portalUrl = createdPortal
    ? `${window.location.origin}/portal/${createdPortal.portalToken}`
    : '';

  return (
    <div className="min-h-screen bg-[#07090D] text-[#E2E8F0] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {createdPortal ? (
          <div className="rounded-2xl bg-[#0F131A] border border-emerald-500/30 p-8 space-y-6 shadow-2xl">
            <div className="flex items-center gap-3 text-emerald-400">
              <CheckCircle2 className="w-8 h-8 shrink-0" />
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-emerald-300">
                  Direct Intake Confirmed
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Work Order {createdPortal.referenceCode} Submitted
                </h1>
              </div>
            </div>

            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Our Central PA dispatch engineer has received your project scope. Save your private
              Client Portal link below to track review status, approve and e-sign your itemized
              quote, pay deposits, and download closeout documentation.
            </p>

            <div className="rounded-xl bg-[#07090D] border border-white/[0.08] p-4 space-y-2">
              <div className="text-xs text-[#94A3B8]">Your Private Magic Client Portal URL</div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <code className="text-xs font-mono text-[#38BDF8] break-all">{portalUrl}</code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(portalUrl);
                    pushToast({ title: 'Portal Link Copied', tone: 'success' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy Link
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                to={`/portal/${createdPortal.portalToken}`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-semibold text-white hover:opacity-95"
              >
                <KeyRound className="w-4 h-4" />
                Open Your Client Portal Now
              </Link>
              <Link
                to="/"
                className="px-5 py-3 rounded-lg border border-white/[0.1] bg-[#07090D] text-sm font-medium text-[#CBD5E1] hover:text-white"
              >
                Return Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="space-y-2">
              <p className="text-xs font-mono uppercase tracking-widest text-[#00A3FF]">
                Direct Project Intake Wizard
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Request a Job or On-Site Quote
              </h1>
              <p className="text-sm text-[#94A3B8]">
                Tell us about your Central PA site. Receive an itemized proposal and private magic
                portal directly from Twin Technologies.
              </p>
            </div>

            {/* Stepper Progress */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { num: 1, label: 'Site & Contact' },
                { num: 2, label: 'Services' },
                { num: 3, label: 'Scope & Photos' },
                { num: 4, label: 'Review' },
              ].map((s) => {
                const active = step === s.num;
                const done = step > s.num;
                return (
                  <div
                    key={s.num}
                    className={`rounded-lg border px-3 py-2.5 text-xs ${
                      active
                        ? 'border-[#00A3FF]/60 bg-[#0070F3]/15 text-white'
                        : done
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                        : 'border-white/[0.08] bg-[#0F131A] text-[#64748B]'
                    }`}
                  >
                    <div className="font-mono text-[11px]">STEP 0{s.num}</div>
                    <div className="font-medium truncate">{s.label}</div>
                  </div>
                );
              })}
            </div>

            {/* Wizard Card */}
            <div className="rounded-2xl bg-[#0F131A] border border-white/[0.08] p-6 sm:p-8 space-y-6">
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="font-display text-xl font-semibold text-white">
                    1. Contact &amp; Central PA Site Location
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Alex Morgan"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        Company / Organization
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Keystone Medical Partners"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="alex@company.com"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(717) 555-0190"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        Site Street Address *
                      </label>
                      <AddressAutocompleteInput
                        value={address}
                        onChange={setAddress}
                        onPlaceResolved={(d) => {
                          setAddress(d.address);
                          if (d.city) setCity(d.city);
                          if (d.county) setCounty(d.county);
                        }}
                        placeholder="Start typing Central PA street address..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        City *
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Mechanicsburg"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        PA County *
                      </label>
                      <select
                        value={county}
                        onChange={(e) => setCounty(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      >
                        {COUNTIES.map((c) => (
                          <option key={c} value={c}>
                            {c} County
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        Property Type
                      </label>
                      <select
                        value={propertyType}
                        onChange={(e) => setPropertyType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      >
                        {PROPERTY_TYPES.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-white mb-1">
                      2. Select Services &amp; Project Phase
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Choose all systems needed for this site.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ALL_SERVICES.map((svc) => {
                      const active = services.includes(svc);
                      return (
                        <button
                          key={svc}
                          type="button"
                          onClick={() => toggleService(svc)}
                          className={`p-4 rounded-xl border text-left transition-colors ${
                            active
                              ? 'border-[#00A3FF] bg-[#0070F3]/15 text-white'
                              : 'border-white/[0.08] bg-[#07090D] text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm">{svc}</span>
                            {active && <CheckCircle2 className="w-4 h-4 text-[#38BDF8]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        Lifecycle Phase
                      </label>
                      <select
                        value={servicePhase}
                        onChange={(e) => setServicePhase(e.target.value as ServicePhase)}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      >
                        {SERVICE_PHASES.map((ph) => (
                          <option key={ph} value={ph}>
                            {ph}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                        Desired Timeline
                      </label>
                      <select
                        value={timeline}
                        onChange={(e) => setTimeline(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                      >
                        {TIMELINES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-white mb-1">
                      3. Technical Scope &amp; Site Photos
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Provide approximate quantities and attach closet photos or floor plans if
                      available.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {services.includes('Structured Cabling') && (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                            Estimated Cat6 / Fiber Drops
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={cableDrops}
                            onChange={(e) => setCableDrops(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm font-mono text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                            Ceiling / Construction Type
                          </label>
                          <input
                            type="text"
                            value={ceilingHeight}
                            onChange={(e) => setCeilingHeight(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
                          />
                        </div>
                      </>
                    )}
                    {services.includes('CCTV Systems') && (
                      <div>
                        <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                          Camera Count
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={cameras}
                          onChange={(e) => setCameras(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm font-mono text-white"
                        />
                      </div>
                    )}
                    {services.includes('VoIP Phone Systems') && (
                      <div>
                        <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                          Desk Phones / Extensions
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={phones}
                          onChange={(e) => setPhones(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm font-mono text-white"
                        />
                      </div>
                    )}
                    {services.includes('POS Systems') && (
                      <div>
                        <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                          POS Terminals &amp; Kitchen Printers
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={posTerminals}
                          onChange={(e) => setPosTerminals(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm font-mono text-white"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                      Project Description &amp; Access Notes *
                    </label>
                    <textarea
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe what needs to be installed, cleaned up, or repaired, plus preferred arrival hours..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-[#00A3FF]"
                    />
                  </div>

                  {/* Drag-and-Drop Photo / Floorplan Uploader */}
                  <div className="space-y-3">
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      Site Photos or Floor Plans (Optional)
                    </label>
                    <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.18] bg-[#07090D] hover:border-[#00A3FF]/60 p-6 cursor-pointer transition-colors">
                      <Upload className="w-6 h-6 text-[#00A3FF]" />
                      <span className="text-xs text-[#CBD5E1]">
                        {uploading
                          ? 'Uploading files...'
                          : 'Click to upload rack photos, ceiling views, or PDF floor plans'}
                      </span>
                      <span className="text-[11px] text-[#64748B]">JPG, PNG, WEBP, PDF up to 10MB</span>
                      <input
                        type="file"
                        multiple
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        onChange={(e) => void handleFileUpload(e.target.files)}
                        className="sr-only"
                      />
                    </label>

                    {mediaAssets.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {mediaAssets.map((m) => (
                          <div
                            key={m.id}
                            className="relative rounded-lg bg-[#07090D] border border-white/[0.08] p-2 flex items-center gap-2"
                          >
                            <FileText className="w-4 h-4 text-[#00A3FF] shrink-0" />
                            <span className="text-xs text-[#CBD5E1] truncate flex-1">
                              {m.fileName}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setMediaAssets((prev) => prev.filter((item) => item.id !== m.id))
                              }
                              aria-label="Remove uploaded file"
                              className="text-[#94A3B8] hover:text-rose-400"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <h2 className="font-display text-xl font-semibold text-white">
                    4. Review &amp; Submit Job Order
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-[#07090D] border border-white/[0.08] p-5 text-sm">
                    <div>
                      <div className="text-xs text-[#64748B]">Contact &amp; Company</div>
                      <div className="font-medium text-white mt-0.5">{contactName}</div>
                      {companyName && <div className="text-xs text-[#94A3B8]">{companyName}</div>}
                      <div className="text-xs text-[#94A3B8] mt-1">
                        {email} · {phone}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">Site Location</div>
                      <div className="font-medium text-white mt-0.5">{address}</div>
                      <div className="text-xs text-[#94A3B8]">
                        {city}, {county} County, PA ({propertyType})
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">Selected Services</div>
                      <div className="text-[#38BDF8] font-medium mt-0.5">
                        {services.join(', ')}
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-1">
                        {servicePhase} · {timeline}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#64748B]">Attached Files</div>
                      <div className="text-white mt-0.5">{mediaAssets.length} file(s) attached</div>
                    </div>
                    <div className="sm:col-span-2 pt-3 border-t border-white/[0.06]">
                      <div className="text-xs text-[#64748B] mb-1">Scope Summary</div>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">{description}</p>
                    </div>
                  </div>
                </div>
              )}

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}

              <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-white/[0.1] bg-[#07090D] text-sm font-medium text-[#CBD5E1] hover:text-white"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                ) : (
                  <div />
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={goNext}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-semibold text-white hover:opacity-95"
                  >
                    Continue
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmitOrder}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-sm font-semibold text-white shadow-[0_0_24px_rgba(0,112,243,0.35)] hover:opacity-95 disabled:opacity-50"
                  >
                    {submitting ? 'Creating Portal...' : 'Submit Job Request'}
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
