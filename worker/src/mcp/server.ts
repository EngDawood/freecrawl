import {
  McpServer,
  type RegisteredTool,
} from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createRouterClient } from '@orpc/server';
import type { ORPCContext } from '@/lib/context';
import { isTestKeyId } from '@/lib/test-key';
import { router } from '@/routers';
import { registerBrowserTools } from './tools/browser';
import { registerLinksTools } from './tools/links';
import { registerLogsTools } from './tools/logs';
import { registerReadTools } from './tools/read';

export type OnToolCall = (tool: string, ok: boolean) => void;

/** Makes every tool registered after this report how each call ended. */
function reportCalls(server: McpServer, onCall: OnToolCall) {
  const register = server.registerTool.bind(server) as (
    name: string,
    config: unknown,
    handler: (...args: unknown[]) => Promise<CallToolResult>,
  ) => RegisteredTool;
  const reporting: typeof register = (name, config, handler) =>
    register(name, config, async (...args) => {
      let ok = false;
      try {
        const result = await handler(...args);
        ok = !result.isError;
        return result;
      } finally {
        onCall(name, ok);
      }
    });
  server.registerTool = reporting as typeof server.registerTool;
}

/**
 * Builds a per-request MCP server whose tools call the oRPC router in-process,
 * so auth, rate limiting, caching and activity logs match the HTTP API.
 */
export function createMcpServer(context: ORPCContext, onCall: OnToolCall) {
  const client = createRouterClient(router, { context });
  const server = new McpServer(
    { name: 'freecrawl-mcp-server', version: '0.0.1' },
    {
      instructions:
        "Freecrawl searches and reads the web. Use search_web to find pages, read_url for page content (fast, try it first), scrape_page when a page needs JavaScript or a screenshot, extract_links for the links on a page, map_site to list a site's URLs, and the *_log tools to review past requests.",
    },
  );

  reportCalls(server, onCall);
  registerReadTools(server, client);
  registerLinksTools(server, client);
  if (!isTestKeyId(context.var.apiKeyId)) {
    registerLogsTools(server, client);
  }
  registerBrowserTools(server);

  return server;
}
