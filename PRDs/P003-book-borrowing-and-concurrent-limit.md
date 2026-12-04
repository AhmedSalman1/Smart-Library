# P003 — Book Borrowing & Concurrent Loan Limit

- **ID:** P003
- **Status:** Approved
- **Dependencies:** P001, P002, P004, P005

## Decision Summary

Authenticated members can instantly borrow a book from the catalog if a copy is available, subject to a maximum of **3 active borrowed books at the same time**, no duplicate active loans of the same title, and good standing (no overdue books or unpaid fines).

## Confirmed Business Rules

1. Only logged-in **Members** can borrow a book.
2. A member can borrow a book only if at least one copy of that book is currently available (`Available Copies >= 1`).
3. Borrowing is **instant**: confirming a borrow immediately decrements `Available Copies` by 1 and creates an active 14-day loan (P004).
4. A member may hold **at most 3 active loans concurrently**. Any attempt to borrow a 4th book while 3 loans are active must be rejected.
5. A member may hold **at most 1 active loan per book title** at a time (borrowing multiple copies of the same book simultaneously is not allowed).
6. A member is **blocked from borrowing** new books if they currently have any **overdue loan** (P004) or any **unpaid fine** (P005), until resolved.

## Out of Scope

- Waitlists or holds on unavailable books.
- Pickup reservations or staff approval before starting a loan.
- Borrowing limits that vary by member type or book category.

## Open Questions

None.

## Closed Questions (Decisions)

### Q3.1 — Borrowing Multiple Copies of the Same Book
- **Decision:** Disallow borrowing more than 1 active copy of the same book title at a time per member.
- **Status:** Closed

### Q3.2 — Borrowing Eligibility with Overdue Loans or Unpaid Fines
- **Decision:** Block new borrowing while the member has any overdue loan or unpaid fine balance.
- **Status:** Closed

### Q3.3 — Instant Loan vs. Pickup/Approval Step
- **Decision:** Instant loan — borrowing immediately assigns a copy and starts the 14-day loan period.
- **Status:** Closed
