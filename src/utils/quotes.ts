import type {
  ClientReview,
  OrderStatus,
  QuoteLineItem,
  ReviewStatus,
} from '../types/domain';

export interface QuoteTotals {
  subtotal: number;
  internalCostTotal: number;
  grossMargin: number;
  grossMarginPercent: number;
  depositAmount: number;
}

export function calculateQuoteTotals(
  lineItems: Pick<QuoteLineItem, 'quantity' | 'unitCost' | 'unitPrice'>[],
  depositPercent = 50
): QuoteTotals {
  const safePercent = Math.max(0, Math.min(100, depositPercent));
  let subtotal = 0;
  let internalCostTotal = 0;

  for (const item of lineItems) {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.unitPrice) || 0);
    const cost = Math.max(0, Number(item.unitCost) || 0);
    subtotal += qty * price;
    internalCostTotal += qty * cost;
  }

  subtotal = Math.round(subtotal * 100) / 100;
  internalCostTotal = Math.round(internalCostTotal * 100) / 100;
  const grossMargin = Math.round((subtotal - internalCostTotal) * 100) / 100;
  const grossMarginPercent =
    subtotal > 0 ? Math.round((grossMargin / subtotal) * 1000) / 10 : 0;
  const depositAmount = Math.round(subtotal * (safePercent / 100) * 100) / 100;

  return {
    subtotal,
    internalCostTotal,
    grossMargin,
    grossMarginPercent,
    depositAmount,
  };
}

export function routeClientReviewStatus(rating: number): Extract<ReviewStatus, 'PENDING' | 'PRIVATE_ESCALATION'> {
  const clamped = Math.round(rating);
  return clamped >= 4 ? 'PENDING' : 'PRIVATE_ESCALATION';
}

export interface AggregateRatingSummary {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function computeAggregateRating(reviews: Pick<ClientReview, 'rating' | 'status'>[]): AggregateRatingSummary {
  const published = reviews.filter((r) => r.status === 'PUBLISHED');
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  if (published.length === 0) {
    return { average: 0, count: 0, distribution };
  }

  let total = 0;
  for (const r of published) {
    const clamped = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[clamped] += 1;
    total += clamped;
  }

  return {
    average: Math.round((total / published.length) * 10) / 10,
    count: published.length,
    distribution,
  };
}

export function generateReferenceCode(sequence: number, year = 2026): string {
  const padded = String(Math.max(1, Math.floor(sequence))).padStart(4, '0');
  return `TT-${year}-${padded}`;
}

export function generatePortalToken(length = 28): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = 'ttportal_';
  for (let i = result.length; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_REVIEW: ['SITE_SURVEY', 'QUOTED', 'APPROVED', 'DECLINED'],
  SITE_SURVEY: ['QUOTED', 'APPROVED', 'DECLINED'],
  QUOTED: ['APPROVED', 'SITE_SURVEY', 'DECLINED'],
  APPROVED: ['IN_PROGRESS', 'COMPLETED', 'DECLINED'],
  IN_PROGRESS: ['COMPLETED', 'APPROVED'],
  COMPLETED: ['COMPLETED'],
  DECLINED: ['PENDING_REVIEW'],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}
