INSERT INTO payslips (organization_id, period_id, employee_id,
                      base_pay_paise, allowance_paise, deductions_paise, is_sample)
SELECT period.organization_id, period.id, staff.employee_id,
       sample.base_pay, sample.allowance, sample.deductions, true
FROM (VALUES ('DEMO-001', 'ananya.rao@example.test', 3500000, 500000, 250000),
             ('DEMO-002', 'ravi.kumar@example.test', 2200000, 300000, 150000))
     AS sample(employee_id, email, base_pay, allowance, deductions)
JOIN organizations school ON school.slug = 'demo-school'
JOIN payroll_periods period ON period.organization_id = school.id AND period.starts_on = DATE '2026-11-01'
JOIN staff_profiles staff ON staff.organization_id = school.id AND staff.employee_id = sample.employee_id
JOIN app_users person ON person.id = staff.user_id AND person.email = sample.email
ON CONFLICT (organization_id, period_id, employee_id) DO NOTHING;
