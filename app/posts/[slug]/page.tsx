import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllPosts, getPostBySlug } from "@/lib/posts";

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  return { title: `${post.title} — Mohammed Thaqee` };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  return (
    <main className="flex-1">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link
          href="/posts"
          className="text-sm font-mono text-graphite hover:text-signal transition-colors"
        >
          &larr; all posts
        </Link>

        <header className="mt-6 mb-10">
          <h1 className="text-2xl font-semibold text-ink">{post.title}</h1>
          {post.techTags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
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
        </header>

        <div className="text-ink leading-relaxed whitespace-pre-wrap">
          {post.bodyMarkdown}
        </div>
      </div>
    </main>
  );
}
