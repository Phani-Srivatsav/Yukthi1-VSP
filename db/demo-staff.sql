INSERT INTO staff_profiles (organization_id, employee_id, user_id, job_title, manager_user_id)
SELECT school.id, demo.employee_id, person.id, demo.job_title, manager.id
FROM (
    VALUES
        ('DEMO-001', 'ananya.rao@example.test', 'Teacher', 'meera.sen@example.test'),
        ('DEMO-002', 'ravi.kumar@example.test', 'Facilities assistant', 'kiran.shah@example.test')
) AS demo(employee_id, email, job_title, manager_email)
JOIN organizations AS school ON school.slug = 'demo-school'
JOIN app_users AS person ON person.email = demo.email
JOIN app_users AS manager ON manager.email = demo.manager_email
ON CONFLICT (organization_id, employee_id) DO NOTHING;
