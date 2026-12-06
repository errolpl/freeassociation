import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="Free Association — home"
      className="rounded-btn font-display text-[22px] font-bold tracking-[-0.02em] text-text no-underline"
    >
      FREE<span className="text-accent">/</span>ASSOC
    </Link>
  );
}
