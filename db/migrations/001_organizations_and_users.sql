CREATE TABLE organizations (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug text NOT NULL UNIQUE,
    name text NOT NULL,
    time_zone text NOT NULL
);

CREATE TABLE app_users (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email text NOT NULL UNIQUE,
    display_name text NOT NULL
);

CREATE TABLE organization_memberships (
    organization_id integer NOT NULL REFERENCES organizations(id),
    user_id integer NOT NULL REFERENCES app_users(id),
    role text NOT NULL CHECK (role IN (
        'employee', 'manager', 'hr_admin', 'payroll_admin', 'payroll_approver'
    )),
    PRIMARY KEY (organization_id, user_id, role)
);
