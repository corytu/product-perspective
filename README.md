# product-perspective

涂玉臻（Yu-Zhen Tu）的個人網站：產品經理的自我介紹與履歷。以 Astro 建置的靜態網站，加上一個讓 AI 工具查詢經歷的唯讀 MCP 伺服器，部署在 Cloudflare Workers。

- 線上網址：<https://product-perspective.yuzhentu.workers.dev>
- 頁面：首頁 `/`（英文版 `/en`）、給訪客的 AI 使用說明 `/ai`（英文版 `/en/ai`）、履歷 `/resume`（只有英文）
- 給 AI 讀的文字檔：精簡版 `/llms.txt`、完整知識庫 `/llms-full.txt`
- MCP 伺服器：`/mcp`（見〈[用 AI 工具連線](#用-ai-工具連線)〉）
- 歡迎 fork 這個網站架構改成自己的，請先看〈[Fork 指南](#fork-指南)〉與〈[授權](#授權)〉。

> [!NOTE]
> **AI 免責聲明**
>
> - 本專案的程式碼與文件由 [Claude Code](https://claude.com/claude-code)（Anthropic）協助撰寫，作者審閱後採用並負責最終內容。
> - AI 產生的內容可能含有錯誤，或不符合最佳實務。本專案依 MIT 授權「按現狀提供」，不附任何形式的擔保；fork 或沿用前，請自行審閱、測試。
> - 履歷與個人陳述，以作者本人發布的版本（網站與 [LinkedIn](https://www.linkedin.com/in/yu-zhen-tu-251805135/)）為準。

## 技術架構

| 層面 | 採用 | 位置 |
| --- | --- | --- |
| 框架 | Astro 7，純靜態輸出（`output: 'static'`）。`build.format: 'file'` 搭配 `trailingSlash: 'never'`，讓 `dist/resume.html` 以 `/resume` 提供 | `astro.config.mjs` |
| 內容 | 履歷是 Markdown，建置時由 `resume-html.ts` 加工（抽出名字、外部連結開新分頁、日期區間、職位區塊）；首頁與 `/ai` 的文案是 JSON | `src/content/resume.md`、`src/lib/resume-html.ts`、`src/i18n/` |
| 給 AI 的資料 | 公開知識庫是一份 JSON，建置時由靜態端點產生 `/llms.txt`（格式依 [llmstxt.org](https://llmstxt.org)）與 `/llms-full.txt`；`_headers` 為兩者加上 UTF-8 charset | `src/data/`、`src/lib/llms-text.ts`、`src/pages/llms*.txt.ts`、`public/_headers` |
| MCP 伺服器 | Cloudflare Worker 只處理 `/mcp`，用官方的 [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)（Streamable HTTP、無狀態、唯讀、不需登入），資料和文字檔同一份；工具參數用 `zod` 定義 | `src/worker.ts`、`src/mcp/server.ts` |
| 多語系 | Astro i18n 路由：預設 `zh-TW`（無網址前綴），英文放在 `/en` 之下。兩種語言共用版面，只有字典不同；由訪客點連結切換，不依瀏覽器語言自動導向。履歷只有英文，給 AI 的知識庫只有中文 | `astro.config.mjs`、`src/i18n/`、`src/pages/en/`、`src/components/LanguageLink.astro` |
| 樣式與元件 | 原生 CSS，沒有 CSS 框架；`.astro` 元件組成頁面；深淺色預設跟隨系統，可在頁尾「外觀」切換（存在瀏覽器的 `localStorage`） | `src/styles/global.css`、`src/components/` |
| 字型 | Astro 字型 API，建置時從 Google Fonts 下載並自架（Noto Sans TC、Atkinson Hyperlegible Next） | `astro.config.mjs` |
| SEO 與分享 | `@astrojs/sitemap`、canonical、`hreflang`、Open Graph / Twitter card、`robots.txt`、分享預覽圖 | `src/layouts/Base.astro`、`public/` |
| 流量統計 | [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/)：統計所有 HTML 頁面的瀏覽量與網站效能，頁尾有聲明。`npm run dev` 不載入；純文字檔與 `/mcp` 不在統計範圍 | `src/layouts/Base.astro`、`src/components/SiteFooter.astro` |
| 部署 | Cloudflare Workers：Wrangler 上傳 `dist/` 的靜態檔案與 Worker 程式。有對應檔案的請求直接回傳檔案，不經過 Worker；不需要 Astro adapter | `wrangler.jsonc` |
| 開發環境 | Dev Container（Node.js 映像，內建 Claude Code 與 GitHub CLI） | `.devcontainer/` |

## Repository 內容

```text
.
├── .devcontainer/           # Dev Container 設定（容器建立時自動 npm ci）
├── public/                  # 原樣輸出的靜態檔：favicon.svg、og.jpg、robots.txt、licenses/（字型授權）；_headers 是 Cloudflare 的回應標頭設定
├── scripts/
│   ├── check-knowledge.mjs  # 檢查 knowledge.json 的 id、參照與網址，以及中英文案的結構是否一致
│   ├── generate-og.mjs      # 產生分享預覽圖 public/og.jpg
│   └── make-offline.mjs     # 把 dist/ 轉成可離線開啟的 offline/
├── src/
│   ├── assets/              # 由 Astro 處理的圖片（形象照）
│   ├── components/          # Hero、Success、WorkingStyle、SiteFooter、LanguageLink（語言切換）
│   ├── content/resume.md    # 履歷內容
│   ├── data/                # 公開知識庫（knowledge.json）與型別
│   ├── i18n/                # 首頁與 /ai 的文案（zh-TW.json、en.json）與語系查詢
│   ├── layouts/Base.astro   # <head>、SEO / Open Graph meta
│   ├── lib/
│   │   ├── llms-text.ts     # 把知識庫轉成 llms.txt、llms-full.txt 的內容
│   │   └── resume-html.ts   # 履歷 HTML 的建置時加工
│   ├── mcp/server.ts        # MCP 伺服器的工具與使用說明
│   ├── pages/               # index.astro（首頁）、resume.astro（履歷）、ai.astro（AI 使用說明）、en/（前兩者的英文版）、llms.txt.ts、llms-full.txt.ts
│   ├── styles/global.css
│   └── worker.ts            # Cloudflare Worker 進入點，只處理 /mcp
├── astro.config.mjs         # Astro 設定（site、i18n、字型、sitemap）
├── wrangler.jsonc           # Cloudflare Workers 設定（Worker、靜態資源、記錄）
├── CLAUDE.md                # Claude Code 的專案指示（匯入 CONTRIBUTING.md）
├── CONTRIBUTING.md          # commit 與 PR 慣例
└── LICENSE.txt              # MIT 授權（僅涵蓋程式碼，見〈授權〉）
```

## 快速開始

1. 用 VS Code 開啟專案，選「Reopen in Container」；容器建立時會自動安裝相依套件。
2. 在容器內的終端機執行 `npm run dev`（等同 `astro dev --host 127.0.0.1`，只接受本機與 VS Code 轉送的連線）。要讓其他裝置連線時，改執行 `npx astro dev --host`。
3. 在宿主機瀏覽器開啟 <http://localhost:4321>。
4. 其他指令：
   - `npm run build`：輸出靜態網站到 `dist/`
   - `npm run build:offline`：建置後另外輸出離線版到 `offline/`（見〈[離線瀏覽](#離線瀏覽)〉）
   - `npm run check:knowledge`：檢查公開知識庫的 id、參照與網址，以及中英文案的結構是否一致
   - `npm run preview`：預覽建置結果（只有靜態網站，不含 `/mcp`）
   - `npm run dev:worker`：建置後在本機啟動 Worker，網站在 <http://localhost:8787>，MCP 端點在 `http://localhost:8787/mcp`
   - `npm run deploy`：建置後用 Wrangler 部署到 Cloudflare（需先 `npx wrangler login`）
5. 履歷內容只要改 `src/content/resume.md`；首頁與 `/ai` 的文案在 `src/i18n/zh-TW.json` 與 `en.json`，兩份要一起改；給 AI 的知識庫只改 `src/data/knowledge.json`（內容有變時一併更新 `meta.lastUpdated`）。改完文案或知識庫後執行 `npm run check:knowledge`。三者各自獨立，同一件事有變動時要分別更新。
6. 分享預覽圖 `public/og.jpg` 由 `scripts/generate-og.mjs` 產生，改了照片、名字或第一行 headline 才需要重跑（用法見腳本開頭註解）。

## 用 AI 工具連線

`/mcp` 讓支援 MCP 的 AI 工具查詢公開知識庫，網址是 `https://product-perspective.yuzhentu.workers.dev/mcp`，不需要登入。

- **Claude**：在設定的連接器頁面新增自訂連接器，貼上網址。
- **Claude Code**：執行 `claude mcp add --transport http yu-zhen-tu https://product-perspective.yuzhentu.workers.dev/mcp`。
- **其他工具**：選擇 Streamable HTTP，貼上網址。

要逐一測試工具，可執行 `npx @modelcontextprotocol/inspector`。給一般訪客看的說明在 `/ai` 頁面。

每次呼叫工具會在 Cloudflare 的 Workers Logs 記錄工具名稱與時間，不記錄查詢內容；Cloudflare 另外會記錄請求的來源資訊（例如標頭）。

## 離線瀏覽

沒有網路時（例如面試現場），可以用離線版展示網站，不需要伺服器或 Node.js：

1. 事先在有網路的地方執行 `npm run build:offline`（建置時要下載字型）。離線版不會自動更新，改過網站內容後要重新執行。
2. 雙擊 `offline/index.html`，用瀏覽器開啟。要放到別台電腦時，請複製整個 `offline/` 資料夾，不要只複製 HTML 檔。
3. 出門前先關掉 Wi-Fi 開一次，確認首頁與履歷都正常。

LinkedIn、論文等外部連結，以及 `/ai` 頁面上要給 AI 讀取的網址，仍需要網路。離線版不含流量統計，頁尾也不會顯示相關聲明。

如果有內容無法離線使用（例如字型沒下載到、頁面連到不存在的站內網址），指令會列出原因並中止，`offline/` 維持上一次的版本。新增頁面時，站內連結會自動轉換，不需要修改腳本。

## Fork 指南

要把這個網站改成自己的，請逐項替換下列個人資訊與設定：

- [ ] `astro.config.mjs`：`site` 改成自己的網址（canonical、`og:image`、sitemap 都依此產生）
- [ ] `public/robots.txt`：`Sitemap:` 網址寫死了網域
- [ ] `wrangler.jsonc` 與 `package.json`：`name`
- [ ] `src/i18n/zh-TW.json` 與 `en.json`：全部文案、LinkedIn / GitHub 連結、版權列
- [ ] `src/content/resume.md`：換成自己的履歷
- [ ] `src/data/knowledge.json`：換成自己的公開知識庫（內容會原樣公開；`dimensions` 要和 `zh-TW.json` 的卡片一致）
- [ ] README 裡的 MCP 網址與連線名稱（`yu-zhen-tu`），以及 `src/lib/llms-text.ts` 裡的連線名稱
- [ ] 寫死在程式裡的個人資訊（不在 `src/i18n/`）：
  - `src/pages/resume.astro`：LinkedIn 與原始碼連結、版權
  - `src/layouts/Base.astro`：`og:site_name`、`ogImageAlt`
- [ ] `src/layouts/Base.astro`：Cloudflare Web Analytics 的 `token` 換成自己的。不需要流量統計時，移除這段 `<script>` 與頁尾聲明（`SiteFooter.astro`，以及 `zh-TW.json`、`en.json`、`resume.astro` 的 `analytics`）
- [ ] 圖片：
  - `src/assets/portrait-cropped.webp`（形象照）
  - `public/og.jpg`（用 `scripts/generate-og.mjs` 重新產生，需以 `FONT_DIR` 提供字型）
  - `public/favicon.svg`
- [ ] 字型：若在 `astro.config.mjs` 換字型，`public/licenses/` 的授權檔也要一併替換
- [ ] `CONTRIBUTING.md`：改成自己的 commit / PR 慣例（`CLAUDE.md` 會匯入它）

## 授權

- **程式碼**以 [MIT 授權](LICENSE.txt)釋出，可自由使用、修改與散布。
- **字型不適用 MIT 授權**，依 SIL Open Font License 1.1 授權：[Noto Sans TC](public/licenses/OFL-NotoSansTC.txt)、[Atkinson Hyperlegible Next](public/licenses/OFL-AtkinsonHyperlegibleNext.txt)。授權檔會隨網站與離線版一起發布。
- **個人內容不在 MIT 授權範圍內，保留所有權利**，包含履歷（`src/content/resume.md`）、形象照（`src/assets/portrait-cropped.webp`）、分享預覽圖（`public/og.jpg`）、網站文案（`src/i18n/zh-TW.json`、`src/i18n/en.json`）與公開知識庫（`src/data/knowledge.json`，以及由它產生的 `/llms.txt`、`/llms-full.txt`）。fork 時請替換成自己的內容。

## 貢獻

歡迎對網站架構提 Issue 或 Pull Request；commit 與 PR 慣例見 [CONTRIBUTING.md](CONTRIBUTING.md)。
