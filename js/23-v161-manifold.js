/* ===== v1.6.1：連座（電磁閥島）產生器 =====
   從元件庫加入「連座」時，先輸入連數、盲板數、閥種，一次產生：
   連座本體（上 5 排氣、中 1 供氣、下 3 排氣）＋各站電磁閥＋盲板＋兩條排氣線的消音器＋供氣接頭＋塞頭。
*/
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }

  /* 盲板：站上不裝閥時蓋上；接點 5、1、3 和 5/2 電磁閥位置相同，可直接接到連座，內部封死 */
  SYM.mf_blank = { nm: "盲板", cat: "其他", no: 1, w: 92, h: 52, ds: "連座沒裝閥的站蓋上盲板；接點 5、1、3 和電磁閥相同，可直接接到連座",
    draw: function (g) {
      R(g, 30, 10, 62, 32); L(g, 30, 10, 92, 42, 1); L(g, 92, 10, 30, 42, 1);
      L(g, 43, 42, 43, 52); L(g, 61, 42, 61, 64); L(g, 79, 42, 79, 52);
      [43, 61, 79].forEach(function (x) { L(g, x - 5, 46, x + 5, 46, 1.6); });
      T(g, 35, 56, "5", 7); T(g, 64, 62, "1", 7); T(g, 82, 56, "3", 7);
    },
    ports: function () { return [{ id: "5", x: 43, y: 52 }, { id: "1", x: 61, y: 64 }, { id: "3", x: 79, y: 52 }]; } };
  if (SYM.island) SYM.island.nm = "連座（電磁閥島）";
  /* 元件庫不再列出「接頭」「磁簧開關」（舊圖面照常顯示） */
  ["fitting", "reed"].forEach(function (k) { if (SYM[k]) SYM[k].hidden = 1; });
  try { if (VALVE_TYPES.indexOf("mf_blank") < 0) VALVE_TYPES.push("mf_blank"); } catch (e) {}

  var VT = [["v52s", "5/2 單線圈"], ["v52d", "5/2 雙線圈"], ["v53c", "5/3 中位封閉"], ["v53e", "5/3 中位排氣"], ["v53o", "5/3 中位加壓"], ["v32s", "3/2 單線圈 NC"]];
  var last = { n: 4, b: 0, v: "v52s", sil: "R", sup: "L" };
  try { var sv = JSON.parse(lsGet("v161_mf") || "null"); if (sv) last = sv; } catch (e) {}

  function nextSV() {
    var mx = 0; state.comps.forEach(function (c) { var m = /^SV(\d+)$/i.exec(String(c.props.tag || "")); if (m) mx = Math.max(mx, +m[1]); });
    return mx;
  }
  function build(o, at) {
    var MODS = window.GPDO_MODS; if (!MODS || !window.insertMod) return;
    var n = Math.max(1, Math.min(40, o.n | 0)), b = Math.max(0, Math.min(20, o.b | 0));
    var vw = 0; try { vw = sizeOf({ type: o.v, props: {} }).w; } catch (e) { vw = 150; }
    var pitch = Math.max(80, Math.ceil((vw + 60) / 10) * 10);
    var comps = [["I", "island", 0, 120, { stations: n + b, pitch: pitch, lay: 1 }]], isl = [], dock = [];
    var sv0 = nextSV();
    for (var i = 0; i < n; i++) comps.push(["v" + i, o.v, 0, 0, { tag: "SV" + (sv0 + i + 1) }]);
    /* 兩條排氣線（上 5、下 3）裝消音器；供氣線一端接頭、另一端塞頭；其餘端口塞頭 */
    var ends = { L: o.sil === "L" || o.sil === "B", R: o.sil === "R" || o.sil === "B" };
    ["5", "3"].forEach(function (ln) {
      ["L", "R"].forEach(function (sd) {
        var id = (ends[sd] ? "m" : "p") + ln + sd;
        comps.push([id, ends[sd] ? "silencer" : "plug", 0, 0]);
        dock.push([id + ".1", "I." + ln + sd, sd === "L" ? 1 : 0]);
      });
    });
    var fs = o.sup === "R" ? "R" : "L", ps = fs === "L" ? "R" : "L";
    comps.push(["fi", "fit_s", 0, 0]); dock.push(fs === "L" ? ["fi.2", "I.1L"] : ["fi.1", "I.1R"]);
    comps.push(["p1", "plug", 0, 0]); dock.push(["p1.1", "I.1" + ps, ps === "L" ? 1 : 0]);
    var t = { nm: "連座 " + n + " 連" + (b ? "＋盲板 " + b : ""), ds: "", comps: comps, wires: [], isl: isl, dock: dock };
    MODS.push(t);
    var n0 = state.comps.length, ids;
    try { ids = window.insertMod(MODS.length - 1); } finally { MODS.pop(); }
    var newC = state.comps.slice(n0), I = newC.filter(function (c) { return c.type === "island"; })[0];
    if (!I) return;
    /* 電磁閥放在連座上方、拉開距離，各口用管線直接往下接到連座：
       5 → 上排氣線、3 → 下排氣線（只有一個排氣口時接上排氣線）、1 → 中間供氣線 */
    var GAP = 110, top = I.y + ISLY(I)[2];
    var vs = newC.filter(function (c) { return c.type === o.v; });
    for (var k = 0; k < b; k++) { var bc = { id: uid(), type: "mf_blank", x: 0, y: 0, rot: 0, mir: 0, props: { brand: "", model: "", tag: "", station: "", accessories: [] } }; state.comps.push(bc); vs.push(bc); }
    var vh = sizeOf(vs[0]).h;
    I.props.taps = I.props.taps || [];
    vs.forEach(function (v, i) {
      var sz = sizeOf(v); v.x = Math.round(I.x + 12 + i * pitch + pitch / 2 - sz.w / 2); v.y = Math.round(top - GAP - vh); v.props.station = "";
      var ids = portsOf(v).map(function (q) { return q.id; }), two = ids.indexOf("5") >= 0 && ids.indexOf("3") >= 0;
      ids.forEach(function (pid) {
        var line = pid === "1" ? 0 : pid === "5" ? 2 : pid === "3" ? (two ? 1 : 2) : -1; if (line < 0) return;
        var pw = portPos(v.id + "." + pid); if (!pw) return;
        var tp = { id: "t" + uid(), dx: Math.round(pw.x - I.x), line: line }; I.props.taps.push(tp);
        state.wires.push({ id: uid(), from: v.id + "." + pid, to: I.id + "." + tp.id, dia: "" });
      });
    });
    /* 放到指定位置（從元件庫拖進來的位置） */
    if (at) {
      var dx = Math.round((at.x - I.x) / 10) * 10, dy = Math.round((at.y - I.y) / 10) * 10;
      var mv = state.comps.slice(n0), mine = {}; mv.forEach(function (c) { mine[c.id] = 1; });
      var bx = function (L, ox, oy) { var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; L.forEach(function (c) { var z = sizeOf(c); x1 = Math.min(x1, c.x + ox); y1 = Math.min(y1, c.y + oy); x2 = Math.max(x2, c.x + ox + z.w); y2 = Math.max(y2, c.y + oy + z.h); }); return { x1: x1 - 20, y1: y1 - 20, x2: x2 + 20, y2: y2 + 20 }; };
      var A = bx(mv, dx, dy), others = state.comps.filter(function (c) { return !mine[c.id]; });
      var hit = others.length && (function () { var B = bx(others, 0, 0); return A.x1 < B.x2 && A.x2 > B.x1 && A.y1 < B.y2 && A.y2 > B.y1; })();
      /* 放下去會壓到現有的圖，就維持自動擺在圖的右邊 */
      if (!hit) mv.forEach(function (c) { c.x += dx; c.y += dy; });
    }
    var all = state.comps.slice(n0).map(function (c) { return c.id; });
    renumber(); sel = null; selMulti = { comps: all, wires: [] }; render(); try { autosave(); refreshBOM(); } catch (e) {}
    try { uiAlert("已產生連座：" + n + " 連" + (b ? "＋盲板 " + b + " 片" : "") + "，上下兩條排氣線已裝消音器"); } catch (e) {}
  }
  window.__mf161 = build;

  function dialog(onOk, onCancel) {
    var d = document.createElement("div"); d.className = "dlg138 mf161";
    d.innerHTML = '<div class="dlgbox"><h3>產生連座（電磁閥島）</h3>' +
      '<div class="mfg"><label>連數（裝閥的站）<input type="number" id="mf-n" min="1" max="40" value="' + last.n + '"></label>' +
      '<label>盲板數<input type="number" id="mf-b" min="0" max="20" value="' + last.b + '"></label>' +
      '<label class="w">閥種（之後每一站都可以單獨換）<select id="mf-v">' + VT.map(function (v) { return '<option value="' + v[0] + '"' + (v[0] === last.v ? " selected" : "") + ">" + v[1] + "</option>"; }).join("") + "</select></label>" +
      '<label>消音器位置<select id="mf-s"><option value="R"' + (last.sil === "R" ? " selected" : "") + '>右端</option><option value="L"' + (last.sil === "L" ? " selected" : "") + '>左端</option><option value="B"' + (last.sil === "B" ? " selected" : "") + ">兩端</option></select></label>" +
      '<label>供氣接頭位置<select id="mf-p"><option value="L"' + (last.sup === "L" ? " selected" : "") + '>左端</option><option value="R"' + (last.sup === "R" ? " selected" : "") + ">右端</option></select></label></div>" +
      '<div class="mfn">三條線：上＝排氣（接 5）、中＝供氣（接 1）、下＝排氣（接 3）。只有一個排氣口的閥（3/2）接上排氣線。上下兩條排氣線裝消音器，沒用到的端口裝塞頭。</div>' +
      '<div class="btns"><button type="button" class="btn" data-x="plain">只放空的連座</button><span style="flex:1"></span><button type="button" class="btn" data-x="no">取消</button><button type="button" class="btn pri" data-x="ok">產生</button></div></div>';
    document.body.appendChild(d);
    var close = function () { d.remove(); document.removeEventListener("keydown", key, true); };
    var key = function (e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); onCancel("no"); } if (e.key === "Enter" && e.target.tagName !== "SELECT") { e.preventDefault(); e.stopPropagation(); ok(); } };
    document.addEventListener("keydown", key, true);
    var ok = function () {
      var o = { n: parseInt($("mf-n").value, 10) || 1, b: parseInt($("mf-b").value, 10) || 0, v: $("mf-v").value, sil: $("mf-s").value, sup: $("mf-p").value };
      last = o; try { lsSet("v161_mf", JSON.stringify(o)); } catch (e) {}
      close(); onOk(o);
    };
    d.addEventListener("click", function (e) {
      if (e.target === d) { close(); onCancel("no"); return; }
      var b = e.target.closest("[data-x]"); if (!b) return; var x = b.getAttribute("data-x");
      if (x === "ok") ok(); else { close(); onCancel(x); }
    });
    setTimeout(function () { var i = $("mf-n"); if (i) { i.focus(); i.select(); } }, 0);
  }

  /* 從元件庫加入「連座」時先問 */
  var _add = window.addComp;
  window.addComp = function (type, x, y) {
    var r = _add.apply(this, arguments);
    if (type === "island" && r && !window.__mfQuiet) ask(r);
    return r;
  };
  window.__mfAsk = ask;
  function ask(r) {
      var at = { x: r.x, y: r.y };
      setTimeout(function () {
        dialog(function (o) {
          var i = state.comps.indexOf(r); if (i >= 0) state.comps.splice(i, 1);
          state.wires = state.wires.filter(function (w) { return String(w.from).split(".")[0] !== r.id && String(w.to).split(".")[0] !== r.id; });
          build(o, at);
        }, function (x) {
          if (x === "no") { var i = state.comps.indexOf(r); if (i >= 0) { state.comps.splice(i, 1); sel = null; renumber(); render(); try { autosave(); } catch (e) {} } }
        });
      }, 0);
  }

  var st = document.createElement("style");
  st.textContent = ".mf161 .dlgbox{width:min(460px,92vw)}.mf161 h3{margin:0 0 12px;font-size:16px}.mf161 .mfg{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}.mf161 .mfg label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:#455A64}.mf161 .mfg label.w{grid-column:1/-1}.mf161 .mfg input,.mf161 .mfg select{font-size:14px;padding:6px 8px;border:1px solid #CFD8DC;border-radius:6px}.mf161 .mfn{margin:12px 0;font-size:12px;color:#78909C;line-height:1.6}.mf161 .btns{display:flex;gap:8px;align-items:center}";
  document.head.appendChild(st);
  try { buildPalette(); } catch (e) {}
})();
