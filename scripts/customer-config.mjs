import { isIPv4 } from "node:net";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function readCustomerConfig(env = process.env) {
  if (!isIPv4(env.YUKTI_CAMPUS_IP ?? "") || env.YUKTI_CAMPUS_IP === "0.0.0.0") {
    throw new Error("Set YUKTI_CAMPUS_IP to a specific IPv4 address on the school host.");
  }
  const origin = new URL(env.BETTER_AUTH_URL || "http://localhost");
  if (origin.protocol !== "https:" || origin.username || origin.password || origin.port ||
      origin.pathname !== "/" || origin.search || origin.hash) {
    throw new Error("YUKTI_PUBLIC_ORIGIN must be a school HTTPS origin on port 443 without a path.");
  }
  const database = new URL(env.DATABASE_URL || "postgresql://localhost");
  if (database.protocol !== "postgresql:" || database.hostname !== "postgres" ||
      database.username !== "yuktione_app" || database.pathname !== "/yuktione" ||
      !/^[0-9a-f]{32,}$/i.test(database.password)) {
    throw new Error("Use the private customer PostgreSQL service and a hexadecimal app password of at least 32 characters.");
  }
  if (!/^[0-9a-f]{64,}$/i.test(env.BETTER_AUTH_SECRET ?? "")) {
    throw new Error("YUKTI_AUTH_SECRET must contain at least 64 hexadecimal characters.");
  }
  const operatorEmail = env.SCHOOL_SETUP_OPERATOR_EMAIL?.trim().toLowerCase() ?? "";
  if (operatorEmail && (operatorEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(operatorEmail))) {
    throw new Error("Enter a valid setup operator email.");
  }
  return { databaseUrl: database.href, operatorEmail };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    readCustomerConfig();
  } catch (error) {
    console.error(error instanceof TypeError ? "Check the customer deployment URLs." : error.message);
    process.exitCode = 1;
  }
}
