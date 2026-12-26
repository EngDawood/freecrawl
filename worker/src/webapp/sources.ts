import { findUrls, scrapePage } from '@/firecrawl/service';
import type { AppContext } from '@/lib/context';
import { ScrapeService } from '@/services/scrape/scrape.service';

/** What the tools get their pages from, each with a live test. */

const TEST_URL = 'https://example.com';
const TEST_QUERY = 'open source web crawler';

interface Source {
  name: string;
  title: string;
  description: string;
  note?: string;
  tools: string[];
  available: (c: AppContext) => boolean;
  /** Returns what it found, or throws. */
  test: () => Promise<string>;
}

const hasBrowser = (c: AppContext) => Boolean(c.env.BROWSER);

const SOURCES: Source[] = [
  {
    name: 'fetch',
    title: 'Direct fetch',
    description: 'Downloads the HTML of a page. Fast, and uses no quota.',
    note: 'Pages that need JavaScript come back empty: use the browser for those.',
    tools: ['read_url', 'extract_links'],
    available: () => true,
    test: async () => {
      const { title } = await new ScrapeService().scrape({ url: TEST_URL });
      return `Read “${title}” at ${TEST_URL}`;
    },
  },
  {
    name: 'browser',
    title: 'Browser Rendering',
    description:
      'Opens a page in a real browser on Cloudflare and runs its JavaScript.',
    note: 'Each use, a test included, counts against the browser quota of your Cloudflare account.',
    tools: ['scrape_page', 'map_site', 'search_web'],
    available: hasBrowser,
    test: async () => {
      const page = await scrapePage({
        url: TEST_URL,
        formats: ['markdown'],
        onlyMainContent: true,
        timeout: 20_000,
      });
      if (!page) {
        throw new Error(`${TEST_URL} could not be opened`);
      }
      return `Opened “${page.title}” at ${TEST_URL}`;
    },
  },
  {
    name: 'bing',
    title: 'Bing',
    description: 'Finds pages by reading Bing’s result page in the browser.',
    note: 'English queries work. Check the results of Arabic ones before relying on them.',
    tools: ['search_web'],
    available: hasBrowser,
    test: async () => {
      const urls = await findUrls(TEST_QUERY, 10);
      if (!urls.length) {
        throw new Error(`Nothing found for “${TEST_QUERY}”`);
      }
      return `${urls.length} results for “${TEST_QUERY}”`;
    },
  },
];

export const listSources = (c: AppContext) =>
  SOURCES.map(({ test, available, ...source }) => ({
    ...source,
    available: available(c),
  }));

/** Null when there is no such source, or it is not set up. */
export async function testSource(c: AppContext, name: string) {
  const source = SOURCES.find((entry) => entry.name === name);
  if (!source?.available(c)) {
    return null;
  }
  const started = Date.now();
  const outcome = await source.test().then(
    (detail) => ({ ok: true, detail }),
    (error: unknown) => ({
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
    }),
  );
  return { ...outcome, ms: Date.now() - started };
}
