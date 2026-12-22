import type { ReactNode } from "react";
import { requireOrganization, type Role } from "../../../lib/organizations";
import { WorkspaceNavigation, type WorkspaceLink } from "./workspace-navigation";

const roleLabels: Record<Role, string> = {
  employee: "Employee",
  manager: "Manager",
  hr_admin: "HR administrator",
  payroll_admin: "Payroll administrator",
  payroll_approver: "Payroll approver",
  leadership: "Leadership",
};

export default async function SchoolLayout({ children, params }: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug);
  const school = `/schools/${encodeURIComponent(slug)}`;
  const isHr = access.roles.includes("hr_admin");
  const isManager = access.roles.includes("manager");
  const isEmployee = access.roles.includes("employee");
  const isPayroll = access.roles.includes("payroll_admin");
  const links: WorkspaceLink[] = [{ href: school, label: "Overview", icon: "home" }];
  if (isEmployee || isManager || isPayroll || access.roles.includes("payroll_approver")) {
    links.push({ href: school + "/inbox", label: "Inbox", icon: "requests" });
  }
  if (access.roles.includes("leadership")) links.push({ href: school + "/leadership", label: "Leadership overview", icon: "people" });

  if (isHr || isPayroll || isManager || isEmployee) {
    const staff = isHr || isPayroll ? "Staff directory" : isManager ? "My team" : "My profile";
    const attendance = isHr || isPayroll ? "Staff attendance" : isManager ? "Team attendance" : "My attendance";
    links.push({ href: school + (isHr ? "/attendance/overview" : "/attendance"), label: isHr ? "Attendance overview" : attendance,
      icon: "calendar", section: isHr ? "/attendance" : undefined });
    if (isManager) links.push({ href: school + "/attendance/corrections", label: "Correction requests", icon: "requests" });
    if (isEmployee || isManager) links.push({ href: school + "/attendance/leave", label: "Leave requests", icon: "calendar" });
    if (isEmployee) links.push({ href: school + "/payslips", label: "My payslips", icon: "payslip" });
    links.push({ href: school + "#staff-heading", label: staff, icon: "people", section: "/staff/" });
  }
  if (isPayroll) {
    links.push({ href: school + "/payroll", label: "Payroll review", icon: "payslip" });
    links.push({ href: school + "/payroll/queries", label: "Salary queries", icon: "requests" });
  } else if (access.roles.includes("payroll_approver")) {
    links.push({ href: school + "/payroll", label: "Payroll approvals", icon: "payslip" });
  }
  if (isHr) {
    links.push({ href: school + "/people", label: "People records", icon: "people" });
    links.push({ href: school + "#school-heading", label: "School settings", icon: "settings" });
  }

  return (
    <div className="workspace-shell">
      <a className="skip-link" href="#workspace-content">Skip to content</a>
      <WorkspaceNavigation school={access.name} name={access.displayName} profileHref={`${school}/people/${access.userId}`} roles={access.roles.map(role => roleLabels[role])} links={links} />
      <div className="workspace-content" id="workspace-content" tabIndex={-1}>{children}</div>
    </div>
  );
}
