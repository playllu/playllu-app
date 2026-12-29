import Link from "next/link";

/** The pill that leads one step up: from a game to its city, from a city to all of them. */
export function BackLink({ href, testId, children }: { href: string; testId?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      data-testid={testId}
      className="inline-flex min-h-11 items-center rounded-pill border border-hairline-strong bg-ground/70 px-4 text-small font-bold text-oat no-underline hover:border-terracotta"
    >
      ← {children}
    </Link>
  );
}
