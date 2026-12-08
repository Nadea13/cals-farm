import type { BaseEntity } from "../types";

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createMeta(id?: string): BaseEntity {
  const now = new Date().toISOString();
  return {
    id: id ?? generateId(),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    syncStatus: "local_only",
  };
}

export function touchMeta<T extends BaseEntity>(entity: T): T {
  return {
    ...entity,
    updatedAt: new Date().toISOString(),
  };
}

export function softDeleteMeta<T extends BaseEntity>(entity: T): T {
  const now = new Date().toISOString();
  return {
    ...entity,
    updatedAt: now,
    deletedAt: now,
  };
}

export function isNotDeleted<T extends BaseEntity>(entity: T | undefined | null): entity is T {
  return Boolean(entity && !entity.deletedAt);
}
