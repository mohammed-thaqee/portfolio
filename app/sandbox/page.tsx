import { getAllProjects } from "@/lib/projects";
import { getAllPosts } from "@/lib/posts";
import { ModeSwitchLink } from "@/components/ModeSwitchLink";
import { Terminal } from "@/components/Terminal";

export default async function Sandbox() {
  const [projects, posts] = await Promise.all([getAllProjects(), getAllPosts()]);

  return (
    <main className="flex-1 flex flex-col bg-void">
      <div className="px-6 pt-6">
        <ModeSwitchLink variant="dark" />
      </div>
      <Terminal projects={projects} posts={posts} />
    </main>
  );
}
