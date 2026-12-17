/* ===== v1.5.0 列印頁面：A4 橫向頁框可拖曳、縮放、多頁，每頁標題可改，預覽後一次多頁輸出 =====
   資料存在 state.pages=[{id,x,y,w,title}]（x,y,w＝整張紙在圖面上的位置與寬度），會跟著 .json 存檔。 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var PW = 281, PH = 194;          /* A4 橫向扣掉 8mm 邊界的可列印範圍（mm），和 @page 一致 */
  var TB = 70, PAD = 20;           /* 匯出圖：上方圖框 70、四周留白 20（同 buildExportSVG） */
  var pm = false, exp = null, drag = null;
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function P() { if (!state.pages) state.pages = []; return state.pages; }
  function H(p) { return p.w * PH / PW; }
  /* v1.6：左上角圖框跟紙張等比例，不管頁框拉多大，印出來的圖框大小都一樣（以頁寬 1200 為基準） */
  var REF = 1200;
  function K(p) { return p.w / REF; }
  function TBp(p) { return TB * K(p); }
  function R(p) { return { x: p.x + PAD, y: p.y + PAD + TBp(p), w: p.w - PAD * 2, h: H(p) - PAD * 2 - TBp(p) }; }

  /* 由圖面內容算出剛好一張 A4 的頁框 */
  function autoPage() {
    var bb = null; try { bb = contentBBox(); } catch (e) {}
    if (!bb) { var r = $("cv").getBoundingClientRect(); bb = { x: view.x + 40, y: view.y + 40, w: r.width / view.z - 80, h: r.height / view.z - 80 }; }
    /* 頁寬 w 要同時容納內容寬度，以及 內容高＋留白＋圖框（圖框高＝TB×w/REF） */
    var wH = ((bb.h + PAD * 2) / PH) / (1 / PW - TB / (REF * PH));
    var w = Math.max(bb.w + PAD * 2, wH), h = w * PH / PW, tb = TB * w / REF;
    return { id: uid(), x: Math.round(bb.x + bb.w / 2 - w / 2), y: Math.round(bb.y + bb.h / 2 - (h - tb) / 2 - tb), w: Math.round(w), title: "" };
  }
  function region() { var p = autoPage(); var r = R(p); return r; }
  window.__a4region150 = region;

  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }

  /* ---------- 畫頁框 ---------- */
  function draw() {
    var cv = $("cv"), g = $("a4g150");
    var onDraw = document.body.classList.contains("tab-draw");
    var list = pm ? P() : (exp ? (P().length ? P() : [autoPage()]) : []);
    if (!onDraw || !list.length) { if (g) g.remove(); return; }
    if (!g) g = el("g", { id: "a4g150" });
    if (g.parentNode !== cv || cv.lastChild !== g) cv.appendChild(g);
    g.innerHTML = "";
    var z = view.z || 1, n = list.length;
    list.forEach(function (p, i) {
      var h = H(p), pg = el("g", { "data-pgi": i }, g);
      /* 紙張 */
      el("rect", { x: p.x, y: p.y, width: p.w, height: h, fill: "rgba(255,255,255,.35)", stroke: "#111", "stroke-width": 1.6, "stroke-dasharray": "9 5", "vector-effect": "non-scaling-stroke", "pointer-events": "none" }, pg);
      /* 邊框拖曳區 */
      if (pm) el("rect", { x: p.x, y: p.y, width: p.w, height: h, fill: "none", stroke: "transparent", "stroke-width": 14, "vector-effect": "non-scaling-stroke", "pointer-events": "stroke", cursor: "move", "data-pg": p.id }, pg);
      /* 圖框（標題欄） */
      var kk = K(p);
      el("rect", { x: p.x + 8 * kk, y: p.y + 8 * kk, width: 330 * kk, height: 50 * kk, fill: "rgba(17,17,17,.035)", stroke: "#9AA0A6", "stroke-width": 1, "stroke-dasharray": "3 3", "vector-effect": "non-scaling-stroke", "pointer-events": "none" }, pg);
      var tt = el("text", { x: p.x + 18 * kk, y: p.y + 40 * kk, "font-size": 18 * kk, "font-weight": 700, fill: "#6B7280", "pointer-events": "none" }, pg);
      tt.textContent = p.title || state.meta.name || "（圖框標題：設備名稱）";
      /* 頁籤 */
      var fs = 12 / z, lab = "第 " + (i + 1) + " / " + n + " 頁" + (p.title ? "　" + p.title : "") + (exp ? "　← 點這頁就輸出這頁" : "");
      var tw = (lab.length * 12 + 20) / z, th = 22 / z;
      el("rect", { x: p.x, y: p.y - th, width: tw, height: th, fill: "#111", "pointer-events": pm ? "all" : "none", cursor: "move", "data-pg": p.id }, pg);
      var lt = el("text", { x: p.x + 8 / z, y: p.y - 7 / z, "font-size": fs, "font-weight": 700, fill: "#fff", "pointer-events": "none" }, pg); lt.textContent = lab;
      /* 縮放把手 */
      if (pm) {
        var s = 14 / z;
        el("rect", { x: p.x + p.w - s / 2, y: p.y + h - s / 2, width: s, height: s, fill: "#fff", stroke: "#111", "stroke-width": 1.6, "vector-effect": "non-scaling-stroke", cursor: "nwse-resize", "data-pgh": p.id }, pg);
      }
    });
  }
  window.__a4draw150 = draw;

  var _render = window.render;
  window.render = function () { var r = _render.apply(this, arguments); try { draw(); } catch (e) {} return r; };
  var _av = window.applyView;
  if (typeof _av === "function") window.applyView = function () { var r = _av.apply(this, arguments); try { draw(); } catch (e) {} return r; };

  /* ---------- 拖曳移動、右下角縮放 ---------- */
  function pt(e) { var r = $("cv").getBoundingClientRect(); return { x: view.x + (e.clientX - r.left) / view.z, y: view.y + (e.clientY - r.top) / view.z }; }
  $("cv").addEventListener("pointerdown", function (e) {
    if (!pm || e.button !== 0) return;
    var t = e.target, hid = t.getAttribute && t.getAttribute("data-pgh"), mid = t.getAttribute && t.getAttribute("data-pg");
    if (!hid && !mid) return;
    e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault();
    var p = P().filter(function (x) { return x.id === (hid || mid); })[0]; if (!p) return;
    try { pushHist(); } catch (er) {}
    var w = pt(e); drag = { p: p, k: hid ? "rs" : "mv", x0: w.x, y0: w.y, px: p.x, py: p.y, pw: p.w };
    function mv(ev) {
      var q = pt(ev);
      if (drag.k === "mv") { p.x = snap(drag.px + q.x - drag.x0); p.y = snap(drag.py + q.y - drag.y0); }
      else { var nw = Math.max(300, drag.pw + Math.max(q.x - drag.x0, (q.y - drag.y0) * PW / PH)); p.w = Math.round(nw); }
      draw(); panel();
    }
    function up() { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); drag = null; try { autosave(); } catch (er) {} }
    addEventListener("pointermove", mv); addEventListener("pointerup", up);
  }, true);

  /* ---------- 頁面模式 ---------- */
  function fitPages(list) {
    list = list || P(); if (!list.length) return;
    var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    list.forEach(function (p) { x1 = Math.min(x1, p.x); y1 = Math.min(y1, p.y - 30); x2 = Math.max(x2, p.x + p.w); y2 = Math.max(y2, p.y + H(p)); });
    var r = $("cv").getBoundingClientRect();
    view.z = Math.min(2.5, Math.max(.1, Math.min(r.width / (x2 - x1 + 80), r.height / (y2 - y1 + 80))));
    view.x = (x1 + x2) / 2 - r.width / 2 / view.z; view.y = (y1 + y2) / 2 - r.height / 2 / view.z;
    applyView(); render();
  }
  function enter() {
    if (!P().length) { try { pushHist(); } catch (e) {} P().push(autoPage()); try { autosave(); } catch (e) {} }
    pm = true; document.body.classList.add("pm150");
    var b = $("b-a4150"); if (b) { b.classList.add("on"); b.setAttribute("aria-pressed", "true"); }
    sel = null; selMulti = null;
    if (window.__openRight138) window.__openRight138();
    fitPages(); panel();
  }
  function leave() {
    pm = false; document.body.classList.remove("pm150");
    var b = $("b-a4150"); if (b) { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); }
    render();
  }
  window.__pages150 = { enter: enter, leave: leave, preview: function () { preview(); }, on: function () { return pm; }, fit: function () { fitPages(); panel(); } };

  /* ---------- 右側欄：頁面清單 ---------- */
  var side = $("side-r"), box = document.createElement("div"); box.id = "insp-pg"; side.appendChild(box);
  function panel() {
    if (!pm) return;
    var t = $("insp-title"); if (t) t.textContent = "列印頁面";
    var foc = document.activeElement && box.contains(document.activeElement) ? document.activeElement.getAttribute("data-ti") : null;
    if (foc != null) { /* 正在輸入標題：只更新尺寸，不重畫輸入框 */
      [].forEach.call(box.querySelectorAll("[data-sz]"), function (e) { var p = P()[+e.getAttribute("data-sz")]; if (p) e.textContent = scale(p); });
      return;
    }
    var L = P();
    box.innerHTML =
      '<p class="pgtip">拖曳虛線框或黑色頁籤移動，拖右下角白色方塊調整大小（固定 A4 橫向比例）。框越小、印出來越大。</p>' +
      '<div class="pglist">' + L.map(function (p, i) {
        return '<div class="pgit"><div class="pgh"><b>第 ' + (i + 1) + ' 頁</b><span data-sz="' + i + '">' + scale(p) + '</span>' +
          '<button class="ic" data-up="' + i + '" title="往前移"' + (i ? "" : " disabled") + '>↑</button><button class="ic" data-dn="' + i + '" title="往後移"' + (i < L.length - 1 ? "" : " disabled") + '>↓</button>' +
          '<button class="ic" data-go="' + i + '" title="畫面移到這頁">⌖</button><button class="ic dg" data-del="' + i + '" title="刪除這頁">×</button></div>' +
          '<label class="f">左上角圖框標題</label><input type="text" data-ti="' + i + '" value="' + esc(p.title) + '" placeholder="' + esc(state.meta.name || "空白＝用設備名稱") + '"></div>';
      }).join("") + "</div>" +
      '<button class="btn pgadd" data-add>＋ 新增一頁</button>' +
      '<div class="pgact"><button class="btn" data-pv>預覽</button><button class="btn pri" data-pr>列印／存 PDF</button></div>' +
      '<button class="btn pgx" data-x>結束頁面設定（Esc）</button>';
  }
  function scale(p) { return "列印比例約 " + Math.round(PW / p.w / 0.2646 * 100) + "%"; }
  box.addEventListener("input", function (e) {
    var i = e.target.getAttribute("data-ti"); if (i == null) return;
    var p = P()[+i]; if (!p) return; p.title = e.target.value; draw();
    clearTimeout(box._t); box._t = setTimeout(function () { try { autosave(); } catch (er) {} }, 400);
  });
  box.addEventListener("keydown", function (e) { if (e.target.tagName === "INPUT") e.stopPropagation(); });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var L = P(), i;
    if (b.hasAttribute("data-add")) {
      try { pushHist(); } catch (er) {}
      var last = L[L.length - 1], np = last ? { id: uid(), x: last.x + last.w + 60, y: last.y, w: last.w, title: "" } : autoPage();
      L.push(np); autosave(); fitPages(); panel(); return;
    }
    if (b.hasAttribute("data-pv")) return preview();
    if (b.hasAttribute("data-pr")) return printAll();
    if (b.hasAttribute("data-x")) return leave();
    if ((i = b.getAttribute("data-go")) != null) return fitPages([L[+i]]);
    if ((i = b.getAttribute("data-del")) != null) { i = +i; uiConfirm("刪除第 " + (i + 1) + " 頁的頁框？（圖面不會被刪）", function () { try { pushHist(); } catch (er) {} L.splice(i, 1); autosave(); if (!L.length) leave(); else { draw(); panel(); } }, "刪除"); return; }
    if ((i = b.getAttribute("data-up")) != null && +i > 0) { i = +i; try { pushHist(); } catch (er) {} L.splice(i - 1, 0, L.splice(i, 1)[0]); autosave(); draw(); panel(); return; }
    if ((i = b.getAttribute("data-dn")) != null && +i < L.length - 1) { i = +i; try { pushHist(); } catch (er) {} L.splice(i + 1, 0, L.splice(i, 1)[0]); autosave(); draw(); panel(); return; }
  });
  var _ins = window.__insp138;
  window.__insp138 = function () { var r = _ins ? _ins.apply(this, arguments) : null; if (pm) panel(); return r; };
  var _rr = window.render;
  window.render = function () { var r = _rr.apply(this, arguments); try { if (pm) { var t = $("insp-title"); if (t) t.textContent = "列印頁面"; if (!box.children.length) panel(); } } catch (e) {} return r; };

  /* ---------- 輸出：每頁一張 ---------- */
  function pageSVG(p, i, n) {
    var m = state.meta, keep = { name: m.name };
    if (p.title) m.name = p.title;
    var e; window.__tbK = K(p); try { e = buildExportSVG(R(p)); } finally { m.name = keep.name; window.__tbK = 0; }
    var s = e.svg;
    if (n > 1) {
      var W = parseFloat((/width="([\d.]+)"/.exec(s) || [0, 0])[1]);
      var kq = K(p);
      s = s.replace(/<\/svg>\s*$/, '<text x="' + (W - 16 * kq) + '" y="' + (34 * kq) + '" text-anchor="end" font-size="' + (13 * kq) + '" font-family="Arial, Noto Sans TC, sans-serif" fill="#555">第 ' + (i + 1) + " / " + n + " 頁</text></svg>");
    }
    return s;
  }
  function allSVG() { var L = P().length ? P() : [autoPage()]; return L.map(function (p, i) { return pageSVG(p, i, L.length); }); }
  function printAll() {
    var svgs = allSVG(), pb = $("printbox");
    if (!pb) { pb = document.createElement("div"); pb.id = "printbox"; document.body.appendChild(pb); }
    pb.innerHTML = svgs.map(function (s) { return '<div class="pg150">' + s + "</div>"; }).join("");
    closePv();
    setTimeout(function () { document.body.classList.add("rp"); window.print(); document.body.classList.remove("rp"); pb.innerHTML = ""; }, 60);
  }
  window.__printPages150 = printAll;

  /* ---------- 預覽 ---------- */
  var pv = null;
  function closePv() { if (pv) { pv.remove(); pv = null; document.removeEventListener("keydown", pvKey, true); } }
  function pvKey(e) { if (e.key === "Escape") { e.stopPropagation(); closePv(); } }
  function preview() {
    var svgs = allSVG(); closePv();
    pv = document.createElement("div"); pv.className = "pv150";
    pv.innerHTML = '<div class="pvt"><b>列印預覽</b><span>共 ' + svgs.length + " 頁・A4 橫向</span>" +
      (pm ? '<button class="btn" data-ed>回去調整頁框</button>' : '<button class="btn" data-ed>調整頁框</button>') +
      '<button class="btn pri" data-pr>列印／存 PDF</button><button class="x" data-x aria-label="關閉">×</button></div>' +
      '<div class="pvb">' + svgs.map(function (s, i) { return '<div class="sheet"><div class="in">' + s + '</div><div class="pn">第 ' + (i + 1) + " 頁</div></div>"; }).join("") + "</div>";
    pv.addEventListener("click", function (e) {
      if (e.target.closest("[data-x]") || e.target === pv) return closePv();
      if (e.target.closest("[data-pr]")) return printAll();
      if (e.target.closest("[data-ed]")) { closePv(); if (!pm) enter(); }
    });
    document.addEventListener("keydown", pvKey, true);
    document.body.appendChild(pv);
  }

  /* ---------- 「列印」改成：進入頁面設定 ---------- */
  $("b-print").addEventListener("click", function (e) { e.stopImmediatePropagation(); e.preventDefault(); var mf = $("m-file"), bf = $("b-file"); if (mf && mf.classList.contains("open")) { mf.classList.remove("open"); if (bf) bf.setAttribute("aria-expanded", "false"); } if (!pm) enter(); else preview(); }, true);
  var pr = $("b-print"); if (pr) pr.firstChild && (pr.title = "設定 A4 頁框、預覽，再一次列印多頁");
  document.addEventListener("keydown", function (e) {
    if (!pm || e.key !== "Escape") return; var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return; if (pv) return;
    leave();
  });

  /* ---------- 匯出 PNG／SVG：只點一下＝點到的那頁（沒有頁框就自動取一頁） ---------- */
  var _s = window.startExportSelect, _e = window.endExportSelect, _d = window.doRegionExport;
  window.startExportSelect = function (kind) {
    var r = _s.apply(this, arguments); exp = kind || "png";
    var h = $("exphint");
    if (h) { h.textContent = "匯出：直接點一下虛線頁框＝輸出那一頁；或拖曳框選自訂範圍（Esc 取消）"; h.style.background = "#111"; h.style.borderRadius = "4px"; }
    try { fitPages(P().length ? P() : [autoPage()]); } catch (e) {}
    draw(); return r;
  };
  window.endExportSelect = function () { var r = _e.apply(this, arguments); exp = null; draw(); return r; };
  window.doRegionExport = function (kind, bb) {
    if (!bb || bb.w < 10 || bb.h < 10) {
      var L = P().length ? P() : [autoPage()], hit = null;
      if (bb) hit = L.filter(function (p) { return bb.x >= p.x && bb.x <= p.x + p.w && bb.y >= p.y - 30 && bb.y <= p.y + H(p); })[0];
      hit = hit || L[0];
      if (hit) {
        if (kind === "print") { exp = null; try { _e(); } catch (er) {} return printAll(); }
        var m = state.meta, nm = m.name; if (hit.title) m.name = hit.title; window.__tbK = K(hit);
        try { return _d.call(this, kind, R(hit)); } finally { m.name = nm; window.__tbK = 0; }
      }
    }
    return _d.call(this, kind, bb);
  };

  /* ---------- 右下角的「頁面」按鈕 ---------- */
  function btn() {
    var z = $("zoom138"); if (!z || $("b-a4150")) return;
    var b = document.createElement("button"); b.className = "btn a4b150"; b.id = "b-a4150";
    b.title = "列印頁面：A4 橫向頁框（可拖曳、縮放、多頁）"; b.setAttribute("aria-pressed", "false");
    b.textContent = "A4 頁面";
    b.addEventListener("click", function () { if (pm) leave(); else enter(); });
    z.insertBefore(b, z.firstChild);
  }
  btn(); setTimeout(btn, 400);
  var st = document.createElement("style");
  st.textContent = [
    "#zoom138 .a4b150{width:auto!important;padding:0 10px!important;font-size:12px;font-weight:800;letter-spacing:.02em;color:#4A5563}",
    "#zoom138 .a4b150.on{background:#111!important;color:#fff!important}",
    "#insp-pg{display:none}body.pm150 #insp-pg{display:block}",
    "body.pm150 #insp-page,body.pm150 #props,body.pm150 #insp-mod{display:none!important}",
    "body.pm150 .ihead .x{display:none!important}",
    "#insp-pg .pgtip{font-size:12.5px;color:#6B7280;line-height:1.6;margin:10px 0}",
    "#insp-pg .pglist{display:flex;flex-direction:column;gap:8px}",
    "#insp-pg .pgit{border:1px solid #E3E7EC;border-radius:8px;padding:8px 10px;background:#fff}",
    "#insp-pg .pgh{display:flex;align-items:center;gap:4px;margin-bottom:4px}#insp-pg .pgh b{font-size:13px}#insp-pg .pgh span{flex:1;font-size:11.5px;color:#9CA3AF;margin-left:6px}",
    "#insp-pg .ic{width:26px;height:26px;border:1px solid #E3E7EC;background:#fff;border-radius:5px;cursor:pointer;font-size:13px;line-height:1;padding:0}#insp-pg .ic:disabled{opacity:.35;cursor:default}#insp-pg .ic.dg{color:#C62828}",
    "#insp-pg input{width:100%}",
    "#insp-pg .pgadd{width:100%;margin-top:8px;height:34px;border-style:dashed}",
    "#insp-pg .pgact{display:flex;gap:6px;margin-top:12px}#insp-pg .pgact .btn{flex:1;height:36px}",
    "#insp-pg .pgx{width:100%;margin-top:8px;height:32px;color:#6B7280}",
    ".pv150{position:fixed;inset:0;background:#3B3F45;z-index:9150;display:flex;flex-direction:column}",
    ".pv150 .pvt{display:flex;align-items:center;gap:10px;padding:10px 16px;background:#111;color:#fff;flex:none}.pv150 .pvt b{font-size:15px}.pv150 .pvt span{flex:1;color:#aaa;font-size:12.5px}",
    ".pv150 .pvt .btn{height:34px;padding:0 14px}.pv150 .pvt .x{border:0;background:none;color:#fff;font-size:24px;width:36px;cursor:pointer}",
    ".pv150 .pvb{flex:1;overflow:auto;padding:24px;display:flex;flex-direction:column;align-items:center;gap:22px}",
    ".pv150 .sheet{width:min(1000px,92vw);aspect-ratio:297/210;background:#fff;box-shadow:0 8px 30px rgba(0,0,0,.45);position:relative;padding:2.7%;box-sizing:border-box;flex:none}",
    ".pv150 .sheet .in{width:100%;height:100%;display:flex;align-items:flex-start;justify-content:center}.pv150 .sheet svg{width:100%;height:100%;display:block}",
    ".pv150 .sheet .pn{position:absolute;bottom:-20px;left:0;right:0;text-align:center;color:#ccc;font-size:12px}",
    "@media print{#a4g150{display:none}body.rp #printbox .pg150{break-after:page;page-break-after:always}body.rp #printbox .pg150:last-child{break-after:auto;page-break-after:auto}}"
  ].join("\n");
  document.head.appendChild(st);
  setTimeout(draw, 0);
})();
