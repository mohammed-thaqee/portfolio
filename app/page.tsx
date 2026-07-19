import { getAllProjects } from "@/lib/projects";
import { ProjectRow } from "@/components/ProjectRow";

export default async function Home() {
  const projects = await getAllProjects();

  return (
    <main className="flex-1">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <header className="mb-12">
          <h1 className="text-2xl font-semibold text-ink">
            Mohammed Thaqee
          </h1>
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
