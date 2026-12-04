# Mini Library — Technical Decision Records (TDRs)

This directory contains the stack-level technical decisions for the **Mini Library** system. Each TDR captures **one independent technical decision** ("what" and "why": stack choices, technical constraints, and trade-offs) aligned with the approved business requirements in [PRDs/](../PRDs/README.md), while keeping the system modular and open for new TDRs over time.

> **Scope Boundary:** TDRs focus strictly on technology stack choices, constraints, and trade-offs. Detailed module/folder architecture, database schemas/ERDs, API endpoint contracts, and UI/Design System decisions belong to the upcoming `ENGINEERING` layer.

## Numbering & Naming Convention

- Every TDR is prefixed with a zero-padded sequential ID: `T001`, `T002`, `T003`, ...
- File naming format: `T<NNN>-<short-kebab-title>.md`
- IDs are never reused. If a technical decision changes significantly, either update the TDR with a changelog note or supersede it with a new TDR.

## Status Lifecycle

- **Draft** — Initial capture of the proposed technical decision and open questions.
- **In Review** — Open questions are under discussion.
- **Approved** — All open questions are closed and the technical decision is finalized.
- **Superseded** — Replaced by a newer TDR.

## TDR Index

| ID | Title | Status | Open Questions | Related PRDs | File |
| :--- | :--- | :--- | :---: | :--- | :--- |
| T001 | Monorepo Architecture (pnpm Workspaces & Native ESM) | Approved | 0 | P001–P005 | [T001-monorepo-pnpm-workspaces-and-esm.md](./T001-monorepo-pnpm-workspaces-and-esm.md) |
| T002 | Frontend Framework (Next.js 16 as Pure API Client) | Approved | 0 | P001–P005 | [T002-frontend-nextjs-16.md](./T002-frontend-nextjs-16.md) |
| T003 | Backend Framework (NestJS 12 REST API with Native ESM & Vitest) | Approved | 0 | P001–P005 | [T003-backend-nestjs-12.md](./T003-backend-nestjs-12.md) |
| T004 | Database & ORM (PostgreSQL + Prisma) | Approved | 0 | P001–P005 | [T004-database-postgresql-and-prisma.md](./T004-database-postgresql-and-prisma.md) |
| T005 | Shared Validation & Types (Zod + Standard Schema) | Approved | 0 | P001–P005 | [T005-shared-validation-and-types-zod.md](./T005-shared-validation-and-types-zod.md) |
| T006 | UI Styling, Component Library & Motion Stack | Approved | 0 | P001–P005 | [T006-ui-styling-components-and-motion.md](./T006-ui-styling-components-and-motion.md) |
| T007 | Internationalization (i18n) & RTL/LTR Support (`next-intl`) | Approved | 0 | P001–P005 | [T007-i18n-and-rtl.md](./T007-i18n-and-rtl.md) |

## Adding a New TDR

1. Pick the next available ID (currently `T008`).
2. Create `T<NNN>-<short-kebab-title>.md` using the standard ADR/TDR sections:
   - **Metadata** (ID, Status, Dependencies, Related PRDs)
   - **Context**
   - **Decision**
   - **Alternatives Considered**
   - **Consequences**
   - **Open Questions** (with IDs `Q<N>.<M>`, Impact, Recommendation, and Status)
3. Add the new TDR to the **TDR Index** table above.
