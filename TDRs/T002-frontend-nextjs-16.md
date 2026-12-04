# T002 — Frontend Framework (Next.js 16 as Pure API Client)

- **ID:** T002
- **Status:** Approved
- **Dependencies:** T001, T003, T005
- **Related PRDs:** P001, P002, P003, P004, P005

## Context

The Mini Library needs a modern web interface supporting three distinct audiences defined in the PRDs:
- **Guests** browsing and searching the public catalog (P002).
- **Members** registering, logging in, borrowing books (up to 3 concurrently), and viewing their active loans and fines (P001, P003, P004, P005).
- **Librarians** logging in to confirm physical book returns and mark overdue fines as paid (P001, P004, P005).

Because all domain logic, authorization, and persistence live in the standalone NestJS backend (T003), the frontend must remain cleanly decoupled from the database and avoid splitting business logic across two runtimes.

## Decision

Use **Next.js 16 (latest)** inside `apps/web`, scaffolded via the official Next.js CLI (`create-next-app`), operating **purely as the frontend application** consuming the `apps/api` REST API:

- `apps/web` handles routing, rendering, form state, client-side validation (via `packages/shared`), and user interaction.
- **No Next.js Server Actions for core business mutations** (registration, login, borrowing, returning, or fine settlement) and **no direct database access** from `apps/web`. All business reads and mutations go through the `apps/api` REST API.
- **Client Data Fetching & Server State:** Use **TanStack Query (React Query)** paired with a thin typed `fetch` wrapper for caching, loading/error states, and automatic cache invalidation after mutations (borrow, return, fine settlement).
- **API Request Routing:** Proxy browser API requests through **Next.js `rewrites`** (e.g., `/api/*` → `apps/api`) so requests remain same-origin and `HttpOnly` auth cookies (T003) work cleanly without cross-site cookie friction, while keeping strict CORS configured on `apps/api`.

## Alternatives Considered

| Alternative | Why Not Chosen |
| :--- | :--- |
| **Next.js Full-Stack (Server Actions + Prisma in `apps/web`)** | Couples business logic to the frontend framework, makes it harder to expose a clean standalone REST API for future clients, and conflicts with the standalone NestJS backend decision (T003). |
| **Vite + React SPA** | Loses built-in App Router conventions, server-rendered public catalog pages (useful for P002 guest browsing & fast first paint), and out-of-the-box production optimizations. |
| **Plain `fetch` without a server-state cache** | Requires hand-rolling loading states, deduplication, and cache invalidation across catalog availability, active loans, and fines after mutations. |
| **Direct cross-origin browser calls only (no proxy)** | Introduces `SameSite=None; Secure` cross-site cookie complexity in local development and multi-domain deployments. |

## Consequences

### Positive
- Clear separation of concerns: `apps/web` is strictly a presentation and interaction layer; `apps/api` is the single authority for business rules and security.
- Public catalog pages (P002) benefit from Next.js routing, layouts, and server-side rendering/fetching against `apps/api`.
- TanStack Query keeps catalog availability, active loans, and fine balances synchronized across views after every mutation.
- Same-origin proxying via Next.js `rewrites` simplifies `HttpOnly` cookie authentication with `apps/api`.

### Trade-offs & Constraints
- Extra network hop compared to calling a database directly from Next.js Server Components/Actions.
- Developers must maintain discipline not to leak business rules (such as fine calculation or eligibility checks) into frontend code beyond UX validation/display.
- Next.js `rewrites` configuration must stay aligned with `apps/api` base URLs across local and deployed environments.

## Open Questions

None.

## Closed Questions (Decisions)

### Q2.1 — Client-Side Data Fetching & Server State Management
- **Decision:** Use **TanStack Query (React Query)** paired with a thin typed `fetch` wrapper for client-side API calls, caching, and mutation-driven invalidation.
- **Status:** Closed

### Q2.2 — Frontend-to-Backend Request Routing (Proxy vs. Direct CORS)
- **Decision:** Proxy API requests through **Next.js `rewrites`** for same-origin communication and seamless `HttpOnly` cookie handling, with strict CORS also configured on `apps/api`.
- **Status:** Closed
