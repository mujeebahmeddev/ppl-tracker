import "fake-indexeddb/auto";
import { beforeEach } from "vitest";
import { getDb } from "@/lib/db";

beforeEach(async () => {
  const db = getDb();
  await Promise.all(db.tables.map((t) => t.clear()));
});
