---
name: groom-task
description: >-
  Grooms a stale or existing TASK-XXX under tasks/ by auditing its logic and
  codebase impact, flagging drift against actual code, Engineering docs and
  contracts, PRDs, TDRs, and dependencies, detecting solved/obsolete/oversized
  tasks, asking clarifying questions with zero assumptions, rewriting the task
  in place using tasks/_template.md, and syncing tasks/README.md plus any
  confirmed PRD/TDR/Engineering contract updates. Use this skill whenever the
  user asks to groom, refresh, audit, re-validate, or update an existing task.
---

# Groom Task

Use this skill to audit a stale or existing task under `tasks/`, surface every drift against the codebase and project docs, resolve ambiguities with the user, and rewrite the task in place so it and all related contracts are accurate and ready for execution.

## Hard Rules

1. **Preserve the `TASK-XXX` ID** — Rewrite the task in place keeping its existing `TASK-XXX` ID. Never reuse IDs. If the task is split into new follow-up tasks, allocate new sequential `TASK-XXX` IDs for the new files.
2. **Never put assumptions in a task** — Never guess how to resolve a drift, conflict, or ambiguity. Flag every drift and ask the user clarifying questions first.
3. **Follow `tasks/_template.md` verbatim** — Rewritten tasks must keep the exact section order: **Metadata** -> **What** -> **Why** -> **How** -> **Impacted Docs/Contracts** -> **Open Questions**.
4. **One problem per task** — If grooming reveals the task has grown or covers multiple independent problems, propose splitting it into focused `TASK-XXX` tasks.
5. **Maintain `tasks/README.md`** — Update the task's row whenever its title, status, one-line description, or file link changes (and add rows / update the next-ID note if split).
6. **Never leave PRDs, TDRs, or Engineering contracts stale** — Once all open questions are resolved, apply confirmed updates directly to affected `PRDs/`, `TDRs/`, `Engineering/api-contracts.md`, and `Engineering/database.md` (plus `Engineering/architecture.md` or `Engineering/design-system/` when a confirmed structural or design-system change is introduced).

## Step-by-Step Procedure

### 1. Read the Target Task & Index

1. Locate and read the target task file `tasks/TASK-<NNN>-<short-kebab-title>.md`.
2. Read [`tasks/README.md`](../../../tasks/README.md) to check the task's current status, description, and related/sibling tasks.
3. Read all prerequisite or dependent `TASK-XXX` files listed in **Metadata -> Dependencies** (and any tasks that reference this `TASK-XXX`).

### 2. Audit Logic, Codebase Impact & Drift

Analyze the task's current logic, scope, and implementation steps against the actual repository state and project documentation:

1. **Actual codebase:** Inspect the files, modules, schemas, endpoints, components, and tests referenced or impacted by the task. Check for renamed/moved files, changed APIs, existing partial or full implementations, and broken assumptions.
2. **Engineering docs & contracts:** Read and compare against:
   - [`Engineering/architecture.md`](../../../Engineering/architecture.md)
   - [`Engineering/database.md`](../../../Engineering/database.md)
   - [`Engineering/api-contracts.md`](../../../Engineering/api-contracts.md)
   - For UI tasks, relevant files in [`Engineering/design-system/`](../../../Engineering/design-system/README.md) (`README.md`, `components.md`, `motion.md`, `tokens.css`)
3. **PRDs & TDRs:** Read [`PRDs/README.md`](../../../PRDs/README.md), [`TDRs/README.md`](../../../TDRs/README.md), and every PRD/TDR referenced by the task or relevant to its domain/stack. Check whether any PRD/TDR was updated, superseded, or now conflicts with the task.
4. **Dependencies & prerequisites:** Check whether listed dependencies are `Done`, still open, `Superseded`, or missing newly introduced prerequisites.

### 3. Check Task Viability & Scope

Explicitly evaluate whether the task is:

- **Already solved:** The problem is already implemented in the codebase or completed by another task -> recommend marking `Done` or `Superseded` (linking the implementing task/code).
- **Obsolete:** Newer PRDs, TDRs, or architecture decisions have invalidated the task -> recommend marking `Superseded` with a clear reason.
- **Needs splitting:** The task now spans multiple independent problems or grew beyond one focused deliverable -> propose a concrete split (keeping or narrowing the original `TASK-XXX` or marking it `Superseded`, and listing proposed new `TASK-XXX` items with dependencies).

### 4. Report Drift & Ask Clarifying Questions

Before rewriting the task or editing any PRD/TDR/Engineering contract:

