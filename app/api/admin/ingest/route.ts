import { NextResponse } from "next/server";
import { extractProjectFromText } from "@/lib/extraction";

// POST /api/admin/ingest
// Auth: Authorization: Bearer <INGEST_SECRET>
// Body: raw plain text (NOT JSON) — the messy project brain-dump itself.
//
// This endpoint ONLY extracts and returns structured JSON for review —
// it never writes to the database. Once you're happy with the output,
// pipe the SAME file to POST /api/admin/confirm to actually save it.
// (The response includes a couple of extra "status"/"message" fields
// alongside the project data — /confirm ignores unknown fields, so no
// need to manually strip them before confirming.)
//
//   curl.exe -X POST http://localhost:3000/api/admin/ingest \
//     -H "Authorization: Bearer <secret>" \
//     --data-binary "@brain-dump.txt" -o extracted.json
//
//   (review/edit extracted.json, then:)
//
//   curl.exe -X POST http://localhost:3000/api/admin/confirm \
//     -H "Authorization: Bearer <secret>" \
//     -H "Content-Type: application/json" \
//     --data-binary "@extracted.json"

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

  return NextResponse.json({
    status: "preview",
    message: "Extraction succeeded. Nothing has been saved yet — review this file, then POST it as-is to /api/admin/confirm to save.",
    ...extracted,
  });
}
