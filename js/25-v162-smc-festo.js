/* ===== v1.6.2：對照 SMC／Festo（ISO 1219-1、1219-2）補強 =====
   1. 符號：氣動馬達（雙向）、塞頭（封閉口 ⊤）、旋轉缸（ISO 擺動缸）
   2. 管線類型多一種「先導／控制線」：ISO 1219 規定先導、控制管路畫虛線（模擬照常通氣）
   3. 依 ISO 1219-2 自動編元件代號：1A1 致動器、1V1 方向閥、1V2… 調速閥等、0Z1… 氣源處理、1S1 感測器 */
(function () {
  "use strict";
  var K = "#2C2C2B";
  function say(m) { try { uiAlert(m); } catch (e) {} }

  /* ---- 1. 符號 ---- */
  if (SYM.motor_air) SYM.motor_air.draw = function (g) {
    C(g, 26, 22, 16);
    el("path", { d: "M26,14 L21,7 L31,7 Z", fill: "#fff", stroke: K, "stroke-width": 1.4 }, g);
    el("path", { d: "M26,30 L21,37 L31,37 Z", fill: "#fff", stroke: K, "stroke-width": 1.4 }, g);
    L(g, 42, 22, 58, 22, 2); P(g, "M47,12 A10,10 0 0 1 47,32"); P(g, "M47,12 L44,15 M47,12 L50,14"); P(g, "M47,32 L44,29 M47,32 L50,30");
    L(g, 18, 34, 18, 52); L(g, 34, 34, 34, 52); T(g, 10, 50, "1", 7); T(g, 37, 50, "2", 7);
  };
  if (SYM.plug) SYM.plug.draw = function (g) { L(g, 0, 10, 14, 10); L(g, 14, 3, 14, 17, 2.2); };
  if (SYM.rotary) { var _rd = SYM.rotary.draw; SYM.rotary.draw = function (g, c) {
    P(g, "M8,38 A24,24 0 0 1 56,38 Z"); C(g, 32, 38, 3);
    var rq = null; try { rq = simP(c); } catch (e) {}
    if (rq != null) { var an = (-150 + rq * 120) * Math.PI / 180; L(g, 32, 38, 32 + Math.cos(an) * 16, 38 + Math.sin(an) * 16, 2.4); }
    P(g, "M14,8 A22,14 0 0 1 50,8"); P(g, "M50,8 L44,4 M50,8 L46,13"); P(g, "M14,8 L20,4 M14,8 L18,13");
    L(g, 12, 38, 12, 50); L(g, 52, 38, 52, 50);
  }; }

  /* ---- 2. 先導／控制線（虛線） ---- */
  var _r = window.render;
  window.render = function () {
    var r = _r.apply(this, arguments);
    try {
      state.wires.forEach(function (w) {
        if (!w.pilot || w.hose) return;
        var g = document.querySelector('#cv g[data-wire="' + w.id + '"]'); if (!g) return;
        var ps = g.querySelectorAll("path"); var p = ps[1] || ps[0]; if (p) { p.setAttribute("stroke-dasharray", "7 4"); p.setAttribute("stroke-width", Math.max(1.3, parseFloat(p.getAttribute("stroke-width")) - 0.3)); }
      });
    } catch (e) {}
    return r;
  };
  /* 匯出是複製畫面上的圖層，虛線會一起帶過去 */
  /* 多選面板「類型」加一個選項；單條管線右鍵加勾選 */
  var mo = new MutationObserver(function () {
    var s = document.querySelector('#insp-m160 select[data-a="hose"]');
    if (s && !s.querySelector('option[value="p"]')) {
      var o = document.createElement("option"); o.value = "p"; o.textContent = "先導／控制線（虛線）"; s.appendChild(o);
      try { var W = state.wires.filter(function (w) { return selMulti && selMulti.wires.indexOf(w.id) >= 0; }); if (W.length && W.every(function (w) { return w.pilot && !w.hose; })) s.value = "p"; } catch (e) {}
    }
    var hs = document.querySelector("#ctxmenu #cx-hose");
    if (hs && !hs.querySelector('option[value="p"]')) {
      var w = state.wires.filter(function (x) { return x.id === window.__ctxWire162; })[0];
      var o2 = document.createElement("option"); o2.value = "p"; o2.textContent = "先導／控制線（虛線）"; hs.appendChild(o2);
      if (w && w.pilot && !w.hose) hs.value = "p";
      hs.addEventListener("change", function (e) {
        var ww = state.wires.filter(function (x) { return x.id === window.__ctxWire162; })[0]; if (!ww) return;
        if (e.target.value === "p") { e.stopImmediatePropagation(); try { pushHist(); } catch (er) {} ww.pilot = 1; delete ww.hose; render(); autosave(); }
        else delete ww.pilot;
      }, true);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });
  var _swm = window.showWireMenu;
  window.showWireMenu = function (wid) { window.__ctxWire162 = wid; return _swm.apply(this, arguments); };
  document.addEventListener("change", function (e) {
    var s = e.target; if (!s.matches || !s.matches('#insp-m160 select[data-a="hose"]')) return;
    if (s.value === "p") {
      e.stopImmediatePropagation();
      try { pushHist(); } catch (er) {}
      state.wires.filter(function (w) { return selMulti && selMulti.wires.indexOf(w.id) >= 0; }).forEach(function (w) { w.pilot = 1; delete w.hose; });
      render(); autosave();
    } else if (s.value === "" || s.value === "1") {
      state.wires.filter(function (w) { return selMulti && selMulti.wires.indexOf(w.id) >= 0; }).forEach(function (w) { delete w.pilot; });
    }
  }, true);

  /* ---- 3. ISO 1219-2 元件代號 ---- */
  var ACT = /^(cyl_|rodless$|gripper|rotary$|bellows$|motor_air$|pad|blowoff$)/;
  var SUPPLY = { air_source: 1, frl: 1, frl_e: 1, fr2: 1, regline: 1, regulator: 1, filter: 1, aff: 1, afm: 1, lubricator: 1, dryer: 1, drain: 1, tank: 1, energy: 1, ballv: 1, residual: 1, booster: 1 };
  var SENSE = { psw_e: 1, vac_sw: 1, flowsw: 1, gauge: 1, vac_gauge: 1 };
  var SKIP = { note: 1, island: 1, blank: 1, plug: 1, tee: 1, ytee: 1, cross: 1, fit_s: 1, fit_l: 1, fitting: 1, silencer: 1, silencer_v: 1, silencer_t: 1, exh_clean: 1, hexplug: 1, hexscrew: 1, mf_blank: 1 };
  function plan() {
    var V = window.__v160; if (!V) return null;
    var M = V.adj(), code = {}, n = 0, mods = [];
    var acts = state.comps.filter(function (c) { return ACT.test(c.type); }).sort(function (a, b) { return (Math.round(a.y / 120) - Math.round(b.y / 120)) || (a.x - b.x); });
    acts.forEach(function (a) {
      if (code[a.id]) return; n++; var vi = 1, si = 1, ai = 1;
      code[a.id] = n + "A" + (ai++);
      /* 同一顆閥控制的其他致動器算同一組 */
      var vs = V.ctrlValves(a);
      vs.forEach(function (v) { if (!code[v.id]) code[v.id] = n + "V" + (vi++); });
      acts.forEach(function (b) { if (b === a || code[b.id]) return; var bv = V.ctrlValves(b); if (bv.some(function (x) { return vs.indexOf(x) >= 0; })) code[b.id] = n + "A" + (ai++); });
      /* 致動器到閥之間的元件（調速閥、止回閥、快排…）＝ nV2、nV3… */
      state.comps.forEach(function (c) { if (code[c.id] || SKIP[c.type] || SUPPLY[c.type] || ACT.test(c.type) || V.isValveC(c)) return;
        var hit = false; portsOf(a).forEach(function (p) { if (hit) return; V.reach(a.id + "." + p.id, M, true).forEach(function (r) { if (String(r).split(".")[0] === c.id) hit = true; }); });
        if (hit) code[c.id] = SENSE[c.type] ? n + "S" + (si++) : n + "V" + (vi++); });
    });
    var z = 1, zs = 1, zv = 1;
    state.comps.slice().sort(function (a, b) { return (a.x - b.x) || (a.y - b.y); }).forEach(function (c) {
      if (code[c.id] || SKIP[c.type]) return;
      if (SUPPLY[c.type]) code[c.id] = "0Z" + (z++);
      else if (SENSE[c.type]) code[c.id] = "0S" + (zs++);
      else if (V.isValveC(c)) code[c.id] = "0V" + (zv++);
    });
    return code;
  }
  function apply() {
    var code = plan(); if (!code) return;
    var ids = Object.keys(code); if (!ids.length) { say("圖上沒有可編號的元件"); return; }
    uiConfirm("依 ISO 1219-2 重新編 " + ids.length + " 個元件的標籤（例：1A1 氣缸、1V1 方向閥、1V2 調速閥、0Z1 三點組合）。原本的標籤會被取代，可以按上一步復原。要繼續嗎？", function () {
      try { pushHist(); } catch (e) {}
      var old = {}; try { var L = __sim.labels(); Object.keys(L).forEach(function (id) { old[id] = L[id]; }); } catch (e) {}
      ids.forEach(function (id) { var c = findComp(id); if (c) c.props.tag = code[id]; });
      /* 動作順序跟著換代號 */
      try {
        var seq = (state.meta && state.meta.simSeq) || ""; if (seq) {
          var map = {}; Object.keys(old).forEach(function (id) { if (code[id]) map[String(old[id]).toUpperCase()] = code[id]; });
          state.meta.simSeq = seq.split(/(\s+)/).map(function (tok) { return tok.split("&").map(function (p) { var m = /^(.+?)([+\-])$/.exec(p); return m && map[m[1].toUpperCase()] ? map[m[1].toUpperCase()] + m[2] : p; }).join("&"); }).join("");
          var se = document.getElementById("sim-seq"); if (se) se.value = state.meta.simSeq;
        }
      } catch (e) {}
      render(); autosave(); try { refreshBOM(); } catch (e) {}
    }, "重新編號");
  }
  window.__iso162 = { plan: plan, apply: apply };
  /* 放進空白處右鍵選單 */
  var _cm = window.__cm138;
  if (_cm) window.__cm138 = function (items, x, y) {
    try { if (items && items[0] && items[0].head === "畫布") items = items.concat(["-", { t: "依 ISO 1219-2 編元件代號…", fn: apply }]); } catch (e) {}
    return _cm.call(this, items, x, y);
  };
  try { render(); } catch (e) {}
})();
