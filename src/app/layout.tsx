import type { Metadata } from "next";
import { StoragePersist } from "@/components/shell/StoragePersist";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Free Association",
    template: "%s · Free Association",
  },
  description: "Practice free association: one word, three associations, three rounds, five words.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full`}>
      <body className="min-h-full bg-bg text-text font-sans antialiased">
        <StoragePersist />
        <div className="mx-auto w-full max-w-[1216px] px-8 pt-6 pb-12">
          {children}
        </div>
      </body>
    </html>
  );
}
