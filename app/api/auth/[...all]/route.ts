import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, isAuthConfigured } from "../../../../lib/auth";

export const runtime = "nodejs";

const unavailable = () => Response.json({ message: "Sign-in is unavailable." }, { status: 503 });

export function GET(request: Request) {
  return isAuthConfigured() ? toNextJsHandler(getAuth()).GET(request) : unavailable();
}

export function POST(request: Request) {
  return isAuthConfigured() ? toNextJsHandler(getAuth()).POST(request) : unavailable();
}
