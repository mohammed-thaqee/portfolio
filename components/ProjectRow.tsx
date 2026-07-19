import Link from "next/link";
import type { Project } from "@/lib/types";

export function ProjectRow({ project }: { project: Project }) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group block border-b border-hairline py-6 first:pt-0 last:border-b-0"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold text-ink group-hover:text-signal transition-colors">
          {project.title}
        </h2>
        <span className="hidden sm:inline text-sm text-graphite font-mono shrink-0">
          view &rarr;
        </span>
      </div>

      <p className="mt-2 text-graphite leading-relaxed max-w-2xl">
        {project.recruiterSummary}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap gap-2">
          {project.techTags.map((tag) => (
            <span
              key={tag}
              className="text-xs font-mono text-graphite border border-hairline rounded px-2 py-0.5"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
