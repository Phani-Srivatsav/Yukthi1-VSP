# YuktiOne Implementation Plan

Version 2.0 · 22 December 2026

The requirements source is [YukthiOne - One Platform. Every People Solution..pdf](<YukthiOne - One Platform. Every People Solution..pdf>). This file translates that blueprint into build order, dependencies, and acceptance checks. The earlier UX blueprint remains a reference for existing screens. Where the two differ on scope, follow the PDF and record any intentional deviation here.

**Current status:** Steps 01 and 02 are verified. The customer-hosted package has been added as Step 02A before Step 03, Salary structures. An on-campus host acceptance check is tracked separately from the local demo.

## 1. Starting point

| Area | Available in the current app | Boundary to preserve |
|---|---|---|
| People and access | School-scoped sign-in, role-specific views, existing employee profiles, and manager assignments | Preserve demo accounts, employee details, masked bank views, and employee, team, and school permissions. |
| Attendance and leave | Biometric CSV preview/import, attendance calendars and correction review, campus check-in, leave balances and withdrawal, team leave calendar, HR overview, holidays and schedules | Preserve biometric source rows and correction history. Campus check-in and leave records currently sit alongside the biometric view. Any future effect on pay requires an explicit policy and tests. |
| Pre-payroll | Payable-day exceptions, separate preparer and approver, immutable approved versions, and CSV export | Keep the existing payable-days export and approved snapshots reproducible. An approved payable-days summary is separate from a salary calculation or bank confirmation. |
| Payslips and queries | Labelled sample payslips, employee questions, and payroll replies | Preserve the sample payslips and query history when adding generated payslips. |
| Role workspaces | Responsive web app, inbox, HR attendance overview, and aggregate-only leadership view | Keep the approved off-white and dark-green design. The PDF's navy palette is a recommendation. Revisit the colour choice only if the project owner asks. |

See [the demo fixture](fixtures/school-demo/README.md) and [local setup](README.md) for the existing walkthrough. Prior checks covered first-run and repeat imports, correction approval, role boundaries, payroll locking and export, mobile layouts, and salary query resolution.

## 2. How to work through the plan

1. Start at the first open step. Review the PDF pages, relevant code, and dependencies. Break multi-feature rows into small checks in the progress log before coding.
2. Verify the starting behaviour in a disposable local database. Check migrations on fresh and existing fixtures where applicable. Use fictional test data and keep the presentation database as it is.
3. Build one feature at a time. Check its normal flow, invalid input, denied roles and wrong-school access. Add repeat or concurrent submissions where they could create duplicates or inconsistent approvals. Test each new screen at desktop and phone widths, including keyboard use and empty, loading, and error states.
4. Run `npm.cmd run typecheck` and `npm.cmd run build` after app changes. Exercise the actual user flow in a browser. Record the commands, expected and observed results, data checks, and any blockers.
5. Mark a feature **Verified** after its checks pass. Mark the step **Verified** after all of its required features and relevant regressions pass. Stop if any required check fails and fix it before taking up the next step. A step with an unresolved dependency stays **Blocked** and records the decision needed.

### Preserve existing work and flag conflicts

- Before each step, compare the planned behaviour with the current code and demo. Preserve working flows, role permissions, existing records, and approved outputs. Prefer additive changes and test upgrades with a disposable copy of the existing data.
- If a requirement would replace or change existing behaviour, remove data, or alter a previously agreed design or workflow, flag the conflict to the project owner when that step is reached and before implementing the conflicting part. Explain what works today, what the plan asks for, what would be affected, and the options for resolving it. Record the decision in this plan. Continue independent work where possible while the conflicting part awaits a decision.

### Regression checks

- **Every step that changes existing behaviour:** Run the affected browser workflow using the relevant demo accounts. Where permissions change, verify allowed access and denied direct access to pages, actions, and exports.
- **Any database or payroll change:** Compare existing demo records before and after in an isolated copy. Verify that the legacy locked payroll CSV is byte-for-byte identical. Never reset the presentation database or run a dependency reinstall that could remove its embedded PostgreSQL data.
- **Before a release milestone:** Re-run the complete sample walkthrough. It imports 40 biometric rows, skips duplicates on re-import, goes from 38 to 39 payable days after the approved correction, and produces the approved CSV. Verify that campus check-in, leave, employee profiles, sample payslips, and salary query history still work.
- **Evidence:** Mark a check as passed only when it has been run. A route that loads, a seeded example, or a screen mockup can support a partial milestone but does not verify a full workflow.

