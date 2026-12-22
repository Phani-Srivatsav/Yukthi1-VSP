import { readFile, readdir } from "node:fs/promises";
import { Client } from "pg";
import { hashPassword, verifyPassword } from "better-auth/crypto";

const command = process.argv[2];
const migrationsDirectory = new URL("../db/migrations/", import.meta.url);
const connectionString = process.env.DATABASE_URL;

if (!["migrate", "seed", "demo-leadership"].includes(command)) {
  console.error("Use npm run db:migrate, npm run db:seed, or npm run demo:leadership.");
  process.exit(1);
}
if (!connectionString) {
  console.error("Set DATABASE_URL in .env.local or in your environment.");
  process.exit(1);
}

const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
try {
  await client.connect();
  await client.query("BEGIN");

  if (command === "migrate") {
    await client.query("SELECT pg_advisory_xact_lock(19470329)");
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )
    `);

    const result = await client.query("SELECT filename FROM schema_migrations");
    const applied = new Set(result.rows.map(({ filename }) => filename));
    const files = (await readdir(migrationsDirectory)).filter((file) => file.endsWith(".sql")).sort();

    for (const file of files.filter((name) => !applied.has(name))) {
      await client.query(await readFile(new URL(file, migrationsDirectory), "utf8"));
      await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [file]);
      console.log(`Applied ${file}`);
    }
  } else {
    const hostname = new URL(connectionString).hostname;
    if (!["127.0.0.1", "localhost", "[::1]"].includes(hostname)) {
      throw new Error("The fictional school seed requires a local database.");
    }

    if (command === "demo-leadership") {
      const email = "tara.menon@example.test";
      const password = process.env.DEMO_PASSWORD;
      if (!password || password.length < 4 || password.length > 128) throw new Error("Set DEMO_PASSWORD to enable demo sign-in.");
      const { rowCount } = await client.query(`
        WITH demo_user AS (
          INSERT INTO app_users (email, display_name) VALUES ($1, 'Tara Menon')
          ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING id
        )
        INSERT INTO organization_memberships (organization_id, user_id, role)
        SELECT school.id, demo_user.id, 'leadership' FROM organizations school CROSS JOIN demo_user
        WHERE school.slug = 'demo-school' ON CONFLICT DO NOTHING
      `, [email]);
      if (!rowCount) {
        const { rows } = await client.query(`
          SELECT 1 FROM organization_memberships m JOIN organizations o ON o.id = m.organization_id JOIN app_users u ON u.id = m.user_id
          WHERE o.slug = 'demo-school' AND u.email = $1 AND m.role = 'leadership'
        `, [email]);
        if (!rows.length) throw new Error("The demo school must already exist.");
      }
      await seedDemoCredentials(client, password, email);
      console.log("Leadership demo sign-in is ready.");
    } else {
      for (const file of ["seed", "demo-staff", "demo-payroll", "demo-payslips"]) {
        await client.query(await readFile(new URL(`../db/${file}.sql`, import.meta.url), "utf8"));
      }
      const password = process.env.DEMO_PASSWORD;
      if (password) {
        if (password.length < 4 || password.length > 128) {
          throw new Error("DEMO_PASSWORD must be between 4 and 128 characters.");
        }
        await seedDemoCredentials(client, password);
      } else {
        console.log("Set DEMO_PASSWORD and rerun the seed to enable demo sign-in.");
      }
      console.log("Loaded the sample school and seven demo user records.");
    }
  }

  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error(`Database ${command} failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}

async function seedDemoCredentials(client, password, email = null) {
  const { rows } = await client.query(`
    SELECT DISTINCT person.id, person.email, person.display_name, person.auth_user_id
    FROM app_users person
    JOIN organization_memberships membership ON membership.user_id = person.id
    JOIN organizations school ON school.id = membership.organization_id
    WHERE school.slug = 'demo-school' AND person.email LIKE '%@example.test' AND ($1::text IS NULL OR person.email = $1)
  `, [email]);

  for (const person of rows) {
    const authId = person.auth_user_id ?? `yuktione-demo-${person.id}`;
    await client.query(`
      INSERT INTO "user" (id, name, email, "emailVerified") VALUES ($1, $2, $3, true)
      ON CONFLICT (id) DO NOTHING
    `, [authId, person.display_name, person.email]);
    await client.query("UPDATE app_users SET auth_user_id = $1 WHERE id = $2", [authId, person.id]);

    const credential = await client.query(`
      SELECT password FROM account WHERE "accountId" = $1 AND "providerId" = 'credential'
    `, [authId]);
    const existingHash = credential.rows[0]?.password;
    if (existingHash && await verifyPassword({ hash: existingHash, password })) continue;

    await client.query(`
      INSERT INTO account (id, "accountId", "providerId", "userId", password)
      VALUES ($1, $2, 'credential', $2, $3)
      ON CONFLICT ("providerId", "accountId") DO UPDATE SET password = EXCLUDED.password, "updatedAt" = now()
    `, [`${authId}-credential`, authId, await hashPassword(password)]);
    await client.query('DELETE FROM "session" WHERE "userId" = $1', [authId]);
  }
}
