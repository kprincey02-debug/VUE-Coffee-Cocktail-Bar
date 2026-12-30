# VUÉ Admin Panel — Security Spec (Phase 1)

## Data Invariants
1. Public visitors may only `get` or `list` published `site_content` (`status == 'published'`) and visible `menu_categories`, `menu_items`, and `gallery_photos` (`hidden == false`). Draft and hidden documents are admin-only.
2. Public visitors may `create` documents in `enquiries` ONLY when `status == 'new'`, `createdAt == request.time`, phone matches `^[+\d\s\-()]+$` (7–24 chars), and required fields pass strict type/size bounds. Public visitors can never `get`, `list`, `update`, or `delete` `enquiries` (PII isolation).
3. All writes to `site_content`, `menu_categories`, `menu_items`, `gallery_photos`, `media_items`, `versions`, and `system_meta` require a verified admin (`isAdmin()` checking `email_verified == true` for the owner email or existence in `/admins/{uid}`).
4. `/admins/{adminUid}` forbids all client writes to prevent self-assigned roles and privilege escalation.
5. Every `menu_items` create requires its referenced `categoryId` to exist in `/menu_categories/{categoryId}` (preventing orphaned dish records).
6. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.

## Dirty Dozen Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Draft Read**: GET `/site_content/home-draft` where `status == 'draft'`.
2. **Unauthenticated Menu Write**: CREATE `/menu_items/hack-dish` by visitor.
3. **Spoofed Admin Email**: UPDATE `/site_content/home` with `email: 'kprincey02@gmail.com'` and `email_verified: false`.
4. **Shadow Ghost Field on Enquiry**: CREATE `/enquiries/e1` with extra key `isAdmin: true`.
5. **Enquiry Status Forgery**: CREATE `/enquiries/e2` with `status: 'confirmed'`.
6. **Client Timestamp Forgery**: CREATE `/enquiries/e3` with backdated `createdAt`.
7. **PII Blanket Read**: LIST `/enquiries` as unauthenticated or non-admin signed-in user.
8. **Self-Assigned Admin Role**: CREATE `/admins/attackerUid` with `{ role: 'admin' }`.
9. **ID Poisoning**: CREATE `/enquiries/<2000-char-invalid-id>` with junk characters.
10. **Value Poisoning on Menu Item**: UPDATE `/menu_items/dish1` setting `priceLabel` to a boolean or 200KB string.
11. **Orphaned Menu Item**: CREATE `/menu_items/orphan` with `categoryId: 'does-not-exist'`.
12. **Hidden Category Scraping**: LIST `/menu_categories` without `where('hidden', '==', false)` as visitor.
