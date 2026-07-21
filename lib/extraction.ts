import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

// Schema for what the LLM must return. Deliberately does NOT include
// id/slug/createdAt — those are generated server-side so a bad LLM
// response can't produce a malformed slug or collide with an existing id.
export const ExtractedProjectSchema = z.object({
  title: z.string().min(1),
  recruiterSummary: z.string().min(1),
  techTags: z.array(z.string()).min(1),
  bulletPoints: z.array(z.string()).min(1),
  narrativeMarkdown: z.string().min(1),
  codeSnippets: z
    .array(z.object({ lang: z.string(), code: z.string() }))
    .default([]),
});

export type ExtractedProject = z.infer<typeof ExtractedProjectSchema>;

// Partial version for editing an existing project — every field optional,
// since a PATCH request only needs to include what's actually changing.
export const UpdateProjectSchema = ExtractedProjectSchema.partial();
export type UpdateProject = z.infer<typeof UpdateProjectSchema>;

// Hand-written JSON Schema mirroring ExtractedProjectSchema, for the
// Gemini response_format param. Kept as a separate literal (rather than
// derived from the zod schema) since that's the pattern Google's own
// docs use, and it avoids depending on a zod-to-JSON-Schema helper that
// may or may not exist in whatever zod version ends up installed.
const PROJECT_JSON_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "Short project name." },
    recruiterSummary: {
      type: "string",
      description:
        "One or two sentences, professional tone, describing what the project is and does.",
    },
    techTags: {
      type: "array",
      items: { type: "string" },
      description:
        "Specific technology names actually mentioned or clearly implied in the source text.",
    },
    bulletPoints: {
      type: "array",
      items: { type: "string" },
      description:
        "3-5 resume-style impact bullets, only using facts present in the source text.",
    },
    narrativeMarkdown: {
      type: "string",
      description: "A longer-form paragraph or two for a technical audience.",
    },
    codeSnippets: {
      type: "array",
      items: {
        type: "object",
        properties: {
          lang: { type: "string" },
          code: { type: "string" },
        },
        required: ["lang", "code"],
      },
      description: "Any code explicitly included in the source text.",
    },
  },
  required: [
    "title",
    "recruiterSummary",
    "techTags",
    "bulletPoints",
    "narrativeMarkdown",
  ],
};

const PROJECT_INSTRUCTIONS = `You turn a messy, informal brain-dump about a software project into clean, structured JSON for a developer's portfolio site.

Do not fabricate details, metrics, or achievements that are not present in the source text. Do not invent technologies that aren't mentioned or clearly implied. If the source text is thin, keep the output thin rather than padding it with invented specifics.

Source text follows after "---":
---
`;

export async function extractProjectFromText(
  rawText: string
): Promise<ExtractedProject> {
  return callGeminiForJSON(
    PROJECT_INSTRUCTIONS,
    rawText,
    PROJECT_JSON_SCHEMA,
    ExtractedProjectSchema
  );
}

// ---------------------------------------------------------------------------
// Posts
// ---------------------------------------------------------------------------

export const ExtractedPostSchema = z.object({
  title: z.string().min(1),
  bodyMarkdown: z.string().min(1),
  techTags: z.array(z.string()).default([]),
});

export type ExtractedPost = z.infer<typeof ExtractedPostSchema>;

export const UpdatePostSchema = ExtractedPostSchema.partial();
export type UpdatePost = z.infer<typeof UpdatePostSchema>;

const POST_JSON_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "Short, punchy blog post title." },
    bodyMarkdown: {
      type: "string",
      description:
        "The full post body as clean markdown, based on the raw draft.",
    },
    techTags: {
      type: "array",
      items: { type: "string" },
      description: "Technologies mentioned in the post, if any. Empty array if none.",
    },
  },
  required: ["title", "bodyMarkdown"],
};

const POST_INSTRUCTIONS = `You turn a messy, informal blog post draft into clean markdown for a developer's portfolio site.

Preserve the author's own voice, opinions, and meaning — do not add claims, facts, or opinions that aren't in the source text. Clean up structure, grammar, and formatting; do not rewrite the substance or tone.

Source text follows after "---":
---
`;

export async function extractPostFromText(
  rawText: string
): Promise<ExtractedPost> {
  return callGeminiForJSON(
    POST_INSTRUCTIONS,
    rawText,
    POST_JSON_SCHEMA,
    ExtractedPostSchema
  );
}

// ---------------------------------------------------------------------------
// Shared Gemini call — both extractors above are thin wrappers around this.
// ---------------------------------------------------------------------------

// Model name as of this writing, per Google's own get-started docs.
// Google renames/deprecates Gemini models fairly often — if extraction
// starts failing with a "model not found" error, check
// https://ai.google.dev/gemini-api/docs/get-started for the current
// name and set GEMINI_MODEL in .env.local — no code change needed.
const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-3.5-flash";

async function callGeminiForJSON<T>(
  instructions: string,
  rawText: string,
  jsonSchema: object,
  zodSchema: z.ZodType<T>
): Promise<T> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set in the environment");
  }

  // GoogleGenAI({}) reads GEMINI_API_KEY from process.env automatically.
  const ai = new GoogleGenAI({});

  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: instructions + rawText,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: jsonSchema,
    },
  });

  if (interaction.status !== "completed") {
    throw new Error(
      `Gemini interaction did not complete: status was "${interaction.status}"`
    );
  }

  const responseText = interaction.output_text;
  if (!responseText) {
    throw new Error("LLM response contained no text content");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(responseText);
  } catch {
    throw new Error(
      `LLM response was not valid JSON: ${responseText.slice(0, 200)}`
    );
  }

  const result = zodSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `LLM response did not match expected schema: ${result.error.message}`
    );
  }

  return result.data;
}
