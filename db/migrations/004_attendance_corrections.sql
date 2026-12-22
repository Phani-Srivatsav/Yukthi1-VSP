CREATE TABLE attendance_corrections (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organization_id integer NOT NULL,
    employee_id text NOT NULL,
    work_date date NOT NULL,
    requested_by integer NOT NULL REFERENCES app_users(id),
    original_status text NOT NULL CHECK (original_status IN ('present', 'absent', 'missing_checkout')),
    original_check_in time(0),
    original_check_out time(0),
    requested_status text NOT NULL CHECK (requested_status IN ('present', 'absent')),
    requested_check_in time(0),
    requested_check_out time(0),
    reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 500),
    state text NOT NULL DEFAULT 'pending'
        CHECK (state IN ('pending', 'approved', 'declined', 'clarification')),
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    reviewed_by integer REFERENCES app_users(id),
    reviewed_at timestamptz,
    review_note text CHECK (length(review_note) <= 500),
    FOREIGN KEY (organization_id, employee_id, work_date)
        REFERENCES attendance_records (organization_id, employee_id, work_date),
    CHECK (
        (requested_status = 'present' AND requested_check_in IS NOT NULL
            AND requested_check_out IS NOT NULL AND requested_check_out > requested_check_in)
        OR (requested_status = 'absent' AND requested_check_in IS NULL AND requested_check_out IS NULL)
    ),
    CHECK (
        (state = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL AND review_note IS NULL)
        OR (state <> 'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    ),
    CHECK (state NOT IN ('declined', 'clarification') OR NULLIF(btrim(review_note), '') IS NOT NULL),
    CHECK (reviewed_by IS NULL OR reviewed_by <> requested_by)
);

CREATE UNIQUE INDEX attendance_corrections_one_pending_idx
    ON attendance_corrections (organization_id, employee_id, work_date)
    WHERE state = 'pending';

CREATE INDEX attendance_corrections_day_idx
    ON attendance_corrections (organization_id, employee_id, work_date, id DESC);

CREATE VIEW effective_attendance_records AS
SELECT original.organization_id, original.employee_id, original.work_date,
       COALESCE(approved.requested_status, original.status) AS status,
       CASE WHEN approved.id IS NULL THEN original.check_in ELSE approved.requested_check_in END AS check_in,
       CASE WHEN approved.id IS NULL THEN original.check_out ELSE approved.requested_check_out END AS check_out,
       original.import_id, original.source_line, approved.id AS correction_id
FROM attendance_records original
LEFT JOIN LATERAL (
    SELECT id, requested_status, requested_check_in, requested_check_out
    FROM attendance_corrections
    WHERE organization_id = original.organization_id AND employee_id = original.employee_id
      AND work_date = original.work_date AND state = 'approved'
    ORDER BY id DESC
    LIMIT 1
) approved ON true;
