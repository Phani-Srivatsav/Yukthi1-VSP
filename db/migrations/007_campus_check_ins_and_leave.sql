CREATE TABLE campus_check_ins (
    organization_id integer NOT NULL,
    employee_id text NOT NULL,
    work_date date NOT NULL,
    checked_in_at timestamptz NOT NULL,
    PRIMARY KEY (organization_id, employee_id, work_date),
    FOREIGN KEY (organization_id, employee_id) REFERENCES staff_profiles (organization_id, employee_id)
);

CREATE TABLE leave_requests (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organization_id integer NOT NULL,
    employee_id text NOT NULL,
    requested_by integer NOT NULL REFERENCES app_users (id),
    starts_on date NOT NULL,
    ends_on date NOT NULL,
    kind text NOT NULL CHECK (kind IN ('personal', 'sick', 'other')),
    reason text CHECK (length(reason) <= 500),
    state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'approved', 'declined')),
    created_at timestamptz NOT NULL DEFAULT now(),
    reviewed_by integer REFERENCES app_users (id),
    reviewed_at timestamptz,
    review_note text CHECK (length(review_note) <= 500),
    FOREIGN KEY (organization_id, employee_id) REFERENCES staff_profiles (organization_id, employee_id),
    CHECK (ends_on >= starts_on),
    CHECK ((state = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL AND review_note IS NULL)
        OR (state <> 'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
    CHECK (state <> 'declined' OR NULLIF(btrim(review_note), '') IS NOT NULL),
    CHECK (reviewed_by IS NULL OR reviewed_by <> requested_by)
);

CREATE INDEX leave_requests_employee_dates_idx ON leave_requests (organization_id, employee_id, starts_on, ends_on);
