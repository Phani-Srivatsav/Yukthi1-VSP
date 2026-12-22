# YuktiOne --- Product Vision, Requirements & UX Blueprint

**Prepared for:** Vaspire Solutions Private Limited\
**Product category:** India-focused HRMS, payroll automation and
employee experience platform\
**Document type:** Product overview, functional blueprint and UX
handoff\
**Version:** 1.0\
**Date:** 14 December 2026\
**Status:** Working product blueprint --- decisions marked "to be
confirmed" require validation.

------------------------------------------------------------------------

## 1. Executive summary

Vaspire Solutions Private Limited is developing a software platform for
businesses in India, beginning with automated payroll and expanding into
a broader Human Resource Management System (HRMS).

The product is intended to serve four connected user groups:

1.  **Employees** who need clear, trustworthy access to their salary,
    payslips, attendance, leave, documents and HR support.
2.  **Managers** who need a simple way to review team information and
    approve requests.
3.  **HR and payroll administrators** who need reliable tools to manage
    employee records, attendance, payroll and statutory workflows.
4.  **Business owners and leaders** who need visibility into workforce
    costs, headcount and operational trends.

The product should not feel like an accounting system that happens to
contain employee records. It should be an employee-centred,
business-ready HR platform in which payroll accuracy, transparency,
privacy, usability and clear communication are foundational.

### Working product name

**YuktiOne** is the leading working-name recommendation discussed so
far. It is not yet confirmed as the final legal or commercial product
name. Before adoption, Vaspire should complete trademark, domain,
app-store, company-name and brand-conflict checks.

**Proposed positioning:**\
*YuktiOne --- Intelligent Workforce Management.*

**Proposed tagline:**\
*One Platform. Every People Solution.*

**Suggested attribution:**\
*Powered by Vaspire Solutions Private Limited.*

------------------------------------------------------------------------

## 2. Company and product context

### Company

-   **Legal company name:** Vaspire Solutions Private Limited
-   **Country focus:** India
-   **Initial product capability:** Automated payroll software
-   **Long-term direction:** HRMS and broader workforce management

### Product vision

Build one connected platform that helps organisations manage the
employee lifecycle while giving employees a clear, respectful and
dependable digital experience.

### Product mission

Make payroll and HR processes accurate, understandable, accessible and
efficient for employees, HR teams, managers and business leaders.

### Product principles

1.  **Employee-first:** Employees are primary users, not merely records
    managed by HR.
2.  **Accuracy before automation:** Payroll calculations and statutory
    outputs must be traceable and verifiable.
3.  **Transparency:** Explain salary components, deductions, decisions
    and request status.
4.  **Privacy by design:** Collect only necessary data and restrict
    access by role and purpose.
5.  **Simple workflows:** Make common tasks easy to find and complete.
6.  **Mobile-first employee experience:** Assume many employees
    primarily use a smartphone.
7.  **Auditability:** Important changes, approvals and payroll actions
    must leave an audit trail.
8.  **Configurable for India:** Support applicable Indian rules and
    differences by state, establishment, employee category and effective
    date.
9.  **Responsible AI:** AI may explain and assist, but must not invent
    facts or silently make consequential payroll or employment
    decisions.
10. **Scalable architecture:** Start with payroll and employee
    self-service, then add HRMS modules without redesigning the whole
    product.

------------------------------------------------------------------------

## 3. Product goals and non-goals

### Goals

-   Process monthly payroll with validation, approval and
    reconciliation.
-   Provide employees with understandable payslips and salary history.
-   Let employees manage permitted personal information and submit HR
    requests.
-   Support attendance, leave and manager approvals.
-   Give HR teams one place to manage employee and payroll operations.
-   Give authorised leaders useful workforce and payroll-cost reporting.
-   Reduce avoidable HR queries through self-service and explainable
    assistance.
-   Provide a foundation for recruitment, onboarding, performance and
    other HRMS modules.

### Initial non-goals

These are not required for the first release unless the product team
deliberately changes scope:

-   Replacing a full accounting or ERP platform.
-   Building a full recruitment marketplace.
-   Providing legal or tax advice through AI.
-   Making AI the final approver of payroll, leave, employee discipline
    or employment decisions.
-   Supporting every possible country's payroll rules in the initial
    India-focused release.
-   Collecting sensitive employee data without a clear business purpose.

------------------------------------------------------------------------

## 4. Users, roles and permissions

### 4.1 Employee

**Needs** - View salary, payslips and payment status. - Understand
earnings, deductions and changes. - View attendance and leave
balances. - Submit leave, attendance correction and reimbursement
requests. - Access employment documents. - Update permitted profile
information. - Ask HR questions and track support requests. - Understand
how personal data is used and who can access it.

**UX expectation:** Simple mobile-first screens, plain language, clear
status, minimal steps and dependable information.

### 4.2 Manager

