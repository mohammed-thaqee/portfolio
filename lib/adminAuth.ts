import { NextResponse } from "next/server";

// Checks the Authorization header against INGEST_SECRET. Returns a
// NextResponse if the request should be rejected (401 or 500), or null
// if the request is authorized and the caller should proceed.
//
// Usage in a route handler:
//   const authError = checkAdminAuth(request);
//   if (authError) return authError;
export function checkAdminAuth(request: Request): NextResponse | null {
  const authHeader = request.headers.get("authorization");
  const expected = process.env.INGEST_SECRET;

  if (!expected) {
    console.error("INGEST_SECRET is not set in the environment.");
    return NextResponse.json(
      { error: "Server misconfigured: INGEST_SECRET not set" },
      { status: 500 }
    );
  }

  const providedToken = authHeader?.replace(/^Bearer\s+/i, "");
  if (!providedToken || providedToken !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}
