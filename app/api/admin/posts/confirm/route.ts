import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ExtractedPostSchema } from "@/lib/extraction";
import { insertPost, PostSlugConflictError } from "@/lib/posts";
import { checkAdminAuth } from "@/lib/adminAuth";

// POST /api/admin/posts/confirm
// Auth: Authorization: Bearer <INGEST_SECRET>
// Body: JSON — the exact file returned by /api/admin/posts/ingest
// (optionally hand-edited first). This is the only endpoint that
// actually writes a post to the database.

export async function POST(request: Request) {
  const authError = checkAdminAuth(request);
  if (authError) return authError;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON" },
      { status: 400 }
    );
  }

  const parsedResult = ExtractedPostSchema.safeParse(body);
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
    const saved = await insertPost(parsedResult.data);

    // Note: there is currently no public /posts page to revalidate —
    // only "/" is revalidated here since the home page is the only
    // place post data could theoretically surface. Add a
    // revalidatePath(`/posts/${saved.slug}`) call here once a public
    // post-detail page exists.
    revalidatePath("/");

    return NextResponse.json(
      { status: "ok", message: "Post saved.", post: saved },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof PostSlugConflictError) {
      return NextResponse.json(
        {
          error: "Slug conflict",
          detail: err.message,
          hint: "Rename the post title to generate a different slug, then retry.",
        },
        { status: 409 }
      );
    }
    const message = err instanceof Error ? err.message : "Unknown save error";
    console.error("Post save failed:", message);
    return NextResponse.json(
      { error: "Failed to save post", detail: message },
      { status: 500 }
    );
  }
}
