// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // TODO: 換成正式網域。目前用 Cloudflare Workers 的預設網址（workers.dev）；canonical、og:image 與 sitemap 都依此產生絕對網址。
  site: 'https://product-perspective.yuzhentu.workers.dev',
  output: 'static',
  // 輸出 resume.html 而不是 resume/index.html，讓 Cloudflare Workers 上的網址就是 /resume（不加結尾斜線）
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
  integrations: [sitemap()],
  vite: {
    build: {
      // Astro 預設不會為舊瀏覽器轉換 CSS。指定目標後，global.css 的 light-dark()（2024 年才普及）
      // 會自動轉成較舊的瀏覽器也支援的寫法；版本取自 Vite 的 baseline-widely-available。
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'],
    },
  },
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
      // 西文字型：Braille Institute 為低視力讀者設計的高辨識度字型，首頁與履歷的西文都用它
      name: 'Atkinson Hyperlegible Next',
      cssVariable: '--font-latin',
      weights: ['400 700'],
      subsets: ['latin'],
      // 不設備援字型：CSS 裡它排在 --font-sans 前面，若帶有 system-ui、sans-serif，中文會先套用系統字型而不是 Noto Sans TC
      fallbacks: [],
    },
  ],
});
