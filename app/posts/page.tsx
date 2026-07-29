import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import { PostRow } from "@/components/PostRow";

export const metadata = {
  title: "Writing — Mohammed Thaqee",
};

export default async function PostsIndex() {
  const posts = await getAllPosts();

  return (
    <main className="flex-1">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <Link
          href="/recruiter"
          className="text-sm font-mono text-graphite hover:text-signal transition-colors"
        >
          &larr; home
        </Link>

        <header className="mt-6 mb-12">
          <h1 className="text-2xl font-semibold text-ink">Writing</h1>
        </header>

        {posts.length === 0 ? (
          <p className="text-graphite font-mono text-sm">No posts yet.</p>
        ) : (
          <section>
            {posts.map((post) => (
              <PostRow key={post.id} post={post} />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
