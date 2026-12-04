# T001 — Monorepo Architecture (pnpm Workspaces & Native ESM)

- **ID:** T001
- **Status:** Approved
- **Dependencies:** None
- **Related PRDs:** P001, P002, P003, P004, P005

## Context

The Mini Library system consists of a web frontend (for guests, Members, and Librarians), a standalone backend REST API enforcing all business rules (concurrent loan limits, Cairo-timezone due dates, and overdue fines), and shared validation schemas and TypeScript types used by both sides.

Maintaining separate repositories for frontend, backend, and shared contracts creates version-drift overhead, slows down cross-stack changes, and complicates end-to-end type safety. At the same time, modern JavaScript/TypeScript tooling—especially NestJS 12 and Next.js 16—converges on **native ECMAScript Modules (ESM)**, making a unified module format across the repository essential to avoid CJS/ESM interop friction.

## Decision

Adopt a **monorepo architecture managed by `pnpm` workspaces** with three top-level workspace packages and **native ESM (`"type": "module"`)** enforced across all workspaces:

1. **`apps/web`** — Frontend application (T002).
2. **`apps/api`** — Standalone backend REST API (T003, T004).
3. **`packages/shared`** — Shared validation schemas and inferred TypeScript types consumed by both `apps/web` and `apps/api` (T005).

Additional confirmed workspace standards:
- **Internal Dependencies:** Use `pnpm`'s `workspace:*` protocol with a single root lockfile (`pnpm-lock.yaml`).
- **Task Orchestration:** Use plain `pnpm` workspace scripts (`pnpm -r` / `--filter`) without Turborepo in this stage.
- **Code Quality Tooling:** Standardize on **ESLint + Prettier** with a shared root configuration across all workspaces.
- **Runtime Baseline:** Pin **Node.js 24 LTS** via `.nvmrc` and `package.json` `engines`.

## Alternatives Considered

| Alternative | Why Not Chosen |
| :--- | :--- |
| **Polyrepo (separate Git repos)** | Requires publishing/versioning `shared` packages or duplicating types/validation across repos, increasing drift risk between frontend and backend. |
| **npm or Yarn workspaces** | `pnpm` provides strict dependency isolation (preventing phantom dependencies), faster installs via a content-addressable store, and cleaner monorepo filtering. |
| **Nx / Turborepo (now)** | Unnecessary setup overhead for a focused 3-package repository; Turborepo can be added later without restructuring if build times grow. |
| **Biome** | Fast all-in-one tool, but ESLint + Prettier offers smoother out-of-the-box compatibility with Next.js 16 CLI defaults (`eslint-config-next`) and NestJS 12 rules. |
| **CommonJS (CJS) or mixed CJS/ESM** | Mixed module systems cause brittle runtime/build errors between NestJS 12 (native ESM), Next.js 16, Vitest, and modern ESM-only packages. |

## Consequences

### Positive
- Atomic commits across frontend, backend, and shared validation schemas when business rules evolve (e.g., future `P006` catalog management).
- Single source of truth for dependencies, Node.js 24 LTS runtime baseline, ESLint/Prettier rules, and workspace scripts.
- Strict `pnpm` dependency resolution catches undeclared imports early.
- Consistent native ESM across all three packages removes CJS/ESM interop hacks.

### Trade-offs & Constraints
- All team members and CI environments must use `pnpm` and **Node.js 24 LTS**.
- Every workspace package and tooling config must remain ESM-compatible.
- Without a caching task runner (e.g., Turborepo), full monorepo builds/tests run sequentially or via `pnpm` filters until caching becomes worthwhile.

## Open Questions

None.

## Closed Questions (Decisions)

### Q1.1 — Monorepo Task Runner & Build Orchestration
- **Decision:** Use plain `pnpm` workspace scripts (`pnpm -r` / `--filter`) for this stage; defer Turborepo unless build times grow.
- **Status:** Closed

### Q1.2 — Shared Linting & Formatting Tooling
- **Decision:** Standardize on **ESLint + Prettier** with a shared root configuration across all workspaces.
- **Status:** Closed

### Q1.3 — Node.js Runtime Version
- **Decision:** Pin **Node.js 24 LTS** via `.nvmrc` and `package.json` `engines`.
- **Status:** Closed
