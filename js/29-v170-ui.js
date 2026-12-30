/* ===== v1.7.0 介面：編輯／檢視選單、狀態列座標、圖面統計、元件庫分類收合 ===== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var click = function (id) { return function () { var b = $(id); if (b) b.click(); }; };
  function selIds() { return selMulti ? selMulti.comps || [] : (sel && sel.t === "comp" ? [sel.id] : []); }
  function anySel() { return !!(sel || (selMulti && ((selMulti.comps || []).length || (selMulti.wires || []).length))); }

  /* ---------- 選單 ---------- */
  var MENUS = {
    edit: [
      ["上一步", "Ctrl+Z", click("b-undo")], ["下一步", "Ctrl+Y", click("b-redo")], null,
      ["複製一份", "Ctrl+D", function () { copySel(); pasteClip(); }, function () { return selIds().length > 0; }],
      ["刪除", "Delete", function () { delSel(); }, anySel],
      ["全選", "Ctrl+A", function () { window.__v160.selectAll(); }], null,
      ["旋轉 90°", "R", click("b-rot"), function () { return selIds().length > 0; }], ["鏡射", "M", click("b-mir"), function () { return selIds().length > 0; }],
      ["建立群組", "Ctrl+G", function () { window.__grp150.create(selIds().slice()); }, function () { return selIds().length > 1; }], null,
      ["重新走線（保留手動折點）", "", function () {
        var lines=state.wires.filter(function(w){return !w.hose&&!(w.route&&w.route.length)});
        if(!lines.length){uiAlert("沒有自動管線。要重拉手動管線，請先點選該管線。");return}
        window.__reroute160(lines.map(function(w){return w.id}));
      }, function () { return state.wires.length > 0; }],
      ["排開重疊的元件", "", click("b-ovl")]
    ],
    view: [
      ["整張圖放進畫面", "F", function () { fitView(); }], ["放大", "", click("b-zi")], ["縮小", "", click("b-zo")], ["100%", "", click("zl")], null,
      ["元件庫", "Ctrl+[", click("b-tgl-l"), null, function () { return !document.body.classList.contains("nol"); }],
      ["屬性", "Ctrl+]", click("b-tgl-r"), null, function () { return !document.body.classList.contains("nor"); }],
      ["A4 頁框", "", click("b-a4150"), null, function () { return document.body.classList.contains("pm150"); }]
    ]
  };
  var all = [].slice.call(document.querySelectorAll(".topbar .menu"));
  function close(except) { all.forEach(function (m) { if (m !== except) { m.classList.remove("open"); m.querySelector(".tbtn").setAttribute("aria-expanded", "false"); } }); }
  function fill(m) {
    var L = MENUS[m.getAttribute("data-menu")]; if (!L) return;
    var dd = m.querySelector(".dd"); dd.innerHTML = "";
    L.forEach(function (it) {
      if (!it) { var s = document.createElement("div"); s.className = "ddline"; dd.appendChild(s); return; }
      var b = document.createElement("button"); b.className = "ddi"; b.type = "button"; b.setAttribute("role", "menuitem"); b.textContent = it[0];
      if (it[1]) { var k = document.createElement("kbd"); k.textContent = it[1]; b.appendChild(k); }
      if (it[3] && !it[3]()) b.disabled = true;
      if (it[4] && it[4]()) b.classList.add("ck");
      b.addEventListener("click", it[2]); dd.appendChild(b);
    });
  }
  function open(m) { close(m); fill(m); m.classList.add("open"); m.querySelector(".tbtn").setAttribute("aria-expanded", "true"); if (m.id === "m-file") { try { refreshSaves(); } catch (e) {} } }
  all.forEach(function (m) {
    var b = m.querySelector(".tbtn");
    if (m.id !== "m-file") {
      b.addEventListener("click", function () { if (m.classList.contains("open")) close(); else open(m); });
      m.querySelector(".dd").addEventListener("click", function (e) { if (e.target.closest(".ddi")) close(); });
    }
    /* 已經開著一個選單時，滑到旁邊就切過去 */
    b.addEventListener("pointerenter", function () { if (all.some(function (x) { return x !== m && x.classList.contains("open"); })) open(m); });
  });
  document.addEventListener("pointerdown", function (e) { if (!e.target.closest(".topbar .menu")) close(); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && all.some(function (m) { return m.classList.contains("open"); })) { close(); e.stopPropagation(); } }, true);

  /* ---------- 狀態列：游標座標 ---------- */
  var xy = $("st-xy170");
  $("cv").addEventListener("pointermove", function (e) { var w = evtW(e); xy.textContent = Math.round(w.x) + ", " + Math.round(w.y); });
  $("cv").addEventListener("pointerleave", function () { xy.textContent = ""; });

  /* ---------- 沒選東西時的右側欄：圖面統計 ---------- */
  function stat() {
    var t = $("stat170"); if (!t || t.offsetParent === null) return;
    var n = { "元件": 0, "電磁閥": 0, "致動器": 0 }, d = {};
    state.comps.forEach(function (c) {
      var s = SYM[c.type]; if (!s || !s.no) return; n["元件"]++;
      if (s.cat === "電磁閥" && c.type !== "island") n["電磁閥"]++;
      if (ACT[c.type]) n["致動器"]++;
    });
    state.wires.forEach(function (w) { var k = w.dia || "未標管徑"; d[k] = (d[k] || 0) + 1; });
    var rows = Object.keys(n).map(function (k) { return [k, n[k]]; });
    rows.push(["管線", state.wires.length]);
    Object.keys(d).sort().forEach(function (k) { rows.push(["　" + k, d[k]]); });
    var key = JSON.stringify(rows); if (t.__k === key) return; t.__k = key;
    t.textContent = "";
    rows.forEach(function (r) { var tr = t.insertRow(); tr.insertCell().textContent = r[0]; tr.insertCell().textContent = r[1]; });
  }
  var _render = window.render;
  window.render = function () { var r = _render.apply(this, arguments); stat(); return r; };

  /* ---------- 元件庫：分類可收合、我的常用模組移到最後 ---------- */
  var KEY = "pt170_cats", shut = {};
  try { shut = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  var pal = $("palette"), busy = false;
  function tidy() {
    if (busy) return; busy = true;
    var searching = !!$("pal-q").value.trim();
    ["pal-um-h", "pal-um-bar", "pal-um-empty", "pal-um-grid"].forEach(function (id) { var e = $(id); if (e) pal.appendChild(e); });
    [].forEach.call(pal.querySelectorAll(".pi"), function (e) { if (!e.title) { var s = SYM[e.dataset.type]; if (s) e.title = s.nm + (s.ds && s.ds !== s.nm ? "：" + s.ds : ""); } });
    [].forEach.call(pal.querySelectorAll(".pcat:not([id])"), function (h) {
      var g = h.nextElementSibling; if (!g || !g.classList.contains("pal")) return;
      var off = !searching && !!shut[h.textContent];
      h.classList.add("fold170"); h.classList.toggle("shut", off); g.style.display = off ? "none" : "";
    });
    setTimeout(function () { busy = false; }, 0);
  }
  pal.addEventListener("click", function (e) {
    var h = e.target.closest(".fold170"); if (!h) return;
    var k = h.textContent; if (shut[k]) delete shut[k]; else shut[k] = 1;
    try { localStorage.setItem(KEY, JSON.stringify(shut)); } catch (er) {}
    tidy();
  });
  new MutationObserver(tidy).observe(pal, { childList: true });
  tidy();
  try { render(); } catch (e) {}
})();
