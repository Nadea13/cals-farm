import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { createDatabase } from "../schema";
import { ensureSeeded, resetToEmptyFarm, seedDemoFarm } from "../seedDemo";

const createdDbs: ReturnType<typeof createDatabase>[] = [];

function makeTestDb(name: string) {
  const testDb = createDatabase(`test-${name}-${Math.random().toString(36).slice(2, 8)}`);
  createdDbs.push(testDb);
  return testDb;
}

afterEach(async () => {
  while (createdDbs.length > 0) {
    const db = createdDbs.pop();
    if (db) await db.delete();
  }
});

describe("Clean initialization & optional demo farm", () => {
  it("initializes a clean non-demo farm once and avoids duplicate seeding", async () => {
    const db = makeTestDb("seed");
    await ensureSeeded(db);
    // Calling ensureSeeded a second time should be idempotent
    await ensureSeeded(db);

    const profiles = await db.farmProfile.toArray();
    expect(profiles).toHaveLength(1);
    expect(profiles[0].isDemo).toBe(false);
    expect(profiles[0].province).toBe("กรุงเทพมหานคร");
    expect(await db.plots.count()).toBe(0);
    expect(await db.cycles.count()).toBe(0);
    expect(await db.transactions.count()).toBe(0);
  });

  it("loads optional demo farm on demand and resets cleanly to an empty farm", async () => {
    const db = makeTestDb("reset");
    await seedDemoFarm(db);

    const profiles = await db.farmProfile.toArray();
    expect(profiles).toHaveLength(1);
    expect(profiles[0].isDemo).toBe(true);

    const demoPlots = await db.plots.toArray();
    expect(demoPlots).toHaveLength(3);
    for (const plot of demoPlots) {
      expect(plot.boundaryPoints?.length ?? 0).toBeGreaterThanOrEqual(3);
    }
    expect(await db.cycles.count()).toBe(4);
    expect(await db.inventoryItems.count()).toBe(4);
    expect(await db.debts.count()).toBe(2);
    expect(await db.workers.count()).toBe(2);
    expect(await db.transactions.count()).toBeGreaterThan(10);

    const emptyProfile = await resetToEmptyFarm(db);
    expect(emptyProfile.isDemo).toBe(false);
    expect(emptyProfile.province).toBe("กรุงเทพมหานคร");
    expect(await db.farmProfile.count()).toBe(1);
    expect(await db.plots.count()).toBe(0);
    expect(await db.cycles.count()).toBe(0);
    expect(await db.transactions.count()).toBe(0);
    expect(await db.inventoryItems.count()).toBe(0);
    expect(await db.debts.count()).toBe(0);
    expect(await db.workers.count()).toBe(0);
  });
});
