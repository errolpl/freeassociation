"use client";

import { useEffect } from "react";
import { requestPersistentStorage } from "@/lib/db";

/** Asks the browser to keep IndexedDB data (reduces eviction risk). Renders nothing. */
export function StoragePersist() {
  useEffect(() => {
    void requestPersistentStorage();
  }, []);
  return null;
}
