// 產生離線單檔版：把 index.html + css + js + data 合併成一個 HTML，雙擊就能用（不需網路）
// 用法：node scripts/build-offline.mjs [輸出路徑]
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const rd = (p) => fs.readFileSync(path.join(root, p), "utf8");
const ver = (rd("js/01-base-dialog.js").match(/APP_VER\s*=\s*"([^"]+)"/) || [])[1] || "x";
const out = process.argv[2] || path.join(root, "dist", `氣壓迴路圖工具_v${ver}_離線版.html`);
const safe = (s) => s.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
let html = rd("index.html");
html = html.replace(/<link rel="preload"[^>]*>\n?/g, "");   // 單檔版不需要預先載入
html = html.replace(/<link rel="stylesheet" href="([^"?]+)(\?[^"]*)?">/g, (m, f) => `<style>\n${rd(f)}\n</style>`);
const data = { manifest: JSON.parse(rd("data/manifest.json")), symbols: JSON.parse(rd("data/symbols.json")), cylinders: JSON.parse(rd("data/cylinders.json")) };
if (fs.existsSync(path.join(root, "data/accessories.json"))) data.accessories = JSON.parse(rd("data/accessories.json"));
let first = true;
html = html.replace(/<script src="([^"?]+)(\?[^"]*)?"><\/script>/g, (m, f) => {
  let js = rd(f);
  if (f === "js/27-v164-backend-data.js") {
    const hook = 'if (location.protocol === "file:"';
    if (!js.includes(hook)) throw new Error("27 找不到 file: 判斷，請更新 build-offline.mjs");
    js = js.replace(hook, 'if (window.__OFFLINE_DATA) { var od = window.__OFFLINE_DATA, r0 = { mods: 0, syms: 0, cyl: 0 }; try { r0.syms = applySyms(od.symbols); } catch (e) { console.warn("symbols", e); } r0.mods = (window.MODLIB && window.MODLIB.mods || []).length; try { r0.cyl = applyCyl(od.cylinders); } catch (e) { console.warn("cylinders", e); } window.__data164 = Object.assign(window.__data164, { src: "offline", manifest: od.manifest, counts: r0 }); badge("離線版 " + str(od.manifest.date || od.manifest.updated).slice(0, 10), "離線單檔版（資料為產生當時的 Notion 同步）：模組 " + r0.mods + "、符號 " + r0.syms + "、氣缸系列 " + r0.cyl); try { render(); } catch (e) {} return; }\n  ' + hook);
  }
  let pre = "";
  if (first) { first = false; pre = `<script>window.__OFFLINE_DATA=${safe(JSON.stringify(data))};</script>\n`; }
  return `${pre}<script>/* ${f} */\n${safe(js)}\n</script>`;
});
const left = html.match(/<(script|link)[^>]+(src|href)="(?!data:|https?:|#)[^"]+"/g);
if (left) throw new Error("還有外部檔案沒合併：" + left.join(", "));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + " KB");
