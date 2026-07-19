// Shared content types.
// These are the single source of truth for what a "project" or "post" is.
// The recruiter path and the developer sandbox both render from these same
// shapes — they must never diverge into path-specific fields.

export interface CodeSnippet {
  lang: string;
  code: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  createdAt: string;

  // Fields produced by the ingestion LLM extraction step (Step 8).
  // Kept separate rather than one blob, since recruiter and sandbox
  // need different shapes of the same underlying content.
  recruiterSummary: string;
  techTags: string[];
  bulletPoints: string[];
  narrativeMarkdown: string;
  codeSnippets: CodeSnippet[];
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  createdAt: string;
  bodyMarkdown: string;
  techTags: string[];
}
