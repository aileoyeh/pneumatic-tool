/* ===== v1.8.0 壓力流量模擬：依 ISO 6358 算每段管和氣缸兩側的壓力，活塞由壓力差、負載、摩擦推動 =====
   物理模型（ISO 6358 流量、近平衡線性區、氣室多變過程）參考 PneuGineer（MIT License, Copyright (c) 2026 bibbi88），
   授權全文見 THIRD_PARTY_NOTICES.md。這裡改寫成 JavaScript，網路部分改用隱式解，並接上本工具的元件。
   閥的切換、真空、邏輯仍用原本的模擬引擎；這裡只算氣缸、夾爪、旋轉缸怎麼動。 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var ATM = 101325, RT = 287 * 293.15, RHO = 1.185, N = 1.2, H = 0.0005, BAR = 1e5, SW = 8;
  var PH = { on: false, st: {}, pr: {}, nl: 0, rec: {}, sel: null, t: 0 };
  function phi(r, b) { var e = .98, f = function (x) { return x <= b ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((x - b) / (1 - b), 2))); }; return r <= e ? f(r) : f(e) * (1 - r) / .02; }
  /* 質量流量 kg/s（p1 ≥ p2，絕對壓力 Pa，C：dm³/(s·bar)） */
  function mdot(p1, p2, C, b) { return C <= 0 || p1 <= p2 ? 0 : C * 1e-8 * p1 * RHO * phi(p2 / p1, b); }
  var CC = { frl: 5, frl_e: 4, fr2: 5, energy: 5, regulator: 4, regline: 3, itv: 2, filter: 6, aff: 8, afm: 6, lubricator: 6, dryer: 8, tank: 10, booster: 4, qcoup: 2, flowsw: 4, vac_filter: 2, fitting: 3, fit_s: 3, fit_l: 2, tee: 3, ytee: 3, cross: 3 };
  var REG = { frl: 1, frl_e: 1, fr2: 1, regulator: 1, regline: 1, itv: 1, energy: 1 };
  var THR = { flowin: 1, flowout: 1, flowmid: 1 };
  function supply() { return window.__sel180.bar(); }
  function o180() { var o = window.__sel180.opt(); if (!(o.qn > 0)) o.qn = 250; return o; }
  function valveC(c) { return (parseFloat(c.props.qn180) > 0 ? +c.props.qn180 : o180().qn) / window.__sel180.qn(1, .3); }
  function openOf(c) { var v = parseFloat(c.props.open180); return v >= 0 && v <= 100 ? v : 30; }
  function pset(c) { var v = parseFloat(c.props.pset180); return v > 0 ? v : supply(); }
  function portC(b) { return b <= 12 ? .25 : b <= 25 ? .5 : b <= 40 ? 1.5 : b <= 63 ? 3 : 6; }

  /* ---------- 由圖面建立氣路：節點＝接點，邊＝管子和元件的通路 ---------- */
  function build(net) {
    var S = window.__sim, uf = {}, idx = {}, V = [], P0 = [], keys = [], E = [], fix = {}, cyl = [];
    function f(x) { while (uf[x] !== undefined && uf[x] !== x) x = uf[x]; return x; }
    function u(a, b) { a = f(a); b = f(b); if (a !== b) uf[a] = b; }
    (state.docks || []).forEach(function (d) { u(d.a, d.b); });
    (net.isl || []).forEach(function (L) { for (var i = 1; i < L.length; i++) u(L[0], L[i]); });
    function nd(ref) { var r = f(ref), i = idx[r]; if (i === undefined) { i = idx[r] = V.length; V.push(2e-6); P0.push(PH.pr[ref] || PH.pr[r] || ATM); keys.push([]); } if (keys[i].indexOf(ref) < 0) keys[i].push(ref); return i; }
    function e(a, b, C, bb, m, set) { E.push({ a: a, b: b, C: C, k: bb, m: m || 0, s: set }); }   /* m：0 雙向、1 只能 a→b、2 調壓（a→b，出口不超過 s） */
    var AT = -1, L = o180().lb / 2;
    state.wires.forEach(function (w) {
      if (w.hose) return; var m = /(\d+)/.exec(w.dia || ""), t = window.__sel180.tube(m ? +m[1] : 6, L), a = nd(w.from), b = nd(w.to), v = Math.PI / 4 * t.id * t.id * 1e-6 * L / 2;
      V[a] += v; V[b] += v; e(a, b, t.C, t.b);
    });
    var hasReg = false;
    state.comps.forEach(function (c) {
      var t = S.bt(c.type), I = function (p) { return nd(c.id + "." + p); }, conn = S.valveConn(c.type, "*");
      if (REG[t]) { hasReg = true; e(I("1"), I("2"), CC[t], .3, 2, pset(c) * BAR + ATM); }
      else if (THR[t]) { var o = openOf(c) / 100 * .8, a = I("1"), b = I("2"); if (t === "flowmid") e(a, b, o, .25); else { e(a, b, t === "flowout" ? o : .8, .25, 1); e(b, a, t === "flowout" ? .8 : o, .25, 1); } }
      else if (t === "tee" || t === "ytee" || t === "cross") { var ps = portsOf(c); for (var i = 1; i < ps.length; i++) e(I(ps[0].id), I(ps[i].id), CC[t], .4); }
      else if (CC[t]) { if (t === "tank") V[I("2")] += 1e-3; e(I("1"), I("2"), CC[t], .4); }
      else if (t === "check") e(I("1"), I("2"), 1, .4, 1);
      else if (t === "pcheck") e(I("1"), I("2"), 1, .4, S.S.pilot[c.id] ? 0 : 1);
      else if (t === "qexh") { var q1 = I("1"), q2 = I("2"), q3 = I("3"); if (P0[q1] < P0[q2] * .97) e(q2, q3, 1.5, .5, 1); else e(q1, q2, 1.5, .5, 1); }
      else if (t === "shuttle" || t === "twop") { var x = I("1a"), y = I("1b"), hi = P0[x] >= P0[y]; e(hi === (t === "shuttle") ? x : y, I("2"), .5, .4); }
      else if (t === "vac_gen") e(I("1"), AT, .15, .5, 1);
      else if (t === "blowoff") e(I("1"), AT, .5, .5, 1);
      else if (t === "vac_mod") { var vm = S.vstate(c); if (vm === "a") e(I("1"), AT, .15, .5, 1); else if (vm === "b") e(I("1"), I("V"), .3, .4); }
      else if (/^pad/.test(t)) e(I("V"), AT, .2, .5);
      else if (conn.length) S.valveConn(c.type, S.vstate(c)).forEach(function (pr) { e(I(pr[0]), pr[1] === "@" ? AT : I(pr[1]), valveC(c), .3); });
      else if (S.ACTS[t] && S.ACTS[t] !== 9) cyl.push(mk(c, I, e, V, P0, keys));
    });
    (net.vents || []).forEach(function (r) { var c = findComp(String(r).split(".")[0]); if (c && (c.type === "blowoff" || c.type === "vac_gen" && /\.V$/.test(r))) return; e(nd(r), AT, 2, .5); });
    var ps = supply() + (hasReg ? 1 : 0);
    if (S.S.cut) state.comps.forEach(function (c) { if (/^(air_source|compressor)$/.test(c.type)) e(nd(c.id + ".OUT"), AT, 1, .5); });
    else (net.src || []).forEach(function (r) { fix[nd(r)] = ps * BAR + ATM; });
    return { V: V, p: P0, keys: keys, E: E, fix: fix, cyl: cyl };
  }
  function mk(c, I, e, V, P0, keys) {
    var Z = window.__sel180, k = Z.calc(c), A = Z.area(c), kind = window.__sim.ACTS[c.type], L = Math.max(1, k.stroke || 100) / 1000, q = PH.st[c.id], pos = window.__sim.S.pos[c.id] || 0;
    if (!q) q = PH.st[c.id] = { x: pos * L, v: 0, pA: ATM, pB: ATM };
    if (Math.abs(q.x / L - pos) > 1e-4) { q.x = pos * L; q.v = 0; }
    var g = { c: c, q: q, L: L, kind: kind, AA: A.push * 1e-6, AB: (kind === 2 ? A.pull : 0) * 1e-6 }, ld = c.props.load || {}, kg = /^(cyl_|rodless)/.test(c.type) ? parseFloat(ld.kg) || 0 : 0, mt = ld.mt || "h";
    g.m = kg + .2 * Math.pow((k.bore || 20) / 20, 2) * (.5 + L * 5); g.F = mt === "vu" ? kg * 9.81 : mt === "vd" ? -kg * 9.81 : 0;
    g.fr = .05 * supply() * BAR * g.AA + (mt === "h" ? .3 * kg * 9.81 : 0); g.cv = 2.5 * (k.bore || 20); g.spr = .12 * supply() * BAR * g.AA;
    var dead = 1.5e-6 + g.AA * .004, Cp = portC(k.bore || 20);
    g.dead = dead; g.nA = V.length; V.push(dead); P0.push(q.pA); keys.push([]); e(I("A"), g.nA, Cp, .4);
    if (kind === 2) { g.nB = V.length; V.push(dead); P0.push(q.pB); keys.push([]); e(I("B"), g.nB, Cp, .4); }
    return g;
  }

  /* ---------- 推進：每 0.5 ms 一步，節點壓力用隱式高斯－賽德爾 ---------- */
  function step(dt, net) {
    var M = build(net), n = M.V.length, p = M.p, E = M.E, i, k, s, out = {}, steps = Math.min(800, Math.max(0, Math.ceil(dt / H - 1e-9)));
    if (!steps) { M.cyl.forEach(function (g) { out[g.c.id] = g.q.x / g.L; }); return out; }
    var h = dt / steps, adj = [], cap = new Float64Array(n), add = new Float64Array(n), G = new Float64Array(E.length);
    for (i = 0; i < n; i++) { adj.push([]); if (M.fix[i]) p[i] = M.fix[i]; }
    E.forEach(function (e, j) { if (e.a >= 0) adj[e.a].push(j); if (e.b >= 0) adj[e.b].push(j); });
    for (s = 0; s < steps; s++) {
      for (i = 0; i < n; i++) { cap[i] = M.V[i] / (N * RT * h); add[i] = 0; }
      M.cyl.forEach(function (g) {
        var q = g.q, va = (g.kind === 3 ? g.L - q.x : q.x) * g.AA + g.dead, da = (g.kind === 3 ? -1 : 1) * g.AA * q.v / RT;
        cap[g.nA] = va / (N * RT * h) + da; add[g.nA] = da * p[g.nA];
        if (g.nB) { var vb = (g.L - q.x) * g.AB + g.dead, db = -g.AB * q.v / RT; cap[g.nB] = vb / (N * RT * h) + db; add[g.nB] = db * p[g.nB]; }
      });
      for (k = 0; k < E.length; k++) {
        var e = E[k], pa = e.a < 0 ? ATM : p[e.a], pb = e.b < 0 ? ATM : p[e.b];
        if (e.m === 2) { pa = Math.min(pa, e.s); G[k] = pa > pb ? mdot(pa, pb, e.C, e.k) / Math.max(1, pa - pb) : 0; }
        else if (pa >= pb) G[k] = mdot(pa, pb, e.C, e.k) / Math.max(1, pa - pb); else G[k] = e.m ? 0 : mdot(pb, pa, e.C, e.k) / Math.max(1, pb - pa);
      }
      var old = p.slice();
      for (var it = 0; it < SW; it++) for (var z = 0; z < n; z++) {
        i = it & 1 ? n - 1 - z : z; if (M.fix[i]) continue;
        var num = cap[i] * old[i] - add[i], den = cap[i], a = adj[i];
        for (k = 0; k < a.length; k++) { var ed = E[a[k]], g0 = G[a[k]]; if (!g0) continue; var j = ed.a === i ? ed.b : ed.a, pj = j < 0 ? ATM : p[j]; if (ed.m === 2) { if (ed.b === i) pj = Math.min(pj, ed.s); else { num -= g0 * (Math.min(old[i], ed.s) - p[ed.b]); continue; } } num += g0 * pj; den += g0; }
        p[i] = Math.max(1000, num / den);
      }
      for (var fk in M.fix) { var fa = adj[fk]; for (k = 0; k < fa.length; k++) { var fe = E[fa[k]], ot = fe.a === +fk ? fe.b : fe.a, p1 = p[fk]; if (fe.m === 2) p1 = Math.min(p1, fe.s); PH.nl += G[fa[k]] * Math.max(0, p1 - (ot < 0 ? ATM : p[ot])) * h / RHO * 1000; } }
      M.cyl.forEach(function (g) {
        var q = g.q, fA = (p[g.nA] - ATM) * g.AA, F;
        if (g.kind === 2) F = fA - (p[g.nB] - ATM) * g.AB - g.F; else if (g.kind === 3) F = g.spr * (1.2 - .4 * q.x / g.L) - fA - g.F; else F = fA - g.spr * (.8 + .4 * q.x / g.L) - g.F;
        if (Math.abs(q.v) < 1e-5 && Math.abs(F) <= g.fr) { q.v = 0; return; }
        var sg = Math.abs(q.v) > 1e-5 ? Math.sign(q.v) : Math.sign(F), v1 = (q.v + h * (F - sg * g.fr) / g.m) / (1 + h * g.cv / g.m);
        if (q.v && Math.sign(v1) !== Math.sign(q.v) && Math.abs(F) <= g.fr) v1 = 0;
        var x1 = q.x + h * v1, r = rec(g.c.id), home = q.x <= 1e-7, end = q.x >= g.L - 1e-7;
        if (home && v1 > 0) r.go = { d: 1, t: PH.t, v: 0 }; else if (end && v1 < 0) r.go = { d: -1, t: PH.t, v: 0 };
        if (r.go) r.go.v = Math.max(r.go.v, Math.abs(v1));
        if (x1 >= g.L || x1 <= 0) { var hit = x1 >= g.L; if ((hit && !end) || (!hit && !home)) { if (r.go && r.go.d === (hit ? 1 : -1)) r[hit ? "out" : "back"] = PH.t - r.go.t; r.E = .5 * g.m * v1 * v1; r.go = null; } x1 = hit ? g.L : 0; v1 = 0; }
        q.x = x1; q.v = v1;
      });
      PH.t += h;
    }
    for (i = 0; i < n; i++) for (k = 0; k < M.keys[i].length; k++) PH.pr[M.keys[i][k]] = p[i];
    M.cyl.forEach(function (g) { g.q.pA = p[g.nA]; if (g.nB) g.q.pB = p[g.nB]; var r = rec(g.c.id); r.log.push([PH.t, g.q.x / g.L, (g.q.pA - ATM) / BAR, g.nB ? (g.q.pB - ATM) / BAR : null]); while (r.log.length && r.log[0][0] < PH.t - 6) r.log.shift(); out[g.c.id] = g.q.x / g.L; });
    return out;
  }
  function rec(id) { return PH.rec[id] || (PH.rec[id] = { log: [] }); }
  PH.step = step; PH.reset = function () { PH.st = {}; PH.pr = {}; PH.nl = 0; PH.rec = {}; PH.t = 0; };
  PH.barAt = function (ref) { var v = PH.pr[ref]; return v ? (v - ATM) / BAR : null; };
  window.__phys180 = PH;

  /* ---------- 模擬面板 ---------- */
  var box = document.createElement("div"); box.id = "phys180";
  var pnl = $("simpanel"); pnl.insertBefore(box, pnl.querySelector("h4"));
  box.innerHTML = '<div class="ph-m"><label><input type="radio" name="phm180" value="0" checked> 簡易（只看有沒有氣）</label><label><input type="radio" name="phm180" value="1"> 壓力流量（算實際速度）</label></div><div id="phys180-b" hidden></div>';
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function lab(c) { return (c.props.tag || "").trim() || (c.no ? c.no + "." : "") + (SYM[c.type] || {}).nm; }
  function panel() {
    var b = $("phys180-b"); b.hidden = !PH.on; if (!PH.on) return; var o = o180(), S = window.__sim, A = S.actList().filter(function (c) { return S.ACTS[c.type] !== 9; }), T = state.comps.filter(function (c) { return THR[c.type]; }), lb = S.labels();
    if (!A.some(function (c) { return c.id === PH.sel; })) PH.sel = A[0] ? A[0].id : null;
    b.innerHTML = '<div class="ph-r"><label>供氣 bar <input type="number" data-p="bar" min="1" max="10" step="0.5" value="' + supply() + '"></label><label>閥流量 Qn <input type="number" data-p="qn" min="10" step="50" value="' + o.qn + '"></label><label>管長 m <input type="number" data-p="lb" min="0.1" step="0.5" value="' + o.lb + '"></label></div>' +
      (T.length ? "<h4>調速閥開度</h4>" + T.map(function (c) { return '<div class="ph-t"><b>' + esc(lab(c)) + '</b><input type="range" min="1" max="100" data-o="' + c.id + '" value="' + openOf(c) + '"><span>' + openOf(c) + "%</span></div>"; }).join("") : "") +
      '<h4>氣缸實際狀態</h4><table class="ph-a"><tr><td>代號</td><td>A bar</td><td>B bar</td><td>速度 mm/s</td><td>伸出 s</td><td>縮回 s</td><td>撞擊 J</td></tr>' + A.map(function (c) { return '<tr data-c="' + c.id + '" title="點一下看這支的曲線"><td><b>' + esc(lb[c.id]) + "</b></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>"; }).join("") + '</table><canvas id="ph-cv" width="760" height="260"></canvas><div class="ph-n" id="ph-n"></div>';
    upd();
  }
  function f2(v, d) { return v == null || !isFinite(v) ? "—" : v.toFixed(d); }
  function upd() {
    if (!PH.on || !window.__sim.S.on) return;
    [].forEach.call(box.querySelectorAll("tr[data-c]"), function (tr) {
      var id = tr.getAttribute("data-c"), q = PH.st[id], r = rec(id), k = tr.cells, c = findComp(id); if (!q || !c) return; tr.classList.toggle("on", id === PH.sel);
      var B = window.__sim.ACTS[c.type] === 2, cc = window.__sel180.calc(c), al = window.__sel180.BORE.filter(function (b) { return b[0] <= cc.bore; }).pop() || [0, 0, .01, 0], lim = Math.max(al[2], al[3]) * (cc.twin ? 2 : 1);
      [f2((q.pA - ATM) / BAR, 1), B ? f2((q.pB - ATM) / BAR, 1) : "—", Math.abs(q.v * 1000).toFixed(0), f2(r.out, 2), f2(r.back, 2), f2(r.E, 2)].forEach(function (t, i) { if (k[i + 1].textContent !== t) k[i + 1].textContent = t; });
      k[6].className = r.E > lim ? "bad" : ""; k[6].title = r.E > lim ? "超過這個缸徑一般可承受的 " + lim + " J，請關小調速閥、加油壓緩衝器或減輕負載" : "";
    });
    chart(); $("ph-n").textContent = "累計耗氣 " + PH.nl.toFixed(2) + " Nl。每段管以 " + (o180().lb / 2) + " m 計，沒標管徑的當 φ6。撞擊欄變紅表示超過氣缸緩衝能力。";
  }
  /* 曲線名稱不重疊：由近到遠試固定幾個位置，一定會結束 */
  function freeY(y, used) { for (var k = 0; k < 12; k++) { var c = [y + k * 6, y - k * 6]; for (var i = 0; i < 2; i++) if (c[i] >= 10 && c[i] <= 126 && !used.some(function (u) { return Math.abs(u - c[i]) < 11; })) return c[i]; } return y; }
  PH.freeY = freeY;
  function chart() {
    var cv2 = $("ph-cv"); if (!cv2 || !PH.sel) return; var g = cv2.getContext("2d"), W = 380, Hh = 130, log = rec(PH.sel).log, t1 = PH.t, t0 = Math.max(0, t1 - 6), mx = Math.max(6, Math.ceil(supply() + 1)), X = function (t) { return 26 + (t - t0) / 6 * (W - 70); }, Y = function (v) { return Hh - 16 - v * (Hh - 26); };
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, Hh); g.font = "10px Arial, 'Noto Sans TC', sans-serif"; g.lineWidth = 1; g.strokeStyle = "#E3E7EB"; g.fillStyle = "#78909C"; g.textAlign = "right";
    for (var b = 0; b <= mx; b += 2) { g.beginPath(); g.moveTo(26, Y(b / mx)); g.lineTo(W - 44, Y(b / mx)); g.stroke(); g.fillText(b, 22, Y(b / mx) + 3); } g.textAlign = "left"; g.fillText("bar，最近 6 秒", 26, Hh - 3);
    var used = [];
    [[3, "#FB8C00", "B 壓力", mx], [2, "#1E88E5", "A 壓力", mx], [1, "#37474F", "位置", 1]].forEach(function (s) { if (!log.length || log[log.length - 1][s[0]] == null) return; g.strokeStyle = s[1]; g.lineWidth = s[0] === 1 ? 2 : 1.5; g.setLineDash(s[0] === 1 ? [] : []); g.beginPath(); log.forEach(function (l, i) { var x = X(l[0]), y = Y(Math.max(0, l[s[0]]) / s[3]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); var y1 = Y(Math.max(0, log[log.length - 1][s[0]]) / s[3]) + 3; y1 = freeY(y1, used); used.push(y1); g.fillStyle = s[1]; g.fillText(s[2], W - 40, y1); });
  }
  box.addEventListener("change", function (e) {
    var t = e.target, v = parseFloat(t.value), p = t.getAttribute("data-p");
    if (t.type === "radio" || t.type === "range") t.blur();   /* 放掉焦點，Esc、數字鍵才繼續有效 */
    if (t.name === "phm180") { PH.on = t.value === "1"; PH.reset(); panel(); return; }
    if (p && v > 0) { if (p === "bar") { $("air-p").value = v; calcAir(); } else o180()[p] = v; autosave(); }
  });
  box.addEventListener("input", function (e) { var id = e.target.getAttribute("data-o"), c = id && findComp(id); if (!c) return; c.props.open180 = +e.target.value; e.target.nextElementSibling.textContent = e.target.value + "%"; clearTimeout(PH.as); PH.as = setTimeout(autosave, 400); });
  box.addEventListener("click", function (e) { var tr = e.target.closest("tr[data-c]"); if (tr) { PH.sel = tr.getAttribute("data-c"); upd(); } });
  setInterval(upd, 100);
  var _g = window.__simGuard180;
  window.__simGuard180 = function () { if (_g()) return true; PH.reset(); setTimeout(panel, 0); return false; };
  var css = document.createElement("style");
  css.textContent = "#phys180{margin-top:8px;padding:6px 0 2px;border-top:1px solid #E3E7EB}#phys180 label{font-size:12.5px;margin-right:12px;white-space:nowrap}.ph-m input{width:auto;margin:0 4px 0 0;vertical-align:-1px}.ph-r{margin-top:6px;display:flex;flex-wrap:wrap;gap:4px 0}.ph-r input{width:58px!important;padding:2px 4px;margin:0}" +
    ".ph-t{display:flex;align-items:center;gap:8px;margin:2px 0}.ph-t b{min-width:64px}.ph-t input{flex:1;min-width:0;margin:0}.ph-t span{width:38px;text-align:right}#simpanel .ph-a td{text-align:right;padding:2px 3px}#simpanel .ph-a td:first-child{text-align:left}.ph-a tr:first-child{color:#607D8B}.ph-a tr[data-c]{cursor:pointer}.ph-a tr.on{background:#EAF2FA}.ph-a .bad{color:#C62828;font-weight:700}#ph-cv{width:100%;max-width:380px;aspect-ratio:380/130;display:block;margin-top:6px}.ph-n{color:#78909C;font-size:11.5px}";
  document.head.appendChild(css);
})();
