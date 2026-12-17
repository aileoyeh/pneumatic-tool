# 氣壓迴路圖工具

網站：https://aileoyeh.github.io/pneumatic-tool/

## 後端：Notion 資料庫

```
Notion「氣壓迴路圖工具｜後端資料庫」
  迴路模組・元件符號・氣缸系列・怎麼選模組
        │  GitHub Actions「同步 Notion 並發布」每天台灣時間 03:00（也可手動 Run workflow）
        ▼
data/modules.json、symbols.json、cylinders.json、manifest.json
        │  GitHub Pages
        ▼
index.html 開啟時讀 data/；讀不到（離線、本機開檔）就用程式內建資料
```

- Notion 金鑰只放在 GitHub Secrets（`NOTION_TOKEN`），網頁本身不連 Notion。
- 標題列版本號旁顯示「資料 日期」＝用 Notion 同步的資料，「內建資料」＝用程式內建。
- 同步有問題（例如新模組沒有圖面）會寫在 `data/manifest.json` 的 warnings。
- 含「Garmin／台灣國際航電」字樣的模組不會發布。

## 日常維護（在 Notion 改，隔天自動上線；急的話手動 Run workflow）

| 要做的事 | 怎麼做 |
| --- | --- |
| 改模組說明、分類、排序 | 直接改那一列 |
| 下架模組 | 狀態改「停用」或「草稿」 |
| 新增／修改模組圖面 | 工具畫好 → 檔案 → 存檔 .json → 附到「迴路檔」（有附就以附檔為準） |
| 改符號名稱、分類、說明、排序、隱藏 | 直接改那一列 |
| 新增符號 | 附 SVG 到「符號SVG」，「接點」填 `1:0,20; 2:60,20` |
| 新增氣缸系列 | 新增一列：系列前綴、品牌、型式 |
| 改「怎麼選模組」 | 直接改那一列，建議模組用頓號分隔 |
