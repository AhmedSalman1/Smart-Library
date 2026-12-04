---
name: plan-task
description: >-
  Plans a focused engineering task under tasks/ using the project's Engineering
  docs, contract and PRD/TDR impact checks (applying confirmed PRD/TDR and
  Engineering contract/doc updates once no open questions remain so nothing goes
  stale), duplicate/similarity detection, and the strict What/Why/How task
  template. Use this skill whenever the user asks to plan, scope, break down, or
  create a task.
---

# Plan Task

Use this skill to turn user requirements into a focused, assumption-free task document under `tasks/`.

## Hard Rules

1. **Always live under `tasks/`** — Every planned task is saved as `tasks/TASK-<NNN>-<short-kebab-title>.md`.
2. **Use `TASK-XXX` indexing** — Zero-padded 3-digit sequential IDs (`TASK-001`, `TASK-002`, ...) so task IDs never collide with `TDRs/TXXX`. Never reuse an ID.
3. **Never put assumptions in a task** — State only confirmed requirements and facts from the user or repository docs. Any unknown or ambiguous detail goes into **Open Questions** and must be asked to the user.
4. **Use `What`, `Why`, `How` in sequence** — Follow [`tasks/_template.md`](../../../tasks/_template.md) verbatim: **Metadata** -> **What** -> **Why** -> **How** -> **Impacted Docs/Contracts** -> **Open Questions**.
5. **One problem per task** — Keep each task scoped to a single problem. If a request grows to cover multiple independent problems, propose splitting it into separate `TASK-XXX` files before writing.
6. **Maintain a single `tasks/README.md`** — Keep one index file with a concise one-line description per task.
7. **Never leave PRDs, TDRs, or Engineering contracts stale** — Once a decision or contract change is confirmed and no open questions remain, apply the needed updates directly to the affected `PRDs/`, `TDRs/`, `Engineering/api-contracts.md`, and `Engineering/database.md` (plus `Engineering/architecture.md` or `Engineering/design-system/` when a confirmed structural or design-system change is introduced), keeping all contracts in sync.

## Step-by-Step Procedure

### 1. Gather Input & Check for Similar Past Tasks

1. Take the task input, goal, and requirements from the user.
2. Read [`tasks/README.md`](../../../tasks/README.md) to:
   - Determine the next available `TASK-XXX` ID.
   - Check whether a similar task was already planned or solved before.
3. **Similarity gate:** If a similar task exists in `tasks/README.md` (read that task file if needed to be sure), **stop and ask the user what is different** before planning the new task.

### 2. Consult Engineering Docs, PRDs & TDRs

Before drafting the task plan, read:

- [`Engineering/architecture.md`](../../../Engineering/architecture.md)
- [`Engineering/database.md`](../../../Engineering/database.md)
- [`Engineering/api-contracts.md`](../../../Engineering/api-contracts.md)
- For UI tasks, also read the relevant files in [`Engineering/design-system/`](../../../Engineering/design-system/README.md) (`README.md`, `components.md`, `motion.md`, `tokens.css`).
- [`PRDs/README.md`](../../../PRDs/README.md) and [`TDRs/README.md`](../../../TDRs/README.md), plus any individual PRD or TDR relevant to the task's domain or stack.

Explicitly evaluate:

- Does this task require changes to the database schema, migrations, indexes, or constraints in `Engineering/database.md`?
- Does this task require changes to endpoints, request/response schemas, status codes, or error contracts in `Engineering/api-contracts.md`?
- Does this task affect module boundaries or architecture in `Engineering/architecture.md`, or tokens/components/motion in `Engineering/design-system/`?
- Does this task change or contradict any existing business rule in `PRDs/` or technical decision in `TDRs/`?

Record the result for each document in the **Impacted Docs/Contracts** section (either `No change`, `Updated: <details>`, or `Pending confirmation: <details>`).

### 3. Check Scope & Split if Needed

- Verify that the task solves **one focused problem**.
- If the request spans multiple independent problems (for example, unrelated schema/API changes and separate UI workflows, or multiple distinct features), do not cram them into one task. Propose a clean split into separate `TASK-XXX` items (noting any dependencies) and confirm with the user if the split is non-obvious.

### 4. Apply Confirmed PRD, TDR & Engineering Contract Updates

Whenever a task changes a decision in `PRDs/` or `TDRs/`, or requires changes to Engineering contracts/docs:

