import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ExtractedProjectSchema } from "@/lib/extraction";
import { insertProject, SlugConflictError } from "@/lib/projects";

// POST /api/admin/confirm
// Auth: Authorization: Bearer <INGEST_SECRET>
// Body: JSON — the exact file returned by /api/admin/ingest (optionally
// hand-edited first). This is the only endpoint that actually writes
// to the database.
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Request body must be valid JSON",
        hint: "Pass the exact \"extracted\" object from /api/admin/ingest's response, saved to a file.",
      },
      { status: 400 }
    );
  }

  // Re-validate against the same schema used during extraction — this
  // is the actual safety check, since the body may have been
  // hand-edited between preview and confirm and could now be malformed.
  const parsedResult = ExtractedProjectSchema.safeParse(body);
  if (!parsedResult.success) {
    return NextResponse.json(
      {
        error: "Body did not match the expected project schema",
        detail: parsedResult.error.message,
      },
      { status: 400 }
    );
  }

  try {
    const saved = await insertProject(parsedResult.data);

    // Without this, the live site (statically pre-built via
    // generateStaticParams) wouldn't show the new project until the
    // next deploy — this forces Next.js to re-render these paths on
    // the next request instead of serving the stale cached version.
    revalidatePath("/");
    revalidatePath(`/projects/${saved.slug}`);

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
