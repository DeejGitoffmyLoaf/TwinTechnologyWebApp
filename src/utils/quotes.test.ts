import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateQuoteTotals,
  canTransitionOrderStatus,
  computeAggregateRating,
  formatCurrency,
  generatePortalToken,
  generateReferenceCode,
  routeClientReviewStatus,
} from './quotes';

test('calculateQuoteTotals computes subtotal, internal cost, margin, and deposit accurately', () => {
  const totals = calculateQuoteTotals(
    [
      { quantity: 12, unitCost: 85, unitPrice: 225 },
      { quantity: 2, unitCost: 140, unitPrice: 295 },
    ],
    50
  );

  assert.equal(totals.subtotal, 3290);
  assert.equal(totals.internalCostTotal, 1300);
  assert.equal(totals.grossMargin, 1990);
  assert.equal(totals.grossMarginPercent, 60.5);
  assert.equal(totals.depositAmount, 1645);
});

test('routeClientReviewStatus routes 4-5 stars to PENDING and 1-3 stars to PRIVATE_ESCALATION', () => {
  assert.equal(routeClientReviewStatus(5), 'PENDING');
  assert.equal(routeClientReviewStatus(4), 'PENDING');
  assert.equal(routeClientReviewStatus(3), 'PRIVATE_ESCALATION');
  assert.equal(routeClientReviewStatus(1), 'PRIVATE_ESCALATION');
});

test('computeAggregateRating averages only PUBLISHED reviews', () => {
  const summary = computeAggregateRating([
    { rating: 5, status: 'PUBLISHED' },
    { rating: 5, status: 'PUBLISHED' },
    { rating: 4, status: 'PUBLISHED' },
    { rating: 1, status: 'PRIVATE_ESCALATION' },
    { rating: 2, status: 'PENDING' },
  ]);

  assert.equal(summary.count, 3);
  assert.equal(summary.average, 4.7);
  assert.equal(summary.distribution[5], 2);
  assert.equal(summary.distribution[4], 1);
  assert.equal(summary.distribution[1], 0);
});

test('generateReferenceCode formats TT-YYYY-NNNN cleanly', () => {
  assert.equal(generateReferenceCode(42, 2026), 'TT-2026-0042');
  assert.equal(generateReferenceCode(7, 2026), 'TT-2026-0007');
});

test('generatePortalToken creates >= 24 char alphanumeric token', () => {
  const token = generatePortalToken();
  assert.ok(token.length >= 24);
  assert.match(token, /^[a-zA-Z0-9_]+$/);
});

test('canTransitionOrderStatus enforces valid workflow transitions', () => {
  assert.equal(canTransitionOrderStatus('PENDING_REVIEW', 'QUOTED'), true);
  assert.equal(canTransitionOrderStatus('QUOTED', 'APPROVED'), true);
  assert.equal(canTransitionOrderStatus('COMPLETED', 'PENDING_REVIEW'), false);
});

test('formatCurrency formats USD values deterministically', () => {
  assert.equal(formatCurrency(4250), '$4,250.00');
});
