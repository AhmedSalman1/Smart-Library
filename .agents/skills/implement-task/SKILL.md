---
name: implement-task
description: >-
  Implements a Ready TASK-XXX under tasks/ after verifying readiness gates
  (Status is Ready, 0 open questions, all Dependencies are Done). Marks the task
  In Progress, builds bottom-up strictly within scope following Engineering docs
  and TDRs with zero silent assumptions, runs lint, typecheck, and tests until
  all pass for affected workspaces (running build only when explicitly
  requested), verifies acceptance criteria and Impacted Docs/Contracts sync, and
  marks the task Done in both the task file and tasks/README.md. Use this skill
  whenever the user asks to implement, build, execute, or complete a task.
---

# Implement Task

Use this skill to execute a groomed, ready task under `tasks/` safely, bottom-up, and strictly within scope.

## Hard Rules

1. **Enforce the readiness gate** — Never start implementation unless `Status` is `Ready`, `Open Questions` has `0` open items, and every task in `Dependencies` is `Done`. If any check fails, stop and report the exact blockers.
2. **Track status in two places** — Always keep `Status` synchronized in both `tasks/TASK-<NNN>-*.md` (`Metadata -> Status`) and [`tasks/README.md`](../../../tasks/README.md) (`In Progress` when starting, `Done` only after all verification passes).
3. **Stay strictly within scope** — Implement only what is specified in `What` (Scope In & Acceptance Criteria) and `How`. Do not pull in out-of-scope features or unrelated refactors.
4. **Build bottom-up** — Follow the dependency order of the stack: database/migrations -> shared Zod schemas/types -> backend -> frontend/UI -> tests (skipping layers not applicable to the task).
5. **Never make silent assumptions** — If unexpected code drift, conflicting contracts, or an ambiguity appears mid-implementation, stop and ask the user (or recommend running `groom-task` if the task itself is stale).
6. **Verify everything before marking `Done`** — Every acceptance criterion must be checked, all `Impacted Docs/Contracts` must be in sync with the code, and lint, typecheck, and tests must all pass for the affected workspace(s). Only run `build` when explicitly requested.

## Step-by-Step Procedure

### 1. Pre-Flight Readiness Check

1. Read the target task file `tasks/TASK-<NNN>-<short-kebab-title>.md` and [`tasks/README.md`](../../../tasks/README.md).
2. Verify all three readiness gates:
   - **Status:** `Metadata -> Status` is `Ready`.
   - **Open Questions:** `Open Questions` is empty (`0` open items—either `None.` or no rows with `Status: Open`).
   - **Dependencies:** Every `TASK-XXX` listed under `Metadata -> Dependencies` (if not `None`) has `Status: Done` (confirm in both `tasks/README.md` and the dependency task file).
3. **Blocker stop:** If any gate fails, **stop immediately**—do not change the status and do not edit code. Report the exact blockers clearly (current status, open question IDs, or incomplete dependency IDs and their statuses).

### 2. Mark Task `In Progress`

Once all readiness gates pass:

- Update `Metadata -> Status` in `tasks/TASK-<NNN>-<short-kebab-title>.md` to `In Progress`.
- Update the task's `Status` column in [`tasks/README.md`](../../../tasks/README.md) to `In Progress`.

### 3. Load Governing Docs & Plan the Layer Order

Read the project documentation relevant to the task before writing code:

- [`Engineering/architecture.md`](../../../Engineering/architecture.md)
- [`Engineering/database.md`](../../../Engineering/database.md)
- [`Engineering/api-contracts.md`](../../../Engineering/api-contracts.md)
- For UI tasks: relevant files in [`Engineering/design-system/`](../../../Engineering/design-system/README.md) (`README.md`, `components.md`, `motion.md`, `tokens.css`)
- Referenced `TDRs/` (and `PRDs/` if referenced in `Metadata`)

### 4. Implement Bottom-Up Strictly Within Scope

Execute the task's `How` steps strictly within `What -> Scope (In)` and `What -> Out of Scope`, progressing bottom-up across applicable layers:

1. **Database & migrations:** Schema changes, constraints, indexes, and Prisma migrations aligned with `Engineering/database.md` and `TDRs/`.
2. **Shared Zod schemas & types:** Shared validation schemas, DTOs, and types aligned with `Engineering/api-contracts.md` and `TDRs/`.
3. **Backend:** Modules, controllers, services, repositories, guards, and error responses aligned with `Engineering/architecture.md`, `Engineering/api-contracts.md`, and `TDRs/`.
4. **Frontend / UI:** Pages, components, API client calls, i18n/RTL, and design-system tokens/components/motion aligned with `Engineering/design-system/` and `TDRs/`.
5. **Tests:** Unit, integration, and/or component tests covering the task's acceptance criteria and edge cases from `How -> Verification`.

**Drift / ambiguity stop:** If you encounter unexpected codebase drift, conflicting contracts, or any unconfirmed requirement, **stop immediately**—do not guess. Explain the exact conflict or ambiguity to the user and ask how to proceed (or recommend running `groom-task` on `TASK-XXX` if the task plan itself needs refreshing).

### 5. Verify Acceptance Criteria, Contracts & Quality Gates

Before marking the task `Done`, complete every check below:

1. **Acceptance criteria:** Verify each item under `What -> Acceptance Criteria` and check off `- [x]` in the task file once confirmed.
2. **Impacted Docs/Contracts sync:** Confirm that every file listed under `Impacted Docs/Contracts` (`Engineering/architecture.md`, `Engineering/database.md`, `Engineering/api-contracts.md`, `Engineering/design-system/`, `PRDs/`, `TDRs/`) matches the implemented code with zero drift.
3. **Workspace verification commands:** Run the following required checks for all affected workspace(s) and fix any failures before proceeding:
   - **Lint** — must pass cleanly.
   - **Typecheck** — must pass with zero type errors.
   - **Tests** — run and fix until **all tests pass**.
   - **Build (optional):** Do **not** run `build` by default; only run `build` when explicitly requested by the user or the task's `How -> Verification` section.

### 6. Mark Task `Done`

Only after every check in Step 5 passes:

- Update `Metadata -> Status` in `tasks/TASK-<NNN>-<short-kebab-title>.md` to `Done`.
- Update the task's `Status` column in [`tasks/README.md`](../../../tasks/README.md) to `Done`.
- Summarize what was implemented, the commands run and their results (lint, typecheck, tests, plus build if requested), and confirm doc/contract sync.
- Suggest a concise **Conventional Commit** message including the task ID (e.g., `feat(auth): implement member registration and login (TASK-005)`). Do **not** run `git commit` automatically.

## Validation Checklist

Before finishing, verify:

- [ ] Pre-flight gates passed before coding (`Status: Ready`, `0` open questions, all `Dependencies` are `Done`).
- [ ] Task was marked `In Progress` in both the task file and `tasks/README.md` before implementation began.
- [ ] Implementation stayed strictly within `What`/`How` scope, followed `Engineering/` docs and `TDRs/`, and was built bottom-up (database/migrations -> shared Zod schemas/types -> backend -> frontend/UI -> tests).
- [ ] Zero silent assumptions were made; any drift or ambiguity was surfaced to the user (or deferred to `groom-task`).
- [ ] Every acceptance criterion in `What` is verified and checked off.
- [ ] All `Impacted Docs/Contracts` are in sync with the implemented code.
- [ ] Lint, typecheck, and tests (all passing) succeeded for the affected workspace(s) (and `build` only if explicitly requested).
- [ ] Task is marked `Done` in both the task file and `tasks/README.md`.
- [ ] A concise Conventional Commit message including the task ID was suggested without running `git commit` automatically.
