import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { checkAdminAuth } from "@/lib/adminAuth";
import { UpdatePostSchema } from "@/lib/extraction";
import { deletePostBySlug, updatePost, PostNotFoundError } from "@/lib/posts";

// DELETE /api/admin/posts/<slug>
// Auth: Authorization: Bearer <INGEST_SECRET>

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const authError = checkAdminAuth(request);
  if (authError) return authError;

  const { slug } = await params;

  try {
    const wasDeleted = await deletePostBySlug(slug);
    if (!wasDeleted) {
      return NextResponse.json(
        { error: `No post found with slug "${slug}"` },
        { status: 404 }
      );
    }

    revalidatePath("/recruiter");
    revalidatePath("/sandbox");
    revalidatePath("/posts");
    revalidatePath(`/posts/${slug}`);

    return NextResponse.json({
      status: "ok",
      message: `Post "${slug}" deleted.`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown delete error";
    console.error("Post delete failed:", message);
    return NextResponse.json(
      { error: "Failed to delete post", detail: message },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/posts/<slug>
// Auth: Authorization: Bearer <INGEST_SECRET>
// Body: JSON with any subset of post fields to update. Slug never
// changes, same reasoning as the project PATCH endpoint.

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

  const parsedResult = UpdatePostSchema.safeParse(body);
  if (!parsedResult.success) {
    return NextResponse.json(
      {
        error: "Body did not match the expected post schema",
        detail: parsedResult.error.message,
      },
      { status: 400 }
    );
  }

  try {
    const updated = await updatePost(slug, parsedResult.data);

    revalidatePath("/recruiter");
    revalidatePath("/sandbox");
    revalidatePath("/posts");
    revalidatePath(`/posts/${slug}`);

    return NextResponse.json({
      status: "ok",
      message: `Post "${slug}" updated.`,
      post: updated,
    });
  } catch (err) {
    if (err instanceof PostNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    const message = err instanceof Error ? err.message : "Unknown update error";
    console.error("Post update failed:", message);
    return NextResponse.json(
      { error: "Failed to update post", detail: message },
      { status: 500 }
    );
  }
}