1. **Wait for open questions to be resolved first:** If any open questions remain about the task's requirements, decisions, or contracts, do **not** apply unconfirmed edits—list them in **Open Questions**, mark affected docs as `Pending confirmation: <details>` in **Impacted Docs/Contracts**, and ask the user.
2. **Once confirmed with no open questions remaining**, apply all required updates directly so every doc stays in sync:
   - **`PRDs/` and `TDRs/`:**
     - For targeted refinements, update the affected `PRDs/P<NNN>-*.md` or `TDRs/T<NNN>-*.md` in place and add a brief changelog note referencing `TASK-XXX`.
     - For major decision replacements, follow [`PRDs/README.md`](../../../PRDs/README.md) / [`TDRs/README.md`](../../../TDRs/README.md): never reuse IDs—mark the old doc `Superseded`, create the new `P<NNN>` / `T<NNN>` doc, and update `PRDs/README.md` or `TDRs/README.md`.
   - **`Engineering/api-contracts.md` and `Engineering/database.md`:** Apply all confirmed API contract changes (endpoints, request/response schemas, status codes, errors) and database changes (tables, columns, indexes, constraints, migration notes) directly.
   - **`Engineering/architecture.md` and `Engineering/design-system/`:** Apply updates directly when the task introduces a confirmed structural/architectural change or design-system change (tokens, components, motion).
   - **Cross-check consistency:** Verify that `PRDs/`, `TDRs/`, and `Engineering/` all agree with each other and with the task plan.
3. Log every applied (or pending-confirmation) update in the task's **Impacted Docs/Contracts** section.

### 5. Draft the Task Using the Template

1. Read [`tasks/_template.md`](../../../tasks/_template.md) and create `tasks/TASK-<NNN>-<short-kebab-title>.md` using its exact section order:
   - **Metadata** (`ID`, `Status`, `Area`, `Related PRDs`, `Related TDRs`, `Dependencies`)
   - **What** (problem/goal, in-scope, out-of-scope, acceptance criteria — facts only, zero assumptions)
   - **Why** (rationale tied to user requirements, PRDs, TDRs, or engineering needs)
   - **How** (concrete step-by-step implementation plan + verification steps grounded in the Engineering docs)
   - **Impacted Docs/Contracts** (explicit status for `architecture.md`, `database.md`, `api-contracts.md`, `design-system/`, `PRDs/`, and `TDRs/`)
   - **Open Questions** (table of `Q1`, `Q2`, ... with `Question`, `Impact`, `Status`; or `None.` if everything is confirmed)
2. Set `Status` to `Draft` if any open questions remain, or `Ready` if all requirements are confirmed and no open questions exist.

### 6. Update `tasks/README.md`

- Add a single row for the new task in the **Task Index** table of [`tasks/README.md`](../../../tasks/README.md) with:
  - `ID` (`TASK-XXX`)
  - `Title`
  - `Status`
  - `One-Line Description` (one concise sentence)
  - `File` (relative markdown link)
- Update the "next available ID" note in `tasks/README.md`.
- If this is the first task, replace the `_None yet_` placeholder row.

### 7. Ask Open Questions

- If the **Open Questions** section has any open items, present those questions clearly to the user in your reply and wait for their answers before applying pending PRD/TDR or Engineering contract updates, marking the task `Ready`, or starting implementation. Once all open questions are resolved, apply the confirmed updates from Step 4 and update the task status to `Ready`.

## Validation Checklist

Before finishing, verify:

- [ ] `Engineering/architecture.md`, `Engineering/database.md`, and `Engineering/api-contracts.md` (plus `Engineering/design-system/` for UI tasks), as well as relevant `PRDs/` and `TDRs/`, were consulted.
- [ ] Once no open questions remain, all confirmed updates were applied directly to affected `PRDs/`, `TDRs/`, `Engineering/api-contracts.md`, and `Engineering/database.md` (and `Engineering/architecture.md` or `Engineering/design-system/` if structurally/visually impacted), keeping all contracts in sync.
- [ ] `tasks/README.md` was checked for similar prior tasks, and the user was asked what's different if a similar task existed.
- [ ] The task is scoped to one problem (or split into focused tasks).
- [ ] File path matches `tasks/TASK-<NNN>-<short-kebab-title>.md` with no ID collision.
- [ ] Sections match `tasks/_template.md` in exact order: `Metadata`, `What`, `Why`, `How`, `Impacted Docs/Contracts`, `Open Questions`.
- [ ] Zero unconfirmed assumptions appear in the task; any unknowns are in `Open Questions` and asked to the user.
- [ ] `tasks/README.md` is updated with a one-line description for the new task.
