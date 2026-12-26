'use client';

import Link from 'next/link';
import { useIsHydrated } from '@/hooks/use-hydrated';
import { curlCommand } from '@/lib/mcp-config';
import { CodeBlock, DashboardPage, DataTable, Section } from './blocks';

const ROUTES = [
  ['GET /read?url=', 'A page as Markdown.'],
  ['POST /read', 'A page as JSON: Markdown, metadata, optional HTML.'],
  ['GET /links?url=', 'The links on a page.'],
  ['POST /links', 'The same with options, such as a site map tree.'],
  ['POST /v1/scrape', 'A page opened in a real browser, with screenshots.'],
  ['POST /v1/search', 'Search results with the content of each page.'],
  ['POST /v1/map', 'The URLs of a site.'],
  ['GET /logs?id=', 'One past read or links request.'],
  ['POST /logs', 'Past read and links requests.'],
  ['GET /logs/export', 'The stored result of a past request.'],
  ['GET /docs', 'The full reference of the read, links and logs routes.'],
] as const;

export function RoutesPage() {
  // The example holds this server's address, which the static build lacks.
  const hydrated = useIsHydrated();
  return (
    <DashboardPage
      text="Use freecrawl from scripts and apps."
      title="API routes"
    >
      <Section
        text={
          <>
            Send an{' '}
            <Link className="underline underline-offset-3" href="/app/api-keys">
              API key
            </Link>{' '}
            as a Bearer token or as the x-api-key header.
          </>
        }
        title="Example"
      >
        {hydrated && <CodeBlock>{curlCommand('<API key>')}</CodeBlock>}
      </Section>
      <Section
        text="The /v1 routes accept Firecrawl v1 requests: give a Firecrawl SDK this server as its API URL."
        title="Routes"
      >
        <DataTable
          columns={[
            {
              title: 'Route',
              cell: ([route]) => (
                <code className="text-nowrap font-mono text-[13px] max-md:text-xs">
                  {route}
                </code>
              ),
            },
            {
              title: 'Returns',
              cell: ([, text]) => (
                <span className="text-muted-foreground">{text}</span>
              ),
            },
          ]}
          rowKey={([route]) => route}
          rows={[...ROUTES]}
        />
      </Section>
    </DashboardPage>
  );
}
