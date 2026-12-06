import type { Metadata } from "next";
import { Suspense } from "react";
import { SessionDetail } from "@/components/session/SessionDetail";

export const metadata: Metadata = { title: "Session" };

// Sessions live in the browser (IndexedDB), so the detail view is a client
// component that reads the id with useParams.
export default function SessionPage() {
  return (
    <Suspense>
      <SessionDetail />
    </Suspense>
  );
}
