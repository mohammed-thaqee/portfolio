import { NextResponse } from "next/server";
import { extractProjectFromText } from "@/lib/extraction";

// POST /api/admin/ingest
// Auth: Authorization: Bearer <INGEST_SECRET>
// Body: raw plain text (NOT JSON) — the messy project brain-dump itself.
//
// Send it from a file to avoid shell-quoting issues entirely:
//   curl.exe -X POST http://localhost:3000/api/admin/ingest \
//     -H "Authorization: Bearer <secret>" \
//     -H "Content-Type: text/plain" \
//     --data-binary "@brain-dump.txt"
//
// Step 7: auth gate. Step 8 (this file): LLM extraction, returned but
// not yet saved. Step 9 adds the Supabase insert.

export async function POST(request: Request) {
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

  const rawText = await request.text();

  if (!rawText || rawText.trim().length === 0) {
    return NextResponse.json(
      { error: "Request body was empty. Send the raw project brain-dump as plain text." },
      { status: 400 }
    );
  }

  let extracted;
  try {
    extracted = await extractProjectFromText(rawText);
  } catch (err) {
    // Reject cleanly, save nothing — a bad extraction should never
    // silently write a malformed or fabricated record to the DB.
    const message = err instanceof Error ? err.message : "Unknown extraction error";
    console.error("Extraction failed:", message);
    return NextResponse.json(
      { error: "Extraction failed", detail: message },
      { status: 502 }
    );
  }

  // Placeholder — Step 9 replaces this with the real Supabase insert.
  return NextResponse.json({
    status: "ok",
    message: "Extraction succeeded. Not yet saved to database (Step 9).",
    extracted,
  });
}