**Needs** - View permitted team information. - Review leave and
attendance requests. - Approve, reject or request clarification. - See
team availability and relevant exceptions. - Track decisions and
reasons.

**UX expectation:** A focused approval inbox. Managers should not be
overwhelmed with payroll-administration features.

### 4.3 HR administrator

**Needs** - Maintain employee records and organisational structures. -
Manage onboarding, transfers and exits. - Configure leave, attendance
and HR policies. - Manage documents and employee requests. - View HR
reports and operational exceptions.

**UX expectation:** Searchable lists, bulk actions, clear workflows,
permission-aware access and audit history.

### 4.4 Payroll administrator

**Needs** - Configure salary structures and payroll inputs. - Import or
review attendance and variable-pay inputs. - Run payroll calculations. -
Identify exceptions and variances. - Prepare payroll for approval. -
Generate payslips and statutory reports. - Reconcile payment files and
payment confirmations. - Correct payroll through controlled, traceable
processes.

**UX expectation:** High information density where needed, strong
validation, clear totals, comparison views, exception queues and
maker-checker controls.

### 4.5 Business owner / authorised leadership

**Needs** - View headcount and workforce trends. - Understand payroll
cost and department-level cost. - Monitor payroll completion and major
exceptions. - Review authorised business reports.

**UX expectation:** A concise executive dashboard with drill-down only
where the role permits.

### 4.6 Suggested role model

Roles should be configurable rather than hardcoded. Access should be
separately controllable for viewing, creating, editing, approving,
exporting and deleting.

Suggested starting roles: - Organisation Owner / Super Admin - HR
Admin - Payroll Admin - HR Executive - Manager - Employee - Auditor /
Read-only reviewer (optional)

A person may hold more than one role, but sensitive permissions should
remain explicit and auditable.

------------------------------------------------------------------------

## 5. Product architecture and modules

The platform is organised into five experiences.

### A. Employee experience

-   Employee mobile app
-   Employee web portal
-   Home dashboard
-   Profile and personal details
-   Attendance
-   Leave
-   Salary and payslips
-   Documents
-   Reimbursements
-   Notifications
-   Helpdesk / HR support
-   AI HR and payroll assistant
-   Privacy and security centre

### B. Manager experience

-   Manager dashboard
-   Team directory
-   Team attendance and availability
-   Leave approvals
-   Attendance correction approvals
-   Reimbursement approvals, if assigned
-   Team requests and notifications
-   Relevant team reports

### C. HR and payroll administration

-   HR dashboard
-   Organisation setup
-   Employee master
-   Onboarding and exit
-   Department, location, designation and reporting structure
-   Attendance and shifts
-   Leave policies and balances
-   Payroll configuration and processing
-   Compensation and benefits
-   Reimbursements
-   Documents
-   Tax and statutory workflows
-   Reports and audit logs

### D. Business management

-   Executive dashboard
-   Headcount and workforce trends
-   Payroll cost summaries
-   Department and location summaries
-   Payroll status and exceptions
-   Authorised business reports

### E. Platform intelligence

-   AI payroll assistant
-   AI payslip explainer
-   AI HR policy assistant
-   Payroll anomaly detection
-   Document search assistant
-   Workforce analytics assistance

------------------------------------------------------------------------

## 6. Employee mobile app --- screen-by-screen UX blueprint

The employee app is a core product experience. It should be designed
mobile-first, with responsive web access where appropriate.

### 6.1 Login and account access

**Purpose:** Provide secure, low-friction access.

**Elements** - Organisation branding - Employee ID, registered mobile or
email, as configured - Password and/or OTP sign-in - Forgot password /
account recovery - Optional biometric unlock on supported devices - Help
and privacy links - Multi-factor authentication where required by policy

**UX requirements** - Explain login errors in plain language. - Avoid
revealing whether an unknown email or employee ID exists. - Provide
accessible recovery steps. - Show clear session and sign-out
behaviour. - Do not rely on biometrics as the only recovery route.

### 6.2 Home dashboard

**Purpose:** Give employees a useful summary and quick access to common
tasks.

**Recommended content** - Greeting and employee name - Today's
attendance status, where applicable - Current leave balance summary -
Latest salary / latest payslip shortcut - Pending employee actions -
Recent requests and their statuses - Important announcements - Quick
actions: View payslip, Apply leave, Attendance correction, Documents,
Reimbursement, Help - AI assistant entry point

**UX requirements** - Prioritise the employee's most relevant next
action. - Do not overload the home screen with charts. - Make salary
figures easy to find but protect them from casual exposure where
appropriate. - Use clear empty, loading and error states. - Support
configurable widgets by organisation and employee eligibility.

### 6.3 My profile

**Sections** - Personal details - Contact details and address -
Employment details - Bank details - Applicable statutory identifiers -
Family / nominee details, where required - Emergency contact - Documents

**UX requirements** - Clearly distinguish editable information from
HR-controlled information. - Explain when a change requires approval or
verification. - Mask sensitive fields by default. - Show when
information was last updated. - Keep a record of important changes. - Do
not expose one employee's information to another employee.

