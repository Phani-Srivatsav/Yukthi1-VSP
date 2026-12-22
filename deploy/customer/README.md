# School-hosted YuktiOne

Each school runs its own YuktiOne installation on an always-on school-controlled Linux host. Staff open the school's HTTPS address in a browser on the campus network. Next.js, PostgreSQL, credentials, files, and backups remain under the school's control. The development demo uses a separate launcher and database.

## Prepare the host

- Use a Linux host with Docker Engine and the Compose plugin. Reserve a stable campus IPv4 address and create an internal DNS name for it. Keep the host running whenever staff need access.
- Have school IT supply a certificate trusted by staff devices for the internal name. In a protected folder, name the certificate chain `fullchain.pem` and private key `privkey.pem`. The bundled gateway is the only published service. Allow its HTTPS port from the intended campus networks and verify the boundary from a separate device. Keep internet ingress and off-campus access out of the initial installation.
- Copy `.env.customer.example` to `.env.customer` on the school host. Limit file access. Set the school HTTPS origin, LAN IP, certificate directory, and the designated setup operator email. Set three independent secrets using `openssl rand -hex 32` for each. Keep this configuration separate from `.env.local`.
- Keep a copy of the application version and an encrypted copy of the configuration and database backups in school-controlled storage.

## Start a fresh installation

Run these commands from the project directory on the school host.

```sh
docker compose --env-file .env.customer -f compose.customer.yaml config --quiet
docker compose --env-file .env.customer -f compose.customer.yaml build app
docker compose --env-file .env.customer -f compose.customer.yaml up -d --wait
```

Compose starts PostgreSQL on an internal network, applies migrations, starts the app and then starts the HTTPS gateway. PostgreSQL uses the named `school-data` volume in this Compose project. The app uses a database-owning role without PostgreSQL cluster administration rights. Startup creates an empty installation. Existing records can be migrated later through a restore that school IT has rehearsed on a separate instance.

### Create the first setup operator

Run this in Bash on the school host. Use a strong, private password of at least 12 characters. The password is read without echo and passed to the container over standard input.

```bash
read -rsp 'Setup operator password: ' yukti_operator_password
printf '\n'
printf '%s\n' "$yukti_operator_password" | docker compose --env-file .env.customer -f compose.customer.yaml exec -T app node scripts/customer-operator.mjs
unset yukti_operator_password
```

The script creates the configured operator in Better Auth. It preserves any existing account with that email. The operator signs in, registers the school, and creates its first HR administrator. After checking the new HR login, school IT may clear `SCHOOL_SETUP_OPERATOR_EMAIL` and run `up -d --wait` again to remove the setup permission.

### Check the installation

1. On a separate campus device, open the assigned HTTPS name and confirm that the certificate is trusted and `/api/health` reports ready.
2. Register a fictional school and sign in as its first HR administrator. Confirm that they see the correct workspace. Test a denied access path.
3. Restart the Compose services and verify that the test record remains. Check that no PostgreSQL port is published and that the school HTTPS address is unavailable from outside the approved networks.
4. Complete a backup and restore drill with fictional records before onboarding real employee data.

## Back up and upgrade

Have school IT schedule protected PostgreSQL backups and test restores. The following Bash example writes a custom-format backup to a private local directory on the host. Store successful backups in the school's encrypted backup system.

```bash
set -e
umask 077
mkdir -p .customer/backups
yukti_dump=".customer/backups/yuktione-$(date +%Y%m%d-%H%M%S).dump"
docker compose --env-file .env.customer -f compose.customer.yaml exec -T postgres \
  pg_dump -U postgres -d yuktione --format=custom > "${yukti_dump}.partial"
mv "${yukti_dump}.partial" "$yukti_dump"
```

For a restore drill, use a separate test PostgreSQL instance with a fresh database and the expected `yuktione_app` role. Restore a copy with `pg_restore --exit-on-error` and check readable records, login, and a representative approved export. Keep the production volume and source backup intact during the drill.

Before applying a new release, take and verify a backup, build the app image for that release, and run `up -d --wait`. Use the same Compose project, database volume, and configuration. Check service status, sign-in, and the school's critical workflow afterward. If migrations fail, inspect the migration service logs before retrying. Keep the previous build and a verified pre-upgrade backup so school IT can perform a planned recovery.

## Who operates what

| YuktiOne maintainers | School IT or its designated operator |
|---|---|
| Application releases, schema migrations, packaging, and upgrade guidance | Host uptime, campus DNS and network controls, TLS certificates, secrets, backups, restores, and applying updates |
| Reproducible verification using fictional fixtures | Access approval, data retention, and the decision to introduce off-campus access or real payroll data |
