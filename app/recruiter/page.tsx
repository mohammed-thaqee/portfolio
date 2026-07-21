import Link from "next/link";
import { getAllProjects } from "@/lib/projects";
import { ProjectRow } from "@/components/ProjectRow";
import { ModeSwitchLink } from "@/components/ModeSwitchLink";

export default async function RecruiterHome() {
  const projects = await getAllProjects();

  return (
    <main className="flex-1">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="mb-6">
          <ModeSwitchLink />
        </div>

        <header className="mb-12">
          <div className="flex items-baseline justify-between">
            <h1 className="text-2xl font-semibold text-ink">
              Mohammed Thaqee
            </h1>
            <Link
              href="/posts"
              className="text-sm font-mono text-graphite hover:text-signal transition-colors"
            >
              writing &rarr;
            </Link>
          </div>
          <p className="mt-2 text-graphite">
            Systems engineering &amp; full-stack development.
          </p>
        </header>

        {projects.length === 0 ? (
          <p className="text-graphite font-mono text-sm">
            No projects yet.
          </p>
        ) : (
          <section>
            {projects.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
