# T004 — Database & ORM (PostgreSQL + Prisma)

- **ID:** T004
- **Status:** Approved
- **Dependencies:** T001, T003
- **Related PRDs:** P001, P002, P003, P004, P005

## Context

The Mini Library domain is strongly relational and transactional:
- **Users** (`Member` and `Librarian`) have unique emails and own loans, return audit records, and fines (P001).
- **Books** track `Total Copies` and `Available Copies` and support search/filter queries (P002).
- **Borrowing** requires strict ACID consistency: checking availability, enforcing the 3-book concurrent limit, preventing duplicate active loans of the same title, checking overdue/unpaid fine status, and decrementing `Available Copies` must happen atomically to prevent race conditions (P003).
- **Returns & Fines** must atomically close a loan, increment `Available Copies`, and finalize/settle EGP fine records (P004, P005).

## Decision

Use **PostgreSQL 17** as the primary relational database and **Prisma** as the ORM, encapsulated exclusively inside `apps/api`:

- Only `apps/api` holds Prisma configuration, migrations, seed scripts (e.g., initial Librarian accounts per P001), and database connections.
- PostgreSQL 17 provides ACID transactions, unique/check constraints, and row-level locking to enforce inventory and concurrent-borrowing invariants safely.
- Prisma provides a declarative schema, versioned SQL migrations, and a fully typed TypeScript query client compatible with native ESM.
- **Local Provisioning:** Provide a checked-in root **`docker-compose.yml`** running a pinned PostgreSQL 17 container for reproducible local development and integration testing.
- **Timestamp Storage Convention:** Store all timestamps in PostgreSQL as **UTC (`timestamptz`)**, converting to/from `Africa/Cairo` strictly in the backend business logic (T003) and frontend display layer (T002).

## Alternatives Considered

| Alternative | Why Not Chosen |
| :--- | :--- |
| **SQLite** | Weak concurrency model (single-writer lock) and poor fit for production multi-user web workloads and concurrent borrowing locks. |
| **MongoDB (NoSQL)** | Domain is inherently relational with strict cross-entity transactional invariants (users, books, loans, fines); relational constraints and joins are a much better fit. |
| **Drizzle ORM** | Excellent SQL-first alternative, but Prisma was chosen for its declarative schema workflow, mature migration tooling, and strong ergonomic fit with NestJS services. |
| **TypeORM** | Decorator-heavy API with weaker compile-time type safety and more migration/ESM friction compared to Prisma. |
| **Local OS PostgreSQL install (no Docker)** | Causes version and configuration drift across developer machines and complicates isolated test databases. |

## Consequences

### Positive
- Strong relational integrity and ACID transactions protect against double-borrowing the last copy or exceeding the 3-book concurrent limit under race conditions.
- Generated TypeScript client eliminates an entire class of runtime query/column mismatch bugs.
- Versioned Prisma migrations make schema evolution predictable as new PRDs (e.g., `P006`) are added.
- Root `docker-compose.yml` + UTC `timestamptz` convention guarantees environment parity and prevents timezone/DST storage bugs.
- Database access is strictly isolated inside `apps/api`, preventing `apps/web` from coupling to persistence details.

### Trade-offs & Constraints
- Requires Docker for the standard local PostgreSQL workflow.
- Prisma client generation (`prisma generate`) is an explicit build/setup step in the workflow.
- For strict concurrency edge cases (e.g., simultaneous borrow requests for the last available copy), Prisma interactive transactions will rely on explicit row-level locking or atomic conditional updates.

## Open Questions

None.

## Closed Questions (Decisions)

### Q4.1 — Local PostgreSQL Provisioning
- **Decision:** Provision PostgreSQL locally via a root **`docker-compose.yml`** running a pinned PostgreSQL 17 container.
- **Status:** Closed

### Q4.2 — PostgreSQL Version & Timestamp Storage Convention
- **Decision:** Standardize on **PostgreSQL 17** and store all timestamps in **UTC (`timestamptz`)**, applying `Africa/Cairo` timezone rules only in business logic and display layers.
- **Status:** Closed
