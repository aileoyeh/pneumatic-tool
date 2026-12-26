/* ===== v1.9.0 元件符號全面改為 SMC 型錄畫法（DIN ISO 1219-1），並補齊圖庫裡缺的元件 =====
   來源：Notion「SMC 氣壓迴路圖庫」113 個符號（擷取自 SMC Pneumatics Symbols 型錄）。
   - 既有元件的大小、接點編號和座標不變，舊圖和 116 個模組直接沿用
   - 方向閥每一格的箭頭由模擬引擎的通路表（valveConn）產生，圖形和動作一定一致
   - 電磁閥預設畫「電磁＋先導」（SY、VQ 等 5 口閥的實際作動方式），可在右側改成直動式
   - 滾輪閥、腳踏閥原本少了 3 口（排氣），補上並自動轉換舊圖 */
(function () {
  "use strict";
  var S = window.__sim, M = S.maps, K = "#111";
  function set(k, f) { if (SYM[k]) SYM[k].draw = f; }
  function dash(g, d, w) { return el("path", { d: d, fill: "none", stroke: K, "stroke-width": w || 1.2, "stroke-dasharray": "3 2.5", "stroke-linejoin": "round" }, g); }
  function box(g, x, y, w, h) { return el("rect", { x: x, y: y, width: w, height: h, fill: "none", stroke: K, "stroke-width": 1.2, "stroke-dasharray": "5 3" }, g); }
  function dot(g, x, y) { el("circle", { cx: x, cy: y, r: 1.9, fill: K }, g); }
  function hol(g, d) { return el("path", { d: d, fill: "#fff", stroke: K, "stroke-width": 1.4, "stroke-linejoin": "round" }, g); }
  function sol(g, d) { return el("path", { d: d, fill: K, stroke: K, "stroke-width": 1, "stroke-linejoin": "round" }, g); }
  function arr(g, x1, y1, x2, y2, s) { var a = Math.atan2(y2 - y1, x2 - x1); s = s || 5; L(g, x1, y1, x2, y2, 1.3); sol(g, "M" + x2 + "," + y2 + " L" + (x2 - s * Math.cos(a - .38)) + "," + (y2 - s * Math.sin(a - .38)) + " L" + (x2 - s * Math.cos(a + .38)) + "," + (y2 - s * Math.sin(a + .38)) + " Z"); }
  function sub(g, t) { return el("g", { transform: t }, g); }

  /* =====================================================================
     1. 方向閥
     ===================================================================== */
  var PX = { 5: { "4": 7, "2": 23, "5": 5, "1": 15, "3": 25 }, 4: { "4": 7, "2": 23, "1": 7, "3": 23 }, 3: { "2": 15, "1": 8, "3": 22 }, 2: { "2": 15, "1": 15 } };
  function top(p) { return p === "4" || p === "2"; }
  function cell(g, x, n, t, s) {
    var px = PX[n], used = {}, C0 = S.valveConn(t, s); R(g, x, 12, 30, 28);
    /* 4 口閥中位全通：H 形 */
    if (C0.length === 3 && n === 4) { L(g, x + 7, 12, x + 7, 40); L(g, x + 23, 12, x + 23, 40); L(g, x + 7, 26, x + 23, 26); dot(g, x + 7, 26); dot(g, x + 23, 26); return; }
    C0.forEach(function (c) {
      var a = c[0], b = c[1]; used[a] = used[b] = 1;
      if (b === "@") b = "3"; var from = a, to = b; if (b === "1" || (a === "3" || a === "5")) { from = b; to = a; } used[to] = 1;
      arr(g, x + px[from], top(from) ? 12.5 : 39.5, x + px[to], top(to) ? 13 : 39);
    });
    Object.keys(px).forEach(function (p) { if (!used[p]) { var y = top(p) ? 12 : 40, d = top(p) ? 1 : -1; L(g, x + px[p], y, x + px[p], y + 6 * d, 1.3); L(g, x + px[p] - 3.5, y + 6 * d, x + px[p] + 3.5, y + 6 * d, 1.3); } });
  }
  function stubs(g, x, n, ports) {
    var px = PX[n];
    ports.forEach(function (p) {
      var b = px[p.id]; if (b === undefined) return; b += x;
      if (p.y < 12) { L(g, b, p.y, b, 12); T(g, b + 5, 8, p.id, 7, "start"); }
      else { if (b === p.x) L(g, b, 40, b, p.y); else { L(g, b, 40, b, 44); L(g, b, 44, p.x, 48); L(g, p.x, 48, p.x, p.y); } T(g, p.x + (n === 3 && p.id === "1" ? -5 : 5), p.y > 52 ? p.y - 2 : 50, p.id, 7, n === 3 && p.id === "1" ? "end" : "start"); }
    });
  }
  /* 操作方式：x＝閥體邊線、d＝-1 左側／1 右側。畫在一個「往外為正」的座標裡 */
  function act(g, x, d, kind) {
    var q = sub(g, "translate(" + x + ",26) scale(" + d + ",1)"), h = 7;
    if (kind === "spring") { P(q, "M0,4 L4,-5 L8,5 L12,-5 L16,4"); return; }
    if (kind === "center") { P(q, "M0,4 L2,-5 L4,5 L6,-5 L8,4"); return; }
    if (kind === "sol") { R(q, 0, -h, 16, 2 * h); L(q, 5, h, 11, -h, 1.3); return; }
    if (kind === "solp") { R(q, 0, -h, 26, 2 * h); L(q, 12, -h, 12, h); P(q, "M12,-" + h + " L0,0 L12," + h); L(q, 16, h, 22, -h, 1.3); return; }
    if (kind === "air") { R(q, 0, -h, 10, 2 * h); hol(q, "M10,-5 L2,0 L10,5 Z"); dash(q, "M10,0 L16,0"); return; }
    if (kind === "det") { P(q, "M0,5 L15,5 L15,-4 L12,-4 L9.5,1 L7,-4 L5,-4 L2.5,1 L0,-4"); L(q, 2.5, -9, 2.5, 0, 1.3); return; }
    L(q, 0, -4, 8, -4, 1.3); L(q, 0, 4, 8, 4, 1.3);
    if (kind === "man") L(q, 8, -10, 8, 10);
    if (kind === "push") P(q, "M8,-8 L8,8 A8,8 0 0 1 8,-8 Z");
    if (kind === "lever") { L(q, 8, -10, 8, 8); C(q, 8, -12.5, 2.4); }
    if (kind === "pedal") { L(q, 14, 10, 5, -8); L(q, 5, -8, 10, -11); }
    if (kind === "plung") P(q, "M8,-4 L11,-4 A4,4 0 0 1 11,4 L8,4");
    if (kind === "roll") { C(q, 12, 0, 4.5); dot(q, 12, 0); }
    if (kind === "idle") { C(q, 9, -1, 3); L(q, 7, 1.5, 11, 8.5, 1.3); L(q, 11, 0, 15.5, 6, 1.3); C(q, 14, 9, 3.6); dot(q, 14, 9); }
  }
  var VD = {};      /* 種類 → {n 口數, w 位置數, l 左操作, r 右操作} */
  function solk(t, c) { var a = c && c.props && c.props.act190; if (a !== "p" && a !== "d") a = VD[t].n >= 4 ? "p" : "d"; return a === "p" ? "solp" : "sol"; }
  function valve(t, n, l, r) {
    var d = SYM[t], w3 = !!M.V3[t]; if (!d) return; VD[t] = { n: n, w: w3 ? 3 : 2, l: l, r: r };
    d.draw = function (g, c) {
      var x0 = w3 ? 24 : 16, N = w3 ? 3 : 2, rest = w3 ? 54 : 46, xr = x0 + N * 30;
      (w3 ? ["a", "m", "b"] : ["a", "b"]).forEach(function (s, i) { cell(g, x0 + i * 30, n, t, s); });
      stubs(g, rest, n, d.ports(c));
      [[l, x0, -1], [r, xr, 1]].forEach(function (a) {
        var k = a[0] === "sol" ? solk(t, c) : a[0], x = a[1];
        if (w3 && k !== "det") { act(g, x, a[2], "center"); x += 8 * a[2]; }
        act(g, x, a[2], k);
        if (k === "air") T(g, x + 13 * a[2], 15, a[2] < 0 ? (n >= 4 ? "14" : t === "v32po" ? "10" : "12") : (n >= 4 ? "12" : "10"), 5);
      });
    };
    d.coil190 = function (c, k) { var L0 = k === "14", x = L0 ? x0of(w3) - (w3 ? 8 : 0) : (w3 ? 114 : 76) + (w3 ? 8 : 0), p = solk(t, c) === "solp"; return L0 ? [x - (p ? 26 : 16), 19, p ? 14 : 16, 14] : [x + (p ? 12 : 0), 19, p ? 14 : 16, 14]; };
  }
  function x0of(w3) { return w3 ? 24 : 16; }

  /* ---- 新增的閥：先登記通路表，再畫 ---- */
  var A52 = { a: [["1", "4"], ["2", "3"]], b: [["1", "2"], ["4", "5"]] }, A42 = { a: [["1", "4"], ["2", "3"]], b: [["1", "2"], ["4", "3"]] }, A32 = { a: [["1", "2"]], b: [["2", "3"]] };
  function mid(o, m) { return { a: o.a, b: o.b, m: m }; }
  var P42 = function (r) { return [{ id: "4", x: r + 7, y: 0 }, { id: "2", x: r + 23, y: 0 }, { id: "1", x: r + 7, y: 52 }, { id: "3", x: r + 23, y: 52 }]; };
  var P32 = function (r) { return [{ id: "2", x: r + 15, y: 2 }, { id: "1", x: r + 8, y: 52 }, { id: "3", x: r + 22, y: 52 }]; };
  var added = {};
  function addV(k, nm, conn, kind, ports, w) {
    added[k] = 1;
    SYM[k] = { nm: nm, cat: "電磁閥", no: 1, w: w, h: 52, ports: function () { return ports; }, draw: function () {} };
    M.CONN[k] = conn; (conn.m ? M.V3 : M.V2)[k] = 1; if (/^[sd3]$/.test(kind)) { M.ELEC[k] = kind; M.COIL[k] = kind === "s" ? ["14"] : ["14", "12"]; } else if (kind === "p2") M.PIL2[k] = 1; else if (kind === "man") M.MAN[k] = 1;
    M.CELLS[k] = conn.m ? [24, 12, 30, 28, 3] : [16, 12, 30, 28, 2];
    if (VALVE_TYPES.indexOf(k) < 0 && kind !== "man") VALVE_TYPES.push(k);
  }
  addV("v32d", "3/2 雙線圈", A32, "d", P32(46), 92);
  addV("v42s", "4/2 單線圈", A42, "s", P42(46), 92); addV("v42d", "4/2 雙線圈", A42, "d", P42(46), 92);
  addV("v43c", "4/3 中位閉止 雙線圈", mid(A42, []), "3", P42(54), 138); addV("v43e", "4/3 中位排氣 雙線圈", mid(A42, [["4", "3"], ["2", "3"]]), "3", P42(54), 138);
  addV("v43o", "4/3 中位全通 雙線圈", mid(A42, [["1", "4"], ["1", "2"], ["1", "3"]]), "3", P42(54), 138);
  addV("v33c", "3/3 中位閉止 雙線圈", mid(A32, []), "3", P32(54), 138); addV("v33e", "3/3 中位排氣 雙線圈", mid(A32, [["2", "3"]]), "3", P32(54), 138); addV("v33o", "3/3 中位加壓 雙線圈", mid(A32, [["1", "2"]]), "3", P32(54), 138);
  addV("vac_rel", "真空破壞閥", { a: [["1", "2"]], b: [] }, "s", [{ id: "2", x: 61, y: 2 }, { id: "1", x: 61, y: 52 }], 92);
  var p53 = function () { return valvePorts(54, 52).concat([{ id: "14", x: 0, y: 26 }, { id: "12", x: 138, y: 26 }]); };
  addV("v53pe", "5/3 中位排氣 雙氣控", mid(A52, [["4", "5"], ["2", "3"]]), "p2", p53(), 138); addV("v53po", "5/3 中位加壓 雙氣控", mid(A52, [["1", "4"], ["1", "2"]]), "p2", p53(), 138);
  addV("v32pd", "3/2 雙氣控", A32, "p2", P32(46).concat([{ id: "14", x: 0, y: 26 }, { id: "12", x: 92, y: 26 }]), 92);
  addV("mech32p", "柱塞機械閥 3/2", A32, "man", P32(46), 92); addV("mech32i", "空回滾輪機械閥 3/2", A32, "man", P32(46), 92);
  /* 滾輪閥、腳踏閥：補 3 口，尺寸改和其他 3/2 閥相同 */
  ["mech32", "foot32"].forEach(function (k) { SYM[k].w = 92; SYM[k].h = 52; SYM[k].ports = function () { return P32(46); }; M.CONN[k] = A32; M.CELLS[k] = [16, 12, 30, 28, 2]; });
  window.__mig190 = function (st) {
    if (!st || !st.comps) return st; st.meta = st.meta || {}; if (st.meta.sym190) return st; st.meta.sym190 = 1; var hit = {};
    st.comps.forEach(function (c) { if (c.type !== "mech32" && c.type !== "foot32") return; hit[c.id] = 1; if (!c.rot && !c.mir) { c.x -= 38; c.y -= c.type === "mech32" ? 10 : 8; } });
    /* 2 口改到上方：對面的接點若在閥體的高度，把閥往下移，管線才不會穿過閥體 */
    var by = {}; st.comps.forEach(function (c) { by[c.id] = c; });
    (st.wires || []).forEach(function (w) { [[w.from, w.to], [w.to, w.from]].forEach(function (e) {
      var m = String(e[0]).split("."), o = String(e[1]).split("."), c = by[m[0]], d = by[o[0]]; if (!hit[m[0]] || m[1] !== "2" || !d || c.rot || !SYM[d.type]) return;
      var q = portsOf(d).filter(function (x) { return x.id === o[1]; })[0]; if (!q) return; var y = portWorld(d, q).y; if (y > c.y - 4 && y < c.y + 60) c.y = Math.ceil((y + 14) / 10) * 10;
    }); });
    (st.wires || []).forEach(function (w) { if (hit[String(w.from).split(".")[0]] || hit[String(w.to).split(".")[0]]) { delete w.route; w.rt2 = 1; } });
    return st;
  };
  valve("v52s", 5, "sol", "spring"); valve("v52d", 5, "sol", "sol"); ["v53c", "v53o", "v53e"].forEach(function (k) { valve(k, 5, "sol", "sol"); });
  ["v32s", "v32so"].forEach(function (k) { valve(k, 3, "sol", "spring"); }); valve("v32d", 3, "sol", "sol"); ["v22", "v22no", "vac_rel"].forEach(function (k) { valve(k, 2, "sol", "spring"); });
  valve("v42s", 4, "sol", "spring"); ["v42d", "v43c", "v43e", "v43o"].forEach(function (k) { valve(k, 4, "sol", "sol"); }); ["v33c", "v33e", "v33o"].forEach(function (k) { valve(k, 3, "sol", "sol"); });
  valve("v52p", 5, "air", "spring"); valve("v52pd", 5, "air", "air"); ["v53pc", "v53pe", "v53po"].forEach(function (k) { valve(k, 5, "air", "air"); }); valve("v32p", 3, "air", "spring"); valve("v32pd", 3, "air", "air"); valve("v22p", 2, "air", "spring");
  valve("hand32", 3, "lever", "det"); valve("residual", 3, "lever", "det"); valve("hand52", 5, "lever", "det"); valve("hand53", 5, "lever", "det"); valve("push32", 3, "push", "spring"); valve("push52", 5, "push", "spring");
  valve("mech32", 3, "roll", "spring"); valve("mech32i", 3, "idle", "spring"); valve("mech32p", 3, "plung", "spring"); valve("foot32", 3, "pedal", "spring");

  /* =====================================================================
     2. 氣源處理
     ===================================================================== */
  function filt(g, x, y, r, o) {     /* r：半寬＝半高；o.d 虛線 [位置]、o.w 排水 m/a、o.t 排水管長 */
    P(g, "M" + (x - r) + "," + y + " L" + x + "," + (y - r) + " L" + (x + r) + "," + y + " L" + x + "," + (y + r) + " Z"); var yb = o.w ? y + r * .5 : null;
    (o.d || []).forEach(function (f) { var q = f * r, m = r - Math.abs(q); dash(g, "M" + (x + q) + "," + (y - m) + " L" + (x + q) + "," + (yb == null ? y + m : Math.min(yb, y + m)), 1.1); });
    if (o.w) { L(g, x - r * .5, yb, x + r * .5, yb, 1.3); if (o.w === "a") P(g, "M" + (x - r * .28) + "," + yb + " L" + x + "," + (yb + r * .28) + " L" + (x + r * .28) + "," + yb); L(g, x, y + r, x, y + r + (o.t || 4), 1.3); }
  }
  function lubr(g, x, y, r) { P(g, "M" + (x - r) + "," + y + " L" + x + "," + (y - r) + " L" + (x + r) + "," + y + " L" + x + "," + (y + r) + " Z"); L(g, x, y - r, x, y - r * .35, 1.3); }
  function spr(g, x, y) { P(g, "M" + x + "," + y + " L" + (x + 5) + "," + (y - 2.2) + " L" + (x - 5) + "," + (y - 4.8) + " L" + (x + 5) + "," + (y - 7.4) + " L" + (x - 3) + "," + (y - 10)); arr(g, x - 7, y - 3, x + 9, y - 8, 4); }
  /* 溢流式調壓閥：上方可調彈簧、左側溢流三角、雙向實心箭頭、右下出口回授虛線 */
  function regu(g, x, y, s, o) {      /* 方框中心 (x,y)、半邊 s；線在 y */
    o = o || {}; R(g, x - s, y - s, 2 * s, 2 * s); arr(g, x, y, x + s, y, 5); if (!o.one) sol(g, "M" + (x - s) + "," + y + " l5,-2.2 l0,4.4 Z"); L(g, x - s, y, x, y, 1.3);
    if (!o.nospr) spr(g, x + (o.sx || 0), y - s); if (!o.novent) hol(g, "M" + (x - s) + "," + (y - s * .75) + " l-5,2.6 l5,2.6 Z");
    dash(g, "M" + (x + s) + "," + y + " l5,5 L" + (x + s + 5) + "," + (y + s + 4) + " L" + x + "," + (y + s + 4) + " L" + x + "," + (y + s), 1.1);
  }
  function mano(g, x, y, r) { C(g, x, y, r); var a = r * .58; arr(g, x + a, y + a, x - a, y - a, 4); }
  function two(g, w, y, a, b) { L(g, 0, y, a, y); L(g, b, y, w, y); }
  set("filter", function (g) { two(g, 48, 18, 11, 37); filt(g, 24, 18, 13, { d: [0], w: "m" }); });
  set("aff", function (g) { two(g, 44, 22, 6, 38); filt(g, 22, 22, 16, { d: [0], w: "a", t: 7 }); });
  set("afm", function (g) { two(g, 44, 22, 6, 38); filt(g, 22, 22, 16, { d: [-.48, .48], w: "m", t: 6 }); });
  set("lubricator", function (g) { two(g, 48, 18, 11, 37); lubr(g, 24, 18, 13); });
  set("dryer", function (g) { two(g, 48, 22, 8, 40); P(g, "M8,22 L24,6 L40,22 L24,38 Z"); L(g, 16, 14, 32, 14, 1.3); L(g, 16, 30, 32, 30, 1.3); });
  set("drain", function (g) { L(g, 15, 0, 15, 5); filt(g, 15, 18, 13, { w: "a", t: 7 }); });
  set("gauge", function (g) { mano(g, 16, 12, 11); L(g, 16, 23, 16, 34); });
  set("regline", function (g) { two(g, 60, 22, 18, 42); regu(g, 30, 22, 12); });
  set("regulator", function (g) { two(g, 60, 32, 14, 36); regu(g, 25, 32, 11, { sx: -2 }); dot(g, 46, 32); L(g, 46, 32, 46, 20); mano(g, 46, 12, 8); });
  function unit(w, list) { return function (g) { box(g, 4, 1, w - 8, 54); var x = 0; list.forEach(function (it) { it[0](g, it[1]); }); L(g, 0, 30, list[0][1] - list[0][2], 30); list.forEach(function (it, i) { L(g, it[1] + it[2], 30, i + 1 < list.length ? list[i + 1][1] - list[i + 1][2] : w, 30); }); }; }
  var uF = function (g, x) { filt(g, x, 30, 11, { d: [0], w: "m", t: 14 }); }, uM = function (g, x) { filt(g, x, 30, 11, { d: [-.45, .45], w: "m", t: 14 }); }, uR = function (g, x) { regu(g, x, 30, 9); }, uL = function (g, x) { lubr(g, x, 30, 11); }, uG = function (g, x) { mano(g, x, 11, 7); L(g, x, 18, x, 30); dot(g, x, 30); };
  set("fr2", unit(88, [[uF, 24, 11], [uR, 58, 9]])); set("frl", unit(124, [[uF, 24, 11], [uR, 58, 9], [uL, 98, 11]]));
  set("booster", function (g) { L(g, 0, 22, 12, 22); L(g, 44, 22, 56, 22); C(g, 28, 22, 15); L(g, 28, 7, 28, 40); hol(g, "M13,17.5 L20,22 L13,26.5 Z"); hol(g, "M36,17.5 L43,22 L36,26.5 Z"); hol(g, "M24,40 L32,40 L28,46 Z"); P(g, "M28,7 L33,5 L23,2 L33,-1 L25,-4"); arr(g, 21, 4, 38, -2, 4); });
  set("itv", function (g) { two(g, 56, 28, 14, 38); regu(g, 26, 28, 12, { nospr: 1, novent: 1, one: 1 }); R(g, 21, 4, 10, 12); arr(g, 17, 18, 37, 1, 4); });
  set("tank", function (g) { el("rect", { x: 4, y: 10, width: 56, height: 22, rx: 11, ry: 11, fill: "none", stroke: K, "stroke-width": 1.5 }, g); L(g, 16, 11, 16, 2); L(g, 48, 11, 48, 2); });
  set("frl_e", function (g, c) {
    box(g, 4, 2, 164, 60); L(g, 0, 32, 13, 32); filt(g, 25, 32, 12, { d: [0], w: "a", t: 14 }); L(g, 37, 32, 50, 32); regu(g, 60, 32, 10); L(g, 70, 32, 89, 32);
    /* 緩啟動：3/2 電磁（殘壓排放）＋節流 */
    var q = sub(g, "translate(89,20)"); R(q, 0, 0, 18, 22); R(q, 18, 0, 18, 22); arr(q, 4, 21, 9, 1, 4); L(q, 14, 22, 14, 17, 1.2); L(q, 11.5, 17, 16.5, 17, 1.2); arr(q, 24, 1, 32, 21, 4); L(q, 22, 22, 22, 17, 1.2); L(q, 19.5, 17, 24.5, 17, 1.2); P(q, "M36,14 l2,-6 l3,8 l3,-8 l2,6");
    R(q, 0, -14, 14, 10); L(q, 4, -4, 10, -14, 1.2); L(q, 7, -4, 7, 0, 1.2);
    L(g, 135, 32, 142, 32); R(g, 142, 24, 16, 16); P(g, "M146,25 Q151,32 146,39 M154,25 Q149,32 154,39"); arr(g, 143, 41, 158, 22, 4); L(g, 158, 32, 172, 32);
    var tm = (c && c.props && c.props.term) || "X39", tt = el("text", { x: 124, y: 14, "font-size": 9, "font-family": "Arial", "text-anchor": "middle", fill: "#E56458" }, g); tt.textContent = tm;
  });

  /* =====================================================================
     3. 流量、單向、邏輯
     ===================================================================== */
  function thr(g, x, y, adjb, s) { s = s || 1; P(g, "M" + (x - 9 * s) + "," + (y - 6 * s) + " Q" + x + "," + (y - 1) + " " + (x + 9 * s) + "," + (y - 6 * s) + " M" + (x - 9 * s) + "," + (y + 6 * s) + " Q" + x + "," + (y + 1) + " " + (x + 9 * s) + "," + (y + 6 * s)); if (adjb) arr(g, x - 7 * s, y + 9 * s, x + 7 * s, y - 10 * s, 5); }
  /* 逆止：dir=1 可由左流到右（左邊是 < 形閥座） */
  function chk(g, x, y, dir, r) { r = r || 4; var q = sub(g, "translate(" + x + "," + y + ") scale(" + dir + ",1)"); C(q, 0, 0, r, "#fff"); P(q, "M" + (-r * .2) + "," + (-r * 1.7) + " L" + (-r * 1.75) + ",0 L" + (-r * .2) + "," + (r * 1.7)); }
  set("check", function (g) { L(g, 0, 11, 15.5, 11); L(g, 30, 11, 52, 11); chk(g, 24, 11, 1, 5.5); });
  set("pcheck", function (g) { R(g, 8, 1, 32, 20); L(g, 0, 11, 15.5, 11); L(g, 30, 11, 52, 11); chk(g, 24, 11, 1, 5); dash(g, "M24,40 L24,21"); T(g, 30, 37, "X", 6, "start"); });
  /* 調速閥畫在橫向座標再轉直：原 1 口（氣缸側）在上、2 口（閥側）在下 */
  function vert(f, h) { return function (g, c) { f(sub(g, "translate(19,0) rotate(90)"), c, h || 56); }; }
  function sc(free, adjb, tail) { return function (q, c, H0) {
    /* 橫向：x 由 0（1 口）到 H0（2 口），主線 y=0；旁路在 y=-12（轉直後在右側） */
    box(q, 5, -21, H0 - 10, 36); L(q, 0, 0, H0, 0, 1.3); thr(q, H0 / 2, 0, adjb); dot(q, 12, 0); dot(q, H0 - 12, 0);
    P(q, "M12,0 L12,-14 L" + (H0 / 2 - 7) + ",-14 M" + (H0 / 2 + 7) + ",-14 L" + (H0 - 12) + ",-14 L" + (H0 - 12) + ",0"); chk(q, H0 / 2 + free * .8, -14, free, 3.6); if (tail) tail(q, H0);
  }; }
  set("flowout", vert(sc(-1, 1))); set("flowin", vert(sc(1, 1)));     /* 出口節流：閥→氣缸自由流；進口節流：氣缸→閥自由流 */
  set("flowmid", function (g) { L(g, 0, 20, 56, 20, 1.3); box(g, 9, 4, 38, 32); thr(g, 28, 20, 1, 1.15); });
  function sil(g, x, y, s) { s = s || 1; R(g, x, y - 7 * s, 18 * s, 14 * s); L(g, x + 5 * s, y - 7 * s, x + 5 * s, y, 1.2); L(g, x + 9 * s, y + 7 * s, x + 9 * s, y, 1.2); L(g, x + 13 * s, y - 7 * s, x + 13 * s, y, 1.2); hol(g, "M" + (x + 18 * s) + "," + (y - 5 * s) + " L" + (x + 24 * s) + "," + y + " L" + (x + 18 * s) + "," + (y + 5 * s) + " Z"); }
  set("silencer", function (g) { L(g, 0, 12, 8, 12); sil(g, 8, 12, 1.2); });
  set("silencer_v", function (g) { var q = sub(g, "translate(12,0) rotate(90)"); L(q, 0, 0, 8, 0); sil(q, 8, 0, 1.2); });
  set("silencer_t", function (g) { L(g, 0, 12, 24, 12, 1.3); box(g, 2, 1, 20, 22); thr(g, 12, 12, 1, .85); sil(g, 24, 12, .82); });
  function qe(g, y) { R(g, 9, y - 12, 38, 24); L(g, 0, y, 14, y); chk(g, 20, y, 1, 4); L(g, 24, y, 56, y, 1.3); dot(g, 30, y); P(g, "M36,17 L36,17"); }
  set("qexh", function (g) { R(g, 8, 4, 40, 26); L(g, 0, 17, 13, 17); chk(g, 20, 17, 1, 4); L(g, 24, 17, 56, 17, 1.3); dot(g, 32, 17); L(g, 32, 17, 32, 21, 1.3); P(g, "M26,21 L32,27 L38,21"); L(g, 28, 30, 28, 37); hol(g, "M23,37 L33,37 L28,44 Z"); dash(g, "M50,17 L50,36 L38,36 L34,31"); T(g, 4, 13, "1", 6); T(g, 54, 13, "2", 6); T(g, 18, 43, "3", 6); });
  set("shuttle", function (g) { R(g, 7, 9, 46, 20); L(g, 0, 20, 14, 20); L(g, 46, 20, 60, 20); L(g, 24, 20, 41, 20, 1.3); C(g, 20, 20, 4, "#fff"); P(g, "M18,13.5 L12.5,20 L18,26.5 M42,13.5 L47.5,20 L42,26.5"); dot(g, 30, 20); L(g, 30, 20, 30, 0); T(g, 3, 16, "1", 5); T(g, 57, 16, "3", 5); T(g, 36, 7, "2", 6); });
  set("twop", function (g) { L(g, 0, 20, 14, 20); L(g, 46, 20, 60, 20); hol(g, "M14,20 L23,13.5 L23,26.5 Z"); hol(g, "M46,20 L37,13.5 L37,26.5 Z"); L(g, 23, 20, 37, 20, 1.3); L(g, 30, 20, 30, 0); T(g, 5, 16, "1", 5); T(g, 55, 16, "3", 5); T(g, 36, 7, "2", 6); });

  /* =====================================================================
     4. 氣缸、夾爪、擺動
     ===================================================================== */
  function zig(g, x1, x2, y, h) { var n = 3, d = (x2 - x1) / (2 * n), s = "M" + x1 + "," + (y + h); for (var i = 1; i <= 2 * n; i++) s += " L" + (x1 + d * i) + "," + (y + (i % 2 ? -h : h)); P(g, s); }
  function nr(g, x, y) { C(g, x, y, 8.5, "#fff"); R(g, x - 6, y - 6, 12, 12); L(g, x - 8.5, y, x + 8.5, y); L(g, x, y - 6, x, y + 6, 1); }
  /* o：two 雙桿、sp 彈簧（f 伸出側／r 復位側）、nr 防旋轉、cu 緩衝、hy 氣液、lock 鎖、sc 內建調速、boss、rd 讀出、x0 缸體左緣、st 動畫行程 */
  function cyl(o) { return function (g, c) {
    o = o || {}; var x0 = o.x0 || 0, w = 84, p = simO(c, o.st || 48), px = x0 + 26 + p, r = x0 + w + 20 + p, body = o.lock ? w : w;
    if (o.sp === "r" || o.sp === "f") P(g, "M" + x0 + ",4 L" + (x0 + w) + ",4 L" + (x0 + w) + ",32 L" + x0 + ",32 Z"); else R(g, x0, 4, body, 28);
    L(g, px, 4, px, 32); L(g, px, 18, r, 18, 1.4); if (o.two) L(g, x0 - 20 + p, 18, px, 18, 1.4);
    if (o.sp === "r") zig(g, px, x0 + w - 2, 18, 11); if (o.sp === "f") zig(g, x0 + 2, px, 18, 11);
    if (o.cu) { R(g, px - 9, 9, 18, 18); arr(g, px - 16, 35, px + 17, -1, 6); }
    if (o.nr) { nr(g, x0 + w, 18); if (o.two) nr(g, x0, 18); }
    if (o.boss) R(g, x0 - 5, 11, 5, 14);
    if (o.lock) { L(g, x0 + 62, 4, x0 + 62, 32); L(g, x0 + 62, 4, x0 + w, 32, 1.2); L(g, x0 + 62, 32, x0 + w, 4, 1.2); }
    if (o.rd) { var X = x0 + (o.lock ? 54 : 74); arr(g, X - 5, 28, X + 3, 7, 5); P(g, "M" + (X + 6) + ",29 L" + (X - 1) + ",18"); }
    if (o.clamp) { L(g, r, 18, r, 25); L(g, r - 4, 25, r + 4, 25); P(g, "M" + (r - 9) + ",9 A5,9 0 0 0 " + (r - 9) + ",27"); sol(g, "M" + (r - 7) + ",28 l-5,-1 l3,-4 Z"); }
    if (o.stop) { L(g, r, 18, r + 5, 12); C(g, r + 7, 9, 4); dot(g, r, 18); }
    if (o.plate) { L(g, x0 + w, 9, r, 9, 1); L(g, x0 + w, 27, r, 27, 1); R(g, r, 0, 7, 36); }
    SYM[c && c.type || "cyl_double"].ports(c).forEach(function (q) {
      if (q.y < 32) return;
      if (o.sc && (q.id === "A" || q.id === "B")) { var s = sub(g, "translate(" + q.x + ",32)"); R(s, -11, 0, 22, 26); L(s, -4, 0, -4, 26, 1.2); L(s, 5, 5, 5, 21, 1.2); L(s, -4, 5, 5, 5, 1.2); L(s, -4, 21, 5, 21, 1.2); chk(sub(s, "translate(5,13) rotate(-90)"), 0, 0, 1, 2.4); arr(s, -9, 17, 1, 9, 3.5); L(g, q.x, 58, q.x, q.y); return; }
      L(g, q.x, 32, q.x, q.y); if (o.hy) sol(g, "M" + (q.x - 5) + ",32 L" + (q.x + 5) + ",32 L" + q.x + ",25 Z");
    });
  }; }
  ["cyl_double", "cyl_thin", "cyl_pen"].forEach(function (k) { set(k, cyl()); }); set("cyl_single", cyl({ sp: "r", st: 40 })); set("cyl_spe", cyl({ sp: "f", st: 40 })); set("cyl_cush", cyl({ cu: 1, st: 40 })); set("cyl_stop", cyl({ sp: "f", stop: 1, st: 34 }));
  set("cyl_guide", cyl({ plate: 1, st: 40 })); set("cyl_dblrod", cyl({ two: 1, x0: 20, st: 40 }));
  set("rodless", function (g, c) { var p = simP(c), x = p == null ? 45 : 8 + p * 74; R(g, 0, 10, 110, 20); R(g, x, 12, 20, 16); R(g, x, 3, 20, 5); L(g, 8, 30, 8, 42); L(g, 102, 30, 102, 42); });
  set("gripper", function (g, c) { var j = simO(c, 5); R(g, 12, 10, 36, 20); L(g, 22, 10, 22, 0); L(g, 38, 10, 38, 0); P(g, "M" + (18 + j) + ",30 L" + (18 + j) + ",45 L" + (22 + j) + ",45 M" + (42 - j) + ",30 L" + (42 - j) + ",45 L" + (38 - j) + ",45"); L(g, 20 + j, 37, 27, 37, 1); L(g, 40 - j, 37, 33, 37, 1); sol(g, "M" + 28.5 + ",37 l-4,-2 l0,4 Z M31.5,37 l4,-2 l0,4 Z"); });
  set("gripper_a", function (g, c) { var p = simP(c) || 0; R(g, 12, 10, 36, 20); L(g, 22, 10, 22, 0); L(g, 38, 10, 38, 0); dot(g, 17, 30); dot(g, 43, 30); var a = 14 + p * 9, b = 46 - p * 9; P(g, "M17,30 L" + a + ",47 L" + (a + 4) + ",49 M43,30 L" + b + ",47 L" + (b - 4) + ",49"); });
  set("rotary", function (g, c) { P(g, "M4,38 A28,27 0 0 1 60,38 Z"); hol(g, "M7,38 L17,38 L12,30 Z"); hol(g, "M47,38 L57,38 L52,30 Z"); L(g, 12, 38, 12, 50); L(g, 52, 38, 52, 50); L(g, 29, 11, 29, 2); L(g, 35, 11, 35, 2); var q = simP(c); if (q != null) { var a = (-150 + q * 120) * Math.PI / 180; C(g, 32, 34, 2, K); L(g, 32, 34, 32 + Math.cos(a) * 16, 34 + Math.sin(a) * 16, 2.2); } });
  set("motor_air", function (g) { C(g, 26, 24, 15); sol(g, "M12,24 l8,-4.5 l0,9 Z"); sol(g, "M40,24 l-8,-4.5 l0,9 Z"); P(g, "M11,24 L4,24 L4,46 L18,46 L18,52 M41,24 L48,24 L48,46 L34,46 L34,52"); P(g, "M16,6 A14,10 0 0 1 36,6"); sol(g, "M37,8 l-5,-1.5 l4,-3.5 Z"); T(g, 12, 52, "1", 6); T(g, 42, 52, "2", 6); });

  /* =====================================================================
     5. 真空、感測
     ===================================================================== */
  function ej(g, x, y, w, h, s) { R(g, x - w, y - h, 2 * w, 2 * h); P(g, "M" + (x - w * .75) + "," + (y - h * .62) + " Q" + x + "," + (y - 1) + " " + (x + w * .75) + "," + (y - h * .62) + " M" + (x - w * .75) + "," + (y + h * .75) + " Q" + x + "," + (y + h * .02 + 2) + " " + (x + w * .75) + "," + (y + h * .75)); L(g, x, y + 4, x, y + h); }
  set("vac_gen", function (g) { L(g, 0, 16, 64, 16, 1.3); ej(g, 32, 16, 18, 14); L(g, 32, 30, 32, 44); T(g, 6, 12, "1", 6); T(g, 58, 12, "3", 6); T(g, 38, 42, "V", 6); });
  set("vac_filter", function (g) { two(g, 48, 18, 11, 37); filt(g, 24, 18, 13, { d: [0] }); L(g, 17.5, 24.5, 30.5, 24.5, 1.3); });
  set("pad", function (g) { L(g, 20, 0, 20, 10); P(g, "M13,10 L27,10 L34,23 L6,23 Z"); L(g, 3, 25, 37, 25, 1.3); });
  function psw(g, x, y, s, px, py, adjs) { R(g, x, y, s, s); L(g, x, y + s, x + s, y, 1.2); hol(g, "M" + (px - 4) + "," + (y + s) + " L" + (px + 4) + "," + (y + s) + " L" + px + "," + (y + s - 6) + " Z"); L(g, px, y + s, px, py); var cx = x + s * .7, cy = y + s * .72; dot(g, cx, cy + 3); dot(g, cx, cy - 7); L(g, cx, cy + 3, cx - 5, cy - 3, 1.2); P(g, "M" + (x + s) + "," + (y + 3) + " l3,8 l3,-8 l3,8 l3,-8"); if (adjs) arr(g, x + s, y + 14, x + s + 13, y, 4); }
  set("psw_e", function (g) { psw(g, 8, 0, 26, 22, 36); }); set("vac_sw", function (g) { psw(g, 4, 2, 30, 19, 46); T(g, 10, 13, "−", 6); });
  set("vac_gauge", function (g) { C(g, 18, 16, 14); arr(g, 10, 8, 26, 24, 4); L(g, 18, 30, 18, 44); });

  /* =====================================================================
     6. 新增元件（base＝模擬、耗氣、檢查比照的元件）
     ===================================================================== */
  function add(k, nm, cat, base, w, h, ports, draw) {
    added[k] = 1;
    SYM[k] = { nm: nm, cat: cat, base: base, no: 1, w: w, h: h, draw: draw, ports: function () { return ports.map(function (p) { return { id: p[0], x: p[1], y: p[2] }; }); } };
    if (!base) { SYM[k].nosim = 1; return; }
    ["ACTS", "PASS", "PIL", "ELEC", "MAN", "V2", "V3", "ALLC"].forEach(function (m) { if (M[m][base] !== undefined) M[m][k] = M[m][base]; });
    if (/^cyl_/.test(k)) ACT[k] = nm;
  }
  var L2 = function (y, w) { return [["1", 0, y], ["2", w, y]]; }, V12 = function (h) { return [["1", 19, 0], ["2", 19, h]]; }, AB = [["A", 8, 46], ["B", 76, 46]], AB2 = [["A", 28, 46], ["B", 96, 46]];
  add("filter_a", "過濾器 自動排水", "氣源處理", "filter", 48, 36, L2(18, 48), function (g) { two(g, 48, 18, 11, 37); filt(g, 24, 18, 13, { d: [0], w: "a" }); });
  add("afd", "微油霧分離器", "氣源處理", "afm", 44, 44, L2(22, 44), function (g) { two(g, 44, 22, 6, 38); filt(g, 22, 22, 16, { d: [-.5, 0, .5], w: "m", t: 6 }); });
  add("lfil", "管路過濾器", "氣源處理", "filter", 48, 36, L2(18, 48), function (g) { two(g, 48, 18, 11, 37); filt(g, 24, 18, 13, { d: [0] }); });
  add("frm", "過濾＋油霧分離＋調壓", "氣源處理", "fr2", 124, 56, L2(30, 124), unit(124, [[uF, 24, 11], [uM, 56, 11], [uR, 92, 9]]));
  add("mrg", "油霧分離＋調壓＋壓力錶", "氣源處理", "fr2", 104, 56, L2(30, 104), unit(104, [[uM, 24, 11], [uR, 58, 9], [uG, 86, 0]]));
  add("frlg", "三點組合＋壓力錶", "氣源處理", "frl", 148, 56, L2(30, 148), unit(148, [[uF, 24, 11], [uR, 58, 9], [uL, 98, 11], [uG, 128, 0]]));
  add("svc", "氣源處理組合 簡略圖", "氣源處理", "frl", 84, 52, L2(20, 84), function (g) { two(g, 84, 20, 14, 70); R(g, 14, 4, 56, 32); dash(g, "M22,4 L22,36"); arr(g, 22, 36, 22, 51, 5); mano(g, 42, 20, 11); L(g, 62, 4, 62, 14, 1.3); });
  add("regp", "精密調壓閥", "氣源處理", "regline", 60, 44, L2(24, 60), function (g) { two(g, 60, 24, 18, 42); R(g, 18, 12, 24, 24); arr(g, 18, 24, 38, 24, 5); P(g, "M30,12 L34,9.5 L26,6.5 L34,3.5"); arr(g, 28, 6, 36, -3, 4); P(g, "M40,24 L40,42 L22,42 L22,36"); });
  add("regpil", "氣控壓力控制閥", "氣源處理", "regline", 60, 52, [["1", 0, 32], ["2", 60, 32], ["P1", 30, 0]], function (g) { two(g, 60, 32, 18, 42); regu(g, 30, 32, 12, { nospr: 1 }); L(g, 30, 0, 30, 14); hol(g, "M26,13 L34,13 L30,20 Z"); T(g, 40, 10, "P1", 5); });
  add("softst", "慢啟閥", "氣源處理", "qcoup", 60, 44, L2(24, 60), function (g) { two(g, 60, 24, 14, 38); R(g, 14, 12, 24, 24); var q = sub(g, "translate(26,24) rotate(90)"); thr(q, 0, 0, 0, .8); arr(g, 18, 33, 34, 15, 5); P(g, "M20,12 L24,9.5 L16,6.5 L24,3.5"); P(g, "M50,24 L50,42 L22,42 L22,36"); });
  add("aftercool", "後冷卻器", "氣源處理", "dryer", 48, 52, L2(22, 48), function (g) { L(g, 0, 22, 48, 22, 1.3); P(g, "M8,22 L24,6 L40,22 L24,38 Z"); arr(g, 24, 22, 24, 7, 6); arr(g, 24, 22, 24, 37, 6); arr(g, 15, 30, 15, 50, 6); arr(g, 33, 50, 33, 31, 6); });
  /* 流量 */
  add("flowfix", "單向節流閥 固定", "流量與單向", "flowout", 42, 56, V12(56), vert(sc(-1, 0)));
  add("flowdual", "雙速控制器", "流量與單向", "flowmid", 42, 84, V12(84), vert(function (q) { box(q, 5, -21, 74, 36); L(q, 0, 0, 84, 0, 1.3); [27, 57].forEach(function (x, i) { thr(q, x, 0, 1, .8); chk(q, x, -14, i ? 1 : -1, 3.4); }); [12, 42, 72].forEach(function (x) { dot(q, x, 0); L(q, x, 0, x, -14, 1.3); }); L(q, 12, -14, 21, -14, 1.3); L(q, 33, -14, 51, -14, 1.3); L(q, 63, -14, 72, -14, 1.3); dot(q, 42, -14); }));
  add("flow_rel", "調速閥 附殘壓釋放", "流量與單向", "flowout", 42, 72, V12(72), vert(sc(-1, 1, function (q, H0) { L(q, H0 - 12, 0, H0 - 12, 9, 1.3); P(q, "M" + (H0 - 16) + ",9 l8,0 l-8,8 l8,0 Z"); hol(q, "M" + (H0 - 16) + ",18 l8,0 l-4,5 Z"); }), 72));
  add("flow_pc", "調速閥 附先導單向", "流量與單向", "pcheck", 48, 84, [["1", 19, 84], ["2", 19, 0], ["X", 48, 66]], vert(function (q) { sc(-1, 1)(q, null, 56); L(q, 56, 0, 84, 0, 1.3); R(q, 57, -8, 18, 16); chk(q, 66, 0, -1, 4); dash(q, "M66,-8 L66,-29"); }));
  add("ass_o", "安全調速閥 出口節流", "流量與單向", "flowout", 60, 84, V12(84), function (g) { ass(g, -1); }); add("ass_i", "安全調速閥 進口節流", "流量與單向", "flowin", 60, 84, V12(84), function (g) { ass(g, 1); });
  function ass(g, free) { box(g, 1, 5, 58, 74); L(g, 19, 0, 19, 40); L(g, 19, 64, 19, 84); R(g, 7, 40, 12, 24); R(g, 19, 40, 12, 24); arr(g, 13, 52, 13, 41, 4); arr(g, 13, 52, 13, 63, 4); if (free < 0) { var t = sub(g, "translate(25,52) rotate(90)"); thr(t, 0, 0, 0, .6); L(g, 25, 41, 25, 63, 1); } else { L(g, 25, 40, 25, 45, 1.2); L(g, 22, 45, 28, 45, 1.2); L(g, 25, 64, 25, 59, 1.2); L(g, 22, 59, 28, 59, 1.2); } P(g, "M31,54 l2,-7 l3,8 l3,-8"); dash(g, "M19,14 L4,14 L4,52 L7,52"); dot(g, 19, 14); dot(g, 19, 72); P(g, "M19,14 L48,14 L48,72 L19,72"); var q = sub(g, "translate(48,28) rotate(90)"); thr(q, 0, 0, 1, .7); chk(sub(g, "translate(48,58) rotate(90)"), 0, 0, free, 3.4); }
  add("qexh_s", "快速排氣閥 附消音器", "流量與單向", "qexh", 56, 62, L2(17, 56), function (g) { qx(g); var q = sub(g, "translate(28,30) rotate(90)"); L(q, 0, 0, 5, 0); sil(q, 5, 0, 1); });
  add("qexh_t", "快速排氣閥 附節流消音器", "流量與單向", "qexh", 56, 80, L2(17, 56), function (g) { qx(g); var q = sub(g, "translate(28,30) rotate(90)"); L(q, 0, 0, 24, 0); thr(q, 12, 0, 1, .8); sil(q, 24, 0, 1); });
  function qx(g) { R(g, 8, 4, 40, 26); L(g, 0, 17, 13, 17); chk(g, 20, 17, 1, 4); L(g, 24, 17, 56, 17, 1.3); dot(g, 32, 17); L(g, 32, 17, 32, 21, 1.3); P(g, "M26,21 L32,27 L38,21"); T(g, 4, 13, "1", 6); T(g, 54, 13, "2", 6); }
  /* 氣缸 */
  add("cyl_ext", "單動氣缸 外力復位", "氣缸", "cyl_single", 104, 46, [["A", 8, 46]], cyl()); add("cyl_nr", "雙動氣缸 防旋轉", "氣缸", "cyl_double", 104, 46, AB, cyl({ nr: 1, st: 40 })); add("cyl_2nr", "雙桿氣缸 防旋轉", "氣缸", "cyl_dblrod", 124, 46, AB2, cyl({ two: 1, nr: 1, x0: 20, st: 36 }));
  add("cyl_snr", "單動氣缸 防旋轉", "氣缸", "cyl_single", 104, 46, [["A", 8, 46]], cyl({ sp: "r", nr: 1, st: 34 })); add("cyl_spnr", "單動氣缸 彈簧伸出 防旋轉", "氣缸", "cyl_spe", 104, 46, [["A", 76, 46]], cyl({ sp: "f", nr: 1, st: 34 }));
  add("cyl_cush2", "雙桿氣缸 可調緩衝", "氣缸", "cyl_dblrod", 124, 46, AB2, cyl({ two: 1, cu: 1, x0: 20, st: 36 })); add("cyl_boss", "雙動氣缸 後凸緣安裝", "氣缸", "cyl_double", 104, 46, AB, cyl({ boss: 1 }));
  add("cyl_sc", "雙動氣缸 內建調速", "氣缸", "cyl_double", 104, 70, [["A", 12, 70], ["B", 72, 70]], cyl({ sc: 1 })); add("cyl_sc2", "雙桿氣缸 內建調速", "氣缸", "cyl_dblrod", 124, 70, [["A", 32, 70], ["B", 92, 70]], cyl({ sc: 1, two: 1, x0: 20, st: 40 }));
  add("cyl_lock", "附鎖氣缸", "氣缸", "cyl_double", 104, 46, [["A", 8, 46], ["B", 52, 46], ["X", 74, 46]], cyl({ lock: 1, st: 30 })); add("cyl_read", "行程讀出氣缸", "氣缸", "cyl_double", 104, 46, AB, cyl({ rd: 1, st: 38 })); add("cyl_brk", "行程讀出氣缸 附煞車", "氣缸", "cyl_double", 104, 46, [["A", 8, 46], ["B", 52, 46], ["X", 74, 46]], cyl({ rd: 1, lock: 1, st: 22 }));
  add("cyl_hyd", "氣液缸", "氣缸", "cyl_double", 104, 46, AB, cyl({ hy: 1 })); add("cyl_hyd2", "氣液缸 雙桿", "氣缸", "cyl_dblrod", 124, 46, AB2, cyl({ hy: 1, two: 1, x0: 20, st: 40 })); add("cyl_clamp", "迴轉夾緊缸", "氣缸", "cyl_double", 112, 46, AB, cyl({ clamp: 1, st: 34 }));
  add("multi_cyl", "多位置氣缸 雙行程", "氣缸", null, 144, 46, [["A1", 28, 46], ["B1", 60, 46], ["B2", 84, 46], ["A2", 116, 46]], function (g) { R(g, 18, 4, 108, 28); L(g, 72, 4, 72, 32); L(g, 52, 4, 52, 32); L(g, 92, 4, 92, 32); L(g, 0, 18, 52, 18, 1.4); L(g, 92, 18, 144, 18, 1.4);[28, 60, 84, 116].forEach(function (x) { L(g, x, 32, x, 46); }); });
  add("rotary_s", "旋轉缸 單動", "夾爪與擺動", "cyl_single", 64, 50, [["A", 12, 50]], function (g, c) { P(g, "M4,38 A28,27 0 0 1 60,38 Z"); hol(g, "M7,38 L17,38 L12,30 Z"); L(g, 12, 38, 12, 50); P(g, "M42,37 l3,-7 l4,6 l3,-7 l4,6"); L(g, 32, 11, 32, 2); var q = simP(c); if (q != null) { var a = (-150 + q * 120) * Math.PI / 180; C(g, 32, 34, 2, K); L(g, 32, 34, 32 + Math.cos(a) * 16, 34 + Math.sin(a) * 16, 2.2); } });
  /* 真空 */
  add("vac_gens", "真空產生器 內建消音", "真空", "vac_gen", 82, 44, [["1", 0, 16], ["V", 28, 44]], function (g) { L(g, 0, 16, 56, 16, 1.3); ej(g, 28, 16, 17, 14); L(g, 28, 30, 28, 44); sil(g, 55, 16, 1.05); T(g, 4, 12, "1", 6); T(g, 34, 42, "V", 6); });
  function ms(ex) { return function (g) { box(g, 8, 1, 92, 66); L(g, 0, 14, 104, 14, 1.3);[22, 50, 78].forEach(function (x, i) { ej(g, x, 14, 10, 9); L(g, x, 23, x, 40, 1.3); if (i) chk(sub(g, "translate(" + x + ",32) rotate(-90)"), 0, 0, 1, 3); }); L(g, 22, 40, ex === "g" ? 90 : 78, 40, 1.3); dot(g, 50, 40); L(g, 50, 40, 50, 44); filt(g, 50, 53, 9, { d: [0] }); L(g, 50, 62, 50, 76); sil(g, 104, 14, .75); T(g, 56, 75, "V", 6); T(g, 3, 10, "1", 6); if (ex === "g") { mano(g, 90, 52, 7); L(g, 90, 40, 90, 45); } if (ex === "s") { L(g, 78, 40, 78, 46); R(g, 70, 46, 16, 16); L(g, 70, 62, 86, 46, 1.2); hol(g, "M75,46 l6,0 l-3,4 Z"); dot(g, 81, 58); dot(g, 81, 54); } }; }
  add("vac_ms", "多段真空產生器", "真空", "vac_gen", 124, 76, [["1", 0, 14], ["V", 50, 76]], ms()); add("vac_msg", "多段真空產生器 附真空錶", "真空", "vac_gen", 124, 76, [["1", 0, 14], ["V", 50, 76]], ms("g")); add("vac_mss", "多段真空產生器 附真空開關", "真空", "vac_gen", 124, 76, [["1", 0, 14], ["V", 50, 76]], ms("s"));
  add("vac_swu", "真空開關組 附過濾器", "真空", "vac_filter", 72, 56, L2(44, 72), function (g) { R(g, 6, 0, 58, 54); L(g, 0, 44, 33, 44); dot(g, 20, 44); L(g, 20, 44, 20, 32); R(g, 11, 14, 18, 18); L(g, 11, 14, 29, 32, 1.2); hol(g, "M17,32 l6,0 l-3,-5 Z"); dot(g, 18, 19); dot(g, 25, 19); L(g, 18, 19, 24, 23, 1.2); P(g, "M20,14 l4,-2 l-8,-3 l8,-3 l-4,-2"); filt(g, 43, 44, 9, { d: [0] }); L(g, 52, 44, 72, 44); });
  /* 感測 */
  add("pswm", "機械式壓力開關 可調", "感測與開關", null, 56, 46, [["1", 22, 46]], function (g) { R(g, 6, 12, 32, 18); C(g, 22, 15, 1.8, "#fff"); C(g, 13, 27, 1.8, "#fff"); C(g, 31, 27, 1.8, "#fff"); L(g, 21, 17, 14, 25, 1.2); L(g, 22, 13, 22, 2, 1.2); L(g, 13, 29, 13, 35, 1.2); L(g, 31, 29, 31, 35, 1.2); P(g, "M38,16 l3,10 l3,-10 l3,10 l3,-10"); arr(g, 40, 29, 52, 13, 4); hol(g, "M18,37 L26,37 L22,30 Z"); dash(g, "M22,46 L22,37"); });
  add("pe_relay", "氣電繼電器", "感測與開關", null, 56, 46, [["1", 22, 46]], function (g) { R(g, 6, 12, 32, 18); C(g, 22, 15, 1.8, "#fff"); C(g, 13, 27, 1.8, "#fff"); C(g, 31, 27, 1.8, "#fff"); L(g, 23, 17, 30, 25, 1.2); L(g, 22, 13, 22, 2, 1.2); L(g, 13, 29, 13, 35, 1.2); L(g, 31, 29, 31, 35, 1.2); P(g, "M38,16 l3,10 l3,-10 l3,10 l3,-10"); hol(g, "M18,37 L26,37 L22,30 Z"); dash(g, "M22,46 L22,37"); arr(g, 34, 4, 24, 6, 4); P(g, "M34,4 L32,9 L41,6"); });
  add("indic", "氣壓指示器", "感測與開關", null, 32, 38, [["1", 16, 38]], function (g) { C(g, 16, 13, 11); L(g, 8.2, 5.2, 23.8, 20.8, 1.3); L(g, 23.8, 5.2, 8.2, 20.8, 1.3); L(g, 16, 24, 16, 38); });
  /* Notion「元件符號」已登記、程式原本沒有的元件 */
  add("compressor", "空氣壓縮機", "氣源處理", "air_source", 50, 44, [["OUT", 50, 20]], function (g) { C(g, 20, 20, 15); hol(g, "M35,20 l-7,-4 l0,8 Z"); L(g, 35, 20, 50, 20); C(g, 20, 20, 0.1); T(g, 17, 24, "M", 5); });
  add("dryer_ad", "吸附式乾燥機", "氣源處理", "dryer", 48, 40, L2(22, 48), function (g) { two(g, 48, 22, 8, 40); P(g, "M8,22 L24,6 L40,22 L24,38 Z"); L(g, 16, 14, 32, 14, 1.3); L(g, 16, 30, 32, 30, 1.3); L(g, 19, 14, 19, 30, 1); L(g, 29, 14, 29, 30, 1); });
  M.CONN.v32po = { a: [["2", "3"]], b: [["1", "2"]] }; add("v32po", "3/2 單氣控 NO", "氣控閥", "v32p", 92, 52, [["2", 61, 2], ["1", 54, 52], ["3", 68, 52], ["12", 0, 26]], function () {}); M.CELLS.v32po = [16, 12, 30, 28, 2]; VALVE_TYPES.push("v32po"); valve("v32po", 3, "air", "spring");
  M.CONN.mech52 = A52; add("mech52", "滾輪機械閥 5/2", "手動閥・機械閥", "hand52", 92, 52, [], function () {}); SYM.mech52.ports = function () { return valvePorts(46, 52); }; M.CELLS.mech52 = [16, 12, 30, 28, 2]; valve("mech52", 5, "roll", "spring");
  add("seqv", "順序閥", "流量與單向", "check", 60, 56, L2(24, 60), function (g) { box(g, 4, 1, 52, 52); two(g, 60, 24, 17, 41); R(g, 17, 12, 24, 24); arr(g, 17, 17, 41, 17, 5); spr(g, 29, 12); dash(g, "M12,24 L12,40 L29,40 L29,36"); P(g, "M10,24 L10,46 L24,46 M34,46 L50,46 L50,24"); chk(g, 29, 46, -1, 3.4); });
  M.CONN.delayv = A32; add("delayv", "延時閥 常閉", "流量與單向", "v32p", 112, 62, [["2", 85, 2], ["1", 78, 52], ["3", 92, 52], ["12", 0, 26]], function (g, c) { box(g, 3, 8, 106, 38); var q = sub(g, "translate(24,0)"); cell(q, 16, 3, "delayv", "a"); cell(q, 46, 3, "delayv", "b"); stubs(q, 46, 3, P32(46)); L(g, 0, 26, 40, 26, 1.2); thr(g, 13, 26, 1, .7); el("rect", { x: 24, y: 31, width: 11, height: 8, rx: 4, fill: "#fff", stroke: K, "stroke-width": 1.2 }, g); L(g, 29.5, 26, 29.5, 31, 1.2); hol(g, "M34,22 L40,26 L34,30 Z"); }); M.CELLS.delayv = [40, 12, 30, 28, 2];
  add("orifice", "固定節流孔", "流量與單向", "flowmid", 56, 40, L2(20, 56), function (g) { L(g, 0, 20, 56, 20, 1.3); thr(g, 28, 20, 0, 1.15); });
  add("cyl_tandem", "串聯氣缸 倍力", "氣缸", "cyl_double", 144, 46, [["A", 8, 46], ["B", 112, 46]], function (g, c) { var p = simO(c, 24); R(g, 0, 4, 120, 28); L(g, 60, 4, 60, 32); L(g, 16 + p, 4, 16 + p, 32); L(g, 76 + p, 4, 76 + p, 32); L(g, 16 + p, 18, 120 + p, 18, 1.4); L(g, 8, 32, 8, 46); L(g, 112, 32, 112, 46); });
  add("aoconv", "氣液轉換器", "夾爪與擺動", "qcoup", 40, 64, [["1", 20, 0], ["2", 20, 64]], function (g) { R(g, 6, 12, 28, 40); L(g, 20, 0, 20, 12); L(g, 20, 52, 20, 64); L(g, 6, 32, 34, 32); hol(g, "M16,13 l8,0 l-4,7 Z"); sol(g, "M16,51 l8,0 l-4,-7 Z"); });
  add("psen", "壓力感測器 類比", "感測與開關", null, 40, 40, [["1", 18, 40]], function (g) { R(g, 6, 2, 24, 24); L(g, 6, 26, 30, 2, 1.2); T(g, 13, 13, "P", 3); T(g, 24, 24, "mA", 1); L(g, 18, 26, 18, 40); });
  add("fmeter", "流量計", "感測與開關", "qcoup", 56, 36, L2(18, 56), function (g) { L(g, 0, 18, 13, 18); L(g, 43, 18, 56, 18); C(g, 28, 18, 15); P(g, "M20,10 Q28,16 36,10 M20,26 Q28,20 36,26"); });
  add("exhport", "直接排氣口", "配管與消音", "silencer", 28, 20, [["1", 0, 10]], function (g) { L(g, 0, 10, 14, 10); hol(g, "M14,4 L25,10 L14,16 Z"); });
  add("rjoint", "旋轉接頭", "配管與消音", "qcoup", 48, 28, L2(14, 48), function (g) { L(g, 0, 14, 17, 14); L(g, 31, 14, 48, 14); C(g, 24, 14, 7); P(g, "M14,6 A12,12 0 0 1 32,4"); sol(g, "M34,6 l-5,-1 l3,-4 Z"); });
  M.INP.pswm = "壓力開關"; M.INP.pe_relay = "氣電繼電器"; M.INP.vac_swu = "真空開關"; M.INP.vac_mss = "真空開關";
  M.PIL.flow_pc = "X";

  /* v1.8.0 以前 Notion「元件符號」的名稱、分類。Notion 還是這些舊值時用這裡的新名稱；在 Notion 改過才以 Notion 為準 */
  window.__old190 = {"air_source":["氣源","氣源與調理"],"frl":["FRL 三點組合","氣源與調理"],"frl_e":["電控三點組合 緩啟","氣源與調理"],"fr2":["FR 二點組合","氣源與調理"],"energy":["能源模組","氣源與調理"],"blowoff":["氣吹裝置 吹氣噴嘴","致動器"],"blank":["自訂元件 空白","其他"],"regline":["調壓閥","氣源與調理"],"flowmid":["中間調速閥","閥類"],"dispv":["點膠閥","點膠元件"],"ptank":["壓力桶","點膠元件"],"syr":["膠筒 針筒","點膠元件"],"filter":["過濾器","氣源與調理"],"regulator":["調壓閥 附錶","氣源與調理"],"lubricator":["潤滑器","氣源與調理"],"gauge":["壓力錶","氣源與調理"],"hand32":["手滑閥 3/2","手動閥"],"island":["連座（電磁閥島）","電磁閥"],"v52s":["5/2 單線圈","電磁閥"],"v52d":["5/2 雙線圈","電磁閥"],"v53c":["5/3 中位閉止","電磁閥"],"v53o":["5/3 中位加壓","電磁閥"],"v53e":["5/3 中位排氣","電磁閥"],"v32s":["3/2 單線圈 NC","電磁閥"],"v22":["2/2 切斷閥","電磁閥"],"check":["止回閥","閥類"],"shuttle":["梭動閥 OR","閥類"],"twop":["雙壓閥 AND","閥類"],"qexh":["快速排氣閥","閥類"],"flowin":["進氣調速","閥類"],"flowout":["排氣調速","閥類"],"silencer":["消音器","閥類"],"silencer_v":["消音器 直立","閥類"],"cyl_double":["雙動氣缸","氣缸"],"cyl_single":["單動氣缸","氣缸"],"gripper":["氣動夾爪","致動器"],"rodless":["無桿缸","氣缸"],"rotary":["旋轉缸","致動器"],"vac_gen":["真空產生器","真空模組"],"pad":["真空吸盤","真空模組"],"vac_filter":["真空過濾器","真空模組"],"vac_sw":["數位壓力開關","真空模組"],"fitting":["接頭","其他"],"reed":["磁簧開關","其他"],"mech32":["滾輪機械閥 3/2","手動閥"],"foot32":["腳踏閥 3/2","手動閥"],"tank":["儲氣罐","氣源與調理"],"dryer":["冷凍式乾燥機","氣源與調理"],"aff":["主管路過濾器","氣源與調理"],"afm":["微霧分離器","氣源與調理"],"drain":["自動排水器","氣源與調理"],"itv":["電氣比例閥","氣源與調理"],"booster":["增壓閥","氣源與調理"],"shock":["油壓緩衝器","致動器"],"psw_e":["數位壓力開關","感測與開關"],"flowsw":["數位流量開關","感測與開關"],"tee":["T型三通接頭","配管接頭"],"ytee":["Y型接頭","配管接頭"],"cross":["十字四通接頭","配管接頭"],"plug":["塞頭","塞頭與螺絲"],"hexplug":["六角螺塞","塞頭與螺絲"],"hexscrew":["內六角螺絲","塞頭與螺絲"],"note":["文字註記","其他"],"cyl_dblrod":["雙桿氣缸","氣缸"],"cyl_guide":["導桿氣缸","氣缸"],"cyl_slide":["滑台氣缸","氣缸"],"cyl_spe":["單動氣缸 彈簧伸出","氣缸"],"gripper3":["三爪夾爪","致動器"],"bellows":["氣囊氣缸","致動器"],"motor_air":["氣動馬達","致動器"],"v32so":["3/2 單線圈 NO","電磁閥"],"v52p":["5/2 氣控閥","氣控閥"],"v32p":["3/2 氣控閥","氣控閥"],"hand52":["手動 5/2 閥","手動閥"],"push32":["按鈕閥 3/2","手動閥"],"residual":["殘壓釋放閥","手動閥"],"ballv":["球閥","手動閥"],"pcheck":["先導式單向閥","閥類"],"relief":["安全閥","閥類"],"silencer_t":["節流消音器","閥類"],"exh_clean":["排氣潔淨器","閥類"],"qcoup":["快速接頭","閥類"],"v22no":["2/2 單線圈 NO","電磁閥"],"v22p":["2/2 氣控閥","氣控閥"],"v52pd":["5/2 雙氣控閥","氣控閥"],"v53pc":["5/3 中封氣控閥","氣控閥"],"hand53":["手動 5/3 中封","手動閥"],"push52":["按鈕閥 5/2","手動閥"],"vac_mod":["真空模組 吸/破壞","真空模組"],"vac_pump":["真空泵","真空模組"],"pad_bel":["風琴吸盤","真空模組"],"vac_gauge":["真空錶","真空模組"],"cyl_thin":["薄型氣缸","氣缸"],"cyl_pen":["筆型氣缸","氣缸"],"cyl_cush":["可調緩衝氣缸","氣缸"],"cyl_stop":["止動氣缸","氣缸"],"gripper_a":["角度夾爪","致動器"],"fit_s":["直接頭","配管接頭"],"fit_l":["L 接頭","配管接頭"],"mf_blank":["盲板","其他"],"augerv":["螺桿閥","點膠元件"],"ballv_a":["氣動球閥","點膠元件"],"needle":["針頭","點膠元件"],"smixer":["靜態混合管","點膠元件"],"gearpump":["齒輪泵","點膠元件"],"screwpump":["螺桿泵","點膠元件"],"meterc":["柱塞計量缸","點膠元件"],"gtank":["膠桶","點膠元件"],"mixtank":["馬達膠桶","點膠元件"],"abvalve":["雙液混合閥","點膠元件"],"augerv2":["雙液螺桿閥","點膠元件"],"jetv":["噴射閥","點膠元件"],"lfilter":["膠用過濾器","點膠元件"],"heater":["加熱器","點膠元件"],"lflowm":["流量計","點膠元件"],"bpr":["背壓閥 回流","點膠元件"],"compressor":["空氣壓縮機","氣源與調理"],"aftercool":["後冷卻器","氣源與調理"],"dryer_ad":["吸附式乾燥機","氣源與調理"],"softst":["緩啟動閥","氣源與調理"],"v32d":["3/2 雙線圈","電磁閥"],"v32po":["3/2 氣控閥 NO","氣控閥"],"v53pe":["5/3 中位排氣 氣控閥","氣控閥"],"v53po":["5/3 中位加壓 氣控閥","氣控閥"],"mech52":["滾輪機械閥 5/2","手動閥"],"mech32i":["單向滾輪閥 3/2","手動閥"],"seqv":["順序閥","閥類"],"delayv":["延時閥 常閉","閥類"],"orifice":["固定節流孔","閥類"],"cyl_tandem":["串聯氣缸","氣缸"],"cyl_lock":["附鎖氣缸","氣缸"],"aoconv":["氣液轉換器","致動器"],"pswm":["壓力開關 機械式","感測與開關"],"psen":["壓力感測器 類比","感測與開關"],"fmeter":["流量計","感測與開關"],"exhport":["直接排氣口","配管接頭"],"rjoint":["旋轉接頭","配管接頭"]};
  Object.keys(window.__old190).forEach(function (k) { if (SYM[k] && !added[k]) SYM[k].nm = window.__old190[k][0]; });
  SYM.afm.nm = "油霧分離器"; SYM.lubricator.nm = "給油器"; SYM.regulator.nm = "調壓閥 附壓力錶"; SYM.hand32.nm = "手動閥 3/2"; SYM.v22.nm = "2/2 單線圈 NC"; SYM.v53c.nm = "5/3 中位閉止 雙線圈"; SYM.v53o.nm = "5/3 中位加壓 雙線圈"; SYM.v53e.nm = "5/3 中位排氣 雙線圈"; SYM.v52p.nm = "5/2 單氣控"; SYM.v52pd.nm = "5/2 雙氣控"; SYM.v32p.nm = "3/2 單氣控"; SYM.v22p.nm = "2/2 單氣控"; SYM.v53pc.nm = "5/3 中位閉止 雙氣控"; SYM.pcheck.nm = "先導式單向閥"; SYM.psw_e.nm = "數位壓力開關"; SYM.vac_sw.nm = "數位真空開關"; SYM.rodless.nm = "無桿缸 磁耦合"; SYM.shuttle.nm = "梭動閥 OR"; SYM.flowmid.nm = "節流閥 雙向"; SYM.flowin.nm = "調速閥 進口節流"; SYM.flowout.nm = "調速閥 出口節流";

  /* =====================================================================
     7. 接點說明：滑鼠靠近接點時顯示
     ===================================================================== */
  function plab(c, p) {
    var id = String(p.id), t = c.type, b = SYM[t].base || t, d = VD[t];
    if (d) return { "1": "1 進氣", "2": "2 工作口", "4": "4 工作口", "3": d.n === 5 ? "3 排氣（2 口的）" : "3 排氣", "5": "5 排氣（4 口的）", "14": (t === "v32pd" ? "12" : "14") + " 先導氣", "12": (t === "v32pd" || t === "v32po" ? "10" : "12") + " 先導氣" }[id] || id;
    if (/^flow(in|out)$/.test(b)) return id === "1" ? "接氣缸側" : "接電磁閥側";
    if (b === "check") return id === "1" ? "1 入口" : "2 出口"; if (b === "pcheck") return { "1": "1 電磁閥側", "2": "2 氣缸側", X: "X 先導氣" }[id];
    if (b === "qexh") return { "1": "1 電磁閥側", "2": "2 氣缸側", "3": "3 快排出口" }[id]; if (b === "shuttle" || b === "twop") return { "1a": "1 輸入", "1b": "3 輸入", "2": "2 輸出" }[id];
    if (b === "vac_gen") return { "1": "1 供氣", "3": "3 排氣", V: "V 真空" }[id]; if (/^vac|^pad/.test(b) && id === "V") return "V 真空";
    if (id === "X" && /^cyl_/.test(t)) return "X 解鎖氣"; if (window.__sim.ACTS[b] && id === "A") return S.ACTS[b] === 3 ? "A 進氣（縮回）" : "A 進氣（伸出）"; if (S.ACTS[b] && id === "B") return "B 進氣（縮回）";
    if (M.PASS[b] && id === "1") return "1 入口"; if (M.PASS[b] && id === "2") return "2 出口";
    return null;
  }
  var _pl = window.__plab131; window.__plab131 = function (c, p) { var r = null; try { if (c && c.type !== "island" && SYM[c.type]) r = plab(c, p); } catch (e) {} return r || (_pl ? _pl(c, p) : String(p && p.id)); };

  /* =====================================================================
     8. 右側欄：電磁閥作動方式
     ===================================================================== */
  var _rp = window.renderProps;
  window.renderProps = function () {
    var r = _rp.apply(this, arguments), c = sel && sel.t === "comp" && findComp(sel.id), b = document.getElementById("props"); if (!c || !b || !S.ELEC[c.type] || !VD[c.type] || document.getElementById("pp-act190")) return r;
    var d = document.createElement("div"); d.innerHTML = '<label class="f">電磁閥作動方式</label><select id="pp-act190"><option value="p">先導式（電磁＋先導，SY、VQ、VF）</option><option value="d">直動式（電磁直接推，VT、VK）</option></select>';
    b.insertBefore(d, b.firstChild); var s = d.querySelector("select"); s.value = solk(c.type, c) === "solp" ? "p" : "d"; s.addEventListener("change", function () { c.props.act190 = s.value; render(); autosave(); }); return r;
  };
  window.__smc190 = { VD: VD, plab: plab };
  try { window.__mig190(state); render(); } catch (e) { console.warn(e); }
})();
