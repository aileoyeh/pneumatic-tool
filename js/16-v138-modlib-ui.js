/* ===== v1.38 內嵌氣壓迴路模組庫：搜尋、分類、預覽、說明、插入／開成新圖、拖曳到畫布 ===== */
(function () {
  "use strict";
  var LIB = window.MODLIB; if (!LIB) return;
  var NSV = "http://www.w3.org/2000/svg";
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  var BY = {}; LIB.mods.forEach(function (m) { BY[m.id] = m; });
  var CAT_ORDER = ["H", "V", "C", "G", "T", "R", "VA", "B", "X", "S", "M"];

  /* ---------- 資料轉換 ---------- */
  function toState(m) {
    var comps = m.c.map(function (a) {
      var p = { brand: "", model: "", tag: a[6] || "", station: "", accessories: [] };
      if (a[7]) for (var k in a[7]) p[k] = a[7][k];
      return { id: a[0], type: a[1], x: a[2], y: a[3], rot: a[4], mir: !!a[5], props: p };
    });
    var wires = m.w.map(function (a, i) {
      var w = { id: "w" + (i + 1), from: a[0], to: a[1], dia: a[2] };
      if(w.dia==="膠管")w.hose=true;
      if (a[3] && a[3].length) { w.route = []; for (var j = 0; j < a[3].length; j += 2) w.route.push({ x: a[3][j], y: a[3][j + 1] }); }
      if (a[4]) w.color = a[4];
      return w;
    });
    return (window.__mig190 || function (x) { return x; })({ schemaVersion: 2, meta: { name: m.id + " " + m.name, dwg: m.id, ver: "", by: "", date: "" }, comps: comps, wires: wires, buses: [], groups: [], notes: [], docks: [], anns: [] });
  }
  var SUP = /^(s\d+\w*|t\d+|e\d+\w*)$/;   /* 模組圖裡的氣源列、主管 T 型接頭、端口 */
  function hasSupply(m) { return m.cat !== "S" && m.cat !== "M" && m.id !== "X03" && m.c.some(function (a) { return SUP.test(a[0]); }); }

  /* ---------- 迷你圖（用工具本身的符號畫） ---------- */
  function mini(m, big) {
    var st = toState(m), keep = state, pts = {}, cols = {};
    try {
      state = st;
      st.wires.forEach(function (w) { try { pts[w.id] = wirePts(w); cols[w.id] = wireColor(w); } catch (e) {} });
    } finally { state = keep; }
    var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    function ext(x, y) { if (x < x1) x1 = x; if (y < y1) y1 = y; if (x > x2) x2 = x; if (y > y2) y2 = y; }
    var svg = document.createElementNS(NSV, "svg"); svg.setAttribute("class", big ? "mbig" : "mthumb"); svg.setAttribute("aria-hidden", "true");
    var g0 = document.createElementNS(NSV, "g"); svg.appendChild(g0);
    st.wires.forEach(function (w) {
      var p = pts[w.id]; if (!p) return;
      var e = document.createElementNS(NSV, "polyline");
      e.setAttribute("points", p.map(function (q) { ext(q[0], q[1]); return q[0] + "," + q[1]; }).join(" "));
      e.setAttribute("fill", "none"); e.setAttribute("stroke", cols[w.id] || "#555"); e.setAttribute("stroke-width", big ? 1.6 : 2.4);
      g0.appendChild(e);
    });
    st.comps.forEach(function (c) {
      var d = SYM[c.type]; if (!d) return;
      var sz = sizeOf(c), tr = "translate(" + c.x + "," + c.y + ")";
      if (c.rot) tr += " rotate(" + c.rot + " " + sz.w / 2 + " " + sz.h / 2 + ")";
      if (c.mir) tr += " translate(" + sz.w + ",0) scale(-1,1)";
      var g = document.createElementNS(NSV, "g"); g.setAttribute("transform", tr); g0.appendChild(g);
      try { d.draw(g, c); } catch (e) {}
      var r = c.rot === 90 || c.rot === 270, w = r ? sz.h : sz.w, h = r ? sz.w : sz.h, cx = c.x + sz.w / 2, cy = c.y + sz.h / 2;
      ext(cx - w / 2, cy - h / 2); ext(cx + w / 2, cy + h / 2);
      if (big && c.props.tag && c.type !== "note") {
        var t = document.createElementNS(NSV, "text"); t.textContent = c.props.tag;
        t.setAttribute("x", cx + w / 2 + 4); t.setAttribute("y", cy - h / 2 + 2); t.setAttribute("font-size", "12"); t.setAttribute("font-weight", "700"); t.setAttribute("fill", "#1D66AD");
        g0.appendChild(t); ext(cx + w / 2 + 4 + c.props.tag.length * 8, cy - h / 2);
      }
    });
    if (!big) [].forEach.call(svg.querySelectorAll("text"), function (t) { t.remove(); });
    var pad = 10; svg.setAttribute("viewBox", (x1 - pad) + " " + (y1 - pad) + " " + (x2 - x1 + 2 * pad) + " " + (y2 - y1 + 2 * pad));
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    return svg;
  }

  /* ---------- 插入 ---------- */
  function nextTag(tag, used) {
    if (!used[String(tag).toUpperCase()]) return tag;
    var mm = /^([A-Za-z]+)(\d+)$/.exec(tag);
    if (mm) { var n = parseInt(mm[2], 10); while (used[(mm[1] + n).toUpperCase()]) n++; return mm[1] + n; }
    /* v1.6：單一字母（氣缸代號 A、B…）重複時改用下一個沒用過的字母 */
    if (/^[A-Za-z]$/.test(tag)) { var up = tag === tag.toUpperCase(), c0 = tag.toUpperCase().charCodeAt(0);
      for (var k = 1; k < 26; k++) { var L = String.fromCharCode(65 + (c0 - 65 + k) % 26); if (!used[L]) return up ? L : L.toLowerCase(); } }
    var n2 = 2; while (used[(tag + n2).toUpperCase()]) n2++; return tag + n2;
  }
  /* v1.6：找圖上現有的主管路出口（三點組合、調壓閥的 2 口） */
  var MAINT = { frl: 1, frl_e: 1, fr2: 1, regline: 1 };
  function mainOut(skip) {
    var best = null;
    state.comps.forEach(function (c) { if (!MAINT[c.type] || skip[c.id]) return; if (!best || (c.no || 999) < (best.no || 999)) best = c; });
    return best ? best.id + ".2" : null;
  }
  function insert(m, opt) {
    opt = opt || {};
    try { if (window.__sim && window.__sim.S.on) window.__sim.stop(); } catch (e) {}
    var st = toState(m), wasEmpty = !state.comps.length;
    var withSup = opt.supply != null ? opt.supply : wasEmpty;
    var comps = st.comps, wires = st.wires;
    var inlets = [];
    if (!withSup && hasSupply(m)) {
      var drop = {}; comps = comps.filter(function (c) { if (SUP.test(c.id)) { drop[c.id] = 1; return false; } return true; });
      wires.forEach(function (w) { var a = drop[w.from.split(".")[0]], b = drop[w.to.split(".")[0]]; if (a && !b) inlets.push(w.to); else if (b && !a) inlets.push(w.from); });
      wires = wires.filter(function (w) { return !drop[w.from.split(".")[0]] && !drop[w.to.split(".")[0]]; });
    }
    if (wasEmpty && withSup && !opt.at) { loadState(st); try { autosave(); } catch (e) {} done(m, null); return; }
    try { pushHist(); } catch (e) {}
    var mx = 1e9, my = 1e9; comps.forEach(function (c) { mx = Math.min(mx, c.x); my = Math.min(my, c.y); });
    var bx, by;
    if (opt.at) { bx = opt.at.x; by = opt.at.y; }
    else { var bb = null; try { bb = contentBBox(); } catch (e) {} if (bb) { bx = bb.x + bb.w + 80; by = bb.y; } else { bx = view.x + 80; by = view.y + 60; } }
    var dx = snap(bx - mx), dy = snap(by - my);
    var used = {}; state.comps.forEach(function (c) { if (c.props && c.props.tag) used[String(c.props.tag).toUpperCase()] = 1; });
    var map = {}, ids = [], wids = [];
    comps.forEach(function (c) {
      var nid = uid(); map[c.id] = nid; c.id = nid; c.x += dx; c.y += dy;
      if (c.props.tag && c.type !== "note") { c.props.tag = nextTag(c.props.tag, used); used[c.props.tag.toUpperCase()] = 1; }
      state.comps.push(c); ids.push(nid);
    });
    var rf = function (r) { var a = String(r).split("."); return (map[a[0]] || a[0]) + "." + a.slice(1).join("."); };
    wires.forEach(function (w) { w.id = uid(); w.from = rf(w.from); w.to = rf(w.to); if (w.route) w.route.forEach(function (p) { p.x += dx; p.y += dy; }); state.wires.push(w); wids.push(w.id); });
    /* v1.6：自動把方向閥的 1 口接到圖上的主管路 */
    var linked = 0;
    if (inlets.length && opt.link !== false) {
      var skip = {}; ids.forEach(function (i) { skip[i] = 1; });
      var mo = mainOut(skip);
      if (mo) { var seen = {}; inlets.forEach(function (r) { var to = rf(r); if (seen[to]) return; seen[to] = 1; var nw = { id: uid(), from: mo, to: to, dia: "φ6", rt2: 1 }; state.wires.push(nw); wids.push(nw.id); linked++; }); }
    }
    if (!state.meta.name && wasEmpty) { state.meta.name = st.meta.name; try { syncUIFromMeta(); } catch (e) {} }
    try { renumber(); } catch (e) {}
    sel = null; selMulti = { comps: ids, wires: wids };
    try { refreshBOM(); refreshAir(); } catch (e) {}
    if (wasEmpty) fitView(); else ensureVisible(ids);
    render(); try { autosave(); } catch (e) {}
    done(m, ids, !withSup && hasSupply(m) && !linked, linked);
  }
  function ensureVisible(ids) {
    var r = cv.getBoundingClientRect(), vw = r.width / view.z, vh = r.height / view.z, out = false;
    ids.forEach(function (id) { var c = findComp(id); if (c && (c.x < view.x || c.y < view.y || c.x > view.x + vw - 40 || c.y > view.y + vh - 40)) out = true; });
    if (out) fitView();
  }
  function done(m, ids, noSup, linked) {
    uiAlert("已插入 " + m.id + " " + m.name + (linked ? "，已接到主管路" : "") + (noSup ? "。圖上沒有三點組合，請把方向閥的 1 口接到你的主管路" : ""));
  }
  function openNew(m) {
    var go = function () { try { if (window.__sim && window.__sim.S.on) window.__sim.stop(); } catch (e) {} loadState(toState(m)); try { autosave(); } catch (e) {} uiAlert("已開啟 " + m.id + " " + m.name + "（按上一步可回到原本的圖）"); };
    if (state.comps.length) uiConfirm("用「" + m.id + " " + m.name + "」取代目前的圖面？\n可以按上一步（Ctrl+Z）回來。", go, "開成新圖", false); else go();
  }

  /* ---------- 左側清單 ---------- */
  var curCat = "", curQ = "", built = false, selId = null;
  function txt(m) { return [m.id, m.name, m.use, m.sel, m.warn, (m.keys || []).join(" "), Object.keys(m.parts || {}).join(" ")].join(" ").toLowerCase(); }
  function match(m) {
    if (curCat && m.cat !== curCat) return false;
    if (!curQ) return true;
    return window.__hit180(txt(m), curQ);
  }
  /* v1.6.5：「怎麼選模組」對照表（需求 → 建議模組），來自模組庫對話整理 */
  function guide() {
    var g = $("lib-guide"), rows = (LIB.guide || []).map(function (r) {
      var ids = (r[1] || []).filter(function (id) { return BY[id]; }); if (!ids.length) return "";
      return "<tr><td>" + esc(r[0]) + "</td><td>" + ids.map(function (id) { return '<button class="mlink" data-go="' + id + '" title="' + esc(BY[id].name) + '">' + id + "</button>"; }).join("") + "</td></tr>";
    }).join("");
    if (!g) { var q = $("lib-q"); if (!q) return; g = document.createElement("details"); g.id = "lib-guide"; g.className = "libguide"; q.parentNode.insertBefore(g, q.nextSibling);
      g.addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b) detail(b.getAttribute("data-go")); }); }
    g.hidden = !rows;
    g.innerHTML = '<summary>怎麼選模組</summary><table class="mt">' + rows + '</table>';
  }
  function chips() {
    var cnt = {}; LIB.mods.forEach(function (m) { cnt[m.cat] = (cnt[m.cat] || 0) + 1; });
    var h = '<button class="chip' + (curCat ? "" : " on") + '" data-c="">全部 <i>' + LIB.mods.length + "</i></button>";
    CAT_ORDER.forEach(function (k) { if (cnt[k]) h += '<button class="chip' + (curCat === k ? " on" : "") + '" data-c="' + k + '">' + esc(LIB.cats[k]) + " <i>" + cnt[k] + "</i></button>"; });
    $("lib-cats").innerHTML = h;
  }
  var io = null;
  function list() {
    var L = $("lib-list"), arr = LIB.mods.filter(match).sort(function (a, b) { return CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat); });
    /* v1.9.0：沒有完全符合的，改用模糊搜尋（容許打錯字） */
    var fz = false; if (!arr.length && curQ && window.__fz190) { arr = window.__fz190.mods(LIB.mods, curQ).filter(function (m) { return !curCat || m.cat === curCat; }); fz = arr.length > 0; }
    if (!arr.length) { L.innerHTML = '<div class="libempty">找不到符合的模組。試試別的詞，例如「夾爪」「斷電」「真空」。</div>'; return; }
    var h = fz ? '<div class="note" style="padding:6px 8px">沒有完全符合的，以下是相近的模組</div>' : "", lastCat = null;
    arr.forEach(function (m) {
      if (!curCat && !fz && m.cat !== lastCat) { h += '<div class="libcat">' + esc(LIB.cats[m.cat]) + "</div>"; lastCat = m.cat; }
      h += '<div class="libit' + (m.id === selId ? " on" : "") + '" draggable="true" tabindex="0" role="button" data-id="' + m.id + '" title="點一下看說明；雙擊或按「插入」放到圖面；也可以直接拖到畫布">' +
        '<div class="th" data-th="' + m.id + '"></div><div class="tx"><div class="nm"><b>' + m.id + "</b>" + esc(m.name) + '</div><div class="ds">' + esc(m.sel || m.use) + "</div></div>" +
        '<button class="ins" data-ins="' + m.id + '" title="插入到圖面" aria-label="插入 ' + esc(m.name) + '">插入</button></div>';
    });
    L.innerHTML = h;
    if (io) io.disconnect();
    var fill = function (el) { if (el.firstChild) return; var m = BY[el.getAttribute("data-th")]; try { el.appendChild(mini(m, false)); } catch (e) {} };
    if ("IntersectionObserver" in window) { io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { fill(e.target); io.unobserve(e.target); } }); }, { root: L.closest(".lpane"), rootMargin: "200px" }); [].forEach.call(L.querySelectorAll("[data-th]"), function (e) { io.observe(e); }); }
    else [].forEach.call(L.querySelectorAll("[data-th]"), fill);
  }
  function build() {
    if (built) return; built = true; guide(); chips(); list();
    $("lib-cats").addEventListener("click", function (e) { var b = e.target.closest(".chip"); if (!b) return; curCat = b.getAttribute("data-c"); chips(); list(); });
    var qt = null; $("lib-q").addEventListener("input", function () { clearTimeout(qt); qt = setTimeout(function () { curQ = $("lib-q").value.trim().toLowerCase(); list(); }, 120); });
    var L = $("lib-list");
    L.addEventListener("click", function (e) {
      var ib = e.target.closest("[data-ins]"); if (ib) { e.stopPropagation(); insert(BY[ib.getAttribute("data-ins")]); return; }
      var it = e.target.closest(".libit"); if (it) detail(it.getAttribute("data-id"));
    });
    L.addEventListener("dblclick", function (e) { var it = e.target.closest(".libit"); if (it && !e.target.closest("[data-ins]")) insert(BY[it.getAttribute("data-id")]); });
    L.addEventListener("keydown", function (e) { var it = e.target.closest(".libit"); if (!it) return; if (e.key === "Enter") { e.preventDefault(); if (e.shiftKey || selId === it.getAttribute("data-id")) insert(BY[it.getAttribute("data-id")]); else detail(it.getAttribute("data-id")); } });
    L.addEventListener("dragstart", function (e) { var it = e.target.closest(".libit"); if (!it) return; e.dataTransfer.setData("text/x-modlib", it.getAttribute("data-id")); e.dataTransfer.effectAllowed = "copy"; });
  }
  $("lib-cnt").textContent = LIB.mods.length;

  /* 拖到畫布 */
  var cvE = $("cv");
  cvE.addEventListener("dragover", function (e) { if ([].indexOf.call(e.dataTransfer.types || [], "text/x-modlib") >= 0) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
  cvE.addEventListener("drop", function (e) {
    var id = e.dataTransfer.getData("text/x-modlib"); if (!id || !BY[id]) return;
    e.preventDefault(); e.stopPropagation();
    var r = cvE.getBoundingClientRect(); var w = { x: view.x + (e.clientX - r.left) / view.z, y: view.y + (e.clientY - r.top) / view.z };
    insert(BY[id], { at: w, supply: !state.comps.length });
  });

  /* ---------- 右側說明 ---------- */
  function detail(id) {
    var m = BY[id]; if (!m) return; selId = id;
    [].forEach.call(document.querySelectorAll(".libit"), function (e) { e.classList.toggle("on", e.getAttribute("data-id") === id); });
    var box = $("insp-mod"), sup = hasSupply(m), empty = !state.comps.length;
    var h = '<div class="mprev" title="預覽">' + "</div>";
    h += '<div class="mact"><button class="btn pri" id="lib-ins">插入到圖面</button><button class="btn" id="lib-new">開成新圖</button></div>';
    if (sup) h += '<label class="msup"><input type="checkbox" id="lib-sup"' + (empty ? " checked" : "") + "> 連同氣源（氣源、三點組合）一起插入</label>";
    if (sup && !empty) h += '<label class="msup"><input type="checkbox" id="lib-link" checked> 不帶氣源時，自動接到圖上的主管路</label>';
    h += '<p class="mlead">原理範例，非安全驗證。記憶閥不鎖缸，封閉仍可能洩漏；垂直軸及夾持需另驗證防墜。</p>';
    if (m.use) h += '<p class="mlead">' + esc(m.use) + "</p>";
    if (m.sel) h += "<h3>什麼時候用</h3><p>" + esc(m.sel) + "</p>";
    if (m.warn) h += "<h3>注意</h3><p>" + esc(m.warn) + "</p>";
    if (m.fail && m.fail.length === 3) h += '<h3>失效時會怎樣</h3><table class="mt"><tr><th>斷電</th><td>' + esc(m.fail[0]) + "</td></tr><tr><th>斷氣</th><td>" + esc(m.fail[1]) + "</td></tr><tr><th>復氣</th><td>" + esc(m.fail[2]) + "</td></tr></table>";
    if (m.states && m.states.length) {
      var cols = m.states[0].ports.map(function (p) { return p[0]; });
      h += '<h3>狀態表</h3><table class="mt st"><tr><th>狀態</th>' + cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>";
      m.states.forEach(function (s) { h += "<tr><td>" + esc(s.state) + "</td>" + s.ports.map(function (p) { return '<td class="s-' + ({ "加壓": "p", "排氣": "v", "封閉": "c", "真空": "q" }[p[1]] || "") + '">' + esc(p[1]) + (s.checked === false ? "＊" : "") + "</td>"; }).join("") + "</tr>"; });
      h += "</table>";
      if (m.states.some(function (s) { return s.checked === false; })) h += '<p class="mver">＊這個狀態模擬器無法判斷，僅供參考。</p>';
    }
    if (m.modules && m.modules.length) {
      h += '<h3>組成模組</h3><div class="mmods">' + (m.supply ? (typeof m.supply === "string" && BY[m.supply] ? '<button class="mlink" data-go="' + m.supply + '">' + m.supply + " " + esc(BY[m.supply].name) + "</button>" : '<span class="mlink off">氣源：自訂組合</span>') : "") + m.modules.map(function (p) { var mm = BY[p[0]]; return '<button class="mlink" data-go="' + p[0] + '">' + p[0] + " " + esc(p[1] || (mm ? mm.name : "")) + "</button>"; }).join("") + "</div>";
    }
    if (m.parts) h += '<h3>元件</h3><p class="mparts">' + Object.keys(m.parts).map(function (k) { return esc(k) + (m.parts[k] > 1 ? " ×" + m.parts[k] : ""); }).join("、") + "</p>";
    var SIMTXT = { pass: "有模擬紀錄", part: "僅部分狀態有模擬紀錄", none: "無動作模擬紀錄" };
    if (SIMTXT[m.sim]) h += '<h3>範例資料</h3><p class="mver">' + SIMTXT[m.sim] + "。狀態表是範例註解，不隨圖面更新；請重新檢查配管與失效狀態。</p>";
    box.innerHTML = h; box.hidden = false; box.setAttribute("data-title", m.id + " " + m.name);
    try { box.querySelector(".mprev").appendChild(mini(m, true)); } catch (e) {}
    box.querySelector("#lib-ins").onclick = function () { var s = box.querySelector("#lib-sup"), lk = box.querySelector("#lib-link"); insert(m, { supply: s ? s.checked : true, link: lk ? lk.checked : true }); };
    box.querySelector("#lib-new").onclick = function () { openNew(m); };
    [].forEach.call(box.querySelectorAll("[data-go]"), function (b) { b.onclick = function () { detail(b.getAttribute("data-go")); }; });
    $("side-r").scrollTop = 0;
    if (window.__openRight138) window.__openRight138();
    if (window.__insp138) window.__insp138();
  }
  function closeDetail() { $("insp-mod").hidden = true; selId = null; [].forEach.call(document.querySelectorAll(".libit.on"), function (e) { e.classList.remove("on"); }); if (window.__insp138) window.__insp138(); }
  /* 選了圖上的東西就收起模組說明 */
  cvE.addEventListener("pointerdown", function (e) { if (e.button === 0 && !$("insp-mod").hidden && e.target.closest && (e.target.closest("[data-comp]") || e.target.closest("[data-wire]"))) closeDetail(); }, true);

  window.__lib138 = {
    show: build, insert: function (id, o) { insert(BY[id], o); }, open: function (id) { openNew(BY[id]); }, detail: detail, closeDetail: closeDetail,
    filter: function (cat, focus) { build(); curCat = cat || ""; chips(); list(); if (focus) $("lp-lib").scrollTop = 0; }, data: LIB, mini: mini,
    /* v1.6.4：換成後端（Notion）同步來的模組資料 */
    reload: function (d) {
      if (d.cats) LIB.cats = d.cats;
      LIB.mods.length = 0; [].push.apply(LIB.mods, d.mods);
      BY = {}; LIB.mods.forEach(function (m) { BY[m.id] = m; });
      try { $("lib-cnt").textContent = LIB.mods.length; } catch (e) {}
      if (d.guide) LIB.guide = d.guide;
      if (built) { guide(); chips(); list(); }
      if (selId && !BY[selId]) { try { closeDetail(); } catch (e) {} }
    }
  };

  /* ---------- CSS ---------- */
  var css = [
    ".chips{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 10px}",
    ".libguide{margin:0 0 8px;font-size:12px;border:1px solid var(--bd);border-radius:6px;padding:4px 8px;background:#fff}",
    ".libguide summary{cursor:pointer;font-weight:700;color:#374151}.libguide table{width:100%;margin-top:4px}",
    ".libguide td{padding:3px 4px;vertical-align:top;border-top:1px solid #EEF1F4}.libguide .mlink{margin:0 4px 3px 0;padding:1px 6px;font-size:11px}",
    ".mver{font-size:12px;color:#6B7280}.mver.v-pass{color:#1B7F4B}.mver.v-none,.mver.v-part{color:#A05A00}",
    ".chip{border:1px solid var(--bd);background:#fff;border-radius:14px;padding:3px 9px;font:inherit;font-size:12px;color:#374151;cursor:pointer}",
    ".chip i{font-style:normal;color:#9CA3AF;font-size:11px}.chip:hover{border-color:#9CC3EE}",
    ".chip.on{background:var(--acc);border-color:var(--acc);color:#fff}.chip.on i{color:#D6E8FA}",
    ".libcat{font-size:11px;font-weight:700;color:var(--mut);letter-spacing:1px;margin:12px 0 6px}",
    ".libit{position:relative;display:flex;gap:8px;align-items:center;border:1px solid var(--bd);border-radius:10px;padding:6px;margin-bottom:6px;background:#fff;cursor:pointer;outline:none}",
    ".libit:hover{border-color:#9CC3EE;background:#FAFCFF}.libit:focus-visible{box-shadow:0 0 0 2px var(--acc)}",
    ".libit.on{border-color:var(--acc);background:var(--accs)}",
    ".libit .th{flex:none;width:76px;height:58px;border-radius:6px;background:#F8FAFC;overflow:hidden}",
    ".libit .th svg{width:100%;height:100%;display:block}",
    ".libit .tx{flex:1;min-width:0}",
    ".libit .nm{font-size:12.5px;line-height:1.3;font-weight:600;color:#111}.libit .nm b{display:inline-block;font-size:10.5px;color:#1663a8;background:#E5F2FC;border-radius:4px;padding:0 4px;margin-right:5px;font-weight:700}",
    ".libit .ds{font-size:11.5px;color:var(--mut);line-height:1.35;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".libit .ins{position:absolute;left:6px;bottom:6px;width:76px;display:none;height:24px;padding:0 9px;border-radius:6px;border:1px solid var(--acc);background:var(--acc);color:#fff;font:inherit;font-size:12px;cursor:pointer}",
    ".libit:hover .ins,.libit.on .ins,.libit:focus-within .ins{display:block}",
    "@media (hover:none){.libit .ins{display:block}}",
    ".libempty{font-size:12.5px;color:var(--mut);padding:20px 4px;text-align:center}",
    "#insp-mod .mprev{border:1px solid var(--bd);border-radius:10px;background:#fff;margin:6px 0 10px;padding:6px;height:230px}",
    "#insp-mod .mprev svg{width:100%;height:100%;display:block}",
    "#insp-mod .mact{display:flex;gap:6px}#insp-mod .mact .btn{flex:1;height:36px;border-radius:8px;font-size:13.5px}",
    "#insp-mod .msup{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#374151;margin:8px 0 2px;cursor:pointer}",
    "#insp-mod .mlead{font-size:13.5px;line-height:1.6;color:#111;margin:12px 0 0}",
    "#insp-mod p{font-size:13px;line-height:1.6;color:#374151;margin:0}",
    "#insp-mod h3{font-size:12.5px;color:#7a2fa0;border:0;margin:16px 0 6px;padding:0}",
    "#insp-mod table.mt{width:100%;border-collapse:collapse;font-size:12.5px}",
    "#insp-mod table.mt th,#insp-mod table.mt td{border-bottom:1px solid #EEF0F3;padding:6px 4px;text-align:left;vertical-align:top;font-weight:400}",
    "#insp-mod table.mt th{color:var(--mut);white-space:nowrap;width:1%;padding-right:10px}",
    "#insp-mod table.st tr:first-child th{font-weight:700;color:#374151;width:auto}",
    "#insp-mod td.s-p{color:#C62828;font-weight:600}#insp-mod td.s-v{color:#2E7D32}#insp-mod td.s-c{color:#6B7280}#insp-mod td.s-q{color:#0277BD;font-weight:600}",
    "#insp-mod .mmods{display:flex;flex-wrap:wrap;gap:5px}",
    "#insp-mod .mlink{border:1px solid var(--bd);background:#fff;border-radius:6px;padding:4px 8px;font:inherit;font-size:12px;cursor:pointer;text-align:left}#insp-mod .mlink:hover{border-color:var(--acc);color:#1663a8}",
    "#insp-mod .mparts{font-size:12.5px;color:var(--mut)}","#insp-mod .mlink.off{cursor:default;color:var(--mut)}",
    "#insp-mod[hidden]{display:none}"
  ].join("\n");
  var stl = document.createElement("style"); stl.textContent = css; document.head.appendChild(stl);
  if (!$("lp-lib").hidden) build();
})();
