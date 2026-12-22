import "server-only";
import { getDatabase } from "./database";
import type { OrganizationAccess } from "./organizations";

export const salaryComponents = {
  general: "Whole payslip",
  earnings: "Earnings",
  deductions: "Deductions",
  net: "Net pay",
} as const;

type Component = keyof typeof salaryComponents;

type Payslip = {
  id: number;
  employeeId: string;
  startsOn: string;
  endsOn: string;
  basePay: number;
  allowance: number;
  deductions: number;
  sample: boolean;
};

export type SalaryQuery = {
  id: number;
  employeeName: string;
  employeeId: string;
  startsOn: string;
  component: Component;
  question: string;
  createdAt: Date;
  reply: string | null;
  repliedAt: Date | null;
  reviewer: string | null;
  basePay: number;
  allowance: number;
  deductions: number;
  sample: boolean;
};

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const month = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export function rupees(paise: number) {
  return money.format(paise / 100);
}

export function payslipMonth(date: string) {
  return month.format(new Date(date + "T00:00:00Z"));
}

export async function readEmployeePayslips(access: OrganizationAccess, id?: number) {
  if (!access.roles.includes("employee")) return [];
  const { rows } = await getDatabase().query<Payslip>(`
    SELECT p.id, p.employee_id AS "employeeId", pp.starts_on::text AS "startsOn", pp.ends_on::text AS "endsOn",
           p.base_pay_paise AS "basePay", p.allowance_paise AS allowance, p.deductions_paise AS deductions, p.is_sample AS sample
    FROM payslips p
    JOIN staff_profiles s USING (organization_id, employee_id)
    JOIN payroll_periods pp ON pp.organization_id = p.organization_id AND pp.id = p.period_id
    WHERE p.organization_id = $1 AND s.user_id = $2 AND ($3::integer IS NULL OR p.id = $3)
    ORDER BY pp.starts_on DESC, p.id DESC
  `, [access.id, access.userId, id ?? null]);
  return rows;
}

export async function readSalaryQueries(access: OrganizationAccess, payslipId?: number) {
  if (payslipId === undefined ? !access.roles.includes("payroll_admin") : !access.roles.includes("employee")) return [];
  const { rows } = await getDatabase().query<SalaryQuery>(`
    SELECT q.id, person.display_name AS "employeeName", p.employee_id AS "employeeId", pp.starts_on::text AS "startsOn",
           q.component, q.question, q.created_at AS "createdAt", q.reply, q.replied_at AS "repliedAt", reviewer.display_name AS reviewer,
           p.base_pay_paise AS "basePay", p.allowance_paise AS allowance, p.deductions_paise AS deductions, p.is_sample AS sample
    FROM salary_queries q
    JOIN payslips p ON p.organization_id = q.organization_id AND p.id = q.payslip_id
    JOIN staff_profiles s ON s.organization_id = p.organization_id AND s.employee_id = p.employee_id
    JOIN payroll_periods pp ON pp.organization_id = p.organization_id AND pp.id = p.period_id
    JOIN app_users person ON person.id = s.user_id
    LEFT JOIN app_users reviewer ON reviewer.id = q.replied_by
    WHERE q.organization_id = $1 AND ($2::integer IS NULL OR (p.id = $2 AND s.user_id = $3))
    ORDER BY (q.replied_at IS NULL) DESC, q.id DESC
  `, [access.id, payslipId ?? null, access.userId]);
  return rows;
}

export async function createSalaryQuery(access: OrganizationAccess, payslipId: number, component: Component, question: string) {
  if (!access.roles.includes("employee")) return "forbidden";
  const { rows: [result] } = await getDatabase().query<{ owned: boolean; inserted: boolean }>(`
    WITH owned AS (
      SELECT p.organization_id, p.id FROM payslips p JOIN staff_profiles s USING (organization_id, employee_id)
      WHERE p.organization_id = $1 AND p.id = $2 AND s.user_id = $3
    ), inserted AS (
      INSERT INTO salary_queries (organization_id, payslip_id, component, question)
      SELECT organization_id, id, $4, $5 FROM owned
      ON CONFLICT (organization_id, payslip_id, component) WHERE replied_at IS NULL DO NOTHING
      RETURNING id
    )
    SELECT EXISTS (SELECT 1 FROM owned) AS owned, EXISTS (SELECT 1 FROM inserted) AS inserted
  `, [access.id, payslipId, access.userId, component, question]);
  return !result.owned ? "forbidden" : result.inserted ? "sent" : "open";
}

export async function resolveSalaryQuery(access: OrganizationAccess, queryId: number, reply: string) {
  if (!access.roles.includes("payroll_admin")) return false;
  const result = await getDatabase().query(`
    UPDATE salary_queries SET reply = $3, replied_by = $4, replied_at = now()
    WHERE organization_id = $1 AND id = $2 AND replied_at IS NULL
  `, [access.id, queryId, reply, access.userId]);
  return result.rowCount === 1;
}
