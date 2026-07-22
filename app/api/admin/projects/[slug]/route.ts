import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { checkAdminAuth } from "@/lib/adminAuth";
import { UpdateProjectSchema } from "@/lib/extraction";
import {
  deleteProjectBySlug,
  updateProject,
  ProjectNotFoundError,
} from "@/lib/projects";

// DELETE /api/admin/projects/<slug>
// Auth: Authorization: Bearer <INGEST_SECRET>
//
//   curl.exe -X DELETE http://localhost:3000/api/admin/projects/some-slug \
//     -H "Authorization: Bearer <secret>"
//
// Removes the project immediately — no confirmation step, no soft
// delete. If you want to double-check before removing something,
// look it up in the Supabase Table Editor first.

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const authError = checkAdminAuth(request);
  if (authError) return authError;

  const { slug } = await params;

  try {
    const wasDeleted = await deleteProjectBySlug(slug);
    if (!wasDeleted) {
      return NextResponse.json(
        { error: `No project found with slug "${slug}"` },
        { status: 404 }
      );
    }

    revalidatePath("/recruiter");
    revalidatePath("/sandbox");
    revalidatePath(`/projects/${slug}`);

    return NextResponse.json({
      status: "ok",
      message: `Project "${slug}" deleted.`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown delete error";
    console.error("Delete failed:", message);
    return NextResponse.json(
      { error: "Failed to delete project", detail: message },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/projects/<slug>
// Auth: Authorization: Bearer <INGEST_SECRET>
// Body: JSON with any subset of the project fields to update. The slug
// itself is never changed by this endpoint, even if you include a new
// "title" — the slug is the URL, so it stays fixed to avoid breaking
// existing links.
//
//   curl.exe -X PATCH http://localhost:3000/api/admin/projects/some-slug \
//     -H "Authorization: Bearer <secret>" \
//     -H "Content-Type: application/json" \
//     --data-binary "@edits.json"
//
// Where edits.json might just be: {"recruiterSummary": "Corrected text."}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const authError = checkAdminAuth(request);
  if (authError) return authError;

  const { slug } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON" },
      { status: 400 }
    );
  }

  // Check the RAW body's keys, not the post-parse result — zod's
  // .default([]) on codeSnippets means an empty {} would otherwise
  // silently become {codeSnippets: []} after parsing, masking a
  // genuinely empty update as a 1-field one.
  if (
    typeof body !== "object" ||
    body === null ||
    Object.keys(body).length === 0
  ) {
    return NextResponse.json(
      { error: "No fields provided to update" },
      { status: 400 }
    );
  }

  const parsedResult = UpdateProjectSchema.safeParse(body);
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
    const updated = await updateProject(slug, parsedResult.data);

    revalidatePath("/recruiter");
    revalidatePath("/sandbox");
    revalidatePath(`/projects/${slug}`);

    return NextResponse.json({
      status: "ok",
      message: `Project "${slug}" updated.`,
      project: updated,
    });
  } catch (err) {
    if (err instanceof ProjectNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    const message = err instanceof Error ? err.message : "Unknown update error";
    console.error("Update failed:", message);
    return NextResponse.json(
      { error: "Failed to update project", detail: message },
      { status: 500 }
    );
  }
}
