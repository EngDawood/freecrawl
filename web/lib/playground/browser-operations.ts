import { z } from 'zod/v4';
import type { LinksTree } from '@/lib/api-types';

/**
 * Operations Deepcrawl does not have: they run in a real browser through the
 * worker's Firecrawl-compatible API (`worker/src/firecrawl`).
 */

export const ScrapePageOptionsSchema = z.object({
  onlyMainContent: z.boolean(),
  screenshot: z.boolean(),
  fullPageScreenshot: z.boolean(),
  waitFor: z.number().int().min(0).max(30_000),
});
export const SearchWebOptionsSchema = z.object({
  limit: z.number().int().min(1).max(10),
  includeContent: z.boolean(),
});
export const MapSiteOptionsSchema = z.object({
  search: z.string(),
  includeSubdomains: z.boolean(),
  ignoreSitemap: z.boolean(),
  limit: z.number().int().min(1).max(5000),
});

export interface BrowserOperationToOptions {
  scrapePage: z.infer<typeof ScrapePageOptionsSchema>;
  searchWeb: z.infer<typeof SearchWebOptionsSchema>;
  mapSite: z.infer<typeof MapSiteOptionsSchema>;
}
export type BrowserOperation = keyof BrowserOperationToOptions;

export const DEFAULT_BROWSER_OPTIONS: BrowserOperationToOptions = {
  scrapePage: {
    onlyMainContent: true,
    screenshot: false,
    fullPageScreenshot: false,
    waitFor: 0,
  },
  searchWeb: { limit: 5, includeContent: true },
  mapSite: {
    search: '',
    includeSubdomains: false,
    ignoreSitemap: false,
    limit: 200,
  },
};

export function isBrowserOperation(
  operation: string,
): operation is BrowserOperation {
  return Object.hasOwn(DEFAULT_BROWSER_OPTIONS, operation);
}

interface Page {
  title?: string;
  description?: string;
  url?: string;
  markdown?: string | null;
  screenshot?: string | null;
  metadata: { title: string; description: string; sourceURL: string };
}

export interface BrowserResponses {
  scrapePage: { success: true; data: Page };
  searchWeb: { success: true; data: Page[] };
  mapSite: { success: true; links: string[] };
}
export type BrowserResponse = BrowserResponses[BrowserOperation];

/** What the response area shows next to the raw JSON. */
export interface ResponseView {
  title?: string;
  description?: string;
  markdown?: string;
  tree?: LinksTree;
  /** Base64 PNG */
  screenshot?: string;
}

/** `input` is the search query for `searchWeb` and a URL for the others. */
export function buildBrowserRequest<Op extends BrowserOperation>(
  operation: Op,
  input: string,
  options: BrowserOperationToOptions[Op],
): { path: string; body: Record<string, unknown> } {
  const trimmed = input.trim();
  const url = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  if (operation === 'searchWeb') {
    const { limit, includeContent } =
      options as BrowserOperationToOptions['searchWeb'];
    return {
      path: '/v1/search',
      body: {
        query: trimmed,
        limit,
        scrapeOptions: { formats: includeContent ? ['markdown'] : [] },
      },
    };
  }
  if (operation === 'scrapePage') {
    const { onlyMainContent, screenshot, fullPageScreenshot, waitFor } =
      options as BrowserOperationToOptions['scrapePage'];
    const formats = ['markdown'];
    if (fullPageScreenshot) {
      formats.push('screenshot@fullPage');
    } else if (screenshot) {
      formats.push('screenshot');
    }
    return {
      path: '/v1/scrape',
      body: { url, formats, onlyMainContent, ...(waitFor > 0 && { waitFor }) },
    };
  }
  const { search, ...rest } = options as BrowserOperationToOptions['mapSite'];
  return {
    path: '/v1/map',
    body: { url, ...rest, ...(search.trim() && { search: search.trim() }) },
  };
}

export function buildResponseView<Op extends BrowserOperation>(
  operation: Op,
  input: string,
  response: BrowserResponses[Op],
): ResponseView {
  if (operation === 'scrapePage') {
    const { data } = response as BrowserResponses['scrapePage'];
    return {
      title: data.metadata.title,
      description: data.metadata.description,
      markdown: data.markdown || '*No content found.*',
      screenshot: data.screenshot ?? undefined,
    };
  }
  if (operation === 'searchWeb') {
    const { data } = response as BrowserResponses['searchWeb'];
    return {
      title: input,
      markdown:
        data.map(resultToMarkdown).join('\n\n---\n\n') || '*No results.*',
    };
  }
  const { links } = response as BrowserResponses['mapSite'];
  const lastUpdated = new Date().toISOString();
  return {
    tree: {
      url: input,
      totalUrls: links.length,
      lastUpdated,
      children: links.map((url) => ({ url, lastUpdated })),
    },
  };
}

function resultToMarkdown({ title, url, description, markdown }: Page) {
  const label = (title || url || '').replace(/[[\]]/g, '\\$&');
  return [
    `## [${label}](<${url}>)`,
    description && `> ${description}`,
    markdown,
  ]
    .filter(Boolean)
    .join('\n\n');
}
