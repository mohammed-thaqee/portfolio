import { NextResponse } from "next/server";
import { extractPostFromText } from "@/lib/extraction";
import { checkAdminAuth } from "@/lib/adminAuth";

// POST /api/admin/posts/ingest
// Auth: Authorization: Bearer <INGEST_SECRET>
// Body: raw plain text — a messy blog post draft.
//
// Same preview-then-confirm pattern as the project pipeline: this only
// extracts and returns clean markdown for review, it never saves.
//
//   curl.exe -X POST http://localhost:3000/api/admin/posts/ingest \
//     -H "Authorization: Bearer <secret>" \
//     --data-binary "@post-draft.txt" -o extracted-post.json
//
//   (review/edit extracted-post.json, then:)
//
//   curl.exe -X POST http://localhost:3000/api/admin/posts/confirm \
//     -H "Authorization: Bearer <secret>" \
//     -H "Content-Type: application/json" \
//     --data-binary "@extracted-post.json"

export async function POST(request: Request) {
  const authError = checkAdminAuth(request);
  if (authError) return authError;

  const rawText = await request.text();

  if (!rawText || rawText.trim().length === 0) {
    return NextResponse.json(
      { error: "Request body was empty. Send the raw post draft as plain text." },
      { status: 400 }
    );
  }

  let extracted;
  try {
    extracted = await extractPostFromText(rawText);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown extraction error";
    console.error("Post extraction failed:", message);
    return NextResponse.json(
      { error: "Extraction failed", detail: message },
      { status: 502 }
    );
  }

  return NextResponse.json({
    status: "preview",
    message: "Extraction succeeded. Nothing has been saved yet — review this file, then POST it as-is to /api/admin/posts/confirm to save.",
    ...extracted,
  });
}
