import prisma from '@/utils/prisma';

type RawDoc = Record<string, unknown> & { _id?: { $oid?: string } | string };

function normalizeId(id: unknown): string {
  if (!id) return '';
  if (typeof id === 'string') return id;
  if (typeof id === 'object' && id !== null && '$oid' in id) {
    return String((id as { $oid: string }).$oid);
  }
  return String(id);
}

export async function rawFindMany(
  collection: string,
  filter: Record<string, unknown> = {},
  options: { sort?: Record<string, 1 | -1>; limit?: number } = {}
): Promise<RawDoc[]> {
  const result = (await prisma.$runCommandRaw({
    find: collection,
    filter,
    ...(options.sort ? { sort: options.sort } : {}),
    ...(options.limit ? { limit: options.limit } : {}),
  })) as { cursor?: { firstBatch?: RawDoc[] } };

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
  await prisma.$runCommandRaw({
    update: collection,
    updates: [
      {
        q: filter,
        u: { $set: set },
        upsert: true,
        multi: false,
      },
    ],
  });
}
