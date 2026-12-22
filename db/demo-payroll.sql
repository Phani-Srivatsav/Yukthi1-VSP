INSERT INTO payroll_periods (organization_id, starts_on, ends_on, cutoff_at, scheduled_dates)
SELECT id, DATE '2026-11-01', DATE '2026-11-30', TIMESTAMPTZ '2026-11-30 18:00:00+05:30',
       ARRAY(
           SELECT (DATE '2026-11-01' + d)
           FROM generate_series(0, 29) AS days(d)
           WHERE extract(isodow FROM DATE '2026-11-01' + d) <= 5 AND d <> 15
           ORDER BY d
       )
FROM organizations
WHERE slug = 'demo-school'
ON CONFLICT (organization_id, starts_on) DO NOTHING;
