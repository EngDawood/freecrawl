# freecrawl

100% free and full open-source edge Firecrawl alternative with better links extraction for agents.

Self-hosted web reading, scraping and search worker, with an HTTP API, an MCP server and a web app. Based on [Deepcrawl](https://github.com/lumpinif/deepcrawl) (MIT). Deployed to Cloudflare Workers in `jwt` auth mode.

## Layout

- `worker`: the worker. Config is in `wrangler.jsonc` (D1 `DB_V0`, two KV namespaces, Browser Rendering `BROWSER`, `AUTH_MODE=jwt`).
- `web`: the web app, a static Next.js export that the worker serves at `/app`. Its UI is ported from Deepcrawl's dashboard.
- `worker/packages/*`: workspace libraries the worker imports as `@freecrawl/*` and bundles.
- `skills/`: agent skills. `freecrawl-mcp` for using the MCP tools, `freecrawl-api` for calling the HTTP API, `freecrawl-dev` for changing and deploying the code.

## Usage

```bash
pnpm install
pnpm typecheck
pnpm build     # web app, then a dry-run worker bundle
pnpm migrate   # apply D1 migrations (needs CLOUDFLARE_API_TOKEN)
pnpm run deploy
```

Run `pnpm migrate` right after the first deploy: API keys need the `api_key` table, and the deploy creates the database.

`wrangler.jsonc` has no resource IDs, so the same config deploys to any Cloudflare account. Wrangler reuses the KV namespaces and D1 database the worker already has, and creates them if they are missing. If your login can reach several accounts, set `CLOUDFLARE_ACCOUNT_ID` to choose one: deploying to the wrong account creates a new, empty worker there.

Two Wrangler secrets are not stored in this repo. `MCP_OAUTH_PASSWORD` (24+ characters) is the password for the web app and for the MCP consent page:

```bash
cd worker
pnpm exec wrangler secret put JWT_SECRET
pnpm exec wrangler secret put MCP_OAUTH_PASSWORD
```

Clients send `Authorization: Bearer <token>`. The token is an API key made in the web app (`fc_...`, also accepted as `x-api-key`), or an HS256 JWT signed with `JWT_SECRET` and carrying `sub`, `iat` and `exp`.

## Web app

Open the worker's URL (it redirects to `/app`) and log in with `MCP_OAUTH_PASSWORD`. The login lasts 7 days.

- **Playground**: Get Markdown, Read URL, Extract Links, Scrape Page, Search Web and Map Site, each with its options and a code snippet.
- **Logs**: past read and links requests from the app, API keys and MCP. Scrape, search and map are not logged.
- **API Keys**: create, rename, disable or delete keys. Only a hash is stored, so a key is shown once.

Light, dark and system themes are in the header and the menu. Arabic text uses IBM Plex Sans Arabic (OFL-1.1), bundled with the app.

Logging is on (`ENABLE_ACTIVITY_LOGS` in `worker/wrangler.jsonc`), so requested URLs and their results are stored in D1. Set it to `false` to stop storing them.

## Firecrawl-compatible API

`POST /v1/scrape`, `/v1/search` and `/v1/map` accept Firecrawl v1 requests and run in a real browser through Cloudflare Browser Rendering. Point a Firecrawl SDK at this worker and use an API key from the web app. The same features are MCP tools at `/mcp`: `scrape_page`, `search_web`, `map_site`.

Search reads Bing's result page. English queries work. In local tests Bing answered an Arabic query with unrelated pages, so check Arabic results before relying on them.

`/read` and `/links` use a plain fetch and no browser quota, so prefer them for pages that do not need JavaScript.

## Names kept from Deepcrawl

In the original deployment (`freecrawl.dawod.workers.dev`), the D1 database (`DEEPCRAWL_API_DB`) and KV namespaces keep their old names because they hold existing data. New deployments get `freecrawl-…` names. The `deepcrawl.dev` addresses in the code belong to the upstream project.

## Future features

- **PDF reading, including Arabic.** Not supported today: `/read` returns an error and `/v1/scrape` returns empty content. Tests in December 2026 found that extracting the text layer is not enough for Arabic:
  - Cloudflare `ai/tomarkdown` and `unpdf` both returned reversed text for an Arabic PDF made by Chrome. `ai/tomarkdown` returned nothing for a scanned one.
  - An Arabic journal PDF made by Word has a damaged text layer, so `unpdf` and `pdftotext` both read wrong letters (`الصمود` became `الصاألك`). `ai/tomarkdown` was not tested on that file.
  - Next idea, untested: render each page to an image and have a vision model transcribe it.

Upstream project: MIT licensed, see `LICENSE`. `worker/src/firecrawl` is adapted from [workers-firecrawl](https://github.com/G4brym/workers-firecrawl), also MIT, see `worker/src/firecrawl/LICENSE`.
