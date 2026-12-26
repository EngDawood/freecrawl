import {
  and,
  createDBD1,
  desc,
  eq,
  gte,
  lt,
  sql,
  toolUsage,
} from '@freecrawl/db-d1';
import { createMiddleware } from 'hono/factory';
import type { AppBindings, AppContext } from '@/lib/context';
import { logError } from '@/utils/loggers';

/** Counts tool calls for the Usage page, over MCP and HTTP alike. */

export const USAGE_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Clients that have no API key: the web app, and OAuth or signed JWTs. */
const APP_CLIENT = 'app';
const JWT_CLIENT = 'jwt';

/** HTTP routes count as the MCP tool that does the same. */
const HTTP_ROUTE =
  /^(?:\/app\/api)?(?:\/rpc)?\/(read|links|v1\/scrape|v1\/search|v1\/map)(?:\/(?:getMarkdown|readUrl|getLinks|extractLinks))?$/;
const HTTP_TOOLS: Record<string, string> = {
  read: 'read_url',
  links: 'extract_links',
  'v1/scrape': 'scrape_page',
  'v1/search': 'search_web',
  'v1/map': 'map_site',
};

const dayBefore = (days: number) =>
  new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10);

let prunedOn = '';

async function write(c: AppContext, tool: string, ok: boolean) {
  const db = createDBD1(c.env.DB_V0);
  const day = dayBefore(0);
  const clientId =
    c.get('apiKeyId') ??
    (c.req.path.startsWith('/app/') ? APP_CLIENT : JWT_CLIENT);
  await db
    .insert(toolUsage)
    .values({ day, clientId, tool, ok: ok ? 1 : 0, errors: ok ? 0 : 1 })
    .onConflictDoUpdate({
      target: [toolUsage.day, toolUsage.clientId, toolUsage.tool],
      set: {
        ok: sql`${toolUsage.ok} + excluded.ok`,
        errors: sql`${toolUsage.errors} + excluded.errors`,
      },
    });
  if (prunedOn !== day) {
    await db.delete(toolUsage).where(lt(toolUsage.day, dayBefore(USAGE_DAYS)));
    prunedOn = day;
  }
}

/** Runs after the answer. A lost count is not a failed call. */
export function recordUsage(c: AppContext, tool: string, ok: boolean) {
  c.executionCtx.waitUntil(
    write(c, tool, ok).catch((error) => logError('Usage not counted:', error)),
  );
}

export const usageMiddleware = createMiddleware<AppBindings>(
  async (c, next) => {
    await next();
    const route = HTTP_ROUTE.exec(c.req.path)?.[1];
    const tool = route && HTTP_TOOLS[route];
    // The web app's routes check their own login, after this middleware.
    if (
      tool &&
      ['GET', 'POST'].includes(c.req.method) &&
      c.res.status !== 401
    ) {
      recordUsage(c, tool, c.res.ok);
    }
  },
);

const totals = {
  ok: sql<number>`SUM(${toolUsage.ok})`,
  errors: sql<number>`SUM(${toolUsage.errors})`,
};
const busiestFirst = desc(sql`SUM(${toolUsage.ok} + ${toolUsage.errors})`);

const inPeriod = (days: number, clientId?: string) =>
  and(
    gte(toolUsage.day, dayBefore(days - 1)),
    clientId ? eq(toolUsage.clientId, clientId) : undefined,
  );

export const usageByClient = (c: AppContext, days: number, clientId?: string) =>
  createDBD1(c.env.DB_V0)
    .select({ id: toolUsage.clientId, ...totals })
    .from(toolUsage)
    .where(inPeriod(days, clientId))
    .groupBy(toolUsage.clientId)
    .orderBy(busiestFirst);

/** Counts for the last `days` days (UTC), with every day present. */
export async function readUsage(
  c: AppContext,
  days: number,
  clientId?: string,
) {
  const db = createDBD1(c.env.DB_V0);
  const where = inPeriod(days, clientId);
  const [perDay, tools, clients] = await Promise.all([
    db
      .select({ day: toolUsage.day, ...totals })
      .from(toolUsage)
      .where(where)
      .groupBy(toolUsage.day),
    db
      .select({ id: toolUsage.tool, ...totals })
      .from(toolUsage)
      .where(where)
      .groupBy(toolUsage.tool)
      .orderBy(busiestFirst),
    usageByClient(c, days, clientId),
  ]);
  const counted = new Map(perDay.map((row) => [row.day, row]));
  return {
    days: Array.from({ length: days }, (_, index) => {
      const day = dayBefore(days - 1 - index);
      return counted.get(day) ?? { day, ok: 0, errors: 0 };
    }),
    tools,
    clients,
  };
}
