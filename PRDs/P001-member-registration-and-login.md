# P001 — Member Registration, Login & Roles

- **ID:** P001
- **Status:** Approved
- **Dependencies:** None

## Decision Summary

The Mini Library requires user accounts with role-based access (`Member` and `Librarian`). Members can self-register and log in to borrow books and view their loans/fines, while Librarians log in to perform staff operations such as confirming book returns and settling fines.

## Confirmed Business Rules

1. New users can self-register as a **Member** by providing their **full name**, a **unique email address**, and a **password**.
2. Email verification is **not required** in this stage; newly registered members can log in and borrow immediately.
3. Registered users (both `Member` and `Librarian`) can log in using their email and password.
4. The system supports two roles:
   - **Member:** Can borrow books (P003) and view their own loans and fines.
   - **Librarian:** Authorized to confirm physical book returns (P004) and record fine payments (P005).
5. Public self-registration creates **Member** accounts only. **Librarian** accounts are provisioned separately (e.g., seeded/created by a system administrator) and cannot be self-registered.
6. Each account has a unique identity in the system to associate loans, returns, and fines with the right person.

## Out of Scope

- Social login (OAuth / Google / Facebook) unless added in a future PRD.
- Email/phone verification flows (candidate for a future PRD).
- Membership tiers or paid subscriptions.
- Librarian catalog CRUD management UI (candidate for a future PRD, e.g., `P006`).

## Open Questions

None.

## Closed Questions (Decisions)

### Q1.1 — Registration Fields & Account Verification
- **Decision:** Require full name, unique email, and password; skip email verification for this stage.
- **Status:** Closed

### Q1.2 — Librarian / Admin Role
- **Decision:** Include the **Librarian** role in this stage alongside the **Member** role.
- **Status:** Closed
