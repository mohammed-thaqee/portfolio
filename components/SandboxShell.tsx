"use client";

import { useState } from "react";
import type { Project, Post } from "@/lib/types";
import { Terminal } from "./Terminal";
import { NotebookPanel } from "./NotebookPanel";
import { filterMLProjects } from "@/lib/mlFilter";

type Tab = "notebook" | "cli" | "game";

const TABS: { id: Tab; label: string }[] = [
  { id: "notebook", label: "Notebook" },
  { id: "cli", label: "CLI" },
  { id: "game", label: "Game" },
];

function StubPanel({ label }: { label: string }) {
  return (
    <div className="flex-1 flex items-center justify-center font-mono text-hairline">
      <p>{label} — coming next.</p>
    </div>
  );
}

export function SandboxShell({
  projects,
  posts,
}: {
  projects: Project[];
  posts: Post[];
}) {
  const [activeTab, setActiveTab] = useState<Tab>("cli");

  return (
    <div className="flex-1 flex flex-col bg-void">
      <div
        className="flex gap-1 px-6 pt-2 border-b-2 border-paper/20"
        role="tablist"
        aria-label="Sandbox mode"
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`font-mono text-sm px-4 py-2 border-2 border-b-0 rounded-t-md transition-colors ${
              activeTab === tab.id
                ? "bg-void text-paper border-paper/40"
                : "bg-transparent text-hairline/60 border-transparent hover:text-hairline"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex flex-col" key={activeTab}>
        {activeTab === "cli" && <Terminal projects={projects} posts={posts} />}
        {activeTab === "notebook" && (
          <NotebookPanel projects={filterMLProjects(projects)} />
        )}
        {activeTab === "game" && <StubPanel label="Anomaly Hunter" />}
      </div>
    </div>
  );
}
