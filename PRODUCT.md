# YuktiOne

<!-- impeccable:product-schema 1 -->

## Platform

web

## Deployment

The first release runs on a school-controlled host. Staff share one school installation over campus HTTPS in their browsers. The school controls its PostgreSQL data, backups, and access. YuktiOne maintainers provide the application, migrations, and update instructions. Off-campus access will be scoped separately.

## Product Purpose

YuktiOne is an everyday HR and payroll workspace for schools and small organisations in India.

## Users

- **School staff** need to understand their attendance and pay, correct errors, and track the outcome. Their most frequent interactions should work on a phone.
- **Principals and team managers** need to see who reports to them, identify what needs attention, and make decisions with the relevant context.
- **HR administrators** need to set up the school, maintain staff records, import attendance, and resolve data errors.
- **Payroll administrators and approvers** need to trace payable days back to reviewed records, see unresolved items, and review the final summary. Finance authorises actual payments in the company bank portal.

## Operating Context

HR imports a school's attendance file. A teacher sees a missing checkout and requests a correction. The assigned manager reviews it. The payroll administrator checks the updated payable days, and a separate approver reviews the period summary.

The sample school uses Ananya Rao, a teacher who reports to principal Meera Sen, and Ravi Kumar, a facilities assistant who reports to operations manager Kiran Shah. HR administrator Asha Das can see both staff records.

## Product Principles

- Build a credible school operations website. Use a restrained, approachable interface that makes school, role, reporting relationships, and actions immediately understandable.
- Give each role a clear starting point and a next action. Group records by the work users do and keep status messages concrete.
- Design staff and payroll tables for quick desktop review. Keep employee actions usable on a phone, with readable type and obvious controls.
- Prefer plain Indian English. Use direct labels like **Missing checkout** and **Awaiting manager**. Make original and updated values easy to compare whenever a correction is reviewed.
- Use fictional data for previews. Label estimates and payment status according to what the system can verify.

## Success for the first review

A person who opens the site as HR, a manager, or a staff member can tell who they are signed in as, why they see each record, and what they can do next. Once the attendance workflow is implemented, they can complete their own part without needing someone to explain the screen.

