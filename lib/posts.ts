import { supabase, getServiceRoleClient } from "./db";
import type { Post } from "./types";
import { slugify } from "./slugify";
import type { ExtractedPost, UpdatePost } from "./extraction";

function mapRowToPost(row: Record<string, unknown>): Post {
  return {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    createdAt: row.created_at as string,
    bodyMarkdown: (row.body_markdown as string) ?? "",
    techTags: (row.tech_tags as string[]) ?? [],
  };
}

export async function getAllPosts(): Promise<Post[]> {
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("getAllPosts failed:", error.message);
    throw new Error(`Failed to load posts: ${error.message}`);
  }

  return (data ?? []).map(mapRowToPost);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("getPostBySlug failed:", error.message);
    throw new Error(`Failed to load post "${slug}": ${error.message}`);
  }

  return data ? mapRowToPost(data) : null;
}

export class PostSlugConflictError extends Error {
  constructor(public slug: string) {
    super(`A post with slug "${slug}" already exists.`);
    this.name = "PostSlugConflictError";
  }
}

export class PostNotFoundError extends Error {
  constructor(public slug: string) {
    super(`No post found with slug "${slug}"`);
    this.name = "PostNotFoundError";
  }
}

export async function insertPost(extracted: ExtractedPost): Promise<Post> {
  const slug = slugify(extracted.title);

  if (!slug) {
    throw new Error(
      `Could not generate a valid slug from title "${extracted.title}"`
    );
  }

  const existing = await getPostBySlug(slug);
  if (existing) {
    throw new PostSlugConflictError(slug);
  }

  const serviceClient = getServiceRoleClient();
  const { data, error } = await serviceClient
    .from("posts")
    .insert({
      slug,
      title: extracted.title,
      body_markdown: extracted.bodyMarkdown,
      tech_tags: extracted.techTags,
    })
    .select()
    .single();

  if (error) {
    console.error("insertPost failed:", error.message);
    throw new Error(`Failed to save post: ${error.message}`);
  }

  return mapRowToPost(data);
}

export async function deletePostBySlug(slug: string): Promise<boolean> {
  const serviceClient = getServiceRoleClient();
  const { data, error } = await serviceClient
    .from("posts")
    .delete()
    .eq("slug", slug)
    .select();

  if (error) {
    console.error("deletePostBySlug failed:", error.message);
    throw new Error(`Failed to delete post "${slug}": ${error.message}`);
  }

  return (data?.length ?? 0) > 0;
}

// As with updateProject, the slug is never changed by an edit — it's
// the URL, so it stays fixed even if the title changes.
export async function updatePost(
  slug: string,
  updates: UpdatePost
): Promise<Post> {
  const existing = await getPostBySlug(slug);
  if (!existing) {
    throw new PostNotFoundError(slug);
  }

  const columnUpdates: Record<string, unknown> = {};
  if (updates.title !== undefined) columnUpdates.title = updates.title;
  if (updates.bodyMarkdown !== undefined)
    columnUpdates.body_markdown = updates.bodyMarkdown;
  if (updates.techTags !== undefined) columnUpdates.tech_tags = updates.techTags;

  const serviceClient = getServiceRoleClient();
  const { data, error } = await serviceClient
    .from("posts")
    .update(columnUpdates)
    .eq("slug", slug)
    .select()
    .single();

  if (error) {
    console.error("updatePost failed:", error.message);
    throw new Error(`Failed to update post "${slug}": ${error.message}`);
  }

  return mapRowToPost(data);
}
