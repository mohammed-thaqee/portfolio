import Link from "next/link";
import type { Post } from "@/lib/types";

function excerpt(markdown: string, maxLength = 180): string {
  const stripped = markdown.replace(/[#*_`>-]/g, "").trim();
  if (stripped.length <= maxLength) return stripped;
  return stripped.slice(0, maxLength).trimEnd() + "…";
}

export function PostRow({ post }: { post: Post }) {
  return (
    <Link
      href={`/posts/${post.slug}`}
      className="group block border-b border-hairline py-6 first:pt-0 last:border-b-0"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold text-ink group-hover:text-signal transition-colors">
          {post.title}
        </h2>
        <span className="hidden sm:inline text-sm text-graphite font-mono shrink-0">
          read &rarr;
        </span>
      </div>

      <p className="mt-2 text-graphite leading-relaxed max-w-2xl">
        {excerpt(post.bodyMarkdown)}
      </p>

      {post.techTags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {post.techTags.map((tag) => (
            <span
              key={tag}
              className="text-xs font-mono text-graphite border border-hairline rounded px-2 py-0.5"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
