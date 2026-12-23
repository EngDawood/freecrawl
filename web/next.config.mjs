import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Static files only: the worker serves them and answers every API call. */
/** @type {import('next').NextConfig} */
export default {
  output: 'export',
  reactCompiler: true,
  reactStrictMode: true,
  transpilePackages: [
    'shiki',
    '@freecrawl/contracts',
    '@freecrawl/runtime',
    '@freecrawl/types',
  ],
  turbopack: { root },
};
