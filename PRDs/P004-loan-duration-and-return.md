# P004 — Loan Duration & Book Return

- **ID:** P004
- **Status:** Approved
- **Dependencies:** P001, P002, P003

## Decision Summary

Every borrowed book has a fixed loan duration of **14 calendar days** with no renewals. When the physical book is handed back, **only a Librarian** can record the return in the system, closing the loan and returning the copy to available inventory.

## Confirmed Business Rules

1. Each loan lasts **14 calendar days** from the borrow date, due at **23:59 Cairo time (`Africa/Cairo`)** on the 14th day.
2. Every active loan records its borrow timestamp and calculated due date/time.
3. **Loan renewals are not supported** in this stage.
4. **Only a Librarian** can record a book return upon physically receiving the book. Members cannot self-return books in the system.
5. Recording a return:
   - Closes the active loan and records the return timestamp and the Librarian who processed it.
   - Frees one slot toward the member's 3-book concurrent limit (P003).
   - Increments the book's `Available Copies` by 1 (P002).
   - Finalizes any accrued overdue fine (P005).
6. A loan is considered **overdue** once the current time passes its due date/time (`23:59 Africa/Cairo` on day 14) without being returned.

## Out of Scope

- Loan renewals / extensions (candidate for a future PRD).
- Lost or damaged book workflows (candidate for a future PRD).
- Automated reminder notifications before the due date (candidate for a future PRD).

## Open Questions

None.

## Closed Questions (Decisions)

### Q4.1 — Due Date Calculation & Timezone
- **Decision:** 14 calendar days from the borrow date, due at 23:59 Cairo time (`Africa/Cairo`).
- **Status:** Closed

### Q4.2 — Loan Renewals
- **Decision:** No renewals in this stage.
- **Status:** Closed

### Q4.3 — Who Records a Book Return
- **Decision:** Only a **Librarian** can record a book return when physically receiving the book.
- **Status:** Closed
