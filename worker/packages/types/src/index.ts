/**
 * @freecrawl/types
 *
 * This is the root entry point for the types package.
 * For more specific types, consider importing directly from subpaths:
 *
 * @example
 * // Instead of:
 * import { LinkOptions } from '@freecrawl/types';
 *
 * // Prefer:
 * import { LinkOptions } from '@freecrawl/types/routers/link';
 *
 * // Or for service-specific types:
 * import { ScrapedData } from '@freecrawl/types/services/scrape';
 * import { HTMLRewriterOptions } from '@freecrawl/types/services/html-cleaning';
 * import { LinkExtractionOptions } from '@freecrawl/types/services/link';
 * import { PageMetadata } from '@freecrawl/types/services/metadata';
 */

/* Configs */
export * from './configs';

/* Schemas */
export * from './schemas';

/* Types */
export * from './types';

/* Utils */
export * from './utils';
