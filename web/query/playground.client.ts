import type {
  ExtractLinksOptions,
  ExtractLinksResponse,
  GetMarkdownOptions,
  GetMarkdownResponse,
  ReadUrlOptions,
  ReadUrlResponse,
} from '@freecrawl/contracts';
import type { LinksErrorResponse, ReadErrorResponse } from '@freecrawl/types';
import { ORPCError } from '@orpc/client';
import type {
  APISuccessResponses,
  PlaygroundResponse,
} from '@/hooks/playground/types';
import {
  type BrowserOperation,
  type BrowserOperationToOptions,
  type BrowserResponses,
  buildBrowserRequest,
  buildResponseView,
} from '@/lib/playground/browser-operations';
import { rpc } from './rpc.client';
import { appFetch } from './session.client';

export const playgroundGetMarkdown = (options: GetMarkdownOptions) =>
  toPlaygroundResponse<GetMarkdownResponse>(async () => {
    const markdown = await rpc.read.getMarkdown(options);
    // The contract returns text/markdown, which arrives as a Blob.
    return markdown instanceof Blob ? await markdown.text() : markdown;
  });

export const playgroundReadUrl = (options: ReadUrlOptions) =>
  toPlaygroundResponse<ReadUrlResponse>(() => rpc.read.readUrl(options));

export const playgroundExtractLinks = (options: ExtractLinksOptions) =>
  toPlaygroundResponse<ExtractLinksResponse>(() =>
    rpc.links.extractLinks(options),
  );

/** The worker serves its /v1 API under /app/api for the logged-in page. */
export async function playgroundBrowserOperation<Op extends BrowserOperation>(
  operation: Op,
  input: string,
  options: BrowserOperationToOptions[Op],
): Promise<PlaygroundResponse> {
  const { path, body } = buildBrowserRequest(operation, input, options);
  let response: Response;
  try {
    response = await appFetch(`/app/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (error) {
    return toPlaygroundError(error);
  }

  const { status } = response;
  const json = await response.json().catch(() => null);
  if (!(response.ok && json)) {
    return {
      error: json?.error ?? `Request failed (${status})`,
      status,
      errorType:
        status === 401 ? 'auth' : status === 400 ? 'validation' : 'server',
    };
  }
  const data = json as BrowserResponses[Op];
  return { data, view: buildResponseView(operation, input, data) };
}

async function toPlaygroundResponse<T extends APISuccessResponses>(
  call: () => Promise<T>,
): Promise<PlaygroundResponse<T>> {
  try {
    return { data: await call() };
  } catch (error) {
    return toPlaygroundError(error);
  }
}

function toPlaygroundError(
  error: unknown,
): Omit<PlaygroundResponse<never>, 'data'> {
  if (!(error instanceof ORPCError)) {
    return {
      error: error instanceof Error ? error.message : 'Request failed',
      status: 503,
      errorType: 'network',
    };
  }

  const { code, message, status } = error;
  if (code === 'READ_ERROR_RESPONSE') {
    const data = error.data as ReadErrorResponse;
    return {
      error: data.error,
      status,
      errorType: 'read',
      targetUrl: data.targetUrl,
    };
  }
  if (code === 'LINKS_ERROR_RESPONSE') {
    const data = error.data as LinksErrorResponse;
    return {
      error: data.error,
      status,
      errorType: 'links',
      targetUrl: data.targetUrl,
      timestamp: data.timestamp,
    };
  }
  return {
    error: message,
    status,
    errorType: code === 'UNAUTHORIZED' ? 'auth' : 'unknown',
  };
}