### 6.4 Attendance

**Features** - Daily attendance status - Check-in / check-out where
enabled - Monthly calendar - Shift and roster information - Late arrival
/ early departure indicators - Missing punch or incomplete attendance
alerts - Overtime information where applicable - Work-from-home or
field-work status where configured - Attendance correction /
regularisation request - Request history and decision status

**UX requirements** - Explain attendance rules that affect the
employee. - Show the date and source of attendance records where
useful. - Let employees challenge inaccurate records. - Show who is
reviewing a correction and its status. - Location tracking, if used,
must be disclosed, purpose-limited and governed by organisation policy
and applicable law.

### 6.5 Leave

**Features** - Leave balances by leave type - Applicable leave policy -
Holiday calendar - Apply for leave - Select dates and partial days where
supported - Add a note or attachment where required - Cancel or withdraw
a request where policy permits - Approval timeline - Leave history

**UX requirements** - Show the balance before submission. - Explain how
the requested dates affect the balance. - Clearly state whether a
request is submitted, pending, approved, rejected or cancelled. - Give a
reason when a request is rejected, subject to policy. - Avoid implying
approval before the authorised decision is recorded.

### 6.6 Salary and payslips

This is one of the most important trust-building areas.

**Salary overview** - Current / latest payroll period - Net pay -
Payment status - Gross earnings - Total deductions - Payslip download -
Previous payslips - Annual salary summary, if enabled

**Payslip structure** 1. Employer and employee details 2. Payroll period
and payment date 3. Earnings 4. Employee deductions 5. Employer
contributions, clearly separated from employee deductions 6. Gross
earnings 7. Total deductions 8. Net pay 9. Year-to-date values, where
applicable 10. Relevant notes and explanatory links

**UX requirements** - Prominently display net pay. - Use consistent
labels and number formatting. - Explain each deduction in plain
language. - Distinguish CTC, gross salary and take-home pay. - Explain
month-to-month differences using verified payroll inputs. - Provide
secure PDF download. - Indicate when a payslip is revised and what
changed. - Never present an estimated amount as a confirmed salary
payment.

**High-value feature: "Why is my salary different?"** - Compare current
and previous payroll periods. - Identify verified differences in
earnings, attendance, deductions or salary structure. - Show the source
and amount for each difference. - Provide a route to raise a query if
the employee disagrees.

### 6.7 Documents

**Document categories** - Offer and appointment letters - Employment
agreements - Payslips - Tax documents and Form 16, where available -
Increment and revision letters - Experience and exit documents - Company
policies - Other employee-specific documents

**UX requirements** - Show document title, date, type and version. -
Clearly indicate whether a document is new or superseded. - Restrict
access to authorised users. - Use secure downloads and appropriate
retention rules.

### 6.8 Reimbursements

**Features** - Submit a claim - Select expense category - Enter amount,
date and description - Upload receipt - View policy limits and required
evidence - Track approval - Track payment status - View claim history

**Possible categories** - Travel - Accommodation - Meals - Internet /
mobile - Business purchases - Other configured categories

**UX requirements** - Explain missing information before submission. -
Show each approval stage. - Give clear rejection or
return-for-correction reasons. - Distinguish approved from paid.

### 6.9 Notifications and announcements

**Categories** - Payroll and payslips - Attendance - Leave -
Reimbursements - Documents - Tax reminders - HR announcements - Policy
changes - Support-ticket updates

**UX requirements** - Every important message should answer: What
happened? Why does it matter? What should I do next? - Maintain an
in-app notification history. - Link notifications to the relevant
screen. - Let organisations configure channels and notification
preferences. - Avoid exposing salary or sensitive personal details in
lock-screen notifications.

### 6.10 Help and support

**Features** - Search FAQs - Create HR / payroll query - Select
category - Attach supporting evidence - View ticket status - Read HR
response - Reopen or add information where permitted - Escalation route

**UX requirements** - Provide a ticket/reference number. - Show expected
response guidance if the organisation configures it. - Keep the
conversation history. - Make clear whether the response is from AI or a
human. - Do not promise a resolution time unless the organisation has
committed to it.

------------------------------------------------------------------------

## 7. HR administration portal --- UX blueprint

The HR portal should be a responsive web application optimised for
operational work.

### 7.1 HR dashboard

**Possible widgets** - Active employees - New joiners - Exits -
Employees present / absent - Employees on leave - Pending approvals -
Open HR requests - Upcoming birthdays or work anniversaries, if
enabled - Payroll status - Critical exceptions

**Filters** - Organisation - Legal entity - Location / branch -
Department - Employment type - Date range

Do not expose sensitive employee details in aggregate dashboards unless
the viewer has permission.

### 7.2 Organisation setup

