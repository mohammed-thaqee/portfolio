import { supabase, getServiceRoleClient } from "./db";
import type { Project } from "./types";
import { slugify } from "./slugify";
import type { ExtractedProject, UpdateProject } from "./extraction";

// Supabase returns snake_case columns; the rest of the app works in
// camelCase Project/Post shapes. This mapping is the only place that
// needs to know about the DB's column names.
function mapRowToProject(row: Record<string, unknown>): Project {
  return {
    id: row.id as string,
    slug: row.slug as string,
    title: row.title as string,
    createdAt: row.created_at as string,
    recruiterSummary: row.recruiter_summary as string,
    techTags: (row.tech_tags as string[]) ?? [],
    bulletPoints: (row.bullet_points as string[]) ?? [],
    narrativeMarkdown: (row.narrative_markdown as string) ?? "",
    codeSnippets: (row.code_snippets as Project["codeSnippets"]) ?? [],
  };
}

export async function getAllProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    // Surface the real error server-side (visible in `next dev` / Vercel
    // logs) rather than silently returning an empty list — an empty
    // recruiter page with no error is the hardest bug to notice.
    console.error("getAllProjects failed:", error.message);
    throw new Error(`Failed to load projects: ${error.message}`);
  }

  return (data ?? []).map(mapRowToProject);
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("getProjectBySlug failed:", error.message);
    throw new Error(`Failed to load project "${slug}": ${error.message}`);
  }

  return data ? mapRowToProject(data) : null;
}

// Thrown when the auto-generated slug already exists — kept as a
// distinct error type so the ingest route can return 409 rather than
// a generic 500, and the caller knows exactly what to fix (rename the
// project title, or add a distinguishing word).
export class SlugConflictError extends Error {
  constructor(public slug: string) {
    super(`A project with slug "${slug}" already exists.`);
    this.name = "SlugConflictError";
  }
}

// Writes a new project row from an LLM-extracted record. Uses the
// service-role client, since the anon key (used by the read-only
// recruiter path) has no insert privilege by design — see the RLS
// policies from Step 3.
export async function insertProject(
  extracted: ExtractedProject
): Promise<Project> {
  const slug = slugify(extracted.title);

  if (!slug) {
    throw new Error(
      `Could not generate a valid slug from title "${extracted.title}"`
    );
  }

  const existing = await getProjectBySlug(slug);
  if (existing) {
    throw new SlugConflictError(slug);
  }

  const serviceClient = getServiceRoleClient();
  const { data, error } = await serviceClient
    .from("projects")
    .insert({
      slug,
      title: extracted.title,
      recruiter_summary: extracted.recruiterSummary,
      tech_tags: extracted.techTags,
      bullet_points: extracted.bulletPoints,
      narrative_markdown: extracted.narrativeMarkdown,
      code_snippets: extracted.codeSnippets,
    })
    .select()
    .single();

  if (error) {
    console.error("insertProject failed:", error.message);
    throw new Error(`Failed to save project: ${error.message}`);
  }

  return mapRowToProject(data);
}

// Returns true if a row was actually deleted, false if no row with
// that slug existed — lets the route distinguish 404 from 200.
export async function deleteProjectBySlug(slug: string): Promise<boolean> {
  const serviceClient = getServiceRoleClient();
  const { data, error } = await serviceClient
    .from("projects")
    .delete()
    .eq("slug", slug)
    .select();

  if (error) {
    console.error("deleteProjectBySlug failed:", error.message);
    throw new Error(`Failed to delete project "${slug}": ${error.message}`);
  }

  return (data?.length ?? 0) > 0;
}

// Thrown when trying to update a project that doesn't exist.
export class ProjectNotFoundError extends Error {
  constructor(public slug: string) {
    super(`No project found with slug "${slug}"`);
    this.name = "ProjectNotFoundError";
  }
}

// Updates content fields on an existing project, keyed by its current
// slug. Deliberately never changes the slug itself, even if `title`
// changes — the slug is the URL, and changing it out from under an
// edit would break any existing links to that project. Only fields
// present in `updates` are touched; everything else stays as-is.
export async function updateProject(
  slug: string,
  updates: UpdateProject
): Promise<Project> {
  const existing = await getProjectBySlug(slug);
  if (!existing) {
    throw new ProjectNotFoundError(slug);
  }

  const columnUpdates: Record<string, unknown> = {};
  if (updates.title !== undefined) columnUpdates.title = updates.title;
  if (updates.recruiterSummary !== undefined)
    columnUpdates.recruiter_summary = updates.recruiterSummary;
  if (updates.techTags !== undefined) columnUpdates.tech_tags = updates.techTags;
  if (updates.bulletPoints !== undefined)
    columnUpdates.bullet_points = updates.bulletPoints;
  if (updates.narrativeMarkdown !== undefined)
    columnUpdates.narrative_markdown = updates.narrativeMarkdown;
  if (updates.codeSnippets !== undefined)
    columnUpdates.code_snippets = updates.codeSnippets;

  const serviceClient = getServiceRoleClient();
  const { data, error } = await serviceClient
    .from("projects")
    .update(columnUpdates)
    .eq("slug", slug)
    .select()
    .single();

  if (error) {
    console.error("updateProject failed:", error.message);
    throw new Error(`Failed to update project "${slug}": ${error.message}`);
  }

  return mapRowToProject(data);
}
