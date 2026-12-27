/* ===== v2.3.0 介面操作：檢查與模擬放右側、選取後的小工具列、屬性依使用順序排、模擬先看到執行、明細表看得到還缺幾個型號 ===== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, cvE = $("cv"), box = document.querySelector("#pg-draw .canvasbox");
  function simOn() { try { return window.__sim.S.on; } catch (e) { return false; } }

  /* ---------- 工具列：檢查、模擬固定在右側 ---------- */
  var tbar = document.querySelector("#pg-draw .toolbar"), act = document.createElement("span"); act.id = "act230"; tbar.appendChild(act); act.appendChild($("b-drc")); act.appendChild($("b-sim"));
  [["b-rot", "旋轉 90 度（R）"], ["b-mir", "左右鏡射（M）"], ["b-del", "刪除選取的東西（Delete）"], ["b-ovl", "把疊在一起的元件自動拉開"], ["b-drc", "檢查漏接、接錯、斷電風險"], ["b-sim", "讓圖動起來，看動作對不對（F8）"]].forEach(function (p) { var b = $(p[0]); if (b && !b.title) b.title = p[1]; });

  /* ---------- 起手卡片：加圖示（選項不變） ---------- */
  var IC = {
    lib: '<rect x="4" y="5" width="10" height="9" rx="1.5"/><rect x="18" y="5" width="10" height="9" rx="1.5"/><rect x="4" y="18" width="10" height="9" rx="1.5"/><path d="M23 18.5v8M19 22.5h8"/>',
    mach: '<path d="M4 27h24M7 27V11h7v16M7 15h7M18 27V16h8v11M22 16v-5M18 11h8M11 11V6"/>',
    parts: '<path d="M4 11h15v10H4zM19 16h9M9 11v10M7 21v5M16 21v5"/>',
    open: '<path d="M4 25V8h8l3 3h12v3M4 25l4-11h21l-4 11z"/>'
  };
  var st = document.querySelector("#start138 .start170");
  if (st) {
    var h = document.createElement("div"); h.className = "h230"; h.textContent = "從哪裡開始？"; st.insertBefore(h, st.firstChild);
    [].forEach.call(st.querySelectorAll("[data-go]"), function (b) { b.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + (IC[b.getAttribute("data-go")] || "") + "</svg>"); });
    var t = document.createElement("div"); t.className = "t230"; t.textContent = "不知道選哪個迴路時，按上方的「文字畫圖」，用一句話說明機構就好。"; st.appendChild(t);
  }

  /* ---------- 整張圖：上下左右都置中 ---------- */
  window.fitView = function () {
    var bb = contentBBox(); if (!bb) return; var r = cvE.getBoundingClientRect(); if (!r.width || !r.height) return;
    view.z = Math.min(1.6, Math.max(.3, Math.min(r.width / (bb.w + 60), r.height / (bb.h + 60))));
    view.x = bb.x + bb.w / 2 - r.width / view.z / 2; view.y = bb.y + bb.h / 2 - r.height / view.z / 2; applyView(); render();
  };

  /* ---------- 選取後的小工具列：不必移到最上面 ---------- */
  var sb = document.createElement("div"); sb.id = "sb230"; sb.setAttribute("role", "toolbar"); sb.setAttribute("aria-label", "選取的東西"); box.appendChild(sb);
  var DIA = ["φ4", "φ6", "φ8", "φ10"], downAt = 0, sig = "";
  function picked() {
    if (sel && sel.t === "comp") return { c: [sel.id], w: [] }; if (sel && sel.t === "wire") return { c: [], w: [sel.id] };
    if (selMulti && (selMulti.comps || []).length + (selMulti.wires || []).length) return { c: selMulti.comps || [], w: selMulti.wires || [] }; return null;
  }
  function bar() {
    var p = picked(), lock = simOn() || downAt || uiMode === "wire" || wiring || document.body.classList.contains("placing170") || !document.body.classList.contains("tab-draw") && $("pg-draw").style.display === "none";
    if (!p || lock) { sb.classList.remove("on"); return; }
    var k = p.c.length ? (p.c.length + p.w.length > 1 ? "m" : "c") : p.w.length > 1 ? "ws" : "w", d = k === "w" ? (state.wires.filter(function (w) { return w.id === p.w[0]; })[0] || {}).dia || "" : "", s2 = k + "|" + d + "|" + (k === "m" ? p.c.length : "");
    if (s2 !== sig) {
      sig = s2; var note = k === "c" && (findComp(p.c[0]) || {}).type === "note";
      sb.innerHTML = k === "w" ? "<span>管徑</span>" + DIA.map(function (x) { return '<button type="button" data-d="' + x + '"' + (x === d ? ' class="on"' : "") + ">" + x + "</button>"; }).join("") + '<i></i><button type="button" class="dg" data-b="b-del">刪除</button>' :
        (k === "m" ? "<span>" + p.c.length + " 個元件</span>" : "") + (k === "ws" ? "" : '<button type="button" data-b="b-rot" title="R">旋轉</button><button type="button" data-b="b-mir" title="M">鏡射</button><button type="button" data-x="dup" title="Ctrl+D">複製</button>') + (k === "c" && !note ? '<button type="button" data-x="model">填型號</button>' : "") + (k === "m" ? '<button type="button" data-b="b-group">群組框</button>' : "") + (k === "ws" ? "" : "<i></i>") + '<button type="button" class="dg" data-b="b-del" title="Delete">刪除</button>';
    }
    /* 位置：選取範圍的上方；放不下就放下方 */
    var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9, o = box.getBoundingClientRect();
    p.c.forEach(function (id) { var g = cvE.querySelector('[data-comp="' + CSS.escape(id) + '"]'), c = findComp(id); if (!g || !c) return; var z = sizeOf(c), m = cvE.getScreenCTM(), q = (c.rot || 0) % 180, w = q ? z.h : z.w, hh = q ? z.w : z.h, cx = c.x + z.w / 2, cy = c.y + z.h / 2; x1 = Math.min(x1, m.a * (cx - w / 2) + m.e); x2 = Math.max(x2, m.a * (cx + w / 2) + m.e); y1 = Math.min(y1, m.d * (cy - hh / 2 - 26) + m.f); y2 = Math.max(y2, m.d * (cy + hh / 2) + m.f); });
    if (!p.c.length) p.w.forEach(function (id) { var g = cvE.querySelector('[data-wire="' + CSS.escape(id) + '"]'); if (!g) return; var r = g.getBoundingClientRect(); x1 = Math.min(x1, r.left); x2 = Math.max(x2, r.right); y1 = Math.min(y1, r.top); y2 = Math.max(y2, r.bottom); });
    if (x1 > x2 || x2 < o.left || x1 > o.right || y2 < o.top || y1 > o.bottom) { sb.classList.remove("on"); return; }
    sb.classList.add("on"); var W = sb.offsetWidth, H = sb.offsetHeight, X1 = x1 - o.left, X2 = x2 - o.left, Y1 = y1 - o.top, Y2 = y2 - o.top, mx = (X1 + X2) / 2 - W / 2, my = (Y1 + Y2) / 2 - H / 2, L = 6, T = 6, best = 1e9;
    /* 上、下、右、左各試一次，挑蓋住圖面最少的 */
    var R = [].map.call(cvE.querySelectorAll("[data-comp]"), function (g) { var r = g.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; });
    [[mx, Y1 - H - 8], [X2 + 14, my], [X1 - W - 14, my], [mx, Y2 + 44], [mx, Y1 - H - 60], [mx, 6]].forEach(function (c, i) {
      var l = Math.max(6, Math.min(o.width - W - 6, c[0])), t = Math.max(6, Math.min(o.height - H - 6, c[1])), v = i * 40 + Math.abs(l - c[0]) + Math.abs(t - c[1]);
      R.concat([[X1, Y1, X2, Y2]]).forEach(function (q) { var w = Math.min(l + W, q[2]) - Math.max(l, q[0]), h = Math.min(t + H, q[3]) - Math.max(t, q[1]); if (w > 0 && h > 0) v += w * h; });
      if (v < best) { best = v; L = l; T = t; }
    });
    sb.style.left = L + "px"; sb.style.top = T + "px";
  }
  sb.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  sb.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var x = b.getAttribute("data-x"), d = b.getAttribute("data-d");
    if (b.getAttribute("data-b")) $(b.getAttribute("data-b")).click();
    else if (d) { var w = state.wires.filter(function (q) { return sel && q.id === sel.id; })[0]; if (w) { pushHist(); w.dia = w.dia === d ? "" : d; render(); autosave(); } }
    else if (x === "dup") { var keep = clipboard; copySel(); pasteClip(); clipboard = keep; }
    else if (x === "model") { if (document.body.classList.contains("nor")) $("b-tgl-r").click(); if (matchMedia("(max-width:1100px)").matches) document.body.classList.add("ropen"); setTimeout(function () { var m = $("pp-model"); if (m) { m.focus(); m.select(); } }, 60); }
    setTimeout(bar, 0);
  });
  cvE.addEventListener("pointerdown", function () { downAt = 1; sb.classList.remove("on"); }, true);
  ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function () { if (downAt) { downAt = 0; setTimeout(bar, 0); } }, true); });

  /* ---------- 屬性：名稱 → 品牌型號 → 規格 → 其他 ---------- */
  function wrapOf(id) { var e = $(id); if (!e) return null; while (e.parentNode && !e.parentNode.classList.contains("propbox")) e = e.parentNode; return e.parentNode ? e : null; }
  function tidy() {
    var pb = document.querySelector("#props .propbox"); if (!pb || pb.getAttribute("data-t230") || !$("pp-model")) return; pb.setAttribute("data-t230", "1");
    function put(id, o, txt, tip) { var e = wrapOf(id); if (!e) return; e.style.order = o; var l = e.previousElementSibling; if (l && l.tagName === "LABEL" && l.classList.contains("f")) { l.style.order = o; if (txt) { l.textContent = txt; l.style.color = ""; } if (tip) l.title = tip; } }
    [].forEach.call(pb.children, function (e) { if (!e.style.order) e.style.order = 60; }); var hd = pb.querySelector("h4"); if (hd) hd.style.order = 0;
    put("pp-tag", 10, "代號（藍字，動作順序也用它）"); put("pp-rlabel", 12, "說明文字（紅字，顯示在元件上方）"); put("pp-brand", 20); var pm = $("pm162"); if (pm) { pm.style.order = 21; }
    var tag = $("pp-tag"); if (tag && !tag.placeholder) tag.placeholder = "例：A、SV1";
    if ($("pp-cpm") || $("pp-bore")) { var s = document.createElement("div"); s.className = "sec230"; s.textContent = "規格"; s.style.order = 30; pb.appendChild(s); put("pp-bore", 31); put("pp-cpm", 32); }
    var ac = $("pp-accs"); if (ac) { ac.style.order = 51; if (ac.previousElementSibling) { ac.previousElementSibling.style.order = 50; ac.previousElementSibling.textContent = "配件（磁簧開關、接頭…）"; } var aw = wrapOf("pp-accadd"); if (aw) aw.style.order = 52; }
    [].forEach.call(pb.querySelectorAll(":scope>.note"), function (n) { if (/雙擊元件/.test(n.textContent)) n.style.display = "none"; });
  }
  var _r = window.render; window.render = function () { var r = _r.apply(this, arguments); try { tidy(); } catch (e) { console.warn(e); } try { bar(); } catch (e) { console.warn(e); } return r; };
  var _a = window.applyView; window.applyView = function () { var r = _a.apply(this, arguments); try { bar(); } catch (e) {} return r; };
  window.addEventListener("resize", function () { setTimeout(bar, 60); });
  new MutationObserver(function () { setTimeout(bar, 0); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  /* ---------- 模擬面板：先看到「動作順序＋執行」 ---------- */
  (function () {
    var p = $("simpanel"); if (!p) return; var K = [].slice.call(p.children), i = K.findIndex(function (e) { return e.tagName === "H4" && /^動作順序/.test(e.textContent); }), m = K.indexOf($("sim-msg")), v = K.findIndex(function (e) { return e.tagName === "H4" && /手動操作/.test(e.textContent); }), ph = $("phys180");
    if (i < 0 || m < i || v < 0 || v > i) return; var at = ph || K[v]; K.slice(i, m + 1).forEach(function (e) { p.insertBefore(e, at); }); K[i].classList.add("first230");
    var row = $("sim-run").parentNode; $("sim-seq").after(row);
    var gr = K.slice(i, m).filter(function (e) { return /^語法/.test(e.textContent.trim()); })[0]; if (gr) { var d = document.createElement("details"), s = document.createElement("summary"); s.textContent = "動作順序怎麼寫"; gr.parentNode.insertBefore(d, gr); d.appendChild(s); d.appendChild(gr); }
    if (ph) { var h = document.createElement("h4"); h.textContent = "模擬方式"; p.insertBefore(h, ph); }
  })();

  /* ---------- 明細表：還有幾個型號沒填 ---------- */
  var miss = false;
  function sum() {
    var w = $("bomwrap"), old = $("sum230"); if (!w) return; var A = [].slice.call(w.querySelectorAll('input[data-k="model"]')).filter(function (e) { return !e.disabled; });
    if (!A.length) { if (old) old.remove(); return; } var ok = A.filter(function (e) { return e.value.trim(); }).length, s = old || document.createElement("div");
    if (!old) { s.id = "sum230"; w.parentNode.insertBefore(s, w); s.addEventListener("click", function (e) { if (e.target.closest("button")) { miss = !miss; mark(); sum(); } }); }
    s.innerHTML = "<span>共 <b>" + A.length + "</b> 項</span><span>型號已填 <b>" + ok + "</b>／" + A.length + '</span><span class="p"><i style="width:' + Math.round(ok / A.length * 100) + '%"></i></span>' + (ok < A.length || miss ? '<button type="button" class="btn' + (miss ? " on" : "") + '" aria-pressed="' + miss + '">只看還沒填的</button>' : "");
    w.classList.toggle("miss230", miss);
  }
  function mark() { [].forEach.call(document.querySelectorAll('#bomwrap input[data-k="model"]'), function (e) { e.closest("tr").classList.toggle("ok230", e.disabled || !!e.value.trim()); }); }
  var _b = window.refreshBOM; window.refreshBOM = function () { var r = _b.apply(this, arguments); try { mark(); sum(); } catch (e) { console.warn(e); } return r; };
  $("bomwrap").addEventListener("input", function () { setTimeout(sum, 0); }); $("bomwrap").addEventListener("change", function () { setTimeout(sum, 0); });
  try { render(); refreshBOM(); } catch (e) {}
  window.__ui230 = { bar: bar };
})();
