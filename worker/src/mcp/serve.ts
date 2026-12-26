import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { type AppContext, createContext } from '@/lib/context';
import { recordUsage } from '@/lib/usage';
import { createMcpServer } from './server';

/** Answers one MCP request (Streamable HTTP, stateless), counting its calls. */
export async function serveMcp(c: AppContext, request: Request) {
  const server = createMcpServer(
    await createContext({ context: c }),
    (tool, ok) => recordUsage(c, tool, ok),
  );
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}