**Capabilities** - Legal entity and establishment details - Locations
and branches - Departments - Designations and job levels - Reporting
hierarchy - Employment types - Work calendars - Holiday calendars -
Shifts - Policy configuration - User roles and permissions

### 7.3 Employee master

**Capabilities** - Create employee - Bulk import - Validate imported
data - Assign employee ID - Assign department, location, designation and
manager - Add employment details - Attach documents - Update records -
Transfer / promote - Record exit - Search and filter employee directory

**UX requirements** - Provide import templates and row-level
validation. - Show errors before committing a bulk import. - Maintain
change history. - Use effective dates for changes that affect payroll. -
Prevent duplicate or inconsistent records through validation.

### 7.4 Onboarding and offboarding

**Onboarding workflow** 1. Create employee / send invitation. 2. Collect
required information. 3. Verify required details and documents. 4.
Configure employment and compensation. 5. Assign access and reporting
manager. 6. Complete onboarding checklist. 7. Activate employee account.

**Offboarding workflow** 1. Record resignation or exit event. 2. Confirm
notice and last working date. 3. Track handover and clearance. 4. Review
outstanding payments and recoveries. 5. Calculate full and final
settlement. 6. Approve and process settlement. 7. Issue permitted exit
documents. 8. Revoke access according to policy and timing.

### 7.5 Attendance administration

**Capabilities** - Daily and monthly attendance - Shift and roster
setup - Attendance imports / device integration - Exceptions and missing
punches - Correction requests - Overtime review - Attendance policy
configuration - Reports

### 7.6 Leave administration

**Capabilities** - Leave types and policies - Eligibility rules -
Accrual and carry-forward rules - Opening balances - Holiday calendars -
Approval hierarchy - Leave encashment, where applicable -
Compensatory-off rules - Reports and audit history

### 7.7 HR requests and helpdesk

**Capabilities** - Query queue - Category and priority - Assignment to
HR owner - Internal notes - Employee-visible replies - Attachments -
Status and escalation - Resolution reason - Service-level reporting, if
configured

------------------------------------------------------------------------

## 8. Payroll management --- detailed functional and UX blueprint

Payroll is the initial product foundation and must be treated as a
controlled financial workflow.

### 8.1 Payroll setup

-   Payroll frequency and calendar
-   Pay groups
-   Salary components
-   Earnings and deduction definitions
-   Salary structures
-   Employee salary assignments
-   Effective dates
-   Attendance / unpaid leave inputs
-   Variable pay and incentives
-   Reimbursements and recoveries
-   Applicable statutory configuration
-   Approval hierarchy
-   Bank payment configuration

### 8.2 Payroll run workflow

1.  Select legal entity, pay group and payroll period.
2.  Confirm employee population.
3.  Import or synchronise approved attendance.
4.  Load variable pay, reimbursements and other inputs.
5.  Validate employee salary structures and effective dates.
6.  Calculate payroll.
7.  Run validation and anomaly checks.
8.  Review employee-level and aggregate results.
9.  Resolve exceptions.
10. Submit payroll for approval.
11. Complete maker-checker approval.
12. Lock the approved payroll run.
13. Generate payslips and reports.
14. Generate bank payment file or payment instruction.
15. Record payment confirmation / reconciliation.
16. Publish payslips and notify employees.
17. Preserve the payroll run, approvals and audit history.

### 8.3 Payroll dashboard

**Summary** - Total gross pay - Total employee deductions - Total
employer contributions - Total net pay - Employee count - Payroll run
status - Payment status

**Operational panels** - Unresolved exceptions - Employees with missing
inputs - Salary changes - Large month-to-month variances - Failed
calculations - Pending approvals - Payment reconciliation differences

### 8.4 Payroll controls

-   Draft, calculated, under-review, approved, locked and paid statuses
-   Maker-checker approval
-   Payroll locking
-   Controlled reopening / correction
-   Versioned calculation results
-   Employee-level calculation detail
-   Salary-change audit trail
-   Input source and timestamp
-   Reconciliation reports
-   Role-restricted exports
-   Duplicate-payment prevention controls where feasible

A payroll correction must never silently overwrite an approved result.
The system should preserve the original result, correction reason,
author, approver and resulting version.

### 8.5 Payroll exception UX

Each exception should show: - Employee and payroll period - Exception
type - Severity - Affected component or value - Reason or validation
rule - Source data - Recommended next step - Assigned owner - Resolution
status

AI may help prioritise or explain exceptions, but authorised payroll
users must verify and approve consequential changes.

------------------------------------------------------------------------

## 9. Manager portal --- UX blueprint

### Manager dashboard

-   Team headcount
-   Team attendance summary
-   Team members on leave
-   Pending approvals
-   Attendance exceptions
-   Upcoming team absences

### Approval inbox

Each request should show: - Employee - Request type - Relevant dates and
amount, where appropriate - Policy context - Supporting information -
Approve / reject / request clarification - Reason field when rejecting -
Decision history

Managers should see only the information needed for their
responsibilities. They should not automatically receive access to
employees' full payslips, bank details or statutory identifiers.

