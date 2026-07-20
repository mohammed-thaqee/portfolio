import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { deleteProjectBySlug } from "@/lib/projects";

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

  const { slug } = await params;

  try {
    const wasDeleted = await deleteProjectBySlug(slug);
    if (!wasDeleted) {
      return NextResponse.json(
        { error: `No project found with slug "${slug}"` },
        { status: 404 }
      );
    }

    revalidatePath("/");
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
