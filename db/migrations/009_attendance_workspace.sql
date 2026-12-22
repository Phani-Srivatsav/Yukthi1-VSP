CREATE TABLE school_attendance_settings (
    organization_id integer PRIMARY KEY REFERENCES organizations(id),
    weekdays smallint[] NOT NULL DEFAULT ARRAY[1,2,3,4,5]::smallint[]
        CHECK (cardinality(weekdays) > 0 AND weekdays <@ ARRAY[1,2,3,4,5,6,7]::smallint[]),
    personal_days integer CHECK (personal_days BETWEEN 0 AND 366),
    sick_days integer CHECK (sick_days BETWEEN 0 AND 366),
    other_days integer CHECK (other_days BETWEEN 0 AND 366)
);

CREATE TABLE school_holidays (
    organization_id integer REFERENCES organizations(id),
    work_date date,
    name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
    PRIMARY KEY (organization_id, work_date)
);

CREATE TABLE staff_work_schedules (
    organization_id integer,
    employee_id text,
    weekdays smallint[] NOT NULL
        CHECK (cardinality(weekdays) > 0 AND weekdays <@ ARRAY[1,2,3,4,5,6,7]::smallint[]),
    PRIMARY KEY (organization_id, employee_id),
    FOREIGN KEY (organization_id, employee_id) REFERENCES staff_profiles (organization_id, employee_id)
);

ALTER TABLE leave_requests ADD COLUMN withdrawn_at timestamptz CHECK (withdrawn_at IS NULL OR state = 'pending');

ALTER TABLE organization_memberships DROP CONSTRAINT organization_memberships_role_check;
ALTER TABLE organization_memberships ADD CONSTRAINT organization_memberships_role_check
    CHECK (role IN ('employee', 'manager', 'hr_admin', 'payroll_admin', 'payroll_approver', 'leadership'));

CREATE VIEW staff_attendance_schedules AS
SELECT s.organization_id, s.employee_id,
       COALESCE(w.weekdays, settings.weekdays, ARRAY[1,2,3,4,5]::smallint[]) AS weekdays
FROM staff_profiles s
LEFT JOIN staff_work_schedules w USING (organization_id, employee_id)
LEFT JOIN school_attendance_settings settings USING (organization_id);

CREATE FUNCTION attendance_workdays(school integer, staff text, first_day date, last_day date)
RETURNS TABLE(work_date date) LANGUAGE sql STABLE AS $$
    SELECT first_day + days.day_number
    FROM staff_attendance_schedules schedule
    CROSS JOIN generate_series(0, last_day - first_day) AS days(day_number)
    WHERE schedule.organization_id = school AND schedule.employee_id = staff
      AND extract(isodow FROM first_day + days.day_number) = ANY(schedule.weekdays)
      AND NOT EXISTS (
          SELECT 1 FROM school_holidays h WHERE h.organization_id = school AND h.work_date = first_day + days.day_number
      );
$$;