## 3. First-release steps

### Step 02A · School-hosted deployment

The first release runs one YuktiOne app and PostgreSQL instance per school on school-controlled infrastructure. Staff use the same responsive app over campus HTTPS, with existing school and role permissions. The school operates its host, network access, certificates, backups, and restores. YuktiOne maintainers provide application releases, migrations, and upgrade instructions. Off-campus access and any optional hosted demonstration are separate decisions.

The [school-hosted installation guide](deploy/customer/README.md) covers the separate Compose project, database volume, first setup operator, and backup drill. Development and fictional demo workflows remain separate. Verify a clean install, sign-in from a second campus device, upgrade and restart persistence, access restrictions, and a restored backup before using school records. Steps 03–16 can be developed using fictional local fixtures, while Step 17 requires actual host acceptance.

Steps 01–09 deliver the basic first release on PDF p. 17. Keep the existing school demo available throughout. Use fictional inputs for payroll development until an authorised reviewer has validated the applicable rules and examples.

| Step | Build in this order | Pass condition | Status |
|---|---|---|---|
| **01 · Organisation setup** | Add a controlled flow to register a school, configure its name and time zone, and create its first authorised administrator. Define who can register a school and who can edit settings. | A test school and its initial admin can be created and used from the UI. Failed or repeated submissions leave no incomplete or duplicate school. Demo users and the new admin cannot access each other's school. | **Verified** |
| **02 · Employee master and invitations** | Add a searchable directory and create-employee form, then manager, department and designation assignment. Add invitation, registration and activation, then CSV import with preview and row-level validation. | HR adds a fictional employee who completes the invitation and appears in the right team. Duplicate or invalid rows and expired or reused invitations are handled. Staff see only authorised work or personal data. | **Verified** |
| **03 · Salary structures** | Add approved sample compensation inputs and effective-dated salary structure templates. Define earnings, allowances, deductions, employer contributions, money rounding and change history. | A permitted user assigns and revises a template. Test dates on both sides of a revision, reject overlaps and invalid values, and prove historical inputs remain reproducible. | **Next** |
| **04 · Payroll periods and salary calculation** | Add period creation and selection. Use reviewed attendance, applicable pay rules and effective-dated structures to generate a salary draft. State the approved policy for holidays, leave, absences, partial months and exceptions before they affect pay. Use synthetic expected results for the first implementation. | An independent expected-results fixture matches each employee's earnings, deductions, employer contributions and take-home pay. Missing pay inputs or unresolved attendance show explainable exceptions. Recalculating the same inputs produces the same draft. | Planned |
| **05 · Payroll approval and adjustments** | Validate payroll inputs and totals, show employee-level differences and exceptions, require a separate approver, lock the approved salary snapshot, and route later changes through a new revision or a recorded adjustment. | Same-user approval and disallowed state transitions fail. Repeated review produces one approval. An adjustment preserves the older approved salary run and the original payable-days CSV. | Planned |
| **06 · Generated payslips and employee pay history** | Publish employee-scoped payslips from locked salary runs. Show earnings, deductions, employer contributions and final summary, then support PDF download, secure access, month comparison, annual earnings and queries. | Published figures match the signed-off fixture and locked run. Drafts are unavailable to employees. Employees cannot view or download another payslip. Existing sample payslips and salary queries remain accessible. | Planned |
| **07 · Employee self-service and privacy** | Add useful home summaries and quick actions, profile approval where required, privacy and login history, account recovery and supported sign-in settings. Extend the inbox into history for attendance, leave, payroll, HR, tax and document events as those sources become available. Add helpdesk escalation. | An employee can finish common tasks on a phone, distinguish editable fields from approval requests, and track a query or notification. History and masked data respect role and school permissions. Verify account recovery and protection against duplicate notices. | Planned |
| **08 · Attendance, leave and manager workflow** | Extend arrival/checkout and missing-attendance requests, shift and roster rules, lateness, early departure, overtime and WFH. Add policy-driven leave types, approved-leave cancellation, compensatory off and encashment. Add team dashboard, HR review and notifications. Validate direct device or geo-attendance only against agreed devices and school policy. | Test each feature separately, including a missed punch, an overnight roster where supported, half-day or unpaid leave where policy permits, declined and cancelled leave, and a manager's direct-report boundary. The biometric CSV workflow and historic approved exports still pass. | Planned |
| **09 · First-release walkthrough** | Connect organisation registration, employee setup, salary structures, payroll processing, generated payslips, employee self-service, attendance/leave, and query tracking. Update demo instructions and show the workflow using test data. | Run all eight p. 17 goals from a fresh test setup, plus an upgrade from the current fixture. Check an independently calculated payroll example and the legacy 39-payable-day regression. Record the results role by role. | Planned |

