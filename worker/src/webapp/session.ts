import {
  and,
  appSession,
  createDBD1,
  desc,
  eq,
  gt,
  lt,
  ne,
} from '@freecrawl/db-d1';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sign, verify } from 'hono/jwt';
import type { AppContext } from '@/lib/context';

/**
 * Logins of the web app. The cookie is a JWT without `sub`, so it is rejected
 * as an API bearer. Its `jti` names a row in D1, so a login can be ended from
 * another browser.
 */

const COOKIE = 'freecrawl_app';
const LOGIN_TTL_S = 7 * 24 * 60 * 60;

const db = (c: AppContext) => createDBD1(c.env.DB_V0);
const nowIso = () => new Date().toISOString();

export async function startSession(c: AppContext) {
  const id = crypto.randomUUID();
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + LOGIN_TTL_S;
  await db(c).delete(appSession).where(lt(appSession.expiresAt, nowIso()));
  await db(c)
    .insert(appSession)
    .values({
      id,
      createdAt: nowIso(),
      expiresAt: new Date(exp * 1000).toISOString(),
    });
  const cookie = await sign(
    { use: 'app', jti: id, iat, exp },
    c.env.JWT_SECRET,
    'HS256',
  );
  setCookie(c, COOKIE, cookie, {
    path: '/app',
    httpOnly: true,
    sameSite: 'Strict',
    secure: new URL(c.req.url).protocol === 'https:',
    maxAge: LOGIN_TTL_S,
  });
}

async function cookieSessionId(c: AppContext) {
  const cookie = getCookie(c, COOKIE);
  if (!cookie) {
    return null;
  }
  try {
    const payload = await verify(cookie, c.env.JWT_SECRET, { alg: 'HS256' });
    return payload.use === 'app' && typeof payload.jti === 'string'
      ? payload.jti
      : null;
  } catch {
    return null;
  }
}

/** Id of this browser's login, or null when it has none. */
export async function currentSession(c: AppContext) {
  const id = await cookieSessionId(c);
  if (!id) {
    return null;
  }
  const [row] = await db(c)
    .select({ id: appSession.id })
    .from(appSession)
    .where(and(eq(appSession.id, id), gt(appSession.expiresAt, nowIso())));
  return row?.id ?? null;
}

export async function endSession(c: AppContext) {
  const id = await cookieSessionId(c);
  deleteCookie(c, COOKIE, { path: '/app' });
  if (id) {
    await db(c).delete(appSession).where(eq(appSession.id, id));
  }
}

export async function listSessions(c: AppContext) {
  const current = await currentSession(c);
  const rows = await db(c)
    .select()
    .from(appSession)
    .where(gt(appSession.expiresAt, nowIso()))
    .orderBy(desc(appSession.createdAt));
  // The id stays here: the page only needs to know which one it is.
  return rows.map(({ id, createdAt }) => ({
    createdAt,
    current: id === current,
  }));
}

export async function endOtherSessions(c: AppContext) {
  const current = await currentSession(c);
  if (current) {
    await db(c).delete(appSession).where(ne(appSession.id, current));
  }
}
