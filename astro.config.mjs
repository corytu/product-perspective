// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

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
  // 建置時從 Google Fonts 下載並自架字型（不外連 Google 的 CSS，避免阻塞渲染）
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Noto Sans TC',
      cssVariable: '--font-sans',
      weights: ['400 700'], // 可變字重：一組字檔涵蓋 400–700，@font-face 數量只有固定字重的三分之一
      fallbacks: ['PingFang TC', 'Microsoft JhengHei', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Fraunces',
      cssVariable: '--font-display',
      weights: ['400 600'],
      subsets: ['latin'],
      fallbacks: ['Georgia', 'serif'],
    },
  ],
});