## 4. Full blueprint and pilot steps

Continue in this order after the first release. Treat work that needs a school, vendor, verified policy, or real payment sample as blocked until those inputs are available. Use simulated cases to build and demonstrate where appropriate.

| Step | Build in this order | Pass condition | Status |
|---|---|---|---|
| **10 · Compensation and payroll operations** | Extend CTC and benefits, increments, allowances, variable pay, bonuses, arrears, employer benefits and full-and-final calculation. Add the validated bank payment file, settlement confirmation, and reconciliation or failed-payment tracking. | A payroll reviewer agrees with test fixtures for revisions and settlement. Test a simulated confirmed, failed and partial payment. Approval never marks a salary as paid. Finance retains authority to release payments through the bank. | Planned |
| **11 · Tax and statutory compliance** | Define jurisdiction, eligibility and effective-date rules. Add EPF, ESI, professional tax, TDS, Form 16, labour welfare fund and gratuity where applicable, plus their statutory registers and outputs. | Verify each supported rule against current authoritative requirements and with a payroll specialist, including threshold and effective-date boundaries. Unsupported cases are visible before approval. | Planned |
| **12 · HR, manager and business reporting** | Add HR widgets for new joiners, leave, attendance, payroll, pending approvals, birthdays and turnover. Add filters by company, branch, department and location where applicable, scoped manager reports, workforce trends, payroll cost and the PDF's report list. | Independently reconcile the employee master, monthly payroll, salary register, attendance, leave, PF, ESI, TDS, department salary, employee cost, attrition and reimbursement outputs against fixture totals as the source data becomes available. Verify viewing and export permissions. | Planned |
| **13 · Employee documents and reimbursements** | Add a versioned document centre for letters, payslips, tax files and policies, with permitted upload and secure download. Add expense categories, receipts, submissions, manager review, finance confirmation and history. | Test upload and superseded document access, a rejected claim, an approved and simulated paid claim, and duplicate payment confirmation. Staff cannot open another employee's files or receipts. | Planned |
| **14 · Recruitment, onboarding, performance and exit** | Add recruitment, extend invitation into document collection and activation, then add role-scoped goals and review cycles. Add resignations, clearance, final-settlement handoff and exit documents. | Verify a fictional candidate's recruitment-to-activation journey, one completed review with restricted visibility, and an exit through clearance, settlement record and document issue. | Planned |
| **15 · Native employee app and design coverage** | After mobile web validation, design and release native employee self-service, including supported sign-in, notifications, accessibility and agreed regional languages. Track the PDF's design deliverables for employee app, HR dashboard, payroll, payslips, privacy and AI as the corresponding modules are built. | Run key employee journeys end-to-end on supported devices. Check accessibility and translations on target screens. Review the design set with the owner against PDF p. 20. | Planned |
| **16 · AI assistance** | Add trusted-record lookups for HR, attendance, leave, documents and payslip explanations. Add payroll anomaly flags and workforce summaries once those data sources are stable. Route unresolved queries to HR and keep payroll decisions human-approved. | Verify answers and anomaly explanations against authorised source records, including unknown and unauthorised questions. AI cannot invent balances, policies or calculations, or modify or approve a payroll run. | Planned |
| **17 · Pilot readiness and measurement** | Agree pilot scope and policies, deploy when authorised, validate backups and restores, secrets, HTTPS, admin access controls, retention, monitoring and support. Run a parallel payroll with a specialist before live use. | Record pilot sign-off for data protection, restore, payroll reconciliation, supported statutory outputs and operating responsibilities. Establish baselines for payroll accuracy and run time, active employee use, payslip views and understanding, self-service, leave turnaround, employee satisfaction, support response and AI resolution when applicable. | Planned |

