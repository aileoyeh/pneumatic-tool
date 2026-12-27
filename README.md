# 氣壓迴路圖工具

內建 116 個迴路模組、137 個元件符號和 79 種氣缸系列，能拖拉畫圖、模擬動作順序，再匯出 PNG／SVG 和 I/O 表，把畫一張正式迴路圖從半天縮短到幾分鐘，也不容易畫錯。

網站：https://aileoyeh.github.io/pneumatic-tool/

影片教學 : https://youtu.be/ku-vrebH5hM

## 文字畫圖（離線）

- 規則在 `js/40-v210-nlu.js`。看不懂的句子加進 `scripts/nlu-cases.json`，改完規則跑 `node scripts/nlu-test.mjs`（需要 playwright）。
- 本機 AI（Ollama、LM Studio）在 `js/41-v210-localai.js`，只負責讀出機構和條件，挑迴路仍由規則決定。
- 離線包：`node scripts/build-offline.mjs offline/tool.html`，再和 `offline/` 的 `start.bat`、`server.ps1`、`使用說明.txt` 一起壓縮。
