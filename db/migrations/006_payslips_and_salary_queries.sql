CREATE TABLE payslips (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organization_id integer NOT NULL,
    period_id integer NOT NULL,
    employee_id text NOT NULL,
    base_pay_paise integer NOT NULL CHECK (base_pay_paise >= 0),
    allowance_paise integer NOT NULL CHECK (allowance_paise >= 0),
    deductions_paise integer NOT NULL CHECK (deductions_paise >= 0),
    is_sample boolean NOT NULL,
    UNIQUE (organization_id, id),
    UNIQUE (organization_id, period_id, employee_id),
    FOREIGN KEY (organization_id, period_id) REFERENCES payroll_periods (organization_id, id),
    FOREIGN KEY (organization_id, employee_id) REFERENCES staff_profiles (organization_id, employee_id),
    CHECK (deductions_paise <= base_pay_paise::bigint + allowance_paise)
);

CREATE TABLE salary_queries (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    organization_id integer NOT NULL,
    payslip_id integer NOT NULL,
    component text NOT NULL CHECK (component IN ('general', 'earnings', 'deductions', 'net')),
    question text NOT NULL CHECK (length(btrim(question)) BETWEEN 1 AND 1000),
    created_at timestamptz NOT NULL DEFAULT now(),
    reply text CHECK (length(btrim(reply)) BETWEEN 1 AND 1000),
    replied_at timestamptz,
    replied_by integer REFERENCES app_users (id),
    FOREIGN KEY (organization_id, payslip_id) REFERENCES payslips (organization_id, id),
    CHECK ((reply IS NULL AND replied_at IS NULL AND replied_by IS NULL)
        OR (reply IS NOT NULL AND replied_at IS NOT NULL AND replied_by IS NOT NULL))
);

CREATE UNIQUE INDEX salary_queries_open_component_idx
    ON salary_queries (organization_id, payslip_id, component) WHERE replied_at IS NULL;

CREATE INDEX salary_queries_payslip_idx ON salary_queries (organization_id, payslip_id, id DESC);
