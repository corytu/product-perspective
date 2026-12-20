# Contributing

以下是本 repo 作者的 commit 與 PR 慣例。若你 fork 了這個專案，請依自己的需求修改；`CLAUDE.md` 會匯入本檔，改了也會影響 Claude Code 的行為。

## 歡迎貢獻的範圍

- 歡迎針對網站架構（程式碼、建置、無障礙、文件）提 Issue 或 Pull Request。
- 個人內容（履歷、照片、首頁文案）僅由作者本人維護，不接受修改。

## Commit 訊息

- 以英文撰寫，採祈使句、簡短描述變更即可（例如 `Trim extra strengths/gaps to the first three`），不需要 Conventional Commits 前綴（`feat:`、`fix:` 等）。
- 主旨一行控制在 72 字元以內；需要說明「為什麼」時，空一行再寫內文。
- 若變更與某個 Issue 有關，但該 commit 本身不會解決它，可在訊息中加註 `Refs #X`。
- 若變更會解決該 Issue，改用 closing keyword（如 `Fixes #X`）；同時對應多個 Issue 時，需重複 closing keyword，例如 `Fixes #X; fixes #Y`。
- Issue reference 建議放在 commit 訊息最後一行，訊息主體仍優先描述「做了什麼變更」。

## Pull request

- 標題與描述可以使用中文。
