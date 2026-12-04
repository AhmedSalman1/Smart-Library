# Mini Library — Database Design & ERD

- **Document:** Engineering / Database Design
- **Status:** Approved
- **Aligned PRDs:** [P001](../PRDs/P001-member-registration-and-login.md), [P002](../PRDs/P002-catalog-browsing-and-availability.md), [P003](../PRDs/P003-book-borrowing-and-concurrent-limit.md), [P004](../PRDs/P004-loan-duration-and-return.md), [P005](../PRDs/P005-overdue-fines.md)
- **Aligned TDRs & Architecture:** [T004](../TDRs/T004-database-postgresql-and-prisma.md), [Architecture](./architecture.md)

> **Engine, Keys & Timestamps:** **PostgreSQL 17** managed via **Prisma ORM** exclusively inside `apps/api`. All primary keys use PostgreSQL native **`UUID` (`@db.Uuid`)** generated as time-ordered **UUIDv7** via Prisma (`@default(uuid(7))`). All timestamps are stored as **UTC (`timestamptz`)**; `Africa/Cairo` timezone rules are applied strictly in backend business logic (`apps/api/src/common/time/`).

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS {
        uuid id PK
        string full_name
        string email UK
        string password_hash
        enum role "MEMBER | LIBRARIAN"
        timestamptz created_at
        timestamptz updated_at
    }

    BOOKS {
        uuid id PK
        string title
        string author
        string isbn UK "nullable"
        string category
        int total_copies
        int available_copies
        timestamptz created_at
        timestamptz updated_at
    }

    LOANS {
        uuid id PK
        uuid member_id FK
        uuid book_id FK
        enum status "ACTIVE | RETURNED"
        timestamptz borrowed_at
        timestamptz due_at
        timestamptz returned_at "nullable"
        uuid returned_by_librarian_id FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }

    FINES {
        uuid id PK
        uuid loan_id FK, UK
        uuid member_id FK
        int late_days
        int amount_egp
        enum status "UNPAID | PAID"
        timestamptz paid_at "nullable"
        uuid paid_by_librarian_id FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }

    USERS ||--o{ LOANS : "borrows (member_id)"
    USERS ||--o{ LOANS : "confirms return (returned_by_librarian_id)"
    BOOKS ||--o{ LOANS : "lent via (book_id)"
    LOANS ||--o| FINES : "incurs (loan_id)"
    USERS ||--o{ FINES : "owes (member_id)"
    USERS ||--o{ FINES : "settles (paid_by_librarian_id)"
```

---

## 2. Tables & Relationships Explained

### 2.1 `users` (Owned by `auth` module — P001)
Stores both **Members** and **Librarians** in a single table differentiated by `role`:
- `email` is unique and normalized to lowercase before storage.
- `password_hash` stores the `argon2id` hash (T003).
- Public self-registration only creates `MEMBER` rows; `LIBRARIAN` accounts are seeded/provisioned separately (P001).

**Relationships:**
- **1-to-Many with `loans` (`member_id`):** A Member can have many historical loans and up to **3 `ACTIVE` loans** concurrently (P003).
- **1-to-Many with `loans` (`returned_by_librarian_id`):** Optional audit link recording which Librarian physically received and confirmed each returned book (P004).
- **1-to-Many with `fines` (`member_id`):** A Member can accumulate multiple fines across different overdue loans; any `UNPAID` fine blocks new borrowing (P003, P005).
- **1-to-Many with `fines` (`paid_by_librarian_id`):** Optional audit link recording which Librarian marked a fine as `PAID` (P005).

### 2.2 `books` (Owned by `catalog` module — P002)
Represents titles in the library catalog along with copy inventory counts:
- Stores `title`, `author`, optional `isbn` (unique when present), `category`, `total_copies`, and `available_copies`.
- A book is borrowable only when `available_copies >= 1`.

**Relationships:**
- **1-to-Many with `loans` (`book_id`):** A single book title can be lent across many loans over time (and concurrently to different members when `total_copies > 1`), but never more than **1 active loan per member** at the same time (P003).

### 2.3 `loans` (Owned by `loans` module — P003, P004)
Tracks every borrow lifecycle from instant checkout until Librarian-confirmed return:
- `borrowed_at`: UTC timestamp of checkout.
- `due_at`: UTC timestamp corresponding to **23:59 `Africa/Cairo` on the 14th calendar day** after `borrowed_at` (P004).
- `status`: `ACTIVE` while borrowed; transitions once to `RETURNED` when a Librarian records the return.
- `returned_at` & `returned_by_librarian_id`: `NULL` while `ACTIVE`; populated atomically upon return (P004).
- A loan is **overdue** whenever `status = 'ACTIVE' AND now() > due_at` (evaluated dynamically without needing a background job).

**Relationships:**
- **Many-to-1 with `users` (`member_id`):** Every loan belongs to one Member.
- **Many-to-1 with `books` (`book_id`):** Every loan references one Book.
- **Many-to-1 with `users` (`returned_by_librarian_id`, nullable):** Records the Librarian who confirmed the return.
- **1-to-0..1 with `fines` (`fines.loan_id`):** An on-time return has **0** fines; a late return produces **1** finalized fine record (P005).

### 2.4 `fines` (Owned by `fines` module — P005)
Records finalized overdue fines in Egyptian Pounds (EGP):
- `loan_id`: Unique FK enforcing at most one fine per loan.
- `member_id`: Direct FK to the Member who owes the fine, allowing fast indexed eligibility checks (`EXISTS` unpaid fine for member) during borrowing without joining `loans`.
- `late_days`: Full calendar days past `due_at` in `Africa/Cairo` (no grace period, `>= 1`).
- `amount_egp`: Stored as an integer (`late_days * 5`, no cap).
- `status`: Starts as `UNPAID`; transitions to `PAID` when settled manually by a Librarian, populating `paid_at` and `paid_by_librarian_id`.

**Relationships:**
- **1-to-1 (optional from `loans` side) with `loans` (`loan_id`):** Ties each fine directly to its overdue loan.
- **Many-to-1 with `users` (`member_id`):** Identifies the Member responsible for payment.
- **Many-to-1 with `users` (`paid_by_librarian_id`, nullable):** Audit trail of the Librarian who recorded payment.

---

## 3. PostgreSQL Integrity Constraints & Indexes

Beyond Prisma's standard foreign keys and unique constraints, PostgreSQL enforces core business invariants directly at the database layer (via SQL in Prisma migrations):

### Check & Uniqueness Constraints
| Table | Constraint | Business Rule Enforced |
| :--- | :--- | :--- |
| `users` | `UNIQUE (email)` | Unique account email (P001) |
| `books` | `CHECK (total_copies >= 0)` | Non-negative total inventory (P002) |
| `books` | `CHECK (available_copies >= 0 AND available_copies <= total_copies)` | Prevents negative or over-returned copy counts (P002, P003, P004) |
| `loans` | **Partial Unique Index:** `UNIQUE (member_id, book_id) WHERE status = 'ACTIVE'` | At most 1 active copy of the same book per member, while still allowing re-borrowing the same book after returning it (P003) |
| `loans` | `CHECK ((status = 'ACTIVE' AND returned_at IS NULL AND returned_by_librarian_id IS NULL) OR (status = 'RETURNED' AND returned_at IS NOT NULL AND returned_by_librarian_id IS NOT NULL))` | Ensures return timestamp and Librarian audit ID are always present together when returned (P004) |
| `fines` | `UNIQUE (loan_id)` | At most one fine per loan (P005) |
| `fines` | `CHECK (late_days >= 1 AND amount_egp = late_days * 5)` | Guarantees `5 EGP × late_days` with no zero-day fines (P005) |
| `fines` | `CHECK ((status = 'UNPAID' AND paid_at IS NULL AND paid_by_librarian_id IS NULL) OR (status = 'PAID' AND paid_at IS NOT NULL AND paid_by_librarian_id IS NOT NULL))` | Ensures payment timestamp and Librarian audit ID are recorded on settlement (P005) |

### Key Indexes
- `books (category)` and `books (available_copies)` — supports catalog filtering by category and availability (P002).
- `books (title)` / `books (author)` (or trigram `pg_trgm` GIN index if needed later) — supports catalog search by title/author (P002).
- `loans (member_id, status)` — fast lookup of a member's active loans (3-book limit & overdue check, P003).
- `loans (status, due_at)` — fast lookup of active/overdue loans for Librarian views (P004).
- `fines (member_id, status)` — fast check for any `UNPAID` fine blocking borrowing (P003, P005).

---

## 4. Why PostgreSQL: ACID Transaction Strategy

We chose **PostgreSQL** specifically for its **ACID guarantees, row-level locking, and conditional atomic updates**, which protect the three critical write workflows against race conditions:

### 4.1 Instant Borrow (`borrow-book` — P003)
Two simultaneous borrow requests from the same member (trying to bypass the 3-book limit) or from two different members competing for the last available copy must never corrupt invariants. Inside a single `prisma.$transaction`:
1. **Lock the Member row** (`SELECT id FROM users WHERE id = $memberId FOR UPDATE`) — serializes concurrent borrow requests by the same member so the 3-book limit and eligibility checks cannot race.
2. **Verify eligibility:**
   - Reject if any `fines` row exists for `member_id` with `status = 'UNPAID'`.
   - Reject if any `loans` row exists for `member_id` with `status = 'ACTIVE' AND due_at < now()`.
   - Reject if count of `loans` for `member_id` with `status = 'ACTIVE'` is `>= 3`.
   - Reject if an `ACTIVE` loan already exists for `(member_id, book_id)` (also backed by the partial unique index).
3. **Atomic inventory decrement** (via `CatalogFacade` with `tx`):
   - `UPDATE books SET available_copies = available_copies - 1 WHERE id = $bookId AND available_copies >= 1`.
   - If `0` rows updated → reject as unavailable (prevents double-borrowing the last copy across concurrent members).
4. **Insert `Loan`** (`status = 'ACTIVE'`, `borrowed_at = now_utc`, `due_at = day14_2359_cairo_as_utc`).
5. **Commit** — all checks, decrement, and loan creation succeed together or roll back completely.

### 4.2 Librarian Book Return (`return-book` — P004, P005)
Prevents double-returning the same loan (which would inflate `available_copies` or duplicate a fine). Inside a single `prisma.$transaction`:
1. **Lock the Loan row** (`SELECT ... FROM loans WHERE id = $loanId FOR UPDATE`) and verify `status = 'ACTIVE'`.
2. **Close the Loan:** set `status = 'RETURNED'`, `returned_at = now_utc`, `returned_by_librarian_id = librarianId`.
3. **Restore inventory** (via `CatalogFacade` with `tx`): increment `books.available_copies` by `1`.
4. **Finalize overdue fine** (via `FinesFacade` with `tx`): if `returned_at > due_at`, calculate `late_days` using `Africa/Cairo` calendar days and insert a `Fine` (`status = 'UNPAID'`, `amount_egp = late_days * 5`).
5. **Commit** — return closure, inventory restoration, and fine creation are atomic.

### 4.3 Librarian Fine Settlement (`pay-fine` — P005)
Inside a single atomic update:
- `UPDATE fines SET status = 'PAID', paid_at = now_utc, paid_by_librarian_id = $librarianId WHERE id = $fineId AND status = 'UNPAID'`.
- If `0` rows updated → reject as not found or already paid, immediately unblocking the member if no other `UNPAID` fines or overdue loans remain.

---

## 5. Open Questions

None.

---

## 6. Closed Questions (Decisions)

### DQ1 — Primary Key Type (`UUID` vs. `Int` / `CUID2`)
- **Decision:** Use PostgreSQL native **`UUID` (`@db.Uuid`)** with time-ordered **UUIDv7** generation via Prisma (`@default(uuid(7))`) instead of UUIDv4 or Int.
- **Status:** Closed

### DQ2 — `books.category` Modeling (String Column vs. `categories` Table)
- **Decision:** Keep `books.category` as a **plain indexed `String` column** for this stage (can be normalized into a `categories` table in a future catalog-management PRD if needed).
- **Status:** Closed

### DQ3 — Overdue Fine Record Creation Timing
- **Decision:** **Create the `fines` row atomically during `return-book`** when the Librarian confirms the return, and compute any live accruing amount dynamically on read for overdue active loans (no background cron job).
- **Status:** Closed
