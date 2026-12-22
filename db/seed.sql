INSERT INTO organizations (slug, name, time_zone)
VALUES ('demo-school', 'Demo School', 'Asia/Kolkata')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO app_users (email, display_name)
VALUES
    ('ananya.rao@example.test', 'Ananya Rao'),
    ('ravi.kumar@example.test', 'Ravi Kumar'),
    ('meera.sen@example.test', 'Meera Sen'),
    ('kiran.shah@example.test', 'Kiran Shah'),
    ('asha.das@example.test', 'Asha Das'),
    ('neha.iyer@example.test', 'Neha Iyer'),
    ('dev.patel@example.test', 'Dev Patel')
ON CONFLICT (email) DO NOTHING;

INSERT INTO organization_memberships (organization_id, user_id, role)
SELECT org.id, person.id, demo.role
FROM (
    VALUES
        ('ananya.rao@example.test', 'employee'),
        ('ravi.kumar@example.test', 'employee'),
        ('meera.sen@example.test', 'manager'),
        ('kiran.shah@example.test', 'manager'),
        ('asha.das@example.test', 'hr_admin'),
        ('neha.iyer@example.test', 'payroll_admin'),
        ('dev.patel@example.test', 'payroll_approver')
) AS demo(email, role)
JOIN app_users AS person ON person.email = demo.email
JOIN organizations AS org ON org.slug = 'demo-school'
ON CONFLICT DO NOTHING;
