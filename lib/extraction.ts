import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// Schema for what the LLM must return. Deliberately does NOT include
// id/slug/createdAt — those are generated server-side (Step 9) so a
// bad LLM response can't produce a malformed slug or collide with an
// existing id.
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

// Hand-written JSON Schema mirroring ExtractedProjectSchema above, for
// the Gemini response_format param. Kept as a separate literal (rather
// than derived from the zod schema) since that's the pattern Google's
// own docs use, and it avoids depending on a zod-to-JSON-Schema helper
// that may or may not exist in whatever zod version ends up installed.
const RESPONSE_JSON_SCHEMA = {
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

const INSTRUCTIONS = `You turn a messy, informal brain-dump about a software project into clean, structured JSON for a developer's portfolio site.

Do not fabricate details, metrics, or achievements that are not present in the source text. Do not invent technologies that aren't mentioned or clearly implied. If the source text is thin, keep the output thin rather than padding it with invented specifics.

Source text follows after "---":
---
`;

// Model name as of this writing, per Google's own get-started docs.
// Google renames/deprecates Gemini models fairly often — if extraction
// starts failing with a "model not found" error, check
// https://ai.google.dev/gemini-api/docs/get-started for the current
// name and set GEMINI_MODEL in .env.local — no code change needed.
const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-3.5-flash";

export async function extractProjectFromText(
  rawText: string
): Promise<ExtractedProject> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set in the environment");
  }

  // GoogleGenAI({}) reads GEMINI_API_KEY from process.env automatically.
  const ai = new GoogleGenAI({});

  const interaction = await ai.interactions.create({
    model: MODEL_NAME,
    input: INSTRUCTIONS + rawText,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: RESPONSE_JSON_SCHEMA,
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

  const result = ExtractedProjectSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `LLM response did not match expected schema: ${result.error.message}`
    );
  }

  return result.data;
}
