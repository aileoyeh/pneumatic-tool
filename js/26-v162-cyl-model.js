/* ===== v1.6.2：打型號自動抓缸徑、行程；模擬時顯示推力／拉力 =====
   支援 SMC、Festo、AirTAC 常見寫法。
   雙軸缸（兩支活塞並排：SMC CXS／MXS／MXQ、AirTAC TN／TR／HLS、Festo DPZ／DPDM）出力與耗氣 ×2；
   雙出桿（SMC CG1W／CQ2W／CM2W／CJ2W／MBW、AirTAC …D 系列）推拉都扣活塞桿。 */
(function () {
  "use strict";
  var ACT = /^(cyl_|rodless$)/;
  /* ISO 15552／6432 標準桿徑（薄型缸另一表） */
  var ROD = { 4: 2, 6: 3, 8: 4, 10: 4, 12: 6, 16: 6, 20: 8, 25: 10, 32: 12, 40: 16, 50: 20, 63: 20, 80: 25, 100: 25, 125: 32, 160: 40, 200: 40, 250: 50, 320: 63 };
  var ROD_C = { 12: 6, 16: 8, 20: 10, 25: 12, 32: 16, 40: 16, 50: 20, 63: 20, 80: 25, 100: 30, 125: 32, 140: 36, 160: 40 };
  function rodOf(b, compact) { var t = compact ? ROD_C : ROD; if (t[b]) return t[b]; var k = Object.keys(t).map(Number).sort(function (x, y) { return Math.abs(x - b) - Math.abs(y - b); })[0]; return t[k]; }
  function parse(model) {
    var m0 = String(model || "").toUpperCase().replace(/\s+/g, "").replace(/[×*Ｘ]/g, "X").replace(/[－–—]/g, "-");
    if (!m0) return null;
    var r = null, m;
    /* Festo：DSBC-32-100-PPVA、ADN-25-40-A-P-A、DSNU-20-50-PPV-A、DPZ-16-20 */
    if ((m = /^([A-Z]{2,6})-(\d{1,3})-(\d{1,4})/.exec(m0))) {
      r = { brand: "Festo", series: m[1], bore: +m[2], stroke: +m[3] };
      if (/^(DPZ|DPDM|DPZJ)$/.test(m[1])) r.twin = 1;
      if (/^(ADN|AEN|ADVC|AEVC|ADVU|AEVU|ADNGF)$/.test(m[1])) r.compact = 1;
      if (/^(DSBC|DSNU|DNC|ADN|ADVU)$/.test(m[1]) && /-S2|-S20/.test(m0)) r.thru = 1;
    }
    /* AirTAC：MAL20X100、SC63X100S、TN16X20S、ACQ32X50、HLS12X30S、SCD／SDAD 雙出桿 */
    else if ((m = /^([A-Z]{1,6})(\d{1,3})X(\d{1,4})/.exec(m0))) {
      r = { brand: "AirTAC", series: m[1], bore: +m[2], stroke: +m[3] };
      if (/^(TN|TR|TDA|HLS|HLH|HLQ|STM)$/.test(m[1])) r.twin = 1;
      if (/^(ACQ|ACQJ|SDA|SDAJ|ACP|MK)$/.test(m[1]) || /^SDA/.test(m[1])) r.compact = 1;
      if (/^(SCD|SDAD|MALD|MAD|ACQD|SAID|SID|SUD|SCJD|TND)$/.test(m[1])) r.thru = 1;
    }
    /* SMC：CDQ2B32-50DZ、CG1BN20-100、CM2B25-100、CJ2B16-60、MBB40-100、CP96SDB32-100、MGPM16-50、CXSM10-20、MXQ12-20 */
    else if ((m = /^([A-Z][A-Z0-9]*?[A-Z])(\d{1,3})-(\d{1,4})/.exec(m0))) {
      r = { brand: "SMC", series: m[1], bore: +m[2], stroke: +m[3] };
      if (/^(CD?XS[A-Z]*|MXS[A-Z]*|MXQ[A-Z]*|CD?XW[A-Z]*)$/.test(m[1])) r.twin = 1;
      if (/^CD?Q[2SPU]|^CD?U|^CD?55|^MGP|^MGQ/.test(m[1])) r.compact = 1;
      if (/^CD?(G1|Q2|M2|J2|QS|85|95|96|A2)[A-Z]*W|^MD?B[A-Z]*W|^CD?BW/.test(m[1])) r.thru = 1;
    }
    if (!r || !r.bore || r.bore > 400 || !r.stroke) return null;
    tbl(r);
    r.rod = rodOf(r.bore, r.compact);
    if (r.twin) r.rod = rodOf(r.bore, true);
    return r;
  }
  /* v1.6.4：後端（Notion「氣缸系列」）有登記的系列，以登記的型式為準；沒登記的照上面的規則 */
  function tbl(r) {
    var T = window.__cylSeries; if (!T || !T.length) return;
    var names = [r.series]; if (r.brand === "SMC" && /^CD/.test(r.series)) names.push("C" + r.series.slice(2));
    var best = null;
    T.forEach(function (t) {
      if (t.brand && t.brand !== r.brand) return;
      var pre = String(t.prefix || "").toUpperCase(); if (!pre) return;
      names.forEach(function (n) { if (n.indexOf(pre) === 0 && (!best || pre.length > best.prefix.length)) best = { prefix: pre, type: t.type }; });
    });
    if (!best) return;
    var keepC = r.compact && best.type === "雙出桿";   /* 薄型雙出桿（CQ2W、ACQD）桿徑仍用薄型表 */
    /* 雙出桿也可能由型號後綴判斷（Festo -S2），所以只會加上、不會拿掉 */
    delete r.twin; delete r.compact; if (keepC) r.compact = 1;
    if (best.type === "薄型" || best.type === "導桿") r.compact = 1;
    else if (best.type === "雙軸") r.twin = 1;
    else if (best.type === "雙出桿") r.thru = 1;
    r.series_t = best.prefix;
  }
  function apply(c, r) {
    var cc = c.props.calc || (c.props.calc = { cpm: 10 });
    delete cc._d; cc.bore = r.bore; cc.stroke = r.stroke; cc.rod = r.rod;
    if (r.twin) cc.twin = 1; else delete cc.twin;
    if (r.thru) cc.thru = 1; else delete cc.thru;
    if (!c.props.brand) c.props.brand = r.brand;
  }
  function desc(r) {
    return r.brand + " " + r.series + "：缸徑 " + r.bore + (r.twin ? "×2（雙軸缸）" : "") + "、行程 " + r.stroke + "、桿徑約 " + r.rod + (r.thru ? "（雙出桿）" : "");
  }
  /* 任何地方改了型號（右側欄、雙擊視窗、明細表匯總），重畫時比對一次 */
  function scan() {
    var hit = 0;
    state.comps.forEach(function (c) {
      if (!ACT.test(c.type)) return;
      var mo = String(c.props.model || "").trim();
      if (c.props._pm === mo) return;
      var first = c.props._pm === undefined; c.props._pm = mo;
      var r = parse(mo); if (!r) return;
      if (first && c.props.calc && !c.props.calc._d) return; /* 舊圖手動輸入過的缸徑不覆蓋 */
      apply(c, r); hit++;
    });
    return hit;
  }
  var _r = window.render;
  window.render = function () {
    var n = 0; try { n = scan(); } catch (e) { console.warn(e); }
    var r = _r.apply(this, arguments);
    if (n) { try { var bi = document.getElementById("pp-bore"), si = document.getElementById("pp-stroke"); var c = sel && sel.t === "comp" && findComp(sel.id);
      if (c && c.props.calc) { if (bi && document.activeElement !== bi) bi.value = c.props.calc.bore; if (si && document.activeElement !== si) si.value = c.props.calc.stroke; var ri = document.getElementById("pp-rod"); if (ri) ri.value = c.props.calc.rod; } } catch (e) {} }
    try { hint(); } catch (e) {}
    try { if (window.__sim && __sim.S.on) tags(); } catch (e) {}
    return r;
  };
  function hint() {
    var mi = document.getElementById("pp-model"); if (!mi) return;
    var c = sel && sel.t === "comp" && findComp(sel.id); var box = document.getElementById("pm162");
    if (!c || !ACT.test(c.type)) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement("div"); box.id = "pm162"; box.className = "note"; box.style.cssText = "margin-top:4px;color:#1F6FB2"; (mi.closest("div") ? mi.closest("div").parentNode : mi.parentNode).insertAdjacentElement("afterend", box); }
    var r = parse(c.props.model);
    box.textContent = r ? "已從型號抓到 " + desc(r) : (c.props.model ? "型號看不出缸徑行程，請手動輸入（例：CDQ2B32-50、DSBC-32-100、MAL20X100）" : "輸入型號會自動抓缸徑、行程（例：CDQ2B32-50、CXSM10-20、DSBC-32-100、TN16X20）");
  }
  if (typeof document !== "undefined") document.addEventListener("input", function (e) { if (e.target && e.target.id === "pp-model") setTimeout(function () { try { render(); } catch (er) {} }, 0); });

  /* ---- 模擬時在氣缸旁邊顯示推力／拉力 ---- */
  function bar() { var v = parseFloat((document.getElementById("air-p") || {}).value); return v > 0 ? v : 5; }
  function forces(c) {
    var cc = c.props.calc; if (!cc || !cc.bore) return null;
    var MPa = bar() / 10, D = cc.bore, d = cc.rod || 0, n = cc.twin ? 2 : 1;
    var Ar = Math.max(0, D * D - d * d) * Math.PI / 4, A = D * D * Math.PI / 4;
    var push = n * MPa * (cc.thru ? Ar : A), pull = n * MPa * Ar;
    if (c.type === "cyl_single" || c.type === "cyl_spe") pull = 0;
    return { push: push, pull: pull };
  }
  function tags() {
    var lay = document.getElementById("drawing"); if (!lay) return;
    var g = document.getElementById("frc162");
    if (!g) { g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.id = "frc162"; g.setAttribute("pointer-events", "none"); }
    if (g.parentNode !== lay) lay.appendChild(g);
    while (g.firstChild) g.removeChild(g.firstChild);
    var S = __sim.S;
    state.comps.forEach(function (c) {
      if (!ACT.test(c.type)) return; var f = forces(c); if (!f) return;
      var sz = sizeOf(c), x = c.x + sz.w / 2, y = c.y - 4;
      if (c.rot) { var pts = [[0, 0], [sz.w, 0], [0, sz.h], [sz.w, sz.h]].map(function (p) { return portWorld(c, { x: p[0], y: p[1] }); }); y = Math.min.apply(null, pts.map(function (p) { return p.y; })) - 4; x = (Math.min.apply(null, pts.map(function (p) { return p.x; })) + Math.max.apply(null, pts.map(function (p) { return p.x; }))) / 2; }
      var mv = S.mov[c.id] || 0, pos = S.pos[c.id] || 0, st = S.stall[c.id];
      var act = mv > 0 || (!mv && pos >= 0.999) ? "push" : (mv < 0 || (!mv && pos <= 0.001) ? "pull" : "");
      var txt = "推 " + Math.round(f.push) + " N" + (f.pull ? "｜拉 " + Math.round(f.pull) + " N" : "");
      var t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", x); t.setAttribute("y", y - 30); t.setAttribute("text-anchor", "middle"); t.setAttribute("font-size", "13"); t.setAttribute("font-family", "Arial, 'Noto Sans TC', sans-serif");
      t.setAttribute("stroke", "#fff"); t.setAttribute("stroke-width", "3"); t.setAttribute("paint-order", "stroke");
      var a = document.createElementNS("http://www.w3.org/2000/svg", "tspan"); a.textContent = "推 " + Math.round(f.push) + " N"; a.setAttribute("fill", act === "push" ? "#C0392B" : "#8A8780"); if (act === "push") a.setAttribute("font-weight", "700"); t.appendChild(a);
      if (f.pull) { var s = document.createElementNS("http://www.w3.org/2000/svg", "tspan"); s.textContent = "｜"; s.setAttribute("fill", "#B5B2AC"); t.appendChild(s);
        var b = document.createElementNS("http://www.w3.org/2000/svg", "tspan"); b.textContent = "拉 " + Math.round(f.pull) + " N"; b.setAttribute("fill", act === "pull" ? "#1F6FB2" : "#8A8780"); if (act === "pull") b.setAttribute("font-weight", "700"); t.appendChild(b); }
      if (st) { var w = document.createElementNS("http://www.w3.org/2000/svg", "tspan"); w.textContent = "  卡住"; w.setAttribute("fill", "#C0392B"); t.appendChild(w); }
      var ttl = document.createElementNS("http://www.w3.org/2000/svg", "title"); ttl.textContent = txt + "（" + bar() + " bar，理論值）"; t.appendChild(ttl);
      g.appendChild(t);
    });
  }
  function clear() { var g = document.getElementById("frc162"); if (g) g.remove(); }
  var last = 0;
  (function loop() {
    try { var on = window.__sim && __sim.S.on; var now = Date.now(); if (on && now - last > 120) { last = now; tags(); } else if (!on) clear(); } catch (e) {}
    requestAnimationFrame(loop);
  })();
  window.__model162 = { parse: parse, forces: forces, tags: tags };
})();