------------------------------------------------------------------------

## 10. Business and leadership dashboard

**Suggested indicators** - Active headcount - New joiners and exits -
Headcount by department / location - Monthly payroll cost - Cost by
department - Payroll processing status - Payroll exceptions - Overtime
summary - Leave and absence trends - Attrition trends, where data
quality supports it

**UX requirements** - Show reporting period and data freshness. -
Distinguish actuals from estimates. - Explain metric definitions. -
Support role-based drill-down. - Avoid presenting small groups in ways
that reveal individual sensitive information.

------------------------------------------------------------------------

## 11. Privacy, security and trust design

Employee information may include identity, contact, financial,
employment and other personal data. Privacy and security should be built
into system design, workflows and interface language.

### 11.1 Employee privacy centre

Suggested screens: - What information is held - Why information is
collected and used - Who can access categories of information - How to
request correction - Privacy notices - Consent controls where
applicable - Account security - Login / access history where supported -
Contact / grievance route

Do not promise that no one can see employee information. Explain which
authorised roles can access specific categories, for what purpose and
under what controls.

### 11.2 Security controls

-   Role-based and, where needed, attribute-based access control
-   Least-privilege access
-   Multi-factor authentication options
-   Secure password and account recovery
-   Encryption in transit and at rest
-   Masking of sensitive fields
-   Session management and timeout
-   Audit logging
-   Secure file storage
-   Backup and recovery
-   Vulnerability management
-   Incident response
-   Restricted exports and download logging
-   Data retention and deletion workflows

### 11.3 India privacy and compliance considerations

Design with applicable Indian data-protection and employment
requirements in mind, including the Digital Personal Data Protection
Act, 2023 and the Digital Personal Data Protection Rules, 2025, while
checking their commencement dates, transitional provisions and
applicability at implementation time.

The product should support: - Clear notices and purpose explanations -
Data minimisation - Appropriate consent or other lawful processing
basis, as applicable - Data principal request workflows where
applicable - Reasonable security safeguards - Personal data breach
response processes - Retention and deletion rules - Processor / vendor
governance - Records of relevant notices, requests and actions

This blueprint is not a legal opinion. Obtain current Indian legal and
payroll-compliance review before launch and whenever rules change.

------------------------------------------------------------------------

## 12. AI assistant and responsible AI blueprint

AI should solve specific employee and HR problems, not act as an
unrestricted chatbot.

### 12.1 Employee AI assistant use cases

-   Explain a payslip using the employee's authorised payroll record.
-   Explain a deduction and link to its source.
-   Summarise leave balance and applicable policy.
-   Explain attendance status.
-   Help find a document.
-   Explain a reimbursement status.
-   Create a draft HR support query.
-   Route questions to the correct HR team.

### 12.2 HR / payroll AI use cases

-   Summarise payroll exceptions.
-   Flag unusual salary variations.
-   Identify missing or inconsistent payroll inputs.
-   Search approved HR policies.
-   Summarise support-ticket themes.
-   Draft employee communications for human review.
-   Assist with report interpretation.

### 12.3 AI safeguards

-   Retrieve information only within the user's permissions.
-   Ground answers in authoritative system records and approved policy
    documents.
-   Show the period and source context for payroll explanations.
-   State when information is unavailable or uncertain.
-   Never fabricate salary, tax, leave or attendance values.
-   Never silently change payroll records.
-   Never independently approve payroll or employment decisions.
-   Provide a human escalation route.
-   Log relevant AI actions and data access.
-   Apply retention and privacy controls to prompts and outputs.
-   Evaluate accuracy, bias, security and failure modes before release.

### 12.4 Example conversation

**Employee:** Why is my salary lower this month?

**Assistant:** Your net pay is lower than the previous payroll period.
The approved payroll record shows a change in the unpaid-leave
deduction. Here is the comparison, including the relevant dates and
amounts. Would you like to view the calculation or raise a query?

The assistant should only provide the explanation if the underlying
payroll record supports it.

------------------------------------------------------------------------

## 13. UX strategy and design system

### 13.1 Visual direction

Recommended style: - Modern enterprise SaaS - Clean and calm -
Professional rather than decorative - Clear typography and hierarchy -
Consistent spacing - Restrained use of colour - Responsive layouts -
Accessible contrast and touch targets

### 13.2 Initial brand direction

For the working name **YuktiOne**: - Primary: deep navy - Secondary:
professional blue - Accent: purple or cyan, used sparingly - Success:
green - Warning: amber - Error: red - Background: white and light
neutral grey

The final palette should be tested for contrast and accessibility.
Colours must not be the only way to communicate status.

### 13.3 Typography and components

Consider a legible sans-serif typeface such as Inter or a comparable
font with appropriate Indian-language support.