## 5. PDF traceability

| PDF pages | Where the work is tracked |
|---|---|
| 1–9 · Role experiences, employee screens and AI foundations | 01–02, 06–08, 13, 15–16 |
| 9–12 · HR admin, attendance, leave, payroll, compensation, tax and reports | 02–06, 08, 10–14 |
| 13–15 · Manager experience, privacy and AI | 02, 07–08, 12, 14, 16–17 |
| 15–16 · Visual system and end-to-end journeys | Design and testing standards in every step. Onboarding 02/14, payroll 03–06, leave and correction 08, salary query 06/07/16, reimbursement 13, exit 14. |
| 17–20 · Release roadmap, success measures and high-fidelity design | First release 01–09, full roadmap 10–17, design scope 15, measures 17 |

## 6. Progress log

| Date | Step | Result and evidence | Next action |
|---|---|---|---|
| 22 December 2026 | Planning | Compared the current project against the 20-page PDF. The existing demo provides an attendance-to-payable-days baseline, with sample payslips and tracked salary queries. This entry records the plan, not a new feature test. | Begin Step 01 with a read-only baseline check, then implement and test the organisation setup flow. |
| 22 December 2026 | 01 · Organisation setup | Typecheck and production build passed. In the isolated browser walkthrough at 1280 and 390 pixels, the configured operator registered a school, exactly one of two concurrent submissions succeeded, a duplicate administrator email rolled back school creation, and the new administrator signed in and edited school settings. Guest, employee, existing HR operator and new HR administrator access checks confirmed school and operator boundaries. The original demo matched across 19 tables and the approved 39-payable-day CSV matched byte for byte. | Start Step 02 after reviewing its overlap with the existing staff directory and account setup. |
| 22 December 2026 | 02 · Employee master and invitations | Typecheck and production build passed. Isolated browser checks covered searchable directories, manual records, manager assignment, duplicate IDs and emails, invitation expiry and one-time activation, sign-in, school scope, payroll exclusion, CSV preview and row errors, successful confirmation, and repeat import rejection. The 39-payable-day CSV matched byte for byte in the isolated regression. Local migration 010 preserved both schools, including Greenwood, and all existing rows across 19 tables. | Start Step 03 with an approved synthetic compensation example and the existing pay-data boundary. |
| 22 December 2026 | 02A · School-hosted deployment | Package implemented. Verified the Compose service topology and port bindings, production build, and an isolated application smoke test with fresh PostgreSQL, repeatable migrations, duplicate-operator protection, and operator sign-in. Docker's Linux engine was unavailable here, so the full container launch, campus TLS, restart persistence, and restore drill are pending. | Run the acceptance checks on an authorised school host before loading school records or piloting. |

Step 01 uses a single existing verified account configured through `SCHOOL_SETUP_OPERATOR_EMAIL`. The operator's permission creates a school and its first administrator without granting the operator membership in that school. School settings remain editable by that school's HR administrators. Invitations and administrator-led account activation belong to Step 02.

Step 02 decision: account activation is separate from payroll. Newly onboarded employees can sign in, appear in the staff directory and use attendance after activation. They stay outside the payable-days draft until the payroll step introduces explicit enrolment and effective-date rules. Existing staff eligibility and locked exports are preserved. HR shares generated invitation links privately using the school's established channel.

For each completed feature, append its step and feature name, verification date, test roles and fixture, expected and observed results, and regressions run. Record any failure and its resolution before marking the step verified.
