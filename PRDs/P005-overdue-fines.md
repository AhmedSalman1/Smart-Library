# P005 — Overdue Fines

- **ID:** P005
- **Status:** Approved
- **Dependencies:** P001, P004

## Decision Summary

Members who return a book past its 14-day due date are charged a late fine of **5 EGP per late calendar day**, with no grace period and no cap, settled manually and marked as paid by a Librarian.

## Confirmed Business Rules

1. No fine is charged if a book is returned on or before its due date/time (`23:59 Africa/Cairo` on day 14).
2. There is **no grace period**. Every calendar day past the due date counts as a full late day (e.g., returned anytime on day 15 = 1 late day = 5 EGP; day 16 = 2 late days = 10 EGP).
3. The fine rate is **5 EGP per late day**, tracked in **EGP** (Egyptian Pounds) and tied to the specific overdue loan and member.
4. There is **no maximum fine cap** (`total_fine = late_days × 5 EGP`).
5. Daily fine accrual stops once a **Librarian** records the book as returned (P004).
6. Fines are tracked with status **`Unpaid`** or **`Paid`** and settled manually (e.g., paid at the library desk and marked as `Paid` by a Librarian).
7. Any `Unpaid` fine blocks the member from borrowing new books (P003) until marked `Paid`.

## Out of Scope

- Online payment gateway integration (candidate for a future PRD).
- Fine waivers or manual discounts by Librarians (candidate for a future PRD).

## Open Questions

None.

## Closed Questions (Decisions)

### Q5.1 — Grace Period & Partial Late Days
- **Decision:** No grace period; count full calendar days past the due date (1 calendar day late = 5 EGP).
- **Status:** Closed

### Q5.2 — Maximum Fine Cap
- **Decision:** No fine cap in this stage (`late_days × 5 EGP`).
- **Status:** Closed

### Q5.3 — Fine Payment & Settlement
- **Decision:** Track fines as `Unpaid` / `Paid` with manual settlement marked by a Librarian (no online payment gateway).
- **Status:** Closed
