# freecrawl plugin

Connects Claude Code to a [freecrawl](https://github.com/EngDawood/freecrawl) worker and teaches it which tool to use.

- **MCP server** `freecrawl`: `read_url`, `extract_links`, `scrape_page`, `search_web`, `map_site` and the request log tools.
- **Skill** `freecrawl-mcp`: how to pick a tool and read its result.
- **Skill** `freecrawl-api`: calling the same worker over HTTP from scripts and apps.

## Set up

1. Create a key on the worker's API Keys page: https://freecrawl.dawod.workers.dev/app/api-keys
2. Set it as `FREECRAWL_TOKEN` before starting Claude Code. It is sent as `Authorization: Bearer <key>`.

   PowerShell, saved for your user (open a new terminal afterwards):

   ```powershell
   [Environment]::SetEnvironmentVariable('FREECRAWL_TOKEN', [Net.NetworkCredential]::new('', (Read-Host 'API key' -AsSecureString)).Password, 'User')
   ```

   macOS or Linux, for the current terminal:

   ```bash
   read -rs FREECRAWL_TOKEN && export FREECRAWL_TOKEN
   ```

3. In Claude Code:

   ```text
   /plugin marketplace add EngDawood/freecrawl
   /plugin install freecrawl@freecrawl
   ```

Run `/mcp` to check the connection. A 401 or a missing variable means `FREECRAWL_TOKEN` is not set in the terminal that started Claude Code, or the key was disabled, deleted or has expired.

## Use another worker

The address is in `.mcp.json` and in both skills. For your own deployment, fork the repository and replace `https://freecrawl.dawod.workers.dev`.

MIT licensed.