1. Present a concise **Drift & Audit Summary** grouped by:
   - **Codebase drift** (what changed in actual code vs. the task's `How`/`What`)
   - **Engineering docs & contracts drift** (`architecture.md`, `database.md`, `api-contracts.md`, `design-system/`)
   - **PRD / TDR drift** (conflicts, superseded docs, or required decision changes)
   - **Dependencies & viability** (dependency status, already-solved/obsolete/split findings)
2. Ask clear, numbered **Clarifying Questions** for every drift, conflict, or ambiguity (e.g., whether to update the task to match current code/docs or update the PRD/TDR/contracts to match the task, and whether to mark `Done`/`Superseded` or split).
3. **Stop and wait for the user's answers** if any drift or ambiguity requires a user decision. Do not apply unconfirmed changes.
   - If the user wants the task saved as `Draft` before answering, record all unresolved items in **Open Questions**, mark affected docs as `Pending confirmation: <details>`, and keep `Status: Draft`.

### 5. Rewrite the Task in Place

Once the user confirms the resolutions (or immediately if zero drift/ambiguities require a decision):

1. Read [`tasks/_template.md`](../../../tasks/_template.md) and rewrite `tasks/TASK-<NNN>-<short-kebab-title>.md` **in place**, preserving its `TASK-XXX` ID and exact section order:
   - **Metadata** (`ID`, `Status`, `Area`, `Related PRDs`, `Related TDRs`, `Dependencies`)
   - **What** (confirmed problem/goal, in-scope, out-of-scope, acceptance criteria — zero assumptions)
   - **Why** (updated rationale tied to current PRDs, TDRs, and engineering constraints)
   - **How** (updated concrete implementation plan + verification steps grounded in current code and Engineering docs)
   - **Impacted Docs/Contracts** (explicit status for `architecture.md`, `database.md`, `api-contracts.md`, `design-system/`, `PRDs/`, and `TDRs/`)
   - **Open Questions** (`None.` once all questions are resolved; otherwise open table rows with `Status: Draft`)
2. Set `Status` appropriately:
   - `Ready` if all open questions are resolved and the task is actionable.
   - `Draft` if open questions remain.
   - `Done` or `Superseded` if confirmed already solved, obsolete, or replaced by split tasks.

### 6. Apply Confirmed PRD, TDR & Engineering Contract Updates

Once no open questions remain, apply all confirmed updates directly so nothing stays stale:

- **`PRDs/` and `TDRs/`:**
  - For targeted refinements, update the affected `PRDs/P<NNN>-*.md` or `TDRs/T<NNN>-*.md` in place and add a brief changelog note referencing `TASK-XXX`.
  - For major replacements, follow [`PRDs/README.md`](../../../PRDs/README.md) / [`TDRs/README.md`](../../../TDRs/README.md): mark the old doc `Superseded`, create a new sequential `P<NNN>` / `T<NNN>` doc (never reusing IDs), and update the corresponding `README.md`.
- **`Engineering/api-contracts.md` and `Engineering/database.md`:** Apply all confirmed API contract and database schema/constraint/migration updates directly.
- **`Engineering/architecture.md` and `Engineering/design-system/`:** Apply updates directly when the groomed task introduces a confirmed structural or design-system change.
- **Cross-check consistency:** Verify that `PRDs/`, `TDRs/`, `Engineering/`, and the groomed task all agree with each other.

### 7. Update `tasks/README.md`

- Update the task's row in [`tasks/README.md`](../../../tasks/README.md) if its `Title`, `Status`, `One-Line Description`, or `File` changed.
- If the task was split into new `TASK-XXX` files, add a row with a one-line description for each new task and update the "next available ID" note.

## Validation Checklist

Before finishing, verify:

- [ ] Target `TASK-XXX` was audited against actual code, `Engineering/architecture.md`, `Engineering/database.md`, `Engineering/api-contracts.md` (plus `Engineering/design-system/` for UI tasks), `PRDs/`, `TDRs/`, and prerequisite/dependent tasks.
- [ ] Checked whether the task is already solved, obsolete, or needs splitting.
- [ ] Every drift and ambiguity was flagged and clarified with the user (zero assumptions).
- [ ] Task was rewritten in place keeping its `TASK-XXX` ID and the exact `tasks/_template.md` section order (`Metadata`, `What`, `Why`, `How`, `Impacted Docs/Contracts`, `Open Questions`).
- [ ] Once no open questions remained, all confirmed `PRDs/`, `TDRs/`, and `Engineering/` contract/doc updates were applied and cross-checked for consistency.
- [ ] `tasks/README.md` was updated if the task's title, status, one-line description, or split tasks changed.
