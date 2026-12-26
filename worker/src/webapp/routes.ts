import { Hono } from 'hono';
import firecrawl from '@/firecrawl/routes';
import {
  type AppBindings,
  type AppContext,
  createContext,
} from '@/lib/context';
import { rpcHandler } from '@/lib/orpc/rpc.handler';
import { ownerSession } from '@/lib/owner';
import { isConfigured, safeEqual } from '@/oauth/oauth';
import { resolveAuthMode } from '@/utils/auth-mode';
import { logError } from '@/utils/loggers';
import api from './api';
import { currentSession, endSession, startSession } from './session';

/**
 * Serves the static site built from `web/` at /app, gated by
 * MCP_OAUTH_PASSWORD. The login cookie only opens the /app/api routes below.
 */

const LOGIN_PATH = '/app/login';
const RPC_PREFIX = '/app/api/rpc';

export function isWebAppPath(path: string) {
  // `/` only redirects to `/app`.
  return path === '/' || path === '/app' || path.startsWith('/app/');
}

/** Serves a built file. Only scripts that are in the HTML get the nonce. */
async function servePage(c: AppContext) {
  const file = await c.env.ASSETS.fetch(c.req.raw);
  c.header('Cache-Control', 'no-store');
  if (!file.headers.get('Content-Type')?.startsWith('text/html')) {
    return c.newResponse(file.body, file);
  }

  const nonce = crypto.randomUUID();
  const html = new HTMLRewriter()
    .on('script', {
      element: (script) => {
        script.setAttribute('nonce', nonce);
      },
    })
    .transform(file);
  c.header(
    'Content-Security-Policy',
    [
      "default-src 'none'",
      `script-src 'self' 'nonce-${nonce}'`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' https: data: blob:", // Images in the Markdown preview
      "font-src 'self' data:",
      "connect-src 'self'",
      "form-action 'self'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
    ].join('; '),
  );
  return c.newResponse(html.body, html);
}

const webapp = new Hono<AppBindings>();

webapp.use('/app/*', async (c, next) => {
  if (resolveAuthMode(c.env.AUTH_MODE) !== 'jwt' || !isConfigured(c.env)) {
    return c.text(
      'The web app needs AUTH_MODE=jwt, JWT_SECRET and an MCP_OAUTH_PASSWORD of at least 24 characters.',
      503,
    );
  }
  // Browsers always send this header, so other sites cannot post here.
  const site = c.req.header('Sec-Fetch-Site');
  if (c.req.method !== 'GET' && site && site !== 'same-origin') {
    return c.json({ error: 'Cross-site request refused' }, 403);
  }
  return next();
});

webapp.get(LOGIN_PATH, async (c) =>
  (await currentSession(c)) ? c.redirect('/app') : servePage(c),
);

webapp.post(LOGIN_PATH, async (c) => {
  const body = await c.req.json().catch(() => null);
  const password: unknown = body?.password;
  if (
    typeof password !== 'string' ||
    !(await safeEqual(password, c.env.MCP_OAUTH_PASSWORD))
  ) {
    return c.json({ error: 'Incorrect password' }, 401);
  }

  try {
    await startSession(c);
  } catch (error) {
    logError('Login not stored:', error);
    return c.json(
      { error: 'The login could not be saved. Has `pnpm migrate` been run?' },
      503,
    );
  }
  return c.body(null, 204);
});

webapp.post('/app/logout', async (c) => {
  await endSession(c);
  return c.body(null, 204);
});

webapp.use('/app/api/*', async (c, next) => {
  if (!(await currentSession(c))) {
    return c.json({ error: 'Not logged in' }, 401);
  }
  c.set('session', ownerSession('app'));
  c.header('Cache-Control', 'no-store');
  return next();
});

/** The playground and logs pages use the same router as /rpc. */
webapp.use(`${RPC_PREFIX}/*`, async (c, next) => {
  const { matched, response } = await rpcHandler.handle(c.req.raw, {
    prefix: RPC_PREFIX,
    context: await createContext({ context: c }),
  });
  return matched ? c.newResponse(response.body, response) : next();
});

/** The browser operations: /app/api/v1/scrape, /search and /map. */
webapp.route('/app/api', firecrawl);

/** Keys, usage, sources and logins. */
webapp.route('/app/api', api);

webapp.all('/app/api/*', (c) => c.json({ error: 'Not found' }, 404));

for (const path of ['/app', '/app/*']) {
  webapp.get(path, async (c) =>
    (await currentSession(c)) ? servePage(c) : c.redirect(LOGIN_PATH),
  );
}

export default webapp;
