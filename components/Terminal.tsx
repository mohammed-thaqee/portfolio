"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Project, Post } from "@/lib/types";

type Line = { type: "input" | "output" | "error"; text: string };

const PROMPT = "guest@portfolio:~$";
const COMMANDS = ["help", "about", "ls", "cat", "clear", "exit"];

function formatProject(p: Project): string {
  const lines = [
    `title: ${p.title}`,
    `tags:  ${p.techTags.join(", ")}`,
    "",
    p.recruiterSummary,
    "",
    "-- highlights --",
    ...p.bulletPoints.map((b) => `  * ${b}`),
  ];
  if (p.narrativeMarkdown) {
    lines.push("", "-- overview --", p.narrativeMarkdown);
  }
  return lines.join("\n");
}

function formatPost(p: Post): string {
  const lines = [`title: ${p.title}`];
  if (p.techTags.length > 0) lines.push(`tags:  ${p.techTags.join(", ")}`);
  lines.push("", p.bodyMarkdown);
  return lines.join("\n");
}

export function Terminal({
  projects,
  posts,
}: {
  projects: Project[];
  posts: Post[];
}) {
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>([
    { type: "output", text: "portfolio sandbox v1 — type 'help' to get started" },
  ]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lines]);

  function focusInput() {
    inputRef.current?.focus();
  }

  function runCommand(raw: string) {
    const trimmed = raw.trim();
    const newLines: Line[] = [{ type: "input", text: `${PROMPT} ${raw}` }];

    if (trimmed === "") {
      setLines((prev) => [...prev, ...newLines]);
      return;
    }

    const [cmd, ...args] = trimmed.split(/\s+/);
    const lower = cmd.toLowerCase();

    if (lower === "help") {
      newLines.push({
        type: "output",
        text: [
          "available commands:",
          "  help              show this list",
          "  about             who is this",
          "  ls                list categories",
          "  ls projects       list all projects",
          "  ls posts          list all posts",
          "  cat <slug>        view a project or post",
          "  clear             clear the screen",
          "  exit              back to mode select",
        ].join("\n"),
      });
    } else if (lower === "about" || lower === "whoami") {
      newLines.push({
        type: "output",
        text: "Mohammed Thaqee — systems engineering & full-stack development.\nSame content as the recruiter path, different clothes.",
      });
    } else if (lower === "clear") {
      setLines([]);
      return;
    } else if (lower === "exit") {
      newLines.push({ type: "output", text: "returning to mode select..." });
      setLines((prev) => [...prev, ...newLines]);
      setTimeout(() => router.push("/"), 400);
      return;
    } else if (lower === "ls") {
      if (args.length === 0) {
        newLines.push({ type: "output", text: "projects/\nposts/" });
      } else if (args[0] === "projects") {
        newLines.push({
          type: "output",
          text:
            projects.length === 0
              ? "(no projects yet)"
              : projects.map((p) => `${p.slug.padEnd(32)} ${p.title}`).join("\n"),
        });
      } else if (args[0] === "posts") {
        newLines.push({
          type: "output",
          text:
            posts.length === 0
              ? "(no posts yet)"
              : posts.map((p) => `${p.slug.padEnd(32)} ${p.title}`).join("\n"),
        });
      } else {
        newLines.push({ type: "error", text: `ls: ${args[0]}: no such directory` });
      }
    } else if (lower === "cat") {
      if (args.length === 0) {
        newLines.push({ type: "error", text: "cat: missing argument. usage: cat <slug>" });
      } else {
        const slug = args[0];
        const project = projects.find((p) => p.slug === slug);
        const post = posts.find((p) => p.slug === slug);
        if (project) {
          newLines.push({ type: "output", text: formatProject(project) });
        } else if (post) {
          newLines.push({ type: "output", text: formatPost(post) });
        } else {
          newLines.push({ type: "error", text: `cat: ${slug}: no such file` });
        }
      }
    } else {
      newLines.push({
        type: "error",
        text: `command not found: ${cmd}. type 'help' for available commands.`,
      });
    }

    setLines((prev) => [...prev, ...newLines]);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      const command = input;
      if (command.trim() !== "") {
        setHistory((prev) => [...prev, command]);
      }
      setHistoryIndex(null);
      setInput("");
      runCommand(command);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIndex =
        historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInput(history[nextIndex]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex === null) return;
      const nextIndex = historyIndex + 1;
      if (nextIndex >= history.length) {
        setHistoryIndex(null);
        setInput("");
      } else {
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex]);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const partial = input.trim().toLowerCase();
      if (partial === "") return;
      const match = COMMANDS.find((c) => c.startsWith(partial));
      if (match) setInput(match + " ");
    }
  }

  return (
    <div
      className="flex-1 bg-void font-mono text-sm text-paper p-6 overflow-y-auto cursor-text"
      onClick={focusInput}
      role="log"
      aria-live="polite"
      aria-label="Sandbox terminal — type commands to explore projects and posts"
    >
      {lines.map((line, i) => (
        <div
          key={i}
          className={
            line.type === "error"
              ? "text-red-400 whitespace-pre-wrap"
              : line.type === "input"
              ? "text-hairline whitespace-pre-wrap"
              : "text-paper whitespace-pre-wrap"
          }
        >
          {line.text}
        </div>
      ))}

      <div className="flex items-center gap-2 mt-1">
        <span className="text-hairline shrink-0">{PROMPT}</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus
          spellCheck={false}
          autoComplete="off"
          aria-label="Terminal command input"
          className="flex-1 bg-transparent outline-none border-none text-paper font-mono"
        />
      </div>

      <div ref={bottomRef} />
    </div>
  );
}
