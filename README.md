# 氣壓迴路圖工具

內建上百個迴路模組、137 個元件符號和 79 種氣缸系列，能拖拉畫圖、模擬動作順序，再匯出 PNG／SVG 和 I/O 表，把畫一張正式迴路圖從半天縮短到幾分鐘，也不容易畫錯。

網站：https://aileoyeh.github.io/pneumatic-tool/

影片教學 : https://youtu.be/ku-vrebH5hM

## 文字畫圖（離線）

- 規則在 `js/40-v210-nlu.js`。看不懂的句子加進 `scripts/nlu-cases.json`，改完規則跑 `node scripts/nlu-test.mjs`（需要 playwright）。
- 本機 AI（Ollama、LM Studio）在 `js/41-v210-localai.js`，只負責讀出機構和條件，挑迴路仍由規則決定。
- 離線包：`node scripts/build-offline.mjs offline/tool.html`，再和 `offline/` 的 `start.bat`、`server.ps1`、`使用說明.txt` 一起壓縮。

## 離線版的 Notion 後端資料

- `js/43-v260-notion.js`：離線版（直接開檔或 start.bat）才會出現。可讀網站同步好的 `data/`，或經由 `offline/server.ps1` 直接讀 Notion。
- 欄位讀法和 `scripts/sync-notion.mjs` 相同，兩邊要一起改。
- 金鑰只放在使用者電腦的 `token.txt`，已列入 `.gitignore`，不可提交。

## 配件規則

- `js/44-v270-accessories.js`：填了主件型號，依 Notion「配件規則庫」列出要另外買的配件。條件判斷在 `judge()`，型號解析在 `options()`。
- 資料由 `scripts/sync-notion.mjs` 產生 `data/accessories.json`。
