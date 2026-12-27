import type { CheerioAPI } from 'cheerio';

/** Site furniture and code, never part of what a page says. */
const FURNITURE = [
  'script',
  'style',
  'template',
  'noscript',
  'svg',
  'nav',
  'footer',
  'aside',
  'dialog',
  '[role="navigation"]',
  '[role="search"]',
  '[role="dialog"]',
  '.mw-editsection',
].join();

/** Closed tabs and accordions: hidden for now, yet part of the page. */
const COLLAPSED = '[role="tabpanel"], [role="region"]';

/** Share of the page's own text that an extracted article has to keep. */
const MIN_TEXT = 0.65;
/** Share of the headings, code blocks and tables that it has to keep. */
const MIN_PARTS = 0.5;
/** Pages with fewer parts than this lose too few to tell. */
const FEW_PARTS = 3;
/** An article without any link, on a page with this many, lost a list. */
const MANY_LINKS = 20;

interface Content {
  text: number;
  links: number;
  headings: number;
  code: number;
  tables: number;
}

/** Counts text outside links, so that menus and link lists do not weigh in. */
function measure($: CheerioAPI): Content {
  const textLength = (value: string) => value.replace(/\s+/g, '').length;
  let linked = 0;
  $('a').each((_, link) => {
    linked += textLength($(link).text());
  });
  return {
    text: textLength($.root().text()) - linked,
    links: $('a').length,
    headings: $('h1, h2, h3, h4').length,
    code: $('pre').length,
    tables: $('table').length,
  };
}

/** Reduces a document to its main element, or its body, without furniture. */
export function keepPageContent($: CheerioAPI) {
  $(FURNITURE).remove();
  $('[hidden], [aria-hidden="true"]').not(COLLAPSED).remove();
  // A header inside a section holds its heading, not the site's menu.
  $('header')
    .filter((_, header) => !$(header).closest('main, article, section').length)
    .remove();
  const main = $('main, [role="main"]');
  const content = main.length === 1 ? main : $('body');
  if (content.length) {
    $.root().empty().append(content);
  }
}

/**
 * Whether an extracted article left out much of the page. Readability looks
 * for one article, so on lists, price tables and tabs it drops the rest.
 */
export function lostContent(article: CheerioAPI, page: CheerioAPI): boolean {
  const kept = measure(article);
  const all = measure(page);
  const lostParts = (part: 'headings' | 'code' | 'tables') =>
    all[part] >= FEW_PARTS && kept[part] < all[part] * MIN_PARTS;
  return (
    kept.text < all.text * MIN_TEXT ||
    (kept.links === 0 && all.links >= MANY_LINKS) ||
    lostParts('headings') ||
    lostParts('code') ||
    lostParts('tables')
  );
}
