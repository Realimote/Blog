// @ts-check
import { defineConfig } from 'astro/config';
import { darkTheme, lightTheme } from './src/data/shiki-themes.mjs';

const siteUrl =
  /** @type {any} */ (globalThis).process?.env?.SITE_URL ?? 'https://realimote.com';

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
