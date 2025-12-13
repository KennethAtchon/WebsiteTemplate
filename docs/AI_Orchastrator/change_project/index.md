This folder tracks sweeping architectural changes.

## Recent changes

- **/pricing redesign (public page)**: Removed server-side auth/subscription lookup from `project/app/(public)/pricing/page.tsx` to avoid Prisma/Firestore work on every visit.
  - The page now renders purely marketing content server-side.
  - Logged-in personalization (current tier + billing cycle) is fetched client-side by `PricingInteractive` via the authenticated API (`/api/subscriptions/current` using `authenticatedFetchJson`).

- **Auth split policy**:
  - **Server Components / Server Actions**: session-cookie based (no reliance on `Authorization` headers).
  - **API routes**: `Authorization: Bearer <idToken>` via `authenticatedFetch`/`authenticatedFetchJson` (cookie fallback may still exist where needed for compatibility).
