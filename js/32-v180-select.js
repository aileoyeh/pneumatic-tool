/* ===== v1.8.0 選型助手：缸徑、閥流量、管徑、緩衝（耗氣量與出力分頁） =====
   流量用 ISO 6358：q = C·p1·√(1−((r−b)/(1−b))²)，r＝p2/p1（絕對壓力），C 單位 dm³/(s·bar)。
   管子的 C、b 用內徑和管長估算：C = 0.029·d²/√(L/d^1.25＋510)，b = 474·C/d²（d、L 用公尺，C 用 m³/(s·Pa)）。 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var ATM = 1.013;
  /* 缸徑：桿徑、橡膠緩衝容許動能 J、氣緩衝容許動能 J（一般標準缸，型號不同會有差） */
  var BORE = [[6, 3, .012, 0], [10, 4, .035, 0], [12, 6, .07, 0], [16, 8, .09, 0], [20, 10, .27, .54], [25, 12, .4, .78], [32, 12, .65, 1.6], [40, 16, 1.2, 2.9], [50, 20, 2, 4.6], [63, 20, 3.4, 7.8], [80, 25, 5.9, 13], [100, 25, 9.9, 21], [125, 32, 16, 34], [160, 40, 27, 56], [200, 40, 42, 88]];
  /* 管外徑 → 內徑（PU 管常見尺寸） */
  var TUBE = [[4, 2.5], [6, 4], [8, 5], [10, 6.5], [12, 8]];
  function phi(r, b) { return r <= b ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((r - b) / (1 - b), 2))); }
  function tube(od, L) { var t = TUBE.filter(function (x) { return x[0] === od; })[0], d = (t ? t[1] : od * .65) / 1000, C = 0.029 * d * d / Math.sqrt(Math.max(L, .05) / Math.pow(d, 1.25) + 510); return { C: C * 1e8, b: Math.min(.5, 474 * C / (d * d)), id: d * 1000 }; }
  /* 流量 Nl/min：p1、p2 為錶壓 bar */
  function flow(C, b, p1, p2) { return C * (p1 + ATM) * phi((p2 + ATM) / (p1 + ATM), b) * 60; }
  function qn(C, b) { return flow(C, b == null ? .3 : b, 6, 5); }

  function calc(c) { return c.props.calc || (c.props.calc = { bore: 20, rod: 8, stroke: 100, cpm: 10, _d: 1 }); }
  function area(c) { var k = calc(c), n = k.twin ? 2 : 1, a = Math.PI / 4 * k.bore * k.bore, r = Math.PI / 4 * (k.rod || 0) * (k.rod || 0); return { push: n * (k.thru ? Math.max(0, a - r) : a), pull: n * Math.max(0, a - r) }; }
  function force(c, bar) { var A = area(c), single = window.__sim.ACTS[c.type] === 1 || window.__sim.ACTS[c.type] === 3; return { push: A.push * bar / 10, pull: single ? 0 : A.pull * bar / 10 }; }
  function bar() { return parseFloat(($("air-p") || {}).value) || 5; }
  function opt() { state.meta = state.meta || {}; var o = state.meta.sel180 || (state.meta.sel180 = {}); if (!(o.lb > 0)) o.lb = 2; if (!(o.lm > 0)) o.lm = 5; return o; }
  function acts() { return state.comps.filter(function (c) { return /^(cyl_|rodless$|gripper|rotary$|bellows$)/.test(c.type); }).sort(function (a, b) { return (a.no || 0) - (b.no || 0); }); }

  /* 動作時的瞬間流量（自由空氣 Nl/min）＝這一趟灌滿的空氣量 ÷ 行程時間 */
  function peak(c, P) { var k = calc(c), T = window.__sim.actT(c); return area(c).push * k.stroke / 1e6 * (P + ATM) / ATM / T * 60; }

  function size(c) {
    var P = bar(), o = opt(), k = calc(c), T = window.__sim.actT(c), q = peak(c, P), r = { T: T, q: q, v: k.stroke / T };
    /* 整條路（閥＋調速閥＋管）損失 1 bar 時還要能通過 q */
    var dp = Math.min(1, P * .25), need = q / ((P + ATM) * phi((P - dp + ATM) / (P + ATM), .3) * 60);
    r.C = need; r.od = 0;
    TUBE.some(function (t) { var u = tube(t[0], o.lb); if (u.C >= need * 1.5) { r.od = t[0]; r.tC = u.C; return true; } return false; });
    var ct = r.tC || need * 1.5;
    r.vC = Math.sqrt(2 / Math.max(1e-9, 1 / (need * need) - 1 / (ct * ct))); r.qn = qn(r.vC);
    /* 缸徑：填了負載才算 */
    var ld = c.props.load || {}, kg = parseFloat(ld.kg) || 0, mt = ld.mt || "h", cyl = /^(cyl_|rodless$)/.test(c.type);
    if (kg && cyl) {
      var need2 = kg * 9.81 * (mt === "h" ? .3 : 1), lim = r.v > 500 ? .4 : window.__loadLim(mt) / 100, E = .5 * kg * Math.pow(1.4 * r.v / 1000, 2), n = k.twin ? 2 : 1;
      r.E = E; r.lim = lim;
      BORE.some(function (b) {
        var A = n * Math.PI / 4 * (mt === "vd" ? b[0] * b[0] - b[1] * b[1] : b[0] * b[0]);
        if (A * P / 10 * lim < need2) return false;
        r.bore = b[0]; r.rod = b[1]; return true;
      });
      /* 緩衝看實際會用的缸：目前缸徑夠大就看目前的，不夠就看建議的 */
      if (r.bore) { var u = Math.max(r.bore, k.bore), bb = BORE.filter(function (b) { return b[0] <= u; }).pop(); r.cush = E <= bb[2] * n ? "橡膠緩衝" : E <= bb[3] * n ? "氣緩衝" : "要加油壓緩衝器"; }
      if (!r.bore) r.bore = -1;
    }
    if (r.v < 50) r.note = "低於 50 mm/s 容易爬行"; else if (r.v > 1000) r.note = "超過 1000 mm/s，一般氣缸不適用";
    else if (P < 3) r.note = "壓力低於 3 bar，動作不穩";
    return r;
  }
  /* 主管：動作順序裡同一步一起動的加總，取最大的一步；沒有順序就取最大的一支 */
  function mainPeak(P) {
    var A = acts(), best = 0, how = "以流量最大的一支單獨動作估算", seq = state.meta && state.meta.simSeq;
    A.forEach(function (c) { best = Math.max(best, peak(c, P)); });
    if (seq && window.__sim) try { window.__sim.parse(seq).forEach(function (s) { var t = 0; s.moves.forEach(function (m) { if (!/^pad/.test(m.c.type)) t += peak(m.c, P); }); if (s.moves.length > 1 && t > best) { best = t; how = "以動作順序中同時動作的「" + s.raw + "」估算"; } }); } catch (e) {}
    return { q: best, how: how };
  }
  function mainText(P, avg) {
    var m = mainPeak(P), q = Math.max(m.q, avg) * 1.2, L = opt().lm, od = 0;
    TUBE.some(function (t) { if (t[0] < 6) return false; var u = tube(t[0], L); if (flow(u.C, u.b, P, P - .3) >= q) { od = t[0]; return true; } return false; });
    return { peak: m.q, how: m.how, od: od, txt: (q < 500 ? "FRL 1/4″" : q < 1500 ? "FRL 3/8″" : q < 3000 ? "FRL 1/2″" : "FRL 3/4″ 以上") + "、主管 " + (od ? "φ" + od : "φ12 以上或改用鋼管") };
  }

  /* 列數沒變時只換數字，不重建輸入框，這樣打完字直接點下一格不會失去焦點 */
  function patch(box, html) {
    var t = document.createElement("div"); t.innerHTML = html;
    var a = box.querySelectorAll("tr"), b = t.querySelectorAll("tr"), key = function (r) { return (r.getAttribute("data-f") || r.getAttribute("data-s") || "") + r.cells.length; };
    if (!a.length || a.length !== b.length || [].some.call(a, function (r, i) { return key(r) !== key(b[i]); })) { box.innerHTML = html; return; }
    [].forEach.call(a, function (r, i) { [].forEach.call(r.cells, function (c, k) { var n = b[i].cells[k], x = c.querySelector("input,select"), y = n.querySelector("input,select"); if (x && y) { if (x !== document.activeElement && x.value !== y.value) x.value = y.value; } else if (c.innerHTML !== n.innerHTML) c.innerHTML = n.innerHTML; }); });
  }
  window.__patch180 = patch;
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function rows() { return acts().map(function (c) { return { c: c, r: size(c) }; }); }
  function n0(x) { return x >= 100 ? String(Math.ceil(x / 10) * 10) : String(Math.ceil(x)); }
  function table() {
    var box = $("sel180"); if (!box) return;
    var R = rows(), o = opt(); $("sel180-lb").value = o.lb; $("sel180-lm").value = o.lm;
    if (!R.length) { box.innerHTML = '<div class="note">圖面沒有氣缸或夾爪。</div>'; return; }
    var lb = window.__sim.labels();
    patch(box, '<table class="t f160"><tr><th>代號</th><th>元件</th><th>行程時間 s</th><th>平均速度 mm/s</th><th>瞬間流量 Nl/min</th><th>閥和調速閥流量 Qn</th><th>分支管徑</th><th>建議缸徑</th><th>緩衝</th><th></th></tr>' + R.map(function (x) {
      var c = x.c, r = x.r, k = calc(c), has = r.bore > 0, small = has && k.bore < r.bore;
      return '<tr data-s="' + c.id + '"><td><b>' + esc(lb[c.id]) + "</b></td><td>" + esc((SYM[c.type] || {}).nm) + '</td><td><input type="number" min="0.05" step="0.1" data-k="T" value="' + r.T.toFixed(2) + '" style="width:70px"></td><td>' + r.v.toFixed(0) + (r.note ? '<br><span class="wn160">' + r.note + "</span>" : "") + "</td><td>" + n0(r.q) + "</td><td>" + n0(r.qn) + " Nl/min 以上</td><td>" + (r.od ? "φ" + r.od : "φ12 以上") + "</td><td>" +
        (r.bore === -1 ? '<span class="ng160">超過 φ200</span>' : has ? "φ" + r.bore + (small ? ' <span class="ng160">目前 φ' + k.bore + " 不夠</span>" : ' <span class="ok160">目前 φ' + k.bore + " 可用</span>") : '<span class="note">上表填負載後計算</span>') + "</td><td>" + (has ? r.cush : "—") + '</td><td style="white-space:nowrap"><button class="btn" data-a="dia">管徑套到圖上</button>' + (small ? ' <button class="btn" data-a="bore">改用 φ' + r.bore + "</button>" : "") + "</td></tr>";
    }).join("") + "</table>");
  }
  /* 致動器到控制閥之間的管線 */
  function branch(c) {
    var seen = {}, out = {}, q = portsOf(c).map(function (p) { return c.id + "." + p.id; }), D = state.docks || [];
    while (q.length) {
      var ref = q.pop(); if (seen[ref]) continue; seen[ref] = 1;
      state.wires.forEach(function (w) { var o = w.from === ref ? w.to : w.to === ref ? w.from : null; if (!o) return; out[w.id] = w; hop(o); });
      D.forEach(function (d) { var o = d.a === ref ? d.b : d.b === ref ? d.a : null; if (o) hop(o); });
    }
    function hop(o) { var k = findComp(o.split(".")[0]); seen[o] = 1; if (!k || window.__sim.valveConn(k.type, "*").length || /^(island|air_source|cyl_|gripper|rodless|rotary|bellows)/.test(k.type)) return; portsOf(k).forEach(function (p) { if (k.type === "pcheck" && p.id === "X") return; q.push(k.id + "." + p.id); }); }
    return Object.keys(out).map(function (i) { return out[i]; });
  }

  /* ---------- 畫面 ---------- */
  var card = document.createElement("div"); card.className = "card";
  card.innerHTML = '<h3>選型助手</h3><div class="note">填上面的負載重量、安裝方向，再填想要的行程時間，就會算出缸徑、閥流量和管徑。Qn 是型錄上「6 bar 到 5 bar」的標準流量，挑等於或大於這個數字的閥和調速閥。</div>' +
    '<div class="row2" style="max-width:420px;margin-top:8px"><div><label class="f">閥到氣缸管長 m</label><input type="number" id="sel180-lb" min="0.1" step="0.5"></div><div><label class="f">主管長 m</label><input type="number" id="sel180-lm" min="0.5" step="1"></div></div><div id="sel180" style="margin-top:8px;overflow-x:auto"></div>' +
    '<div class="note" style="margin-top:6px">估算值，沒有算接頭損失和多支同時動作的互相影響；下單前請用原廠選型軟體確認。</div>';
  $("pg-air").querySelector(".main").appendChild(card);
  card.addEventListener("change", function (e) {
    var t = e.target, v = parseFloat(t.value), tr = t.closest("tr[data-s]");
    if (t.id === "sel180-lb" && v > 0) opt().lb = v; else if (t.id === "sel180-lm" && v > 0) opt().lm = v;
    else if (tr && v > 0) { var c = findComp(tr.getAttribute("data-s")); if (c) c.props.simT = v; }
    autosave(); calcAir(); table();
  });
  card.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]"), tr = b && b.closest("tr[data-s]"), c = tr && findComp(tr.getAttribute("data-s")); if (!c) return;
    var r = size(c);
    if (b.getAttribute("data-a") === "dia") { var W = branch(c), d = "φ" + (r.od || 12); if (!W.length) { uiAlert("這支氣缸還沒有接管"); return; } W.forEach(function (w) { if (!w.hose) w.dia = d; }); uiAlert("已把 " + W.length + " 條管線標成 " + d); }
    else { var k = calc(c); k.bore = r.bore; k.rod = r.rod; delete k._d; uiAlert("缸徑改為 φ" + r.bore + "，型號請自行更新"); }
    render(); autosave(); refreshAir();
  });
  var _ra = window.refreshAir;
  window.refreshAir = function () { var r = _ra.apply(this, arguments); try { table(); } catch (e) { console.warn(e); } return r; };
  $("pg-air").addEventListener("input", function (e) { if (e.target.id === "air-p" || e.target.closest("#airwrap")) setTimeout(table, 0); });
  $("pg-air").addEventListener("input", function (e) {   /* 打負載重量時邊打邊算 */
    var tr = e.target.getAttribute("data-k") === "kg" && e.target.closest("#force160 tr[data-f]"), c = tr && findComp(tr.getAttribute("data-f")); if (!c) return;
    c.props.load = c.props.load || {}; c.props.load.kg = parseFloat(e.target.value) || 0; table();
  });
  $("pg-air").addEventListener("change", function (e) { if (e.target.closest("#force160")) setTimeout(table, 0); });

  window.__sel180 = { force: force, area: area, size: size, rows: rows, tube: tube, flow: flow, qn: qn, phi: phi, mainText: mainText, peak: peak, branch: branch, calc: calc, bar: bar, opt: opt, acts: acts, BORE: BORE };
})();
