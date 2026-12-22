import "server-only";
import { betterAuth } from "better-auth";
import { getDatabase } from "./database";

let auth: ReturnType<typeof createAuth> | undefined;

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!secret || secret.length < 32 || !baseURL) {
    throw new Error("Set BETTER_AUTH_URL and a BETTER_AUTH_SECRET of at least 32 characters.");
  }

  return betterAuth({
    appName: "YuktiOne",
    database: getDatabase(),
    baseURL,
    secret,
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
    },
    session: { expiresIn: 60 * 60 * 8 },
    rateLimit: { enabled: true },
    disabledPaths: ["/update-user", "/change-password", "/set-password", "/delete-user"],
  });

}

export function getAuth() {
  return (auth ??= createAuth());
}

export function isAuthConfigured() {
  return Boolean(
    process.env.DATABASE_URL &&
    process.env.BETTER_AUTH_URL &&
    (process.env.BETTER_AUTH_SECRET?.length ?? 0) >= 32,
  );
}
