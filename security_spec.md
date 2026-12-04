# Twin Technologies — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin Authority & Verified Email**: Only verified Twin Technologies admins (bootstrapped owner email `raccoonmandeej@gmail.com` with `email_verified == true` or verified records in `/admins/{uid}`) may read/list/modify `/clients`, `/jobOrders`, `/retainers`, `/serviceCatalog`, `/publicSettings`, or moderate `/reviews`.
2. **PII Isolation**: Client emails, phone numbers, street addresses, and internal margins reside in `/clients` and `/jobOrders`, never exposed via public `list` queries. `/reviews` contains zero PII (no email, phone, or street address) and public `list` / `get` on `/reviews` is strictly constrained to `resource.data.status == 'PUBLISHED'`.
3. **Token-Gated Portal Access**: `/portalViews/{portalToken}` disables `list` (`allow list: if false`) so tokens cannot be enumerated, and permits `get` only for valid >= 24-char IDs (or admins). Client updates to `/portalViews/{portalToken}` are strictly limited to e-signature acceptance (`QUOTED -> APPROVED`), deposit payment confirmation, or marking `reviewSubmitted = true`.
4. **Reputation Routing Integrity**: Publicly created reviews cannot self-publish (`status` must be `'PENDING'` for 4-5 stars or `'PRIVATE_ESCALATION'` for 1-3 stars), cannot self-feature (`isFeatured == false`), and cannot forge an `ownerReply`.
5. **Path & Size Hardening**: Every document ID uses `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and every string and bounded array enforces explicit `.size()` caps.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Self-Published Public Review**: Public `create` on `/reviews/{id}` with `status: 'PUBLISHED'` -> `PERMISSION_DENIED`.
2. **Self-Featured Public Review**: Public `create` on `/reviews/{id}` with `isFeatured: true` -> `PERMISSION_DENIED`.
3. **Forged Owner Reply on Create**: Public `create` on `/reviews/{id}` containing `ownerReply: 'Great job'` -> `PERMISSION_DENIED`.
4. **4-Star Review Masquerading or 2-Star Bypassing Escalation**: Public `create` on `/reviews/{id}` with `rating: 2, status: 'PENDING'` -> `PERMISSION_DENIED` (must be `PRIVATE_ESCALATION`).
5. **Shadow Field Injection on Client**: Admin `create` on `/clients/{id}` with ghost field `superPrivilege: true` -> `PERMISSION_DENIED`.
6. **Privilege Escalation on Admin Profile**: Non-admin user writing `/admins/{uid}` with `role: 'ADMIN'` -> `PERMISSION_DENIED`.
7. **Unverified Email Admin Spoof**: Token with `email: 'raccoonmandeej@gmail.com'` and `email_verified: false` reading `/clients` -> `PERMISSION_DENIED`.
8. **Client Listing PII**: Unauthenticated or non-admin `list` on `/clients` or `/jobOrders` -> `PERMISSION_DENIED`.
9. **Portal Enumeration**: Unauthenticated `list` on `/portalViews` -> `PERMISSION_DENIED`.
10. **Short Portal Token Brute Force**: Unauthenticated `get` on `/portalViews/abc` (< 24 chars) -> `PERMISSION_DENIED`.
11. **Client Tampering Quote Total in Portal**: Unauthenticated `update` on `/portalViews/{token}` modifying `quotedTotal: 1` -> `PERMISSION_DENIED`.
12. **Resource Exhaustion Oversized String**: Creating a review with `body` > 2000 chars or invalid ID > 128 chars -> `PERMISSION_DENIED`.
