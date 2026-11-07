// @ts-check
import { defineConfig } from 'astro/config';
import { darkTheme, lightTheme } from './src/data/shiki-themes.mjs';

export default defineConfig({
  site: 'https://endl.sh',
  devToolbar: { enabled: false },
  markdown: {
    shikiConfig: {
      themes: { light: lightTheme, dark: darkTheme },
      defaultColor: false,
    },
  },
});
