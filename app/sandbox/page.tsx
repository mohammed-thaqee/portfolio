import { ModeSwitchLink } from "@/components/ModeSwitchLink";

// Stub for now — the real CLI/notebook sandbox is built in Step 11.
// This exists so the landing page's "Explore" option isn't a dead link
// while that work is in progress.

export default function Sandbox() {
  return (
    <main className="flex-1 flex flex-col bg-void">
      <div className="max-w-3xl mx-auto px-6 py-16 w-full">
        <div className="mb-6">
          <ModeSwitchLink variant="dark" />
        </div>

        <div className="font-mono text-hairline">
          <p className="text-paper">$ sandbox --status</p>
          <p className="mt-2">Under construction. Check back soon.</p>
        </div>
      </div>
    </main>
  );
}
