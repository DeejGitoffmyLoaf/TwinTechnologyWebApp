export type UserRole = 'ADMIN' | 'TECH';

export type ClientType = 'COMMERCIAL' | 'RESIDENTIAL';

export type ServicePillar =
  | 'Structured Cabling'
  | 'CCTV Systems'
  | 'VoIP Phone Systems'
  | 'POS Systems'
  | 'Network Solutions'
  | 'Emergency Troubleshooting';

export type ServicePhase =
  | 'Design & Consult'
  | 'New Installation'
  | 'Upgrade / Rack Cleanup'
  | 'Ongoing Support';

export type OrderStatus =
  | 'PENDING_REVIEW'
  | 'SITE_SURVEY'
  | 'QUOTED'
  | 'APPROVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'DECLINED';

export type PriorityLevel = 'NORMAL' | 'URGENT' | 'EMERGENCY';

export type LineItemCategory = 'LABOR' | 'MATERIAL' | 'HARDWARE' | 'TRAVEL';

export type ReviewStatus = 'PENDING' | 'PUBLISHED' | 'PRIVATE_ESCALATION' | 'ARCHIVED';

export type ReviewSource = 'PORTAL' | 'PUBLIC_FORM' | 'GOOGLE_IMPORT' | 'LEGACY_IMPORT';

export type MediaCategory = 'INTAKE' | 'BEFORE' | 'AFTER' | 'FLOORPLAN' | 'CLOSEOUT';

export interface AdminUser {
  id: string;
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  createdAt: string;
}

export interface ClientSite {
  id: string;
  clientId: string;
  siteName: string;
  address: string;
  city: string;
  county: string;
  state: string;
  zip: string;
  lat: number;
  lng: number;
  accessInstructions?: string;
  infrastructureNotes?: string;
}

export interface ClientRecord {
  id: string;
  companyName?: string;
  primaryContactName: string;
  email: string;
  phone: string;
  billingAddress: string;
  clientType: ClientType;
  leadSource: string;
  internalNotes?: string;
  sites: ClientSite[];
  createdAt: string;
  updatedAt: string;
}

export interface QuoteLineItem {
  id: string;
  title: string;
  description?: string;
  category: LineItemCategory;
  quantity: number;
  unitCost: number;
  unitPrice: number;
}

export interface WorkOrderTask {
  id: string;
  label: string;
  isCompleted: boolean;
  completedAt?: string;
  sortOrder: number;
}

export interface MediaAsset {
  id: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  category: MediaCategory;
  showInClientPortal: boolean;
  showInPortfolio: boolean;
  caption?: string;
  uploadedAt: string;
}

export interface CommunicationLog {
  id: string;
  direction: 'OUTBOUND' | 'INBOUND';
  channel: 'EMAIL' | 'PHONE' | 'SMS' | 'SYSTEM';
  subject: string;
  body: string;
  sentByName: string;
  createdAt: string;
}

export interface JobOrder {
  id: string;
  referenceCode: string;
  portalToken: string;
  clientId?: string;
  siteId?: string;
  contactName: string;
  companyName?: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  county: string;
  propertyType: string;
  services: ServicePillar[];
  servicePhase: ServicePhase;
  timeline: string;
  scopeDetails?: Record<string, string | number | boolean>;
  description: string;
  status: OrderStatus;
  priority: PriorityLevel;
  assignedTechId?: string;
  scheduledDate?: string;
  estimatedInternalCost: number;
  quotedTotal: number;
  depositAmount: number;
  depositPaid: boolean;
  totalPaid: number;
  adminNotes?: string;
  declineReason?: string;
  clientSignatureData?: string;
  signedAt?: string;
  signedByName?: string;
  reviewSubmitted?: boolean;
  lineItems: QuoteLineItem[];
  tasks: WorkOrderTask[];
  mediaAssets: MediaAsset[];
  communications: CommunicationLog[];
  lat?: number;
  lng?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClientReview {
  id: string;
  jobOrderId?: string;
  clientId?: string;
  reviewerName: string;
  companyName?: string;
  city: string;
  serviceCategory: ServicePillar | string;
  rating: number;
  title: string;
  body: string;
  allowPublicDisplay: boolean;
  status: ReviewStatus;
  isFeatured: boolean;
  source: ReviewSource;
  ownerReply?: string;
  ownerRepliedAt?: string;
  thumbnailUrl?: string;
  createdAt: string;
}

export interface RetainerPlan {
  id: string;
  clientId: string;
  companyName: string;
  planName: string;
  monthlyAmount: number;
  billingCycle: 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  coveredServices: ServicePillar[];
  status: 'ACTIVE' | 'PAUSED' | 'CANCELLED';
  nextReviewDate: string;
  notes?: string;
}

export interface ServiceCatalogItem {
  id: string;
  name: string;
  description: string;
  category: LineItemCategory;
  defaultUnitPrice: number;
  defaultUnitCost: number;
}

export interface AppSettings {
  googleReviewUrl: string;
  companyPhone: string;
  companyEmail: string;
  defaultDepositPercent: number;
}
