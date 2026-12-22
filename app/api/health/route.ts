import { isAuthConfigured } from "../../../lib/auth";
import { getDatabase } from "../../../lib/database";

export const dynamic = "force-dynamic";

export async function GET() {
  if (isAuthConfigured()) {
    try {
      await getDatabase().query("SELECT id FROM organizations LIMIT 1");
      return Response.json({ status: "ready" });
    } catch {
      // The deployment should receive a failure status without exposing database details.
    }
  }
  return Response.json({ status: "unavailable" }, { status: 503 });
}
