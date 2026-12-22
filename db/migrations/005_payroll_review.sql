CREATE TABLE payroll_periods (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organization_id integer NOT NULL REFERENCES organizations(id),
    starts_on date NOT NULL,
    ends_on date NOT NULL,
    cutoff_at timestamptz NOT NULL,
    scheduled_dates date[] NOT NULL,
    UNIQUE (organization_id, starts_on),
    UNIQUE (organization_id, id),
    CHECK (ends_on >= starts_on AND cardinality(scheduled_dates) > 0)
);

CREATE TABLE payroll_revisions (
    organization_id integer NOT NULL,
    period_id integer NOT NULL,
    version integer NOT NULL CHECK (version > 0),
    state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'approved', 'superseded')),
    snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
    snapshot_hash text NOT NULL CHECK (snapshot_hash ~ '^[a-f0-9]{64}$'),
    prepared_by integer NOT NULL REFERENCES app_users(id),
    prepared_at timestamptz NOT NULL DEFAULT now(),
    approved_by integer REFERENCES app_users(id),
    approved_at timestamptz,
    PRIMARY KEY (organization_id, period_id, version),
    FOREIGN KEY (organization_id, period_id) REFERENCES payroll_periods (organization_id, id),
    CHECK (
        (state = 'approved' AND approved_by IS NOT NULL AND approved_at IS NOT NULL)
        OR (state <> 'approved' AND approved_by IS NULL AND approved_at IS NULL)
    ),
    CHECK (approved_by IS NULL OR approved_by <> prepared_by)
);

CREATE UNIQUE INDEX payroll_one_pending_revision_idx
    ON payroll_revisions (organization_id, period_id) WHERE state = 'pending';
