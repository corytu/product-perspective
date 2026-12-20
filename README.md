# product-perspective

涂玉臻（Yu-Zhen Tu）的個人網站（Astro 靜態網站）。

1. 用 VS Code 開啟專案，選「Reopen in Container」；容器建立時會自動執行 `npm install`。
2. 在容器內的終端機執行 `npm run dev`（等同 `astro dev --host`）。
3. 在宿主機瀏覽器開啟 <http://localhost:4321>。
4. 其他指令：`npm run build` 輸出靜態網站到 `dist/`，`npm run preview` 預覽建置結果。
5. 履歷內容只要改 `src/content/resume.md`；首頁文案在 `src/i18n/zh-TW.json`。
6. 分享預覽圖 `public/og.jpg` 由 `scripts/generate-og.mjs` 產生，改了照片、名字或第一行 headline 才需要重跑（用法見腳本開頭註解）。
