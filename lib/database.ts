import "server-only";
import { Pool } from "pg";

let pool: Pool | undefined;

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DATABASE_URL to connect PostgreSQL.");
  pool ??= new Pool({ connectionString, max: 3, connectionTimeoutMillis: 2500 });
  return pool;
}

export async function getSetupStatus(): Promise<{ message: string }> {
  if (!process.env.DATABASE_URL) {
    return { message: "Set DATABASE_URL in .env.local to connect PostgreSQL." };
  }

  try {
    const { rows } = await getDatabase().query<{ seeded: boolean }>(
      "SELECT EXISTS (SELECT 1 FROM organizations WHERE slug = $1) AS seeded",
      ["demo-school"],
    );

    return {
      message: rows[0].seeded
        ? "PostgreSQL is connected and the sample school is ready."
        : "PostgreSQL is connected. Run npm run db:seed to load the sample school.",
    };
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "42P01") {
      return { message: "PostgreSQL is connected. Run npm run db:migrate to set up the database." };
    }

    return { message: "PostgreSQL is unavailable. Check that it is running and review DATABASE_URL." };
  }
}
