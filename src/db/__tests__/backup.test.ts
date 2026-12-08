import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { exportFullBackupJson, importFullBackupJson, validateBackupPayload } from "../backup";
import { createDatabase } from "../schema";
import { resetToEmptyFarm, seedDemoFarm } from "../seedDemo";

const dbs: ReturnType<typeof createDatabase>[] = [];

function makeDb() {
  const instance = createDatabase(`backup-test-${Math.random().toString(36).slice(2, 8)}`);
  dbs.push(instance);
  return instance;
}

afterEach(async () => {
  while (dbs.length > 0) {
    const item = dbs.pop();
    if (item) await item.delete();
  }
});

describe("Full JSON backup & restore", () => {
  it("exports and restores every table accurately after reset", async () => {
    const db = makeDb();
    await seedDemoFarm(db);

    const origPlots = await db.plots.count();
    const origTx = await db.transactions.count();
    const origDebts = await db.debts.count();
    const origWorkers = await db.workers.count();

    const json = await exportFullBackupJson(db);
    await resetToEmptyFarm(db);
    expect(await db.plots.count()).toBe(0);

    const result = await importFullBackupJson(db, json);
    expect(result.plotsCount).toBe(origPlots);
    expect(result.transactionsCount).toBe(origTx);
    expect(await db.plots.count()).toBe(origPlots);
    expect(await db.transactions.count()).toBe(origTx);
    expect(await db.debts.count()).toBe(origDebts);
    expect(await db.workers.count()).toBe(origWorkers);
  });

  it("accepts both CalsFarm and legacy RaiKhum backup formats while rejecting malformed files", async () => {
    expect(() => validateBackupPayload({ app: "Other", schemaVersion: 1 })).toThrow();
    expect(() => validateBackupPayload({ app: "CalsFarm", schemaVersion: 99 })).toThrow();
    expect(() =>
      validateBackupPayload({ app: "RaiKhum", schemaVersion: 1, exportedAt: "", data: { plots: [] } })
    ).not.toThrow();
    const db = makeDb();
    await expect(importFullBackupJson(db, "{not-valid-json")).rejects.toThrow();
  });
});
