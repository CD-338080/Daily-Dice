import { Prisma } from '@prisma/client';
import prisma from '@/utils/prisma';

type RawDoc = Record<string, unknown> & { _id?: { $oid?: string } | string };
type JsonMap = Record<string, Prisma.InputJsonValue>;

function normalizeId(id: unknown): string {
  if (!id) return '';
  if (typeof id === 'string') return id;
  if (typeof id === 'object' && id !== null && '$oid' in id) {
    return String((id as { $oid: string }).$oid);
  }
  return String(id);
}

function toJsonMap(value: Record<string, unknown>): JsonMap {
  return value as JsonMap;
}

export async function rawFindMany(
  collection: string,
  filter: Record<string, unknown> = {},
  options: { sort?: Record<string, 1 | -1>; limit?: number } = {}
): Promise<RawDoc[]> {
  const command: Prisma.InputJsonObject = {
    find: collection,
    filter: toJsonMap(filter),
    ...(options.sort ? { sort: toJsonMap(options.sort) } : {}),
    ...(options.limit != null ? { limit: options.limit } : {}),
  };

  const result = (await prisma.$runCommandRaw(command)) as {
    cursor?: { firstBatch?: RawDoc[] };
  };

  return (result.cursor?.firstBatch ?? []).map((doc) => ({
    ...doc,
    _id: normalizeId(doc._id),
  }));
}

export async function rawFindOne(
  collection: string,
  filter: Record<string, unknown>
): Promise<RawDoc | null> {
  const rows = await rawFindMany(collection, filter, { limit: 1 });
  return rows[0] ?? null;
}

export async function rawUpsert(
  collection: string,
  filter: Record<string, unknown>,
  set: Record<string, unknown>
): Promise<void> {
  const command: Prisma.InputJsonObject = {
    update: collection,
    updates: [
      {
        q: toJsonMap(filter),
        u: { $set: toJsonMap(set) },
        upsert: true,
        multi: false,
      },
    ],
  };

  await prisma.$runCommandRaw(command);
}
