import { supabase } from "./db";
import type { Project } from "./types";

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
