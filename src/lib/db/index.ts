import Dexie, { type EntityTable } from "dexie";
import type { Session } from "./types";

export const DB_NAME = "free-association";

export class AppDB extends Dexie {
  sessions!: EntityTable<Session, "id">;

  constructor(name: string = DB_NAME) {
    super(name);
    this.version(1).stores({
      sessions: "id, status, startedAt, completedAt, number",
    });
  }
}

/**
 * The app's database. Safe to import from client components: Dexie only
 * touches IndexedDB when a query runs, which happens in the browser.
 */
export const db = new AppDB();

/** Ask the browser not to evict our data. Called once on first load. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
