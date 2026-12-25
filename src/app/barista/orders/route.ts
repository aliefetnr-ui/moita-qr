import { hasRole } from "@/lib/auth/current";
import { getBoard } from "@/lib/board";
import { getStore } from "@/lib/store";

const HEADERS = { "Cache-Control": "no-store" };

/** Pano bu adresi 2,5 saniyede bir sorar. */
export async function GET() {
  if (!(await hasRole("staff"))) {
    return Response.json(
      { error: "UNAUTHORIZED" },
      { status: 401, headers: HEADERS },
    );
  }
  return Response.json(await getBoard(getStore()), { headers: HEADERS });
}
