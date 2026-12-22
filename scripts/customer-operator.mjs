import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { hashPassword } from "better-auth/crypto";
import { Client } from "pg";
import { readCustomerConfig } from "./customer-config.mjs";

export async function createCustomerOperator(db, email, password) {
  if (!email) throw new Error("Set SCHOOL_SETUP_OPERATOR_EMAIL before creating the setup operator.");
  if (typeof password !== "string" || password.length < 12 || password.length > 128 || !password.trim()) {
    throw new Error("Provide a password of 12 to 128 characters through standard input.");
  }
  const id = randomUUID();
  const hash = await hashPassword(password);
  await db.query("BEGIN");
  try {
    const user = await db.query(`
      INSERT INTO "user" (id, name, email, "emailVerified")
      SELECT $1, 'School setup operator', $2, true
      WHERE NOT EXISTS (SELECT 1 FROM "user" WHERE lower(email) = $2)
        AND NOT EXISTS (SELECT 1 FROM app_users WHERE lower(email) = $2)
      ON CONFLICT (email) DO NOTHING
    `, [id, email]);
    if (!user.rowCount) {
      await db.query("ROLLBACK");
      return false;
    }
    await db.query(`
      INSERT INTO account (id, "accountId", "providerId", "userId", password)
      VALUES ($1, $2, 'credential', $2, $3)
    `, [randomUUID(), id, hash]);
    await db.query("COMMIT");
    return true;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let db;
  try {
    const { databaseUrl, operatorEmail } = readCustomerConfig();
    if (!operatorEmail) throw new Error("Set SCHOOL_SETUP_OPERATOR_EMAIL before creating the setup operator.");
    if (process.stdin.isTTY) throw new Error("Use protected standard input as shown in the deployment guide.");
    const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
    const { value: password } = await input[Symbol.asyncIterator]().next();
    input.close();
    db = new Client({ connectionString: databaseUrl, connectionTimeoutMillis: 5000 });
    await db.connect();
    const created = await createCustomerOperator(db, operatorEmail, password);
    console.log(created ? "School setup operator created." : "That email already exists. The existing account was preserved.");
    if (!created) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof TypeError ? "Check the customer deployment URLs." : error.message);
    process.exitCode = 1;
  } finally {
    await db?.end().catch(() => {});
  }
}
