/* ===== v2.6.0 離線版的後端資料：從 Notion 更新元件、迴路模組、氣缸系列 =====
   A. 從網站更新：讀公開網站上每天由 Notion 同步好的 data/（不用金鑰，直接點開 tool.html 也能用）
   B. 直接讀 Notion：用 start.bat 開啟，由 server.ps1 帶著 token.txt 的金鑰代為讀取（金鑰不會進到網頁）
   更新後存在這台電腦的瀏覽器，下次離線開啟仍然有效。套用與檢查沿用 27-v164-backend-data.js 的 apply()。
   Notion 欄位的讀法和 scripts/sync-notion.mjs 相同，兩邊要一起改。 */
(function () {
  "use strict";
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (window.claude || !(location.protocol === "file:" || local) || !window.__data164 || !window.__lib138) return;   /* 公開網站本來就會自動同步 */
  var KEY = "pt260_data", AUTO = "pt260_auto", SITE = "https://aileoyeh.github.io/pneumatic-tool/data/", NO = "https://www.notion.so/";
  var DB = { modules: "43662288bc13812c9faec89256024891", symbols: "43662288bc138186914ee218533d738b", cylinders: "43662288bc13817b9193de9f72f50c3b", guide: "43662288bc1381999c38f66a65580bf3", accessories: "44462288bc13818482b1d4dfe4069126" };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); }, OFF = window.__OFFLINE_DATA || {};
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  /* 程式內建的那一份（還原用，也當作 Notion 沒有的欄位的底稿） */
  var BUILT = { v: 1, src: "內建", manifest: clone(OFF.manifest || {}), modlib: clone({ cats: MODLIB.cats, guide: MODLIB.guide, mods: MODLIB.mods }), symbols: clone(OFF.symbols || { syms: [] }), cylinders: clone(OFF.cylinders || { series: [] }), accessories: clone(OFF.accessories || { rules: [] }) }, cur = BUILT;
  BUILT.modlib.mods.forEach(function (m) { m.c.forEach(function (c) { if (c[7] && c[7].lock) { delete c[7].lock; if (!Object.keys(c[7]).length) c.length = 7; } }); });   /* 程式開啟後加的標記，不算資料內容 */

  function check(d) {
    if (!d || !d.modlib || !Array.isArray(d.modlib.mods) || !d.modlib.mods.length || !d.modlib.cats) throw new Error("資料檔裡沒有迴路模組");
    if (!d.symbols || !Array.isArray(d.symbols.syms)) d.symbols = { syms: [] }; if (!d.cylinders || !Array.isArray(d.cylinders.series)) d.cylinders = { series: [] }; if (!d.accessories || !Array.isArray(d.accessories.rules)) d.accessories = clone(cur.accessories || BUILT.accessories); if (!d.manifest) d.manifest = {}; return d;
  }
  function when(d) { return String((d.manifest || {}).updated || (d.manifest || {}).date || ""); }
  function stamp(d) { return when(d).replace(/（.*$/, ""); }
  function apply(d) {
    check(d); var r = window.__data164.apply(clone(d.modlib), clone(d.symbols), clone(d.cylinders)); if (!r.mods) throw new Error("資料格式不對，沒有可用的模組，已保留原本的資料");
    if (window.__acc270) window.__acc270.set(clone(d.accessories.rules)); else window.__accPending270 = clone(d.accessories.rules);
    cur = d; Object.assign(window.__data164, { src: d.src, manifest: d.manifest, counts: r }); badge(r); if (window.__t2d && window.__t2d.reset) window.__t2d.reset();
    var n = document.querySelector('#start138 [data-go="lib"] span'); if (n) n.textContent = r.mods + " 個常用迴路"; try { render(); } catch (e) {} return r;
  }
  function badge(r) { var b = document.getElementById("data-src"); if (!b) return; b.textContent = "資料 " + (stamp(cur).slice(0, 10) || "內建"); b.title = "後端資料（" + cur.src + "）" + when(cur) + "\n點一下可以從 Notion 更新"; b.style.cursor = "pointer"; b.style.textDecoration = "underline"; }
  function keep(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }

  /* ---------- 前後差異 ---------- */
  function diff(a, b) {
    function cmp(x, y, id, name, f) {
      var A = {}, B = {}, o = { add: [], mod: [], del: [] }; x.forEach(function (i) { A[i[id]] = i; }); y.forEach(function (i) { B[i[id]] = i; });
      Object.keys(B).forEach(function (k) { if (!A[k]) o.add.push(name(B[k])); else if (f(A[k]) !== f(B[k])) o.mod.push(name(B[k])); }); Object.keys(A).forEach(function (k) { if (!B[k]) o.del.push(name(A[k])); }); return o;
    }
    var on = function (L) { return L.filter(function (i) { return !i.status || i.status === "啟用"; }); };
    return [["迴路", cmp(a.modlib.mods, b.modlib.mods, "id", function (m) { return m.id + " " + m.name; }, function (m) { return JSON.stringify([m.name, m.cat, m.use, m.sel, m.warn, m.fail, m.keys, m.sort, m.c, m.w]); })],
      ["元件", cmp(on(a.symbols.syms), on(b.symbols.syms), "id", function (s) { return s.nm || s.id; }, function (s) { return JSON.stringify([s.nm, s.cat, s.ds, s.sort, s.svg, s.ports]); })],
      ["氣缸系列", cmp(on(a.cylinders.series), on(b.cylinders.series), "prefix", function (s) { return s.brand + " " + s.prefix; }, function (s) { return JSON.stringify([s.brand, s.type]); })],
      ["配件規則", cmp(a.accessories.rules, b.accessories.rules, "id", function (r) { return r.name; }, function (r) { return JSON.stringify([r.brand, r.series, r.kind, r.name, r.model, r.cond, r.must, r.ok, r.note]); })]];
  }
  function diffHtml(D) {
    var h = D.map(function (d) { return [["add", "新增"], ["mod", "修改"], ["del", "下架"]].map(function (k) { var L = d[1][k[0]]; return L.length ? "<li><b>" + d[0] + k[1] + " " + L.length + "：</b>" + esc(L.slice(0, 12).join("、")) + (L.length > 12 ? "…" : "") + "</li>" : ""; }).join(""); }).join("");
    return h ? '<ul class="al">' + h + "</ul>" : "<p>內容和原本的一樣，沒有變動。</p>";
  }

  /* ---------- A. 網站上同步好的資料 ---------- */
  function get(u, type) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 30000); return fetch(u, { cache: "no-cache", credentials: "omit", signal: c.signal }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r[type || "json"](); }).finally(function () { clearTimeout(t); }); }
  async function fromSite() {
    var a = await Promise.all([get(SITE + "manifest.json"), get(SITE + "modlib.js", "text"), get(SITE + "symbols.json"), get(SITE + "cylinders.json"), get(SITE + "accessories.json").catch(function () { return null; })]), s = a[1], i = s.indexOf("window.MODLIB="), j = s.lastIndexOf("}");
    if (i < 0) throw new Error("網站的模組庫格式不對"); return check({ v: 1, src: "網站", manifest: a[0], modlib: JSON.parse(s.slice(i + 14, j + 1)), symbols: a[2], cylinders: a[3], accessories: a[4] });
  }

  /* ---------- B. 直接讀 Notion（經過本機的 server.ps1） ---------- */
  var H = { "X-PT": "1" };
  async function ping() { if (!local) return null; try { var r = await fetch("/api/ping", { headers: H, signal: AbortSignal.timeout ? AbortSignal.timeout(3000) : undefined }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
  async function api(path, body) {
    for (var k = 0; ; k++) {
      var r = await fetch("/api/notion/" + path, { method: body ? "POST" : "GET", headers: Object.assign({ "Content-Type": "application/json" }, H), body: body ? JSON.stringify(body) : undefined });
      if (r.ok) return r.json(); if ((r.status === 429 || r.status >= 500) && k < 4) { await new Promise(function (f) { setTimeout(f, 1000 << k); }); continue; }
      throw new Error(r.status === 401 ? "金鑰不對，請檢查 token.txt" : r.status === 404 ? "金鑰沒有這個資料庫的權限。到 Notion 後端資料庫頁面右上角「⋯ → 連線」加入你的整合" : r.status === 502 ? "連不到 Notion，請檢查網路" : "Notion 回應 " + r.status);
    }
  }
  async function all(id) { var out = [], c; do { var r = await api("databases/" + id + "/query", c ? { page_size: 100, start_cursor: c } : { page_size: 100 }); out = out.concat(r.results.filter(function (p) { return !p.archived && !p.in_trash; })); c = r.has_more && r.next_cursor; } while (c); return out; }
  async function firstCode(id) { var c = ""; do { var r = await api("blocks/" + id + "/children?page_size=100" + (c ? "&start_cursor=" + c : "")), b = r.results.filter(function (x) { return x.type === "code"; })[0]; if (b) return plain(b.code.rich_text); c = r.has_more && r.next_cursor; } while (c); return ""; }
  async function file(u, type) { var r = await fetch("/api/file?u=" + encodeURIComponent(u), { headers: H }); if (!r.ok) throw new Error("附檔讀不到（" + r.status + "）"); return r[type](); }
  function plain(a) { return (a || []).map(function (t) { return t.plain_text; }).join(""); }
  function P(pg, n) { var p = (pg.properties || {})[n]; if (!p) return ""; if (p.type === "title" || p.type === "rich_text") return plain(p[p.type]).trim(); if (p.type === "select") return p.select ? p.select.name : ""; if (p.type === "number") return p.number; if (p.type === "files") return p.files.map(function (f) { return { name: f.name, url: (f.file || f.external || {}).url }; }); return ""; }
  function split(s) { return String(s || "").split(/[、,，;；]/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function parseDrawing(txt) {
    var c = [], w = [], states = []; String(txt).split(/\r?\n/).forEach(function (line) {
      var f = line.split("|"), a;
      if (f[0] === "C" && f.length >= 8) { a = [f[1], f[2], +f[3] || 0, +f[4] || 0, +f[5] || 0, +f[6] || 0, f[7] || ""]; var x = f.slice(8).join("|").trim(); if (x) try { a.push(JSON.parse(x)); } catch (e) {} c.push(a); }
      else if (f[0] === "W" && f.length >= 3) { a = [f[1], f[2], f[3] || ""]; var r = (f[4] || "").split(",").map(Number).filter(function (n) { return !isNaN(n); }); if (r.length >= 2 || f[5]) a.push(r.length >= 2 ? r : []); if (f[5]) a.push(f[5]); w.push(a); }
      else if (f[0] === "S" && f.length >= 3) states.push({ state: f[1], ports: f[2].split(/[;,，、]/).map(function (x) { return x.split("=").map(function (y) { return y.trim(); }); }).filter(function (x) { return x.length === 2 && x[0]; }), checked: f[3] !== "0" });
    }); return { c: c, w: w, states: states };
  }
  function fromState(o) {
    return { c: (o.comps || o.components || []).map(function (x) { var p = x.props || {}, e = {}; Object.keys(p).forEach(function (k) { if (["brand", "model", "tag", "station", "accessories"].indexOf(k) < 0) e[k] = p[k]; }); var a = [x.id, x.type, x.x, x.y, x.rot || 0, x.mir ? 1 : 0, p.tag || ""]; if (Object.keys(e).length) a.push(e); return a; }),
      w: (o.wires || []).map(function (x) { var a = [x.from, x.to, x.dia || ""], r = []; (x.route || []).forEach(function (q) { r.push(q.x, q.y); }); if (r.length || x.color) a.push(r); if (x.color) a.push(x.color); return a; }) };
  }
  /* 底稿同步之後沒再改過的列，圖面直接沿用，不必一列一列去讀 */
  function baseTime(d) { var m = /(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)/.exec(when(d)); return m ? Date.parse(m[1] + "T" + m[2] + ":00+08:00") - 15 * 60000 : 0; }
  async function fromNotion(drafts, say, full) {
    var base = cur.modlib, BASE = {}, t0 = full ? 0 : baseTime(cur), t1 = new Date(), warn = [], mods = []; base.mods.forEach(function (m) { BASE[m.id] = m; }); say("讀取迴路模組…");
    var pg = await all(DB.modules), n = 0;
    for (var p of pg) {
      n++; var id = P(p, "編號"), st = P(p, "狀態") || "啟用"; if (!id || !(st === "啟用" || drafts && st === "草稿")) continue; var b = BASE[id] || {}, cat = (P(p, "類別") || "").split(" ")[0] || b.cat, m = Object.assign({}, b, { id: id, cat: cat });
      m.name = (P(p, "名稱") || String(b.name || id).replace(/^（草稿）/, "")); if (st === "草稿") m.name = "（草稿）" + m.name; m.use = P(p, "用途"); m.sel = P(p, "選用時機"); m.warn = P(p, "注意"); var fail = [P(p, "斷電"), P(p, "斷氣"), P(p, "復氣")]; m.fail = fail.some(Boolean) ? fail : m.fail || []; m.keys = split(P(p, "關鍵字"));
      var parts = {}; split(P(p, "元件清單")).forEach(function (s) { var r = /^(.+?)\s*[×xX]\s*(\d+)$/.exec(s); if (r) parts[r[1]] = +r[2]; }); if (Object.keys(parts).length) m.parts = parts; m.sort = P(p, "排序") || 0; m.status = "啟用";
      var jf = (P(p, "迴路檔") || []).filter(function (f) { return /\.json$/i.test(f.name || "") && f.url; })[0], dr = null;
      if (!(b.c && b.c.length && Date.parse(p.last_edited_time) < t0)) {
        say("讀取圖面 " + id + "（" + n + "／" + pg.length + "）…"); if (jf) try { dr = fromState(await file(jf.url, "json")); } catch (e) { warn.push(id + "：迴路檔" + e.message + "，改用頁面裡的圖面"); }
        if (!dr) { var code = await firstCode(p.id); if (code) dr = parseDrawing(code); }
      }
      if (dr && dr.c.length) { var old = new Map((b.w || []).map(function (x) { return [x[0] + ">" + x[1], x]; })); m.w = dr.w.map(function (x) { var o = old.get(x[0] + ">" + x[1]); if (o && o[4] && !x[4]) return x.slice(0, 3).concat([x[3] && x[3].length ? x[3] : o[3] || [], o[4]]); return x; }); m.c = dr.c; if (dr.states && dr.states.length && !(m.states && m.states.length)) m.states = dr.states; }
      if (!m.c || !m.c.length) { warn.push(id + "：沒有圖面，先不載入（在 Notion「迴路檔」附上工具存的 .json）"); continue; }
      if (!/^[A-Za-z]{1,3}\d{1,3}[A-Za-z0-9_-]{0,8}$/.test(id)) { warn.push(id + "：編號格式不對，例 H26"); continue; } if (!base.cats[cat]) { warn.push(id + "：沒有選類別"); continue; } if (/[<>`]/.test(JSON.stringify([m.c, m.w]))) { warn.push(id + "：圖面含不允許的字元 < > `"); continue; } mods.push(m);
    }
    mods.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); }); if (!mods.length) throw new Error("Notion 沒有讀到任何啟用的模組，已保留原本的資料");
    say("讀取怎麼選模組…"); var g = (await all(DB.guide)).filter(function (p) { return (P(p, "狀態") || "啟用") === "啟用"; }).map(function (p) { return [P(p, "需求"), split(P(p, "建議模組")), P(p, "排序") || 0]; }).filter(function (r) { return r[0] && r[1].length; }).sort(function (a, b) { return a[2] - b[2]; }).map(function (r) { return r.slice(0, 2); });
    say("讀取元件符號…"); var OS = {}, syms = []; cur.symbols.syms.forEach(function (s) { OS[s.id] = s; });
    for (var q of await all(DB.symbols)) {
      var sid = P(q, "代號"); if (!sid) continue; var s = { id: sid, nm: P(q, "名稱"), cat: P(q, "分類"), ds: P(q, "說明"), sort: P(q, "排序") || 0, status: P(q, "狀態") || "啟用" }, sf = (P(q, "符號SVG") || []).filter(function (f) { return f.url; })[0];
      if (sf) { try { s.svg = OS[sid] && OS[sid].svg && Date.parse(q.last_edited_time) < t0 ? OS[sid].svg : await file(sf.url, "text"); s.ports = P(q, "接點"); s.w = P(q, "寬") || undefined; s.h = P(q, "高") || undefined; if (!s.ports) warn.push(sid + "：新符號沒填「接點」，不會顯示"); } catch (e) { warn.push(sid + "：符號 SVG " + e.message); } } syms.push(s);
    }
    syms.sort(function (a, b) { return a.sort - b.sort; });
    say("讀取氣缸系列…"); var ser = (await all(DB.cylinders)).map(function (p) { return { prefix: P(p, "系列前綴"), brand: P(p, "品牌"), type: P(p, "型式"), status: P(p, "狀態") || "啟用" }; }).filter(function (s) { return s.prefix; });
    say("讀取配件規則…"); var acc = null; try { acc = (await all(DB.accessories)).filter(function (p) { return (P(p, "狀態") || "啟用") === "啟用" && P(p, "配件名稱"); }).map(function (p) { return { id: p.id.replace(/-/g, "").slice(-12), cat: P(p, "主件類別"), brand: P(p, "主件品牌"), series: split(P(p, "主件系列")), kind: P(p, "配件類別"), name: P(p, "配件名稱"), model: P(p, "建議配件型號"), cond: P(p, "適用條件"), must: P(p, "是否必買") === "必買", ok: P(p, "確認狀態") === "已確認", note: P(p, "備註") }; }).filter(function (r) { if (r.series.length) return true; warn.push("配件規則「" + r.name + "」：沒有填主件系列"); });
      acc.sort(function (a, b) { return (a.brand + a.name).localeCompare(b.brand + b.name, "zh-Hant") || (a.id < b.id ? -1 : 1); }); } catch (e) { warn.push("配件規則庫：" + e.message); }
    var tw = new Date(t1.getTime() + 8 * 3600e3).toISOString();
    return check({ v: 1, src: "Notion 直接讀取", manifest: { date: tw.slice(0, 10), updated: tw.slice(0, 16).replace("T", " ") + "（台灣時間）", warnings: warn }, modlib: { cats: base.cats, guide: g.length ? g : base.guide, mods: mods }, symbols: { syms: syms }, cylinders: { series: ser }, accessories: acc ? { rules: acc } : null });
  }

  /* ---------- 畫面 ---------- */
  var d = null, busy = false;
  function $(id) { return document.getElementById(id); }
  function close() { if (d && !busy) { d.remove(); d = null; document.removeEventListener("keydown", key, true); } }
  function key(e) { if (e.key === "Escape") { e.preventDefault(); close(); } e.stopPropagation(); }
  function info() { var on = cur.symbols.syms.filter(function (s) { return s.status !== "隱藏"; }).length; return "<b>" + esc(stamp(cur) || "內建資料") + "</b>（來源：" + esc(cur.src) + "）　迴路 " + cur.modlib.mods.length + "、元件 " + on + "、氣缸系列 " + cur.cylinders.series.filter(function (s) { return s.status === "啟用"; }).length + "、配件規則 " + cur.accessories.rules.length; }
  async function open() {
    if (d) return; try { if (window.__sim.S.on) window.__sim.stop(); } catch (e) {}
    d = document.createElement("div"); d.className = "dlg138 t2d n260"; var auto = false; try { auto = localStorage.getItem(AUTO) === "1"; } catch (e) {}
    d.innerHTML = '<div class="dlgbox" role="dialog" aria-modal="true" aria-label="後端資料"><div class="th"><b>後端資料（Notion）</b><button type="button" class="x" data-a="x" aria-label="關閉">×</button></div><div class="tb"><p id="n-i">' + info() + '</p>' +
      '<div class="ns"><div><b>從網站更新</b><span>Notion 每天凌晨 3 點同步到網站。需要網路，不用金鑰。</span></div><button type="button" class="btn pri" data-a="site">更新</button></div>' +
      '<div class="ns"><div><b>直接讀 Notion</b><span id="n-d">檢查中…</span><label id="n-dl" hidden><input type="checkbox" id="n-dr"> 也載入「草稿」，先在這台電腦試用</label></div><button type="button" class="btn" data-a="live" id="n-l" disabled>立即讀取</button></div>' +
      '<div id="n-s" role="status"></div><label class="na"><input type="checkbox" id="n-a"' + (auto ? " checked" : "") + '> 開啟工具時，自動檢查網站有沒有新資料</label>' +
      '<h4>到 Notion 維護</h4><div class="ex nl">' + [["modules", "迴路模組"], ["symbols", "元件符號"], ["cylinders", "氣缸系列"], ["guide", "怎麼選模組"], ["accessories", "配件規則庫"]].map(function (k) { return '<a href="' + NO + DB[k[0]] + '" target="_blank" rel="noopener noreferrer">' + k[1] + "</a>"; }).join("") + '</div><details><summary>怎麼新增或修改</summary><ul class="al"><li><b>改說明、分類、排序：</b>直接改那一列。</li><li><b>下架：</b>狀態改「停用」；元件改「隱藏」。</li><li><b>新增或修改迴路：</b>在工具畫好 → 檔案 → 另存檔案，把 .json 附到「迴路檔」。</li><li><b>新增元件：</b>SVG 附到「符號SVG」，「接點」填 1:0,20; 2:60,20。</li></ul></details>' +
      '<h4>換電腦、沒有網路時</h4><div class="ac"><button type="button" class="btn" data-a="out">匯出資料檔</button><button type="button" class="btn" data-a="in">匯入資料檔</button><button type="button" class="btn" data-a="reset">還原內建資料</button><input type="file" id="n-f" accept=".json" hidden></div></div></div>';
    document.body.appendChild(d); document.addEventListener("keydown", key, true);
    d.addEventListener("click", function (e) {
      if (e.target === d) return close(); var b = e.target.closest("[data-a]"); if (!b) return; var a = b.getAttribute("data-a");
      if (a === "x") close(); else if (a === "site") run(fromSite, "從網站下載…"); else if (a === "live") { var dr = $("n-dr").checked; run(function () { return fromNotion(dr, say); }, "連線 Notion…"); }
      else if (a === "out") deliverFile("氣壓迴路後端資料_" + (stamp(cur).slice(0, 10) || "內建") + ".json", JSON.stringify(cur), "application/json"); else if (a === "in") $("n-f").click();
      else if (a === "reset") run(async function () { return clone(BUILT); }, "還原…", true);
    });
    $("n-a").onchange = function () { try { localStorage.setItem(AUTO, this.checked ? "1" : ""); } catch (e) {} };
    $("n-f").onchange = function () { var f = this.files[0]; this.value = ""; if (f) run(async function () { var o = JSON.parse((await f.text()).replace(/^\uFEFF/, "")); check(o); return { v: 1, src: "匯入檔", manifest: o.manifest, modlib: o.modlib, symbols: o.symbols, cylinders: o.cylinders, accessories: o.accessories }; }, "讀取檔案…"); };
    d.querySelector("[data-a=site]").focus(); var g = await ping(); if (!d) return;
    if (g && g.token) { $("n-d").textContent = "改完 Notion 馬上看得到，不必等隔天同步。"; $("n-l").disabled = false; $("n-dl").hidden = false; }
    else $("n-d").textContent = g ? "還沒有金鑰：把 Notion 整合的 secret 存成 token.txt，放在 start.bat 旁邊，再重開。做法看「使用說明.txt」。" : "要用離線包的 start.bat 開啟工具才能用。";
  }
  function say(t, bad) { var s = $("n-s"); if (s) { s.textContent = t; s.className = bad ? "bad" : ""; } }
  async function run(f, t, reset) {
    if (busy) return; busy = true; d.querySelectorAll("button").forEach(function (b) { b.setAttribute("data-w", b.disabled ? 1 : 0); b.disabled = true; }); say(t);
    try {
      var n = await f(), was = cur, D = diff(was, n); apply(n); var ok = true; if (reset) { try { localStorage.removeItem(KEY); } catch (e) {} } else ok = keep(n);
      var w = (n.manifest.warnings || []); $("n-i").innerHTML = info(); $("n-s").className = ""; $("n-s").innerHTML = "<b>" + (reset ? "已還原成程式內建的資料。" : "更新完成。") + "</b>" + diffHtml(D) + (w.length ? "<p><b>Notion 上要補的：</b></p><ul class=\"al\">" + w.slice(0, 20).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + (ok ? "" : '<p class="bad">瀏覽器存不下，關掉後會還原。請按「匯出資料檔」留存。</p>');
    } catch (e) { say("沒有更新：" + (e.name === "AbortError" || e instanceof TypeError ? "連不上，請檢查網路。原本的資料還在。" : e.message), 1); console.warn(e); }
    busy = false; if (d) d.querySelectorAll("button").forEach(function (b) { b.disabled = b.getAttribute("data-w") === "1"; });
  }

  /* ---------- 開啟時：存過的比內建新就用存過的 ---------- */
  if (!window.__data164.manifest) window.__data164.manifest = BUILT.manifest;
  try { var sv = JSON.parse(localStorage.getItem(KEY) || "null"); if (sv && sv.v === 1 && stamp(sv) > stamp(BUILT)) apply(sv); } catch (e) { console.warn("後端資料", e); if (cur !== BUILT) try { apply(BUILT); } catch (er) {} }
  badge();
  document.addEventListener("click", function (e) { if (e.target.id === "data-src") open(); });
  var dd = $("dd-file"), bt = document.createElement("button"); bt.className = "ddi"; bt.id = "b-notion260"; bt.textContent = "後端資料（Notion）…"; var ln = document.createElement("div"); ln.className = "ddline"; dd.appendChild(ln); dd.appendChild(bt); bt.addEventListener("click", open);
  try { if (localStorage.getItem(AUTO) === "1") setTimeout(function () { get(SITE + "manifest.json").then(function (m) { if (stamp({ manifest: m }) > stamp(cur)) uiAlert("Notion 有新的元件或迴路資料（" + stamp({ manifest: m }).slice(0, 10) + "），點右下角的「資料」日期更新"); }).catch(function () {}); }, 2500); } catch (e) {}
  window.__notion260 = { open: open, fromSite: fromSite, fromNotion: fromNotion, apply: apply, diff: diff, get cur() { return cur; }, built: BUILT };
  var css = document.createElement("style"); css.textContent = ".n260 .dlgbox{width:min(600px,96vw)}.n260 .tb p{margin:0 0 10px;font-size:13.5px;line-height:1.6}.n260 .ns{display:flex;align-items:center;gap:14px;padding:12px 0;border-top:1px solid var(--line2)}.n260 .ns>div{flex:1;min-width:0}.n260 .ns b{display:block;font-size:14px}.n260 .ns span,.n260 .ns label{display:block;font-size:12.5px;color:var(--sub);line-height:1.55;margin-top:2px}.n260 .ns [hidden]{display:none}.n260 .ns .btn{flex:none}.n260 input[type=checkbox]{width:auto;margin:0 6px 0 0;vertical-align:-1px}.n260 #n-s{font-size:13px;line-height:1.6}.n260 #n-s:not(:empty){background:#F1F6FB;border-radius:6px;padding:10px 12px;margin:4px 0 10px}.n260 #n-s.bad,.n260 .bad{color:#B3261E}.n260 .na{display:block;font-size:13px;margin:6px 0}.n260 .nl a{color:#1D66AD;font-size:13px}.n260 summary{cursor:pointer;font-size:13px;color:#1D66AD}.n260 details{font-size:13px}"; document.head.appendChild(css);
})();
