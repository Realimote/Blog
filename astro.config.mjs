// @ts-check
import { defineConfig } from 'astro/config';
import { darkTheme, lightTheme } from './src/data/shiki-themes.mjs';
import { site } from './src/data/site.ts';

const siteUrl =
  /** @type {any} */ (globalThis).process?.env?.SITE_URL ?? site.url;

export default defineConfig({
  site: siteUrl,
  devToolbar: { enabled: false },
  markdown: {
    shikiConfig: {
      themes: { light: lightTheme, dark: darkTheme },
      defaultColor: false,
    },
  },
});