Create reusable components: - Buttons and form controls - Input
validation - Navigation and breadcrumbs - Cards and summary tiles - Data
tables - Status badges - Dialogs and confirmation screens - Date
pickers - File upload controls - Empty states - Error and success
messages - Notification centre - Audit timeline - Salary breakdown rows

### 13.4 Responsive and inclusive design

-   Employee experience should be mobile-first.
-   Admin experience should be desktop-optimised but responsive.
-   Support common Android screen sizes and iOS.
-   Optimise for slower networks and low-data usage.
-   Use readable text and accessible contrast.
-   Support keyboard navigation on web.
-   Use clear labels and accessible form errors.
-   Plan for relevant Indian languages and localised formats.
-   Do not assume all employees are highly digitally literate.

### 13.5 UX writing principles

Use plain, respectful and action-oriented language.

  -----------------------------------------------------------------------
  Avoid                               Prefer
  ----------------------------------- -----------------------------------
  Payroll processed                   Your salary has been processed

  Attendance exception                Your attendance for this date needs
                                      review

  LOP applied                         This payroll includes an
                                      unpaid-leave deduction

  Request rejected                    Your request was not approved. See
                                      the reason

  Error occurred                      We could not load this information.
                                      Please try again
  -----------------------------------------------------------------------

Only state facts the system has verified. For example, do not say salary
was credited unless payment confirmation is available.

------------------------------------------------------------------------

## 14. End-to-end user journeys

### Journey A: New employee onboarding

Invitation → Account setup → Personal details → Required documents →
Employment details → HR verification → Access activation → Welcome
notification.

### Journey B: Monthly payroll

Payroll period opened → Employee population checked → Attendance and
inputs collected → Calculation → Validation → Exception resolution →
Approval → Lock → Payment instruction → Payment confirmation → Payslip
publication → Employee notification.

### Journey C: Leave request

Employee views balance → Selects leave dates → Reviews policy impact →
Submits → Manager reviews → Decision recorded → Employee notified →
Leave calendar and balance updated.

### Journey D: Attendance correction

Employee identifies missing or incorrect record → Submits correction
with reason → Manager / authorised reviewer checks → Decision recorded →
Attendance updated if approved → Payroll impact recalculated through
controlled workflow if relevant.

### Journey E: Salary query

Employee opens payslip → Selects unclear component → AI provides
grounded explanation or creates support request → HR reviews if needed →
Employee receives response → Ticket is closed with history retained.

### Journey F: Reimbursement

Employee enters claim → Uploads receipt → Policy validation → Manager
approval → Finance review → Payment → Employee sees paid status.

### Journey G: Employee exit

Exit event recorded → Notice and last working date confirmed → Clearance
and handover → Dues and recoveries reviewed → Full and final calculation
→ Approval → Payment → Exit documents → Access removal according to
policy.

------------------------------------------------------------------------

## 15. Reports and analytics

### Employee reports

-   Payslip history
-   Annual earnings summary
-   Attendance history
-   Leave history
-   Reimbursement history
-   Personal document list

### HR reports

-   Employee master
-   Headcount
-   Joiners and exits
-   Attendance
-   Leave
-   Reimbursements
-   Employee requests
-   Onboarding / offboarding status

### Payroll reports

-   Payroll register
-   Employee-wise salary statement
-   Earnings and deductions
-   Salary variance
-   Payroll summary
-   Payment instruction and reconciliation
-   Applicable statutory reports

### Leadership reports

-   Workforce distribution
-   Payroll cost
-   Department cost
-   Headcount trend
-   Attrition trend
-   Payroll completion and exception summary

Reports must respect permissions, show the reporting period and explain
metric definitions.

------------------------------------------------------------------------

## 16. India-focused payroll and HR configuration

The platform should be configurable for applicable Indian requirements
rather than hardcoding assumptions.

Potential areas include: - Employees' Provident Fund (EPF) - Employees'
State Insurance (ESI) - Professional Tax (state-specific where
applicable) - Tax deduction at source (TDS) and income-tax payroll
processes - Gratuity - Labour Welfare Fund where applicable - Statutory
registers and returns - Full and final settlement - State-specific
holidays and employment rules

Implementation requirements: - Effective-dated rules and rates -
Employee eligibility and establishment applicability - State / location
configuration - Versioned calculation rules - Test cases for rule
changes - Calculation traceability - Compliance review before production
release

Do not assume every statutory component applies to every employee or
establishment. The product must use validated eligibility and
configuration rules.

------------------------------------------------------------------------

## 17. MVP scope and phased roadmap

The platform should be delivered in phases. Payroll accuracy and core
employee self-service should take priority over a broad but shallow
feature list.

### Phase 0 --- Discovery and foundation

-   Confirm target customer segments and company sizes.
-   Confirm payroll calculation scope and statutory coverage.
-   Map existing payroll engine and integrations.
-   Define tenant / organisation model.
-   Define data model, roles and permissions.
-   Create design system and clickable prototypes.
-   Complete legal, privacy and security review.
-   Validate workflows with employees, HR users and payroll
    administrators.

