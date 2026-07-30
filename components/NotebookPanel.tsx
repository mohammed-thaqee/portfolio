"use client";

import { useState } from "react";
import type { Project } from "@/lib/types";

type CellState = "idle" | "running" | "done";

function NotebookCell({ project }: { project: Project }) {
  const [state, setState] = useState<CellState>("idle");

  function runCell() {
    if (state !== "idle") return;
    setState("running");
    setTimeout(() => setState("done"), 700);
  }

  const codeText = [
    `# ${project.title}`,
    `tags = ${JSON.stringify(project.techTags)}`,
    ``,
    `def summarize():`,
    `    return "${project.recruiterSummary.replace(/"/g, '\\"')}"`,
    ``,
    `summarize()`,
  ].join("\n");

  return (
    <div className="mb-8 border border-hairline/30 rounded-lg overflow-hidden">
      {/* Markdown cell */}
      <div className="px-5 py-4 bg-paper/5">
        <h3 className="text-paper font-semibold text-lg">{project.title}</h3>
        {project.narrativeMarkdown && (
          <p className="mt-2 text-hairline leading-relaxed whitespace-pre-wrap">
            {project.narrativeMarkdown}
          </p>
        )}
      </div>

      {/* Code cell */}
      <div className="border-t border-hairline/30">
        <div className="flex items-stretch">
          <div className="px-3 py-3 text-xs font-mono text-hairline/50 shrink-0 select-none">
            In&nbsp;[{state === "idle" ? " " : state === "running" ? "*" : "1"}]:
          </div>
          <pre className="flex-1 px-2 py-3 font-mono text-sm text-paper overflow-x-auto whitespace-pre-wrap">
            {codeText}
          </pre>
        </div>

        {state === "idle" && (
          <button
            onClick={runCell}
            className="mx-3 mb-3 text-xs font-mono px-3 py-1.5 border border-signal text-signal rounded hover:bg-signal hover:text-paper transition-colors"
          >
            Run &#9654;
          </button>
        )}

        {state === "running" && (
          <div className="mx-3 mb-3 text-xs font-mono text-hairline/60">
            running...
          </div>
        )}

        {state === "done" && (
          <div className="flex items-stretch border-t border-hairline/20">
            <div className="px-3 py-3 text-xs font-mono text-hairline/50 shrink-0 select-none">
              Out[1]:
            </div>
            <div className="flex-1 px-2 py-3 font-mono text-sm text-hairline">
              &apos;{project.recruiterSummary}&apos;
              {project.bulletPoints.length > 0 && (
                <div className="mt-2 text-xs text-hairline/70">
                  {project.bulletPoints.map((b, i) => (
                    <div key={i}>&gt;&gt; {b}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function NotebookPanel({ projects }: { projects: Project[] }) {
  if (projects.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center font-mono text-hairline">
        <p>No ML projects yet.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6">
      <div className="max-w-3xl mx-auto">
        {projects.map((project) => (
          <NotebookCell key={project.id} project={project} />
        ))}
      </div>
    </div>
  );
}
