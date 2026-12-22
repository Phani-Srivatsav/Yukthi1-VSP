CREATE TABLE attendance_imports (
    id uuid PRIMARY KEY,
    organization_id integer NOT NULL REFERENCES organizations(id),
    uploaded_by integer NOT NULL REFERENCES app_users(id),
    file_name text NOT NULL,
    file_sha256 text NOT NULL CHECK (file_sha256 ~ '^[a-f0-9]{64}$'),
    preview_rows jsonb NOT NULL CHECK (jsonb_typeof(preview_rows) = 'array'),
    validation_issues jsonb NOT NULL CHECK (jsonb_typeof(validation_issues) = 'array'),
    created_at timestamptz NOT NULL DEFAULT now(),
    confirmed_at timestamptz,
    inserted_count integer CHECK (inserted_count >= 0),
    skipped_count integer CHECK (skipped_count >= 0),
    UNIQUE (organization_id, id),
    CHECK (
        (confirmed_at IS NULL AND inserted_count IS NULL AND skipped_count IS NULL)
        OR (confirmed_at IS NOT NULL AND inserted_count IS NOT NULL AND skipped_count IS NOT NULL)
    )
);

CREATE INDEX attendance_imports_school_recent_idx
    ON attendance_imports (organization_id, confirmed_at DESC)
    WHERE confirmed_at IS NOT NULL;

CREATE TABLE attendance_records (
    organization_id integer NOT NULL,
    employee_id text NOT NULL,
    work_date date NOT NULL,
    status text NOT NULL,
    check_in time(0),
    check_out time(0),
    import_id uuid NOT NULL,
    source_line integer NOT NULL CHECK (source_line >= 2),
    PRIMARY KEY (organization_id, employee_id, work_date),
    FOREIGN KEY (organization_id, employee_id) REFERENCES staff_profiles (organization_id, employee_id),
    FOREIGN KEY (organization_id, import_id) REFERENCES attendance_imports (organization_id, id),
    CHECK (
        (status = 'present' AND check_in IS NOT NULL AND check_out IS NOT NULL AND check_out > check_in)
        OR (status = 'absent' AND check_in IS NULL AND check_out IS NULL)
        OR (status = 'missing_checkout' AND check_in IS NOT NULL AND check_out IS NULL)
    )
);
