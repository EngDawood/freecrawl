import { brandName } from './brand';

const GITHUB_URL = 'https://github.com/EngDawood/freecrawl';

export const DOCS_URL = `${GITHUB_URL}#readme`;

export const siteConfig = {
  name: brandName,
  description: `${brandName} playground, request logs and API keys.`,
  links: { github: GITHUB_URL },
};

export const META_THEME_COLORS = {
  light: '#fafafa',
  dark: '#000000',
};
