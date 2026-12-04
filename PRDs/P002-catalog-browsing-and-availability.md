# P002 — Catalog Browsing & Copy Availability

- **ID:** P002
- **Status:** Approved
- **Dependencies:** None

## Decision Summary

The Mini Library maintains a publicly browsable catalog of books with tracked copy availability so guests and logged-in users can search, filter, and check whether at least one copy is available to borrow.

## Confirmed Business Rules

1. **Guests (unauthenticated visitors)** and logged-in users can browse and search the library catalog without logging in. Logging in is only required to borrow a book (P003).
2. Each book in the catalog stores:
   - **Title**
   - **Author**
   - **ISBN** (optional)
   - **Category**
   - **Total Copies**
   - **Available Copies**
3. Users can search the catalog by **title** or **author**, and filter by **category** and **availability** (available only vs. all).
4. A book is considered borrowable only when `Available Copies >= 1`.

## Out of Scope

- Book reservations / waitlists when all copies are borrowed (candidate for a future PRD).
- Reviews, ratings, or reading lists.
- Catalog CRUD / inventory management by Librarians (candidate for a future PRD, e.g., `P006`).

## Open Questions

None.

## Closed Questions (Decisions)

### Q2.1 — Guest Browsing Access
- **Decision:** Allow guests to browse and search the catalog freely; require login only when borrowing a book.
- **Status:** Closed

### Q2.2 — Book Metadata & Search/Filter Capabilities
- **Decision:** Store Title, Author, ISBN (optional), Category, Total Copies, and Available Copies; support searching by title/author and filtering by category and availability.
- **Status:** Closed
