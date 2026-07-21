import Link from "next/link";

export default function Landing() {
  return (
    <main className="flex-1 flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16">
        <h1 className="text-2xl font-semibold text-ink mb-2">
          Mohammed Thaqee
        </h1>
        <p className="text-graphite mb-12">Choose how you&apos;d like to look around.</p>

        <div className="w-full max-w-3xl grid sm:grid-cols-2 gap-4">
          <Link
            href="/recruiter"
            className="group border border-hairline rounded-lg p-8 bg-paper hover:border-signal transition-colors"
          >
            <h2 className="text-lg font-semibold text-ink group-hover:text-signal transition-colors">
              Recruiter
            </h2>
            <p className="mt-2 text-graphite leading-relaxed">
              Fast, scannable overview of projects and experience.
            </p>
            <span className="mt-4 inline-block text-sm font-mono text-graphite group-hover:text-signal transition-colors">
              enter &rarr;
            </span>
          </Link>

          <Link
            href="/sandbox"
            className="group border border-hairline rounded-lg p-8 bg-void hover:border-signal transition-colors"
          >
            <h2 className="text-lg font-semibold text-paper font-mono">
              Explore
            </h2>
            <p className="mt-2 text-hairline leading-relaxed">
              Interactive sandbox — terminal and notebook views of the same work.
            </p>
            <span className="mt-4 inline-block text-sm font-mono text-hairline group-hover:text-signal transition-colors">
              $ enter --mode=sandbox
            </span>
          </Link>
        </div>
      </div>
    </main>
  );
}