### Phase 1 --- Payroll and employee foundation

-   Organisation setup
-   Employee master
-   Salary structures
-   Payroll input and calculation
-   Payroll validation and approval
-   Payslip generation
-   Payroll reports
-   Employee login and profile
-   Employee payslip access
-   Audit trail and permissions

### Phase 2 --- Employee self-service

-   Attendance
-   Leave
-   Employee mobile dashboard
-   Documents
-   Notifications
-   HR helpdesk
-   Attendance correction
-   Manager approvals

### Phase 3 --- Extended HR operations

-   Onboarding and offboarding
-   Reimbursements
-   Compensation revisions
-   Tax declarations and documents
-   Advanced HR reports
-   Configurable workflows

### Phase 4 --- Intelligence and expansion

-   AI payslip explainer
-   AI HR assistant
-   Payroll anomaly detection
-   AI policy search
-   Workforce analytics
-   Recruitment and performance modules, based on customer demand

Roadmap sequencing should be validated against customer interviews,
technical dependencies and commercial priorities.

------------------------------------------------------------------------

## 18. Quality attributes and non-functional requirements

### Reliability

-   Payroll calculations must be reproducible.
-   Failed jobs must be visible and recoverable.
-   Payroll data must not be silently lost or duplicated.

### Performance

-   Common employee actions should feel responsive on typical mobile
    networks.
-   Large payroll runs and imports should provide progress and
    completion status.
-   Long-running jobs should not block unrelated user actions.

### Scalability

-   Support multiple organisations and legal entities.
-   Isolate tenant data.
-   Support configurable workflows and pay groups.
-   Design for increasing employee and payroll volumes.

### Security

-   Apply least privilege.
-   Encrypt sensitive information.
-   Audit privileged actions.
-   Protect file uploads and exports.
-   Test access boundaries between organisations.

### Maintainability

-   Version payroll rules.
-   Separate business rules from presentation.
-   Maintain automated tests for calculations.
-   Document APIs and integrations.
-   Provide operational monitoring.

### Accessibility

-   Keyboard-accessible web interfaces.
-   Readable typography.
-   Sufficient contrast.
-   Clear form labels and errors.
-   Screen-reader-friendly structure where supported.

------------------------------------------------------------------------

## 19. Integrations to evaluate

The following are possible integration categories, not confirmed
commitments:

-   Bank payment file formats and payment providers
-   Attendance / biometric devices
-   Accounting and ERP systems
-   Identity and single sign-on providers
-   Email and SMS gateways
-   Push notifications
-   Document storage
-   Tax and statutory filing workflows or authorised service providers
-   Recruitment platforms
-   Business intelligence tools

Each integration should have defined ownership, data mapping, error
handling, security review and reconciliation.

------------------------------------------------------------------------

## 20. Product success metrics

### Payroll quality

-   Payroll calculation accuracy
-   Number and severity of payroll exceptions
-   Payroll completion time
-   Number of post-approval corrections
-   Payment reconciliation success

### Employee experience

-   Monthly active employee users
-   Payslip access rate
-   Employee self-service completion rate
-   Time to find a payslip
-   Employee understanding of salary components
-   Employee satisfaction / confidence score
-   Accessibility and app performance

### HR operations

-   Time to resolve employee queries
-   Leave approval time
-   Attendance correction resolution time
-   Onboarding completion time
-   HR workload per employee

### AI quality

-   Correct answer rate on tested questions
-   Grounding / source coverage
-   Human escalation rate
-   Incorrect or unsupported answer rate
-   User-rated helpfulness
-   Privacy and permission violations (target: zero)

Do not treat a low HR-query count as automatically positive. Employees
may be unable to find help. Pair efficiency metrics with employee
satisfaction and resolution quality.

------------------------------------------------------------------------

## 21. Key UX acceptance criteria

A release should not be considered complete merely because screens have
been implemented.

### Employee payslip

-   Employee can locate the latest available payslip.
-   Net pay, earnings and deductions are clearly separated.
-   Deduction labels are understandable.
-   PDF access is permission-protected.
-   Revised payslips are clearly identified.
-   Salary explanations match verified payroll records.

### Leave request

-   Employee can view applicable balance and policy.
-   Employee can submit a request.
-   Employee can see the approval status.
-   Decision and reason are recorded.
-   Notifications link to the request.

### Payroll run

-   Payroll period and employee population are visible.
-   Inputs and calculation results can be reviewed.
-   Exceptions are listed with actionable details.
-   Approval is restricted to authorised roles.
-   Approved payroll is locked.
-   Corrections preserve history.

### Privacy

-   Users see only permitted records.
-   Sensitive values are masked where appropriate.
-   Access and changes are logged.
-   Privacy notices are accessible.
-   Data requests have a trackable workflow where applicable.

### AI assistant

