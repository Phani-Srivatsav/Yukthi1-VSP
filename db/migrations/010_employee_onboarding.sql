CREATE TABLE employee_onboarding (
    organization_id integer NOT NULL,
    user_id integer NOT NULL,
    manager_user_id integer REFERENCES app_users(id),
    created_by integer NOT NULL REFERENCES app_users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    invitation_digest text UNIQUE,
    invitation_expires_at timestamptz,
    activated_at timestamptz,
    CHECK ((invitation_digest IS NULL) = (invitation_expires_at IS NULL)),
    CHECK (activated_at IS NULL OR invitation_digest IS NULL),
    PRIMARY KEY (organization_id, user_id),
    FOREIGN KEY (organization_id, user_id) REFERENCES employee_details (organization_id, user_id)
);
