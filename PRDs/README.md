# Mini Library — Product Requirements Documents (PRDs)

This directory contains the business decisions for the **Mini Library** system. Each PRD captures **one independent business decision** so the system stays modular and open for new PRDs over time.

## Numbering & Naming Convention

- Every PRD is prefixed with a zero-padded sequential ID: `P001`, `P002`, `P003`, ...
- File naming format: `P<NNN>-<short-kebab-title>.md`
- IDs are never reused. If a decision changes significantly, either update the PRD with a changelog note or supersede it with a new PRD.

## Status Lifecycle

- **Draft** — Initial capture of confirmed rules and open questions.
- **In Review** — Open questions are under discussion.
- **Approved** — All open questions are closed and business rules are finalized.
- **Superseded** — Replaced by a newer PRD.

## PRD Index

| ID | Title | Status | Open Questions | File |
| :--- | :--- | :--- | :---: | :--- |
| P001 | Member Registration, Login & Roles | Approved | 0 | [P001-member-registration-and-login.md](./P001-member-registration-and-login.md) |
| P002 | Catalog Browsing & Copy Availability | Approved | 0 | [P002-catalog-browsing-and-availability.md](./P002-catalog-browsing-and-availability.md) |
| P003 | Book Borrowing & Concurrent Loan Limit | Approved | 0 | [P003-book-borrowing-and-concurrent-limit.md](./P003-book-borrowing-and-concurrent-limit.md) |
| P004 | Loan Duration & Book Return | Approved | 0 | [P004-loan-duration-and-return.md](./P004-loan-duration-and-return.md) |
| P005 | Overdue Fines | Approved | 0 | [P005-overdue-fines.md](./P005-overdue-fines.md) |

## Adding a New PRD

1. Pick the next available ID (currently `P006`).
2. Create `P<NNN>-<short-kebab-title>.md` using the standard sections:
   - **Metadata** (ID, Status, Dependencies)
   - **Decision Summary**
   - **Confirmed Business Rules**
   - **Out of Scope**
   - **Open Questions** (with IDs `Q<N>.<M>`, Impact, Recommendation, and Status)
3. Add the new PRD to the **PRD Index** table above.
