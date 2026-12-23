import {
  and,
  apiKey,
  createDBD1,
  desc,
  eq,
  gt,
  isNull,
  or,
} from '@freecrawl/db-d1';
import type { AppContext } from '@/lib/context';

const PREFIX = 'fc_';
const START_LENGTH = 8;

export const isApiKey = (token: string) => token.startsWith(PREFIX);

const nowIso = () => new Date().toISOString();

async function hashKey(key: string) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(key),
  );
  return Buffer.from(digest).toString('hex');
}

/** Runs before the D1 middleware, so it opens its own client. */
const db = (c: AppContext) => createDBD1(c.env.DB_V0);

/** Returns the key's id when it exists, is enabled and has not expired. */
export async function verifyApiKey(c: AppContext, key: string) {
  const [row] = await db(c)
    .select({ id: apiKey.id })
    .from(apiKey)
    .where(
      and(
        eq(apiKey.keyHash, await hashKey(key)),
        eq(apiKey.enabled, true),
        or(isNull(apiKey.expiresAt), gt(apiKey.expiresAt, nowIso())),
      ),
    )
    .limit(1);
  if (!row) {
    return null;
  }

  c.executionCtx.waitUntil(
    db(c)
      .update(apiKey)
      .set({ lastRequest: nowIso() })
      .where(eq(apiKey.id, row.id))
      .run(),
  );
  return row.id;
}

export const listApiKeys = (c: AppContext) =>
  db(c)
    .select({
      id: apiKey.id,
      name: apiKey.name,
      start: apiKey.start,
      enabled: apiKey.enabled,
      expiresAt: apiKey.expiresAt,
      lastRequest: apiKey.lastRequest,
    })
    .from(apiKey)
    .orderBy(desc(apiKey.createdAt));

/** The only time the full key is available. `expiresIn` is in seconds. */
export async function createApiKey(
  c: AppContext,
  { name, expiresIn }: { name?: string; expiresIn?: number },
) {
  const random = crypto.getRandomValues(new Uint8Array(32));
  const key = PREFIX + Buffer.from(random).toString('base64url');
  const id = crypto.randomUUID();
  await db(c)
    .insert(apiKey)
    .values({
      id,
      name,
      start: key.slice(0, START_LENGTH),
      keyHash: await hashKey(key),
      createdAt: nowIso(),
      expiresAt: expiresIn
        ? new Date(Date.now() + expiresIn * 1000).toISOString()
        : null,
    });
  return { id, key };
}

export async function updateApiKey(
  c: AppContext,
  id: string,
  changes: { name?: string; enabled?: boolean },
) {
  const rows = await db(c)
    .update(apiKey)
    .set(changes)
    .where(eq(apiKey.id, id))
    .returning({ id: apiKey.id });
  return rows[0];
}

export async function deleteApiKey(c: AppContext, id: string) {
  const rows = await db(c)
    .delete(apiKey)
    .where(eq(apiKey.id, id))
    .returning({ id: apiKey.id });
  return rows[0];
}
