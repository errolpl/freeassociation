import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";

/** Headings and words. */
export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
  variable: "--font-space-grotesk",
});

/** UI text. */
export const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-inter",
});

/** Timers, numbers, labels. */
export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

export const fontVariables = [
  spaceGrotesk.variable,
  inter.variable,
  jetbrainsMono.variable,
].join(" ");
