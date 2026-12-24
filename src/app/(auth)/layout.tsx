import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid-bg relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/10 via-transparent to-transparent" />
      <Link
        href="/"
        className="mb-8 flex items-center gap-2 text-lg font-bold"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand-icon.png" alt="" className="h-9 w-9 rounded-lg" />
        <span className="gradient-text">LahLah Card</span>
      </Link>
      <div className="relative w-full max-w-md">{children}</div>
      <p className="mt-8 text-xs text-muted-foreground">
        © {new Date().getFullYear()} LahLah Card. All rights reserved.
      </p>
    </div>
  );
}
