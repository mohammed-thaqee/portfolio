import { NextResponse } from "next/server";
import { extractProjectFromText } from "@/lib/extraction";
import { insertProject, SlugConflictError } from "@/lib/projects";

// POST /api/admin/ingest
// Auth: Authorization: Bearer <INGEST_SECRET>
// Body: raw plain text (NOT JSON) — the messy project brain-dump itself.
//
// Send it from a file to avoid shell-quoting issues entirely:
//   curl.exe -X POST http://localhost:3000/api/admin/ingest \
//     -H "Authorization: Bearer <secret>" \
//     --data-binary "@brain-dump.txt"
//
// Step 7: auth gate. Step 8: LLM extraction. Step 9 (this file): save
// to Supabase. The slug is auto-generated from the title; if it
// already exists, the request is rejected (409) rather than silently
// overwriting or auto-renumbering — rename the title and retry.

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

  try {
    const saved = await insertProject(extracted);
    return NextResponse.json(
      { status: "ok", message: "Project saved.", project: saved },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof SlugConflictError) {
      return NextResponse.json(
        {
          error: "Slug conflict",
          detail: err.message,
          hint: "Rename the project title to generate a different slug, then retry.",
        },
        { status: 409 }
      );
    }
    const message = err instanceof Error ? err.message : "Unknown save error";
    console.error("Save failed:", message);
    return NextResponse.json(
      { error: "Failed to save project", detail: message },
      { status: 500 }
    );
  }
}