-   Answers are based on authorised data.
-   The assistant identifies the payroll period.
-   Unsupported answers are not fabricated.
-   Uncertain cases can be escalated.
-   AI cannot silently modify payroll records.

------------------------------------------------------------------------

## 22. Product decisions and open questions

The school-hosted deployment is the first-release choice. Other items
below remain open unless the text records a decision.

1.  **Final product name:** YuktiOne is a recommendation, not a
    confirmed trademark-cleared name.
2.  **Target customer segment:** Micro, small, medium or large
    businesses; or a staged combination.
3.  **Initial industry focus:** General-purpose Indian businesses or
    selected sectors.
4.  **Payroll engine status:** Existing capabilities, calculation
    coverage and known gaps.
5.  **Platforms:** Android, iOS, responsive web, or a staged
    combination.
6.  **Languages:** English first or multilingual launch.
7.  **Attendance integrations:** Manual, mobile, biometric devices, GPS
    or other methods.
8.  **Payroll payment integration:** Bank file generation, payment API
    or both.
9.  **Statutory scope:** States, employee categories and establishment
    types supported at launch.
10. **Deployment model**. The first release uses a school-owned
    installation with a shared responsive web app and PostgreSQL.
    Staff connect over campus HTTPS. Off-campus access remains a
    separate decision. See the [school-hosted installation guide](deploy/customer/README.md).
11. **Commercial model:** Per employee per month, organisation
    subscription or tiered plans.
12. **AI scope:** Which assistant capabilities are safe and valuable for
    the first release.
13. **Customer support model:** In-app support, email, phone or assigned
    account support.
14. **Data hosting and retention**. The school controls its
    application data, credentials, and backups. Retention periods,
    backup targets and restore responsibilities need school sign-off
    before live use.

------------------------------------------------------------------------

## 23. Recommended next actions

1.  Confirm the product name and brand direction.
2.  Interview employees, HR administrators, payroll teams and business
    owners from target customer organisations.
3.  Document the current payroll engine and map its calculations to test
    cases.
4.  Agree the MVP scope and statutory coverage.
5.  Create user flows and low-fidelity wireframes.
6.  Validate the payslip, employee home, leave and payroll-run
    prototypes with real users.
7.  Create a high-fidelity design system.
8.  Prepare a prioritised product backlog with user stories and
    acceptance criteria.
9.  Complete architecture, privacy, security and compliance reviews.
10. Pilot with a small group of organisations before wider launch.

### Suggested first design sprint

Start with these six journeys: 1. Employee login and home dashboard. 2.
Employee views and understands a payslip. 3. Employee applies for leave
and tracks approval. 4. Employee raises a salary query. 5. Payroll
administrator runs and validates payroll. 6. Manager reviews and decides
a leave request.

These journeys test the product's most important promises: clarity,
accuracy, control and trust.

------------------------------------------------------------------------

## 24. Final product statement

**YuktiOne, powered by Vaspire Solutions Private Limited, is envisioned
as an India-focused, AI-enabled HRMS and payroll platform that connects
employees, managers, HR teams, payroll administrators and business
leaders.**

It begins with automated payroll and expands into employee self-service,
attendance, leave, documents, reimbursements, HR operations, workforce
analytics and responsible AI assistance.

Its defining experience should be simple:

-   Employees understand their salary and employment information.
-   Employees know how their requests are progressing.
-   Employees feel their personal information is handled responsibly.
-   Managers can make timely, traceable decisions.
-   HR and payroll teams can operate accurately and efficiently.
-   Business leaders can access reliable workforce insights.

**The central product principle is: Trust is a product feature.**

------------------------------------------------------------------------

## Appendix A --- Glossary

  -----------------------------------------------------------------------
  Term                                Meaning
  ----------------------------------- -----------------------------------
  HRMS                                Human Resource Management System

  HR                                  Human Resources

  Payroll                             Process of calculating and
                                      administering employee pay

  CTC                                 Cost to Company; total employer
                                      cost as defined by the compensation
                                      structure

  Gross pay                           Earnings before employee deductions

  Net pay                             Amount payable to the employee
                                      after applicable deductions

  Payslip                             Statement showing salary earnings
                                      and deductions for a pay period

  EPF                                 Employees' Provident Fund

  ESI                                 Employees' State Insurance

  TDS                                 Tax Deducted at Source

  LOP                                 Loss of Pay / unpaid leave
                                      deduction terminology, subject to
                                      company policy

  Maker-checker                       Control in which one authorised
                                      user prepares an action and another
                                      reviews / approves it

  RBAC                                Role-Based Access Control

  MVP                                 Minimum Viable Product

  HCM                                 Human Capital Management
  -----------------------------------------------------------------------

## Appendix B --- Important implementation note

This document is a product and UX blueprint, not a final technical
specification, legal opinion, payroll compliance certification or
confirmation of product-name availability. Product managers, designers,
engineers, payroll specialists, security specialists and Indian legal /
compliance advisers should convert it into validated requirements before
production implementation.
