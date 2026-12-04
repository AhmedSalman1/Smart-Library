# T005 — Shared Validation & Types (Zod + Standard Schema)

- **ID:** T005
- **Status:** Approved
- **Dependencies:** T001, T002, T003
- **Related PRDs:** P001, P002, P003, P004, P005

## Context

Both `apps/web` (Next.js 16) and `apps/api` (NestJS 12) need to validate and type the same domain inputs and payloads—such as member registration/login credentials (P001), catalog search/filter parameters (P002), borrowing requests (P003), return confirmations (P004), and fine settlement payloads (P005).

Traditionally, NestJS projects rely on `class-validator` and `class-transformer` decorators, which do not work cleanly in browser bundles or Next.js form validation and force teams to duplicate DTO classes on the backend and Zod/TypeScript types on the frontend. NestJS 12 introduces **native Standard Schema validation support**, allowing Standard Schema–compliant libraries like **Zod** to be used directly as validation pipes without `class-validator`.

## Decision

Use **Zod v4** inside `packages/shared` as the **single source of truth** for request/response validation schemas and inferred TypeScript types (`z.infer<typeof Schema>`), shared across `apps/web` and `apps/api`:

- `apps/api` validates incoming requests directly against `packages/shared` Zod v4 schemas using **NestJS 12's native Standard Schema validation** (no `class-validator` or `class-transformer`).
- `apps/web` reuses the exact same Zod v4 schemas for client-side form validation and typed API responses.
- Domain enums/constants (e.g., user roles `Member`/`Librarian`, fine status `Unpaid`/`Paid`, max concurrent loan limit `3`) are defined once in `packages/shared` and imported by both apps.
- **Build & Export Strategy:** Compile `packages/shared` as a **pre-compiled ESM package** (`tsc` emitting `dist/*.js` and `dist/*.d.ts` with explicit `"exports"` in `package.json`) so Node.js 24 native ESM in NestJS 12, Vitest, and Next.js 16 all consume it cleanly without custom runtime TypeScript loaders.

## Alternatives Considered

| Alternative | Why Not Chosen |
| :--- | :--- |
| **`class-validator` + `class-transformer` in `apps/api` + separate frontend types** | Duplicates validation rules and TypeScript types across backend and frontend, relies on legacy experimental decorators/reflection, and increases contract drift. |
| **OpenAPI code generation from NestJS Swagger** | Adds a codegen pipeline step and still requires writing backend DTO decorators first; unnecessary overhead when both apps live in the same TypeScript monorepo. |
| **Valibot / ArkType** | Also Standard Schema–compliant and fast, but Zod has the largest ecosystem support (e.g., React Hook Form resolvers, tooling, and team familiarity). |
| **Zod v3** | Larger client bundle and slower parsing compared to Zod v4, which brings first-class Standard Schema v1 compliance. |
| **Raw TypeScript source (JIT) exports for `packages/shared`** | Can introduce runtime TS loader quirks under Node.js 24 native ESM in NestJS 12 and Vitest compared to pre-compiled ESM `dist/` output. |

## Consequences

### Positive
- Zero duplication between backend validation, frontend validation, and TypeScript types.
- Compile-time and runtime contract safety across the monorepo: changing a schema in `packages/shared` immediately surfaces type errors in both `apps/web` and `apps/api`.
- Removes `class-validator`, `class-transformer`, and `reflect-metadata` DTO boilerplate from `apps/api`.
- Native Standard Schema integration in NestJS 12 avoids third-party Zod-NestJS adapter packages.
- Pre-compiled ESM output ensures predictable resolution across Node.js 24, NestJS 12, Vitest, and Next.js 16.

### Trade-offs & Constraints
- `packages/shared` must remain strictly runtime-agnostic (no Node-only APIs, no Prisma imports, no React/Next.js imports) so it stays safe for both browser and server bundles.
- `packages/shared` must be built (or run in `tsc --watch` during development) so `dist/` stays in sync when schemas change.
- OpenAPI/Swagger documentation (if added later) will require a Zod-to-OpenAPI utility rather than NestJS's default `class-validator` metadata reflection.

## Open Questions

None.

## Closed Questions (Decisions)

### Q5.1 — Zod Major Version
- **Decision:** Adopt **Zod v4** for smaller client bundles, faster validation, and native Standard Schema v1 support with NestJS 12.
- **Status:** Closed

### Q5.2 — `packages/shared` Build & Export Strategy
- **Decision:** Publish internally as a **pre-compiled ESM build** (`tsc` emitting `dist/*.js` + `dist/*.d.ts` with explicit `"exports"` in `package.json`).
- **Status:** Closed
