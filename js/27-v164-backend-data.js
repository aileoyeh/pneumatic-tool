/* ===== v1.6.4：後端資料（Notion → GitHub Action → data/*.json）=====
   模組庫由 data/modlib.js 直接載入；開啟時再讀 data/manifest.json、symbols.json、cylinders.json；讀不到（離線、本機開檔）就用程式內建資料。
   標題列版本號旁顯示「資料 日期」＝讀到後端，「內建資料」＝用程式內建。網址加 #nodata 可強制用內建。 */
(function () {
  "use strict";
  var BAD = /[<>`]/;                          /* 圖面與代號不可含 HTML 字元（防惡意資料） */
  var ID = /^[A-Za-z]{1,3}\d{1,3}[A-Za-z0-9_-]{0,8}$/;
  window.__data164 = { src: "builtin" };
  function badge(txt, tip) {
    /* 放在狀態列：資料晚一點才讀到，不能把上方選單往右推 */
    var v = document.getElementById("st-xy170"); if (!v) return;
    var b = document.getElementById("data-src");
    if (!b) { b = document.createElement("span"); b.id = "data-src"; v.parentNode.insertBefore(b, v); }
    b.textContent = txt; b.title = tip || "";
  }
  function clean(v) {                         /* 遞迴檢查字串 */
    if (typeof v === "string") return !BAD.test(v);
    if (Array.isArray(v)) return v.every(clean);
    if (v && typeof v === "object") return Object.keys(v).every(function (k) { return !BAD.test(k) && clean(v[k]); });
    return true;
  }
  function str(v) { return v == null ? "" : String(v); }

  /* ---------- 迴路模組 ---------- */
  function applyMods(d) {
    if (!d || !Array.isArray(d.mods) || !window.__lib138) return 0;
    var cats = window.__lib138.data.cats, SYMS = window.SYM || {};
    if (d.cats && typeof d.cats === "object") { var nc = {}; Object.keys(d.cats).forEach(function (k) { if (/^[A-Z]{1,2}$/.test(k)) nc[k] = str(d.cats[k]); }); cats = nc; }
    var seen = {}, out = [];
    d.mods.forEach(function (m) {
      if (!m || !ID.test(m.id) || seen[m.id] || !cats[m.cat]) return;
      if (m.status && m.status !== "啟用") return;
      if (!Array.isArray(m.c) || !Array.isArray(m.w) || !m.c.length) return;
      if (!clean(m.c) || !clean(m.w) || !clean(m.modules || []) || !clean(m.supply || "")) return;
      if (!m.c.every(function (a) { return Array.isArray(a) && SYMS[a[1]]; })) return;
      if (m.modules && !m.modules.every(function (p) { return Array.isArray(p) && ID.test(p[0]); })) return;
      seen[m.id] = 1;
      m.name = str(m.name); m.use = str(m.use); m.sel = str(m.sel); m.warn = str(m.warn);
      if (!Array.isArray(m.fail) || m.fail.length !== 3) m.fail = [];
      if (!Array.isArray(m.keys)) m.keys = []; if (!Array.isArray(m.states)) m.states = [];
      if (!m.parts || typeof m.parts !== "object") m.parts = {};
      if (["pass", "part", "none"].indexOf(m.sim) < 0) delete m.sim;
      if (!Array.isArray(m.drc)) m.drc = [];
      out.push(m);
    });
    if (!out.length) return 0;
    out.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    var gd = Array.isArray(d.guide) ? d.guide.filter(function (r) { return Array.isArray(r) && clean(r) && Array.isArray(r[1]); })
      .map(function (r) { return [str(r[0]), r[1].filter(function (id) { return ID.test(id) && seen[id]; })]; }) : null;
    window.__lib138.reload({ cats: cats, mods: out, guide: gd });
    return out.length;
  }

  /* ---------- 元件符號 ---------- */
  var NSV = "http://www.w3.org/2000/svg", OKTAG = /^(svg|g|path|line|polyline|polygon|rect|circle|ellipse|text|tspan|defs|marker|use|title)$/i;
  function safeSvg(txt) {
    var doc = new DOMParser().parseFromString(String(txt || ""), "image/svg+xml"), root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.getElementsByTagName("parsererror").length) return null;
    (function walk(el) {
      [].slice.call(el.children).forEach(function (c) { if (!OKTAG.test(c.localName)) { c.remove(); return; } walk(c); });
      [].slice.call(el.attributes).forEach(function (a) {
        var n = a.name.toLowerCase();
        if (/^on/.test(n) || ((n === "href" || n === "xlink:href") && !/^#/.test(a.value)) || /url\s*\(\s*['"]?\s*[^#'"\s]/i.test(a.value)) el.removeAttribute(a.name);
      });
    })(root);
    return root;
  }
  function ports(t) {
    var out = []; str(t).split(/[;；]/).forEach(function (s) {
      var m = /^\s*([\w.+-]+)\s*[:：]\s*(-?[\d.]+)\s*[,，]\s*(-?[\d.]+)\s*$/.exec(s); if (m) out.push({ id: m[1], x: +m[2], y: +m[3] });
    });
    return out;
  }
  function applySyms(d) {
    var S = window.SYM; if (!d || !Array.isArray(d.syms) || !S) return 0;
    var n = 0, order = [];
    d.syms.forEach(function (s) {
      if (!s || !/^[\w-]{1,40}$/.test(s.id)) return;
      var e = S[s.id];
      if (!e && s.svg) {                       /* 後端新增的符號 */
        var root = safeSvg(s.svg), pp = ports(s.ports), w = +s.w || 60, h = +s.h || 40;
        if (!root || !pp.length) return;
        var vb = root.getAttribute("viewBox") || ("0 0 " + w + " " + h);
        e = S[s.id] = { nm: str(s.nm) || s.id, cat: str(s.cat) || "其他", w: w, h: h, no: 1, ext164: 1,
          draw: function (g) { var sv = document.createElementNS(NSV, "svg"); sv.setAttribute("width", w); sv.setAttribute("height", h); sv.setAttribute("viewBox", vb); sv.setAttribute("overflow", "visible");
            [].forEach.call(root.childNodes, function (c) { sv.appendChild(document.importNode(c, true)); }); g.appendChild(sv); },
          ports: function () { return pp.map(function (q) { return { id: q.id, x: q.x, y: q.y }; }); } };
      }
      if (!e) return;
      var o9 = (window.__old190 || {})[s.id] || [];   /* v1.9.0：Notion 還是舊的名稱、分類時用新版；改過才以 Notion 為準 */
      if (s.nm && s.nm !== o9[0]) e.nm = str(s.nm); if (s.cat && s.cat !== o9[1]) e.cat = str(s.cat); if (s.ds != null) e.ds = str(s.ds);
      e.hidden = s.status === "隱藏";
      order.push({ k: s.id, o: +s.sort || 0 }); n++;
    });
    /* 依「排序」重排（物件的鍵順序＝零件面板的順序；沒列到的放最後） */
    order.sort(function (a, b) { return a.o - b.o; });
    var listed = {}; order.forEach(function (x) { listed[x.k] = 1; });
    var rest = Object.keys(S).filter(function (k) { return !listed[k]; });
    order.map(function (x) { return x.k; }).concat(rest).forEach(function (k) { var v = S[k]; delete S[k]; S[k] = v; });
    try { buildPalette(); } catch (e) {}
    return n;
  }

  /* ---------- 氣缸系列 ---------- */
  function applyCyl(d) {
    if (!d || !Array.isArray(d.series)) return 0;
    window.__cylSeries = d.series.filter(function (t) { return t && t.prefix && (!t.status || t.status === "啟用"); })
      .map(function (t) { return { prefix: str(t.prefix).toUpperCase(), brand: str(t.brand), type: str(t.type) }; });
    return window.__cylSeries.length;
  }

  window.__data164.apply = function (m, s, c) { return { mods: applyMods(m), syms: applySyms(s), cyl: applyCyl(c) }; };
  if (location.protocol === "file:" || /(^|[#&])nodata\b/.test(location.hash) || !window.fetch) { badge("內建資料", "本機開檔或離線，使用程式內建的模組與符號"); return; }
  function get(f) { return fetch("data/" + f, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(f + " " + r.status); return r.json(); }); }
  get("manifest.json").then(function (man) {
    function opt(f) { return get(f).catch(function () { return null; }); }
    return Promise.all([null, opt("symbols.json"), opt("cylinders.json"), man.counts && man.counts.accessories ? opt("accessories.json") : null]).then(function (a) {
      if (a[3] && window.__acc270) window.__acc270.set(a[3].rules);   /* 配件規則 */
      var r = { mods: 0, syms: 0, cyl: 0 };
      try { r.syms = applySyms(a[1]); } catch (e) { console.warn("symbols", e); }   /* 符號先，模組會檢查元件型別 */
      r.mods = (window.MODLIB && window.MODLIB.mods || []).length;   /* 模組庫已由 data/modlib.js 直接載入 */
      try { r.cyl = applyCyl(a[2]); } catch (e) { console.warn("cylinders", e); }
      window.__data164 = Object.assign(window.__data164, { src: "notion", manifest: man, counts: r });
      var dt = str(man.date || man.updated).slice(0, 10);
      badge("資料 " + dt, "後端資料（Notion 同步）：模組 " + r.mods + "、符號 " + r.syms + "、氣缸系列 " + r.cyl + (man.updated ? "\n同步時間 " + man.updated : ""));
      try { render(); } catch (e) {}
    });
  }).catch(function (e) { badge("內建資料", "讀不到後端資料（" + e.message + "），使用程式內建"); });
})();
