import type { ReactNode } from "react";
import { Logo } from "./Logo";

/** Logo on the left; each screen supplies its own right-hand content. */
export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Logo />
      {children}
    </header>
  );
}
