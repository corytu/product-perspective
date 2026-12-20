// 產生社群分享預覽圖 public/og.jpg（1200×630，JPEG quality 85）。
// 版面和首屏一致：左側是取樣自照片左緣的牆色，人像在右，照片左側漸隱融入底色；
// 文字為名字與第一行 headline，皆讀自 src/i18n/zh-TW.json。
//
// 需要 Noto Sans TC 與 Atkinson Hyperlegible Next 的 TTF（sharp 透過 fontconfig 找字型，不讀網站自架的 woff2）：
//   FONT_DIR=/path/to/fonts node scripts/generate-og.mjs
// 字型可從 https://github.com/google/fonts 的 ofl/notosanstc、ofl/atkinsonhyperlegiblenext 下載。
// 輸出檔會覆寫；只有改照片、名字或 headline 時才需要重跑。
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fontDir = process.env.FONT_DIR;
if (!fontDir) {
  console.error('請用 FONT_DIR 指定放有 Noto Sans TC 與 Atkinson Hyperlegible Next TTF 的資料夾');
  process.exit(1);
}

// 必須在載入 sharp 前設定，讓 libvips 的 fontconfig 只看這個資料夾
const confDir = await mkdtemp(join(tmpdir(), 'og-fonts-'));
const conf = join(confDir, 'fonts.conf');
await writeFile(
  conf,
  `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig><dir>${resolve(fontDir)}</dir><cachedir>${confDir}</cachedir></fontconfig>`,
);
process.env.FONTCONFIG_FILE = conf;
const { default: sharp } = await import('sharp');

const W = 1200;
const H = 630;
const t = JSON.parse(await readFile(join(root, 'src/i18n/zh-TW.json'), 'utf8')).hero;

// 照片：高度貼齊 630，右側空牆推出畫面外一些，讓人像偏右
const photoH = H;
const photoW = Math.round((2198 / 1738) * photoH);
const photoX = W - photoW + 90;
const photo = await sharp(join(root, 'src/assets/portrait-cropped.webp'))
  .resize(photoW, photoH)
  .jpeg({ quality: 92 })
  .toBuffer();

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 和首屏相同的牆色漸層與照片左側漸隱遮罩
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#eaeae7"/>
      <stop offset="0.15" stop-color="#efefeb"/>
      <stop offset="0.3" stop-color="#f0f0ed"/>
      <stop offset="0.6" stop-color="#ecebe7"/>
      <stop offset="0.8" stop-color="#e2e1dd"/>
      <stop offset="1" stop-color="#d6d4d0"/>
    </linearGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.09" stop-color="#fff" stop-opacity="0.18"/>
      <stop offset="0.19" stop-color="#fff" stop-opacity="0.62"/>
      <stop offset="0.29" stop-color="#fff" stop-opacity="0.95"/>
      <stop offset="0.34" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="m" maskUnits="userSpaceOnUse" x="${photoX}" y="0" width="${photoW}" height="${photoH}">
      <rect x="${photoX}" y="0" width="${photoW}" height="${photoH}" fill="url(#fade)"/>
    </mask>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#wall)"/>
  <image x="${photoX}" y="0" width="${photoW}" height="${photoH}" mask="url(#m)"
    xlink:href="data:image/jpeg;base64,${photo.toString('base64')}"/>
  <text x="80" y="285" font-family="Noto Sans TC" font-weight="700" font-size="84" letter-spacing="5" fill="#2b2b2f">${esc(t.name.primary)}</text>
  <text x="80" y="345" font-family="Atkinson Hyperlegible Next" font-weight="400" font-size="38" fill="#4a4a50">${esc(t.name.secondary)}</text>
  <rect x="82" y="384" width="56" height="3" fill="#1a1f31"/>
  <text x="80" y="452" font-family="Atkinson Hyperlegible Next" font-weight="700" font-size="54" fill="#1a1f31">${esc(t.headline[0])}</text>
</svg>`;

const out = join(root, 'public/og.jpg');
await sharp(Buffer.from(svg)).flatten({ background: '#efefeb' }).jpeg({ quality: 85, mozjpeg: true }).toFile(out);
const meta = await sharp(out).metadata();
console.log(`${out}  ${meta.width}×${meta.height}`);
