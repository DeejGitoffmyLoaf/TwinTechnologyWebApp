import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Building2,
  CalendarPlus,
  CheckSquare,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  ListChecks,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Send,
  Trash2,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import { AdminLayout } from '../components/AdminLayout';
import { OrderStatusBadge, PriorityBadge } from '../components/StatusBadge';
import { WorkspaceConfirmModal } from '../components/WorkspaceConfirmModal';
import { useAppData } from '../context/AppDataContext';
import { useToast } from '../components/Toast';
import { calculateQuoteTotals, formatCurrency } from '../utils/quotes';
import {
  createCalendarEvent,
  createFeedbackGoogleForm,
  createPortScheduleSheet,
  createProposalGoogleDoc,
  sendGmailMessage,
  syncClientToGoogleContacts,
  syncTasksToGoogleTasks,
} from '../lib/workspace';
import type { JobOrder, LineItemCategory, OrderStatus, QuoteLineItem } from '../types/domain';

type WorkspacePendingAction = {
  title: string;
  description: string;
  details: string[];
  confirmLabel: string;
  execute: (token: string) => Promise<{ summary: string; url?: string }>;
};

export const AdminOrderDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const {
    orders,
    admins,
    catalog,
    settings,
    accessToken,
    signInGoogle,
    updateJobOrder,
    linkOrCreateClientFromOrder,
    logCommunication,
  } = useAppData();
  const { pushToast } = useToast();

  const sourceOrder = useMemo(() => orders.find((o) => o.id === id), [orders, id]);
  const [draft, setDraft] = useState<JobOrder | null>(null);
  const [saving, setSaving] = useState(false);

  // Add catalog or custom line item
  const [selectedCatalogId, setSelectedCatalogId] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState<LineItemCategory>('LABOR');
  const [customQty, setCustomQty] = useState('1');
  const [customCost, setCustomCost] = useState('100');
  const [customPrice, setCustomPrice] = useState('250');

  // Contact client modal
  const [contactOpen, setContactOpen] = useState(false);
  const [msgChannel, setMsgChannel] = useState<'EMAIL' | 'SMS' | 'PHONE'>('EMAIL');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Decline modal
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  // Workspace confirmation modal
  const [wsPending, setWsPending] = useState<WorkspacePendingAction | null>(null);
  const [wsExecuting, setWsExecuting] = useState(false);

  useEffect(() => {
    if (sourceOrder) {
      setDraft(sourceOrder);
    }
  }, [sourceOrder]);

  const totals = useMemo(
    () => calculateQuoteTotals(draft?.lineItems ?? [], settings.defaultDepositPercent),
    [draft?.lineItems, settings.defaultDepositPercent]
  );

  if (!draft) {
    return (
      <AdminLayout title="Work Order Not Found">
        <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-8 text-center space-y-4">
          <p className="text-sm text-[#94A3B8]">Work order {id} could not be found.</p>
          <Link to="/admin/orders" className="text-xs text-[#38BDF8] hover:underline">
            &larr; Back to Work Orders
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const persistOrder = async (next: JobOrder, toastTitle = 'Work Order Saved') => {
    setSaving(true);
    try {
      await updateJobOrder(next);
      setDraft(next);
      pushToast({ title: toastTitle, tone: 'success' });
    } catch (err: any) {
      pushToast({ title: 'Save failed', description: err?.message, tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const addFromCatalog = () => {
    const item = catalog.find((c) => c.id === selectedCatalogId);
    if (!item) return;
    const nextItem: QuoteLineItem = {
      id: `li-${Date.now()}`,
      title: item.name,
      description: item.description,
      category: item.category,
      quantity: 1,
      unitCost: item.defaultUnitCost,
      unitPrice: item.defaultUnitPrice,
    };
    setDraft({ ...draft, lineItems: [...draft.lineItems, nextItem] });
    setSelectedCatalogId('');
  };

  const addCustomLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const nextItem: QuoteLineItem = {
      id: `li-${Date.now()}`,
      title: customTitle.trim(),
      category: customCategory,
      quantity: Math.max(1, Number(customQty) || 1),
      unitCost: Math.max(0, Number(customCost) || 0),
      unitPrice: Math.max(0, Number(customPrice) || 0),
    };
    setDraft({ ...draft, lineItems: [...draft.lineItems, nextItem] });
    setCustomTitle('');
  };

  const updateLineField = (
    lineId: string,
    field: 'quantity' | 'unitCost' | 'unitPrice',
    value: number
  ) => {
    setDraft({
      ...draft,
      lineItems: draft.lineItems.map((li) =>
        li.id === lineId ? { ...li, [field]: Math.max(0, value) } : li
      ),
    });
  };

  const removeLine = (lineId: string) => {
    setDraft({
      ...draft,
      lineItems: draft.lineItems.filter((li) => li.id !== lineId),
    });
  };

  const openContactWithTemplate = (template: 'QUOTE' | 'SURVEY' | 'THANKYOU') => {
    const portalUrl = `${window.location.origin}/portal/${draft.portalToken}`;
    if (template === 'QUOTE') {
      setMsgSubject(`Quote Ready: ${draft.referenceCode} — Twin Technologies`);
      setMsgBody(
        `Hi ${draft.contactName},\n\nYour itemized quote (${formatCurrency(
          totals.subtotal
        )}) for ${draft.address} is ready to review and e-sign in your private Client Portal:\n${portalUrl}\n\nBest regards,\nTwin Technologies Central PA`
      );
    } else if (template === 'SURVEY') {
      setMsgSubject(`Site Survey Confirmation — ${draft.referenceCode}`);
      setMsgBody(
        `Hi ${draft.contactName},\n\nWe have scheduled an on-site walkthrough at ${draft.address}, ${draft.city}, PA for ${
          draft.scheduledDate || 'this week'
        }. Track live updates anytime here:\n${portalUrl}`
      );
    } else {
      setMsgSubject(`Thank You! Closeout Vault & Quick Review — ${draft.referenceCode}`);
      setMsgBody(
        `Hi ${draft.contactName},\n\nThank you for choosing Twin Technologies! Your closeout photos, COI, and quick review link are available inside your Client Portal:\n${portalUrl}\n\nWe truly appreciate supporting local Central PA businesses.`
      );
    }
    setContactOpen(true);
  };

  const handleSendCommunication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgSubject.trim() || !msgBody.trim()) return;
    setSendingMsg(true);
    try {
      await logCommunication(draft.id, {
        direction: 'OUTBOUND',
        channel: msgChannel,
        subject: msgSubject.trim(),
        body: msgBody.trim(),
        sentByName: 'Twin Technologies Dispatch',
      });
      setContactOpen(false);
      pushToast({ title: 'Communication Logged & Dispatched', tone: 'success' });
    } finally {
      setSendingMsg(false);
    }
  };

  const triggerWorkspaceAction = (action: WorkspacePendingAction) => {
    if (!accessToken) {
      pushToast({
        title: 'Google Workspace Sign-In Required',
        description: 'Click "Connect Google Workspace" in the header or sign in on Admin Login.',
        tone: 'info',
      });
      void signInGoogle().catch(() => {});
      return;
    }
    setWsPending(action);
  };

  const executeWorkspaceAction = async () => {
    if (!wsPending || !accessToken) return;
    setWsExecuting(true);
    try {
      const res = await wsPending.execute(accessToken);
      pushToast({
        title: res.summary,
        description: res.url ? 'Opened/created cleanly in Google Workspace.' : undefined,
        tone: 'success',
      });
      setWsPending(null);
    } catch (err: any) {
      pushToast({ title: 'Google Workspace Error', description: err?.message, tone: 'error' });
    } finally {
      setWsExecuting(false);
    }
  };

  const portalLink = `/portal/${draft.portalToken}`;

  return (
    <AdminLayout title={`${draft.referenceCode} — ${draft.companyName || draft.contactName}`}>
      <div className="space-y-6">
        {/* Top Action Header */}
        <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-[#38BDF8]">
                {draft.referenceCode}
              </span>
              <OrderStatusBadge status={draft.status} />
              <PriorityBadge priority={draft.priority} />
            </div>
            <div className="text-sm text-[#CBD5E1]">
              {draft.contactName} · {draft.address}, {draft.city}, PA ({draft.county} County)
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={portalLink}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs font-medium text-white"
            >
              Client Portal
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <Link
              to={`/admin/orders/${draft.id}/field`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-medium text-emerald-300"
            >
              <Wrench className="w-3.5 h-3.5" />
              Field Closeout Mode
            </Link>
            <button
              type="button"
              onClick={() => openContactWithTemplate('QUOTE')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#00A3FF]" />
              Contact Client
            </button>
            <button
              type="button"
              onClick={() =>
                void linkOrCreateClientFromOrder(draft).then((c) =>
                  pushToast({
                    title: `Linked to CRM Client: ${c.companyName || c.primaryContactName}`,
                    tone: 'success',
                  })
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-[#CBD5E1]"
            >
              <Building2 className="w-3.5 h-3.5" />
              {draft.clientId ? 'CRM Linked' : 'Link to CRM'}
            </button>
          </div>
        </div>

        {/* Google Workspace Dispatch Bar */}
        <section className="rounded-xl bg-[#0F131A] border border-[#0070F3]/30 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-[#38BDF8]">
              Google Workspace Dispatch Actions
            </span>
            <span className="text-[11px] text-[#94A3B8]">
              {accessToken ? 'Authorized via Google OAuth' : 'Connect Google Account to execute'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                triggerWorkspaceAction({
                  title: 'Create Google Calendar Dispatch Event',
                  description: `Schedule technician dispatch for ${draft.referenceCode} on your primary Google Calendar and invite ${draft.email}.`,
                  details: [
                    `Location: ${draft.address}, ${draft.city}, PA`,
                    `Date: ${draft.scheduledDate || 'Tomorrow 9:00 AM'}`,
                  ],
                  confirmLabel: 'Create Calendar Event',
                  execute: (tok) => {
                    const dateBase = draft.scheduledDate || new Date().toISOString().slice(0, 10);
                    return createCalendarEvent(tok, {
                      summary: `Twin Technologies Dispatch: ${draft.referenceCode} (${draft.companyName || draft.contactName})`,
                      location: `${draft.address}, ${draft.city}, PA`,
                      description: `${draft.services.join(', ')}\n${draft.description}`,
                      startIso: `${dateBase}T09:00:00-05:00`,
                      endIso: `${dateBase}T12:00:00-05:00`,
                      attendeeEmail: draft.email,
                    });
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs text-white"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-[#00A3FF]" />
              Schedule Calendar
            </button>

            <button
              type="button"
              onClick={() =>
                triggerWorkspaceAction({
                  title: 'Send Quote Notification via Gmail',
                  description: `Send an outbound email from your connected Gmail account to ${draft.email}.`,
                  details: [
                    `Subject: Twin Technologies Quote Ready (${draft.referenceCode})`,
                    `Total: ${formatCurrency(totals.subtotal)}`,
                  ],
                  confirmLabel: 'Send Gmail',
                  execute: (tok) =>
                    sendGmailMessage(tok, {
                      to: draft.email,
                      subject: `Twin Technologies Quote Ready: ${draft.referenceCode}`,
                      body: `Hi ${draft.contactName},\n\nYour itemized quote (${formatCurrency(
                        totals.subtotal
                      )}) is ready in your Client Portal:\n${window.location.origin}${portalLink}\n\nThank you,\nTwin Technologies Central PA`,
                    }),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs text-white"
            >
              <Mail className="w-3.5 h-3.5 text-[#00A3FF]" />
              Send via Gmail
            </button>

            <button
              type="button"
              onClick={() =>
                triggerWorkspaceAction({
                  title: 'Export Scope & Proposal to Google Docs',
                  description: `Create a formatted Google Doc proposal for ${draft.referenceCode} in your Drive.`,
                  details: [`Line items: ${draft.lineItems.length}`, `Total: ${formatCurrency(totals.subtotal)}`],
                  confirmLabel: 'Create Google Doc',
                  execute: (tok) =>
                    createProposalGoogleDoc(tok, {
                      title: `Twin Technologies Proposal — ${draft.referenceCode}`,
                      contentText: `TWIN TECHNOLOGIES LLC — CENTRAL PA\nPROPOSAL ${draft.referenceCode}\n\nClient: ${draft.companyName || draft.contactName}\nSite: ${draft.address}, ${draft.city}, PA\nServices: ${draft.services.join(', ')}\n\nScope:\n${draft.description}\n\nQuoted Total: ${formatCurrency(totals.subtotal)}\n50% Deposit: ${formatCurrency(totals.depositAmount)}`,
                    }),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs text-white"
            >
              <FileText className="w-3.5 h-3.5 text-[#00A3FF]" />
              Proposal Doc
            </button>

            <button
              type="button"
              onClick={() =>
                triggerWorkspaceAction({
                  title: 'Export BOM & Port Schedule to Google Sheets',
                  description: `Generate a Google Sheet containing itemized pricing, internal cost, and margin for ${draft.referenceCode}.`,
                  details: [`Rows: ${draft.lineItems.length + 1}`],
                  confirmLabel: 'Create Google Sheet',
                  execute: (tok) =>
                    createPortScheduleSheet(tok, {
                      title: `${draft.referenceCode} Quote & BOM`,
                      rows: [
                        ['Line Item', 'Category', 'Qty', 'Unit Cost', 'Unit Price', 'Line Total'],
                        ...draft.lineItems.map((li) => [
                          li.title,
                          li.category,
                          li.quantity,
                          li.unitCost,
                          li.unitPrice,
                          li.quantity * li.unitPrice,
                        ]),
                      ],
                    }),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs text-white"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              Export Sheet
            </button>

            <button
              type="button"
              onClick={() =>
                triggerWorkspaceAction({
                  title: 'Sync Field Checklist to Google Tasks',
                  description: `Push ${draft.tasks.length || 3} technician milestones to a Google Tasks list named "Twin Tech ${draft.referenceCode}".`,
                  details: draft.tasks.map((t) => t.label),
                  confirmLabel: 'Sync Tasks',
                  execute: (tok) =>
                    syncTasksToGoogleTasks(tok, {
                      listTitle: `Twin Tech ${draft.referenceCode}`,
                      taskTitles:
                        draft.tasks.length > 0
                          ? draft.tasks.map((t) => t.label)
                          : [
                              `Site arrival & safety check at ${draft.address}`,
                              'Complete low-voltage installation & labeling',
                              'Capture closeout photos & client sign-off',
                            ],
                    }),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs text-white"
            >
              <ListChecks className="w-3.5 h-3.5 text-amber-300" />
              Sync Tasks
            </button>

            <button
              type="button"
              onClick={() =>
                triggerWorkspaceAction({
                  title: 'Create Closeout Feedback Google Form',
                  description: `Create a post-install satisfaction survey form for ${draft.referenceCode}.`,
                  details: [`Recipient: ${draft.contactName}`],
                  confirmLabel: 'Create Google Form',
                  execute: (tok) =>
                    createFeedbackGoogleForm(tok, {
                      title: `Twin Technologies Closeout Survey (${draft.referenceCode})`,
                      referenceCode: draft.referenceCode,
                    }),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs text-white"
            >
              <CheckSquare className="w-3.5 h-3.5 text-[#38BDF8]" />
              Feedback Form
            </button>

            <button
              type="button"
              onClick={() =>
                triggerWorkspaceAction({
                  title: 'Sync Client to Google Contacts',
                  description: `Add ${draft.contactName} (${draft.email}) to your Google Contacts directory.`,
                  details: [draft.companyName || 'Direct Client', draft.phone],
                  confirmLabel: 'Sync Contact',
                  execute: (tok) =>
                    syncClientToGoogleContacts(tok, {
                      name: draft.contactName,
                      email: draft.email,
                      phone: draft.phone,
                      company: draft.companyName,
                    }),
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] hover:border-[#00A3FF] text-xs text-white"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#94A3B8]" />
              Sync Contact
            </button>
          </div>
        </section>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Line-Item Quote Builder */}
          <section className="lg:col-span-8 rounded-xl bg-[#0F131A] border border-white/[0.08] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-white">
                Line-Item Quote Builder &amp; Margin Estimator
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={selectedCatalogId}
                  onChange={(e) => setSelectedCatalogId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white max-w-[240px]"
                >
                  <option value="">+ Pick Catalog Item...</option>
                  {catalog.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({formatCurrency(c.defaultUnitPrice)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedCatalogId}
                  onClick={addFromCatalog}
                  className="px-3 py-1.5 rounded-lg bg-[#0070F3] text-xs font-medium text-white disabled:opacity-40"
                >
                  Add
                </button>
              </div>
            </div>

            {draft.lineItems.length === 0 ? (
              <div className="rounded-lg bg-[#07090D] border border-white/[0.06] p-5 text-xs text-[#94A3B8]">
                No quote lines yet. Pick items from the Twin Technologies catalog above or add a
                custom line item below.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                      <th className="py-2 pr-3 font-medium">Item</th>
                      <th className="py-2 px-2 font-medium text-right">Qty</th>
                      <th className="py-2 px-2 font-medium text-right">Internal Cost</th>
                      <th className="py-2 px-2 font-medium text-right">Client Price</th>
                      <th className="py-2 px-2 font-medium text-right">Total</th>
                      <th className="py-2 pl-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {draft.lineItems.map((li) => (
                      <tr key={li.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-white">{li.title}</div>
                          <div className="text-[11px] font-mono text-[#64748B]">{li.category}</div>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <input
                            type="number"
                            min={1}
                            value={li.quantity}
                            onChange={(e) =>
                              updateLineField(li.id, 'quantity', Number(e.target.value))
                            }
                            className="w-14 px-2 py-1 rounded bg-[#07090D] border border-white/[0.1] text-right font-mono text-white"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <input
                            type="number"
                            min={0}
                            value={li.unitCost}
                            onChange={(e) =>
                              updateLineField(li.id, 'unitCost', Number(e.target.value))
                            }
                            className="w-20 px-2 py-1 rounded bg-[#07090D] border border-white/[0.1] text-right font-mono text-amber-300"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <input
                            type="number"
                            min={0}
                            value={li.unitPrice}
                            onChange={(e) =>
                              updateLineField(li.id, 'unitPrice', Number(e.target.value))
                            }
                            className="w-20 px-2 py-1 rounded bg-[#07090D] border border-white/[0.1] text-right font-mono text-white"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-white">
                          {formatCurrency(li.quantity * li.unitPrice)}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => removeLine(li.id)}
                            aria-label="Remove line item"
                            className="text-[#64748B] hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Add Custom Line Item */}
            <form
              onSubmit={addCustomLine}
              className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/[0.06]"
            >
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Custom line item title..."
                className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white"
              />
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value as LineItemCategory)}
                className="w-28 px-2 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white"
              >
                <option value="LABOR">LABOR</option>
                <option value="HARDWARE">HARDWARE</option>
                <option value="MATERIAL">MATERIAL</option>
                <option value="TRAVEL">TRAVEL</option>
              </select>
              <input
                type="number"
                min={1}
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value)}
                placeholder="Qty"
                aria-label="Custom quantity"
                className="w-16 px-2 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs font-mono text-white"
              />
              <input
                type="number"
                min={0}
                value={customCost}
                onChange={(e) => setCustomCost(e.target.value)}
                placeholder="Cost"
                aria-label="Custom internal cost"
                className="w-20 px-2 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs font-mono text-amber-300"
              />
              <input
                type="number"
                min={0}
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder="Price"
                aria-label="Custom client price"
                className="w-20 px-2 py-1.5 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs font-mono text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white hover:border-[#00A3FF]"
              >
                <Plus className="w-3.5 h-3.5" />
                Custom
              </button>
            </form>

            {/* Internal Cost & Margin Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.08]">
              <div className="rounded-lg bg-[#07090D] p-3">
                <div className="text-[11px] text-[#94A3B8]">Client Quote</div>
                <div className="font-mono text-lg font-bold text-white">
                  {formatCurrency(totals.subtotal)}
                </div>
              </div>
              <div className="rounded-lg bg-[#07090D] p-3">
                <div className="text-[11px] text-[#94A3B8]">Internal Cost</div>
                <div className="font-mono text-lg font-bold text-amber-300">
                  {formatCurrency(totals.internalCostTotal)}
                </div>
              </div>
              <div className="rounded-lg bg-[#07090D] p-3">
                <div className="text-[11px] text-[#94A3B8]">Gross Margin</div>
                <div className="font-mono text-lg font-bold text-emerald-400">
                  {formatCurrency(totals.grossMargin)} ({totals.grossMarginPercent}%)
                </div>
              </div>
              <div className="rounded-lg bg-[#07090D] p-3">
                <div className="text-[11px] text-[#94A3B8]">
                  {settings.defaultDepositPercent}% Deposit
                </div>
                <div className="font-mono text-lg font-bold text-[#38BDF8]">
                  {formatCurrency(totals.depositAmount)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void persistOrder(draft, 'Quote Draft Saved')}
                  className="px-4 py-2 rounded-lg bg-[#161C26] border border-white/[0.1] text-xs font-medium text-white"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void persistOrder(
                      { ...draft, status: 'QUOTED' },
                      'Quote Published to Client Portal'
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#0070F3] to-[#00A3FF] text-xs font-semibold text-white"
                >
                  Publish Quote to Portal
                </button>
              </div>
              <div className="flex gap-2">
                {draft.status === 'COMPLETED' && (
                  <button
                    type="button"
                    onClick={() => openContactWithTemplate('THANKYOU')}
                    className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-medium text-emerald-300"
                  >
                    Send Thank You + Review Link
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeclineOpen(true)}
                  className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300"
                >
                  Decline / Archive
                </button>
              </div>
            </div>
          </section>

          {/* Right: Dispatch Controls & Communications Timeline */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-white">
                Dispatch &amp; Assignment
              </h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#94A3B8] mb-1">Workflow Status</label>
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft({ ...draft, status: e.target.value as OrderStatus })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
                  >
                    <option value="PENDING_REVIEW">PENDING_REVIEW</option>
                    <option value="SITE_SURVEY">SITE_SURVEY</option>
                    <option value="QUOTED">QUOTED</option>
                    <option value="APPROVED">APPROVED</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="DECLINED">DECLINED</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#94A3B8] mb-1">Assigned Technician</label>
                  <select
                    value={draft.assignedTechId || ''}
                    onChange={(e) => setDraft({ ...draft, assignedTechId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
                  >
                    <option value="">Unassigned</option>
                    {admins.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[#94A3B8] mb-1">Scheduled Date</label>
                  <input
                    type="date"
                    value={draft.scheduledDate || ''}
                    onChange={(e) => setDraft({ ...draft, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#94A3B8] mb-1">Internal Admin Notes</label>
                  <textarea
                    rows={3}
                    value={draft.adminNotes || ''}
                    onChange={(e) => setDraft({ ...draft, adminNotes: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-white"
                  />
                </div>
              </div>
            </div>

            {/* Communications Timeline */}
            <div className="rounded-xl bg-[#0F131A] border border-white/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-white">
                  Communications Log
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <a
                    href={`tel:${draft.phone.replace(/[^0-9+]/g, '')}`}
                    className="p-1.5 rounded bg-[#07090D] border border-white/[0.1] text-[#38BDF8]"
                    aria-label="Call client"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`mailto:${draft.email}`}
                    className="p-1.5 rounded bg-[#07090D] border border-white/[0.1] text-[#38BDF8]"
                    aria-label="Email client"
                  >
                    <Mail className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {draft.communications.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  No logged messages yet. Use &ldquo;Contact Client&rdquo; to send and record
                  outreach.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {draft.communications.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg bg-[#07090D] border border-white/[0.06] p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-[#38BDF8]">
                        <span>{c.channel}</span>
                        <span className="text-[#64748B]">
                          {new Date(c.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="font-medium text-white">{c.subject}</div>
                      <div className="text-[#94A3B8] line-clamp-3">{c.body}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Contact Client Modal */}
      {contactOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Contact {draft.contactName}
              </h3>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                aria-label="Close modal"
                className="text-[#94A3B8] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => openContactWithTemplate('QUOTE')}
                className="px-2.5 py-1 rounded bg-[#07090D] border border-white/[0.1] text-[#38BDF8]"
              >
                Quote Ready Template
              </button>
              <button
                type="button"
                onClick={() => openContactWithTemplate('SURVEY')}
                className="px-2.5 py-1 rounded bg-[#07090D] border border-white/[0.1] text-[#38BDF8]"
              >
                Site Survey Template
              </button>
              <button
                type="button"
                onClick={() => openContactWithTemplate('THANKYOU')}
                className="px-2.5 py-1 rounded bg-[#07090D] border border-white/[0.1] text-emerald-300"
              >
                Thank You + Review Template
              </button>
            </div>
            <form onSubmit={handleSendCommunication} className="space-y-3">
              <select
                value={msgChannel}
                onChange={(e) => setMsgChannel(e.target.value as 'EMAIL' | 'SMS' | 'PHONE')}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white"
              >
                <option value="EMAIL">EMAIL ({draft.email})</option>
                <option value="SMS">SMS ({draft.phone})</option>
                <option value="PHONE">PHONE CALL LOG</option>
              </select>
              <input
                required
                value={msgSubject}
                onChange={(e) => setMsgSubject(e.target.value)}
                placeholder="Subject"
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
              />
              <textarea
                required
                rows={5}
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-xs text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#161C26] text-xs text-[#CBD5E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingMsg}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0070F3] text-xs font-semibold text-white"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingMsg ? 'Logging...' : 'Log & Send'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Decline Modal */}
      {declineOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-[#0F131A] border border-white/[0.1] p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">
              Decline / Archive Work Order
            </h3>
            <textarea
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason (e.g., Outside coverage area, client postponed)..."
              className="w-full px-3 py-2 rounded-lg bg-[#07090D] border border-white/[0.1] text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeclineOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#161C26] text-xs text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeclineOpen(false);
                  void persistOrder(
                    { ...draft, status: 'DECLINED', declineReason },
                    'Work Order Archived'
                  );
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 text-xs font-semibold text-white"
              >
                Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Google Workspace Confirmation Modal */}
      <WorkspaceConfirmModal
        open={Boolean(wsPending)}
        title={wsPending?.title || ''}
        description={wsPending?.description || ''}
        details={wsPending?.details}
        confirmLabel={wsPending?.confirmLabel}
        isSubmitting={wsExecuting}
        onConfirm={() => void executeWorkspaceAction()}
        onCancel={() => setWsPending(null)}
      />
    </AdminLayout>
  );
};
