import {
  ExportResponseGridIcon,
  ExtractLinksGridIcon,
  GetLinksGridIcon,
  GetMarkdownGridIcon,
  ListLogsGridIcon,
  ReadUrlGridIcon,
} from '@/components/animate-ui/components/grid-icons';
import type { FreecrawlOperations } from '@/hooks/playground/types';

export interface OperationConfig {
  operation: FreecrawlOperations;
  label: string;
  icon: React.ElementType;
  endpoint: string;
  method: string;
  description: string;
}

// Operations configuration - matches playground-client pattern
export const OPERATIONS: OperationConfig[] = [
  {
    label: 'Get Markdown',
    operation: 'getMarkdown',
    icon: GetMarkdownGridIcon,
    endpoint: '/read',
    method: 'GET',
    description: 'Turn URL into LLM-friendly markdown',
  },
  {
    label: 'Read URL',
    operation: 'readUrl',
    icon: ReadUrlGridIcon,
    endpoint: '/read',
    method: 'POST',
    description: 'Agent-ready page context and markdown',
  },
  {
    label: 'Extract Links',
    operation: 'extractLinks',
    icon: ExtractLinksGridIcon,
    endpoint: '/links',
    method: 'POST',
    description: 'Extract links tree map for AI Agents',
  },
  {
    label: 'Scrape Page',
    operation: 'scrapePage',
    icon: ExportResponseGridIcon,
    endpoint: '/v1/scrape',
    method: 'POST',
    description: 'Open JavaScript pages in a real browser',
  },
  {
    label: 'Search Web',
    operation: 'searchWeb',
    icon: ListLogsGridIcon,
    endpoint: '/v1/search',
    method: 'POST',
    description: 'Search and read the top results',
  },
  {
    label: 'Map Site',
    operation: 'mapSite',
    icon: GetLinksGridIcon,
    endpoint: '/v1/map',
    method: 'POST',
    description: 'List the URLs of a whole site',
  },
] as const;

export function getOperationConfig(
  operation: FreecrawlOperations,
): OperationConfig {
  return (
    OPERATIONS.find((feat) => feat.operation === operation) ||
    (OPERATIONS[0] as OperationConfig)
  );
}
