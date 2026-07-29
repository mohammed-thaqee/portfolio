import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllProjects, getProjectBySlug } from "@/lib/projects";

// Pre-render every known project slug at build time — this is what
// makes the recruiter path fast and fully crawlable (view-source shows
// complete content, no client-side fetch waterfall).
export async function generateStaticParams() {
  const projects = await getAllProjects();
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) return {};
  return {
    title: `${project.title} — Mohammed Thaqee`,
    description: project.recruiterSummary,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  return (
    <main className="flex-1">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link
          href="/recruiter"
          className="text-sm font-mono text-graphite hover:text-signal transition-colors"
        >
          &larr; all projects
        </Link>

        <header className="mt-6 mb-10">
          <h1 className="text-2xl font-semibold text-ink">{project.title}</h1>
          <p className="mt-3 text-graphite leading-relaxed max-w-2xl">
            {project.recruiterSummary}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {project.techTags.map((tag) => (
              <span
                key={tag}
                className="text-xs font-mono text-graphite border border-hairline rounded px-2 py-0.5"
              >
                {tag}
              </span>
            ))}
          </div>
        </header>

        {project.bulletPoints.length > 0 && (
          <section className="mb-10">
            <h2 className="text-sm font-mono text-graphite uppercase tracking-wide mb-3">
              Highlights
            </h2>
            <ul className="space-y-3">
              {project.bulletPoints.map((point, i) => (
                <li key={i} className="flex gap-3 text-ink leading-relaxed">
                  <span className="text-signal font-mono shrink-0">&#8226;</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {project.narrativeMarkdown && (
          <section className="mb-10">
            <h2 className="text-sm font-mono text-graphite uppercase tracking-wide mb-3">
              Overview
            </h2>
            <p className="text-ink leading-relaxed whitespace-pre-wrap">
              {project.narrativeMarkdown}
            </p>
          </section>
        )}

        {project.codeSnippets.length > 0 && (
          <section>
            <h2 className="text-sm font-mono text-graphite uppercase tracking-wide mb-3">
              Code
            </h2>
            <div className="space-y-4">
              {project.codeSnippets.map((snippet, i) => (
                <pre
                  key={i}
                  className="text-sm font-mono bg-ink text-paper rounded p-4 overflow-x-auto"
                >
                  <code>{snippet.code}</code>
                </pre>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
