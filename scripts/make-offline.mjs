// 把 dist/ 轉成可以直接雙擊開啟（file://）的離線版，輸出到 offline/
// 用法：npm run build:offline（會先重新建置，需要網路下載字型）
//
// 轉換與檢查都在記憶體中完成，全部通過才會替換 offline/；失敗時會保留上一次的離線版。
import { cp, rm, readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const out = path.join(root, 'offline');

function fail(problems) {
  console.error(['離線版沒有產生（若已有 offline/，內容維持不變）：', ...problems.map((p) => `  - ${p}`)].join('\n'));
  process.exit(1);
}

const files = await readdir(dist, { recursive: true }).catch(() => []);
const pages = files.filter((f) => f.endsWith('.html')).map((f) => f.replaceAll(path.sep, '/'));
if (!pages.includes('index.html')) fail(['找不到 dist/index.html，請改用 npm run build:offline']);

const mime = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };

// 字型改成內嵌，避免瀏覽器在 file:// 下拒絕載入
async function inlineFonts(text) {
  const re = /url\((["']?)(\/_astro\/[^)"']+\.(?:woff2?|ttf))\1\)/g;
  const data = new Map();
  for (const [, , url] of text.matchAll(re)) {
    if (data.has(url)) continue;
    const buf = await readFile(path.join(dist, url));
    data.set(url, `data:${mime[path.extname(url)]};base64,${buf.toString('base64')}`);
  }
  return text.replace(re, (_, __, url) => `url("${data.get(url)}")`);
}

async function convert(file) {
  let html = await readFile(path.join(dist, file), 'utf8');

  // 拿掉離線時用不到的連結：字型預先載入、sitemap、給 AI 讀的 llms.txt
  html = html
    .replace(/<link[^>]*rel="preload"[^>]*as="font"[^>]*>/g, '')
    .replace(/<link[^>]*rel="(?:sitemap|alternate)"[^>]*>/g, '');

  // 離線版不統計流量：拿掉 Cloudflare Web Analytics 與頁尾的聲明
  // 反覆替換直到內容不再變動，避免多字元樣式被移除後又重新拼出新的匹配。
  let previous;
  do {
    previous = html;
    html = html
      .replace(/<script[^>]*\sdata-cf-beacon=[^>]*>\s*<\/script>/g, '')
      .replace(/<p[^>]*\sdata-analytics-notice[^>]*>[^<]*<\/p>/g, '');
  } while (html !== previous);

  // 外部 CSS 改成內嵌
  for (const [tag, href] of [...html.matchAll(/<link rel="stylesheet" href="(\/[^"]+\.css)"\s*\/?>/g)]) {
    const css = await readFile(path.join(dist, href), 'utf8');
    html = html.replace(tag, () => `<style>${css}</style>`);
  }

  html = await inlineFonts(html);

  // 站內網址改成相對路徑；子資料夾裡的頁面（例如 en/ai.html）要先回到上層。
  // 沒有對應頁面的網址維持原樣，由 check() 回報
  const base = '../'.repeat(file.split('/').length - 1) || './';
  return html
    .replace(/href="\/([\w/-]*)(#[^"]*)?"/g, (link, route, hash = '') => {
      const page = `${route || 'index'}.html`;
      return pages.includes(page) ? `href="${base}${page}${hash}"` : link;
    })
    .replace(/(["'(\s,])\/(_astro\/|favicon\.svg)/g, `$1${base}$2`);
}

// 找出在 file:// 下會壞掉的東西，回傳問題清單
function check(file, html) {
  const problems = [];
  const text = html.replace(/data:font\/[^"]+/g, 'data:font'); // 去掉字型內容，只檢查標記

  // astro.config.mjs 的每個字型（--font-*）都要有內嵌的 @font-face
  const families = [...text.matchAll(/--font-[\w-]+:\s*"([^"]+)"/g)].map((m) => m[1]);
  if (families.length === 0) problems.push(`${file}：找不到網站字型`);
  for (const family of new Set(families)) {
    if (!text.includes(`@font-face{font-family:"${family}";src:url("data:font")`)) {
      problems.push(`${file}：字型「${family}」沒有內嵌（建置時可能沒有網路）`);
    }
  }

  // 「/」開頭的網址在 file:// 下會指到磁碟根目錄
  const rooted = text.match(/\s(?:href|src|srcset|poster|action)="\/[^"]*"|url\(["']?\/[^)]*\)/g) ?? [];
  for (const ref of new Set(rooted)) problems.push(`${file}：網址沒有轉成相對路徑 ${ref.trim()}`);

  // 瀏覽器在 file:// 下會擋外部的 module script
  const scripts = [...(text.match(/<script[^>]*\ssrc=[^>]*>/g) ?? []), ...(text.match(/_astro\/[\w./-]+\.m?js\b/g) ?? [])];
  for (const ref of new Set(scripts)) problems.push(`${file}：外部 JS 在離線版無法執行 ${ref}`);

  return problems;
}

const output = new Map();
const problems = [];
for (const file of pages) {
  const html = await convert(file);
  problems.push(...check(file, html));
  output.set(file, html);
}
if (problems.length > 0) fail(problems);

// 字型已內嵌在 HTML，不必再複製一份
const fontsDir = path.join(dist, '_astro', 'fonts');
await rm(out, { recursive: true, force: true });
await cp(dist, out, { recursive: true, filter: (src) => src !== fontsDir });
for (const [file, html] of output) await writeFile(path.join(out, file), html);

console.log('完成：雙擊 offline/index.html 即可離線瀏覽');
