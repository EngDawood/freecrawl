/** Setup snippets for clients. `token` may be a masked key. */

export const mcpUrl = () => `${window.location.origin}/mcp`;

export const mcpConfig = (token: string) =>
  JSON.stringify(
    {
      mcpServers: {
        freecrawl: {
          type: 'http',
          url: mcpUrl(),
          headers: { Authorization: `Bearer ${token}` },
        },
      },
    },
    null,
    2,
  );

export const claudeCodeCommand = (token: string) =>
  `claude mcp add --transport http freecrawl ${mcpUrl()} --header "Authorization: Bearer ${token}"`;

export const curlCommand = (token: string) =>
  `curl -H "Authorization: Bearer ${token}" "${window.location.origin}/read?url=example.com"`;

export const isUsable = (key: { enabled: boolean; expiresAt: string | null }) =>
  key.enabled && !(key.expiresAt && new Date(key.expiresAt) < new Date());
