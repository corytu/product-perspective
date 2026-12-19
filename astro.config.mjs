// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  i18n: {
    defaultLocale: 'zh-TW',
    locales: ['zh-TW', 'en'],
    routing: {
      // 預設語言（zh-TW）不加網址前綴；en 之後會放在 /en/
      prefixDefaultLocale: false,
    },
  },
});
