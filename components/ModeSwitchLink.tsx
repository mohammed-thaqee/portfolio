import Link from "next/link";

export function ModeSwitchLink({ variant = "light" }: { variant?: "light" | "dark" }) {
  const colorClasses =
    variant === "dark"
      ? "text-hairline hover:text-signal"
      : "text-graphite hover:text-signal";

  return (
    <Link
      href="/"
      className={`text-sm font-mono transition-colors ${colorClasses}`}
    >
      &larr; switch mode
    </Link>
  );
}
