/* ===== v1.8.0 階梯圖：由動作順序產生步進式階梯圖，並可直接用它控制模擬（I/O 與安全分頁） ===== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, PT = 0.5;
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function lab(c) { return String(c.props.tag || "").trim() || "V" + (c.no || ""); }

  /* ---------- 產生程式 ---------- */
  function seqText() { var t = $("sim-seq"); if (state.meta && state.meta.simSeq) return state.meta.simSeq; if (t && t.value && window.__sim.S.on) return t.value; var L = window.__sim.labels(), A = window.__sim.actList().map(function (c) { return L[c.id]; }); return A.map(function (x) { return x + "+"; }).concat(A.slice().reverse().map(function (x) { return x + "-"; })).join(" "); }
  function gen(text) {
    var S = window.__sim, K = S.S, L = S.labels(), steps = S.parse(text), warn = [], keep = {}, pos = Object.assign({}, K.pos), on = {}, kind = {};
    if (!steps.length) throw "圖面沒有可以排順序的氣缸、夾爪或吸盤";
    ["coil", "vs", "man", "pilot", "force", "pulse", "cut"].forEach(function (k) { keep[k] = K[k]; });
    try {
      K.coil = {}; K.vs = {}; K.man = {}; K.pilot = {}; K.force = null; K.pulse = []; K.cut = false; S.actList().forEach(function (c) { K.pos[c.id] = 0; });
      var cur = {};
      steps.forEach(function (st, i) {
        if (st.moves.length) {
          var f = S.findCtrl(st.moves); if (!f) throw "步驟 " + (i + 1) + "「" + st.raw + "」找不到能驅動的閥位，請先用動作模擬確認圖面";
          Object.keys(f).forEach(function (id) {
            var c = findComp(id), k = S.ELEC[c.type]; if (!k) throw "步驟 " + (i + 1) + "「" + st.raw + "」要切換手動閥 " + lab(c) + "，PLC 控制不到";
            kind[id] = k; S.applyState(c, f[id]);
            if (k === "d") { ((on[id + ":" + (f[id] === "a" ? "14" : "12")]) = on[id + ":" + (f[id] === "a" ? "14" : "12")] || []).push(i + 1); K.coil[id + ":14"] = K.coil[id + ":12"] = false; } else cur[id] = f[id];
          });
          K.pulse = [];
          /* 共用一顆閥的缸會跟著動：用這一步的閥位重算每支的位置 */
          var nt = S.compute(); S.actList().forEach(function (c) { var g = S.actTarget(c, nt); if (g.t != null) K.pos[c.id] = g.t; });
          st.moves.forEach(function (m) { K.pos[m.c.id] = m.t; });
        }
        Object.keys(cur).forEach(function (id) { var q = cur[id] === "a" ? "14" : kind[id] === "3" && cur[id] === "b" ? "12" : null; if (q) (on[id + ":" + q] = on[id + ":" + q] || []).push(i + 1); });
      });
      /* 待機時保持最後一步的輸出：斷電會伸出（或會吸）的迴路，線圈一放掉就會自己動 */
      Object.keys(on).forEach(function (k) { if (kind[k.split(":")[0]] !== "d" && on[k].indexOf(steps.length) >= 0) on[k].unshift(0); });
      S.actList().forEach(function (c) { if (steps.some(function (s) { return s.moves.some(function (m) { return m.c === c; }); }) && K.pos[c.id]) warn.push(L[c.id] + " 跑完一輪後不在縮回端（可能和別支共用一顆閥，或順序沒有寫縮回），下一輪不會啟動"); });
    } finally { ["coil", "vs", "man", "pilot", "force", "pulse", "cut"].forEach(function (k) { K[k] = keep[k]; }); Object.keys(K.pos).forEach(function (k) { delete K.pos[k]; }); Object.assign(K.pos, pos); }
    /* 位址：I/O 表有填就用，沒填的接著往下編 */
    var io = window.__v160.ioRows(), used = {}, ny = 0, nx = 2; io.forEach(function (r) { if (r.addr) used[r.addr.toUpperCase()] = 1; });
    function next(p) { var a; do a = p + (p === "Y" ? ny++ : nx++); while (used[a]); used[a] = 1; return a; }
    var Y = {}, X = {}, miss = [];
    io.forEach(function (r) { if (r.kind === "Y" && on[r.id + ":" + r.k]) Y[r.id + ":" + r.k] = r.addr || next("Y"); if (r.kind === "X" && /^r[01]$/.test(r.k)) X[r.id + ":" + r.k.slice(1)] = r.addr || next("X"); });
    Object.keys(on).forEach(function (k) { if (!Y[k]) Y[k] = next("Y"); });
    function sens(c, t) { var k = c.id + ":" + t; if (!X[k]) { X[k] = next("X"); if (miss.indexOf(L[c.id]) < 0) miss.push(L[c.id]); } return { t: "NO", v: X[k], n: L[c.id] + (t ? " 伸出到位" : " 縮回到位"), s: [c.id, t] }; }
    var n = steps.length, R = [], home = {}, tm = {};
    R.push({ c: "開機：只有第一次掃描動作，進入待機", a: [{ t: "NO", v: "M8002", n: "開機脈衝" }], o: [["SET", "M0", "待機"]].concat([["RST", "M1～M" + n, "全部步驟"]]) });
    steps.forEach(function (s) { s.moves.forEach(function (m) { if (!/^pad/.test(m.c.type)) home[m.c.id] = m.c; }); });
    R.push({ c: "啟動：待機中、氣缸都在原點，按下啟動或切到自動", a: [{ t: "NO", v: "M0", n: "待機" }, { or: [{ t: "NO", v: "X0", n: "啟動" }, { t: "NO", v: "X1", n: "自動" }] }].concat(Object.keys(home).map(function (id) { return sens(home[id], 0); })), o: [["SET", "M1", "步驟 1"], ["RST", "M0", "待機"]] });
    steps.forEach(function (s, i) {
      var a = [{ t: "NO", v: "M" + (i + 1), n: s.raw }], w = s.wait || 0, pad = s.moves.some(function (m) { return /^pad/.test(m.c.type); });
      s.moves.forEach(function (m) { if (!/^pad/.test(m.c.type)) a.push(sens(m.c, m.t)); });
      if (pad) w = Math.max(w, PT);
      if (w || a.length === 1) { w = w || .1; tm[i + 1] = w; R.push({ c: "步驟 " + (i + 1) + " 計時", a: [{ t: "NO", v: "M" + (i + 1), n: s.raw }], o: [["OUT", "T" + (i + 1), w.toFixed(1) + " s"]] }); a.push({ t: "NO", v: "T" + (i + 1), n: w.toFixed(1) + " s 到" }); }
      R.push({ c: "步驟 " + (i + 1) + "「" + s.raw + "」完成" + (i + 1 < n ? "，到步驟 " + (i + 2) : "，回待機"), a: a, o: [["SET", "M" + (i + 1 < n ? i + 2 : 0), i + 1 < n ? steps[i + 1].raw : "待機"], ["RST", "M" + (i + 1), s.raw]] });
      if (pad) warn.push("「" + s.raw + "」用計時 " + PT + " 秒判斷，建議改用真空開關確認");
    });
    Object.keys(on).sort().forEach(function (k) { var id = k.split(":")[0], c = findComp(id); R.push({ c: lab(c) + " 線圈 " + k.split(":")[1] + (kind[id] === "d" ? "（雙線圈，只在該步驟通電）" : ""), a: [{ or: on[k].map(function (i) { return { t: "NO", v: "M" + i, n: i ? steps[i - 1].raw : "待機" }; }) }], o: [["OUT", Y[k], lab(c) + "-" + k.split(":")[1]]] }); });
    if (miss.length) warn.unshift(miss.join("、") + " 還沒加磁簧開關。階梯圖先假設兩端都有，請在氣缸的配件加入");
    return { R: R, steps: steps, on: on, tm: tm, warn: warn, text: text, n: n };
  }

  /* ---------- 畫圖 ---------- */
  function svg(P) {
    var W = 860, y = 10, s = "", CW = 104;
    function T(x, yy, t, a, sz, f) { return '<text x="' + x + '" y="' + yy + '" text-anchor="' + (a || "middle") + '" font-size="' + (sz || 12) + '" fill="' + (f || "#1F2933") + '">' + esc(t) + "</text>"; }
    function Ln(a, b, c, d) { return '<path d="M' + a + "," + b + " L" + c + "," + d + '" stroke="#1F2933" stroke-width="1.3" fill="none"/>'; }
    function cut(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
    function con(x, yy, c) { return Ln(x, yy, x + 44, yy) + Ln(x + 44, yy - 9, x + 44, yy + 9) + Ln(x + 56, yy - 9, x + 56, yy + 9) + Ln(x + 56, yy, x + CW, yy) + T(x + 50, yy - 14, c.v, "middle", 12) + T(x + 50, yy + 22, cut(c.n, 9), "middle", 10.5, "#5B6570"); }
    P.R.forEach(function (r, i) {
      var per = 6, cols = [], rows = 1, line = 0; r.a.forEach(function (c) { rows = Math.max(rows, c.or ? c.or.length : 1); });
      var wrap = Math.ceil(r.a.length / per); if (wrap > 1) rows = Math.max(rows, 1);
      var h0 = y + 22, rh = 56, hh = Math.max(rows + wrap - 1, r.o.length) * rh, yb = h0 + 22, x = 40;
      s += T(40, y + 12, (i + 1) + "　" + r.c, "start", 11.5, "#1D66AD");
      r.a.forEach(function (c, k) {
        if (k && k % per === 0) { s += Ln(x, yb, x + 14, yb) + Ln(x + 14, yb, x + 14, yb + rh * rows - 24) + Ln(x + 14, yb + rh * rows - 24, 28, yb + rh * rows - 24) + Ln(28, yb + rh * rows - 24, 28, yb + rh * rows) + Ln(28, yb + rh * rows, 40, yb + rh * rows); yb += rh * rows; rows = 1; x = 40; }
        if (c.or) { c.or.forEach(function (o, j) { s += con(x, yb + j * rh, o); if (j) s += Ln(x, yb + (j - 1) * rh, x, yb + j * rh) + Ln(x + CW, yb + (j - 1) * rh, x + CW, yb + j * rh); }); } else s += con(x, yb, c);
        if (k === 0) s += Ln(20, yb, 40, yb); x += CW;
      });
      r.o.forEach(function (o, j) { var yy = yb + j * rh; s += (j ? Ln(700, yy - rh, 700, yy) + Ln(700, yy, 716, yy) : Ln(x, yy, 716, yy)) + '<rect x="716" y="' + (yy - 12) + '" width="104" height="24" rx="' + (o[0] === "OUT" ? 12 : 0) + '" fill="#fff" stroke="#1F2933" stroke-width="1.3"/>' + T(768, yy + 4, (o[0] === "OUT" ? "" : o[0] + " ") + o[1]) + T(768, yy + 25, cut(o[2], 12), "middle", 10.5, "#5B6570") + Ln(820, yy, 840, yy); });
      y = Math.max(h0 + hh, yb + r.o.length * rh - 10) + 10;
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + (y + 6) + '" width="' + W + '" height="' + (y + 6) + '" font-family="Arial, Noto Sans TC, Microsoft JhengHei, sans-serif"><rect width="100%" height="100%" fill="#fff"/><path d="M20,6 V' + y + " M840,6 V" + y + '" stroke="#1F2933" stroke-width="2"/>' + s + "</svg>";
  }
  function list(P) {
    var o = ["; " + (state.meta.name || "未命名迴路") + "　動作順序：" + P.text];
    P.R.forEach(function (r, i) {
      o.push("", "; " + (i + 1) + " " + r.c);
      r.a.forEach(function (c, k) { if (c.or) { c.or.forEach(function (q, j) { o.push((j ? "OR   " : "LD   ") + q.v + "\t; " + q.n); }); if (k) o.push("ANB"); } else o.push((k ? "AND  " : "LD   ") + c.v + "\t; " + c.n); });
      r.o.forEach(function (q) { if (/^T/.test(q[1])) o.push("OUT  " + q[1] + " K" + Math.round(parseFloat(q[2]) * 10) + "\t; " + q[2]); else if (/～/.test(q[1])) o.push("ZRST M1 M" + P.n); else o.push(q[0] + "  " + q[1] + "\t; " + q[2]); });
    });
    return o.join("\n");
  }

  /* ---------- 用階梯圖控制模擬：照掃描方式執行，不使用原本的動作順序功能 ---------- */
  var RUN = null;
  function bits() { var b = {}; b.M0 = true; return b; }
  function evalC(c, b, S) { if (c.or) return c.or.some(function (q) { return evalC(q, b, S); }); if (c.s) return Math.abs((S.S.pos[c.s[0]] || 0) - c.s[1]) < 1e-3; return !!b[c.v]; }
  function scan(dt) {
    if (!RUN) return; var S = window.__sim, b = RUN.b, P = RUN.P, set = [];
    if (!S.S.on) { RUN = null; return; }
    b.X0 = !RUN.started; b.X1 = RUN.loop;
    P.R.forEach(function (r) {
      if (r.a[0].v === "M8002") return; var ok = r.a.every(function (c) { return evalC(c, b, S); });
      r.o.forEach(function (o) { if (/^T/.test(o[1])) { RUN.t[o[1]] = ok ? (RUN.t[o[1]] || 0) + dt : 0; b[o[1]] = ok && RUN.t[o[1]] >= parseFloat(o[2]) - 1e-9; } else if (o[0] === "SET" && ok) set.push([o[1], true]); else if (o[0] === "RST" && ok) set.push([o[1], false]); });
    });
    set.forEach(function (q) { b[q[0]] = q[1]; });
    if (b.M1 && !RUN.started) RUN.started = true;
    Object.keys(P.on).forEach(function (k) { S.S.coil[k] = P.on[k].some(function (i) { return b["M" + i]; }); });
    var at = 0; for (var i = 1; i <= P.n; i++) if (b["M" + i]) at = i;
    if (at !== RUN.at) { RUN.at = at; RUN.trace.push(at); var m = $("sim-msg"); if (m) { m.style.color = at ? "#37474F" : "#2E7D32"; m.textContent = at ? "階梯圖控制中：M" + at + "「" + P.steps[at - 1].raw + "」" : "階梯圖跑完一輪，回到待機"; } if (!at && RUN.started && !RUN.loop) { RUN.done = true; last = RUN; RUN = null; } }
  }
  var last = null, cur = null;
  window.__plc180 = { scan: scan, gen: gen, svg: svg, list: list, run: run, state: function () { return RUN || last; }, stop: function () { RUN = null; } };
  function run(loop) {
    var P; try { P = gen(seqText()); } catch (e) { uiAlert(String(e)); return; }
    var S = window.__sim; if (S.S.on) S.stop(); showTab("draw"); S.start(); if (!S.S.on) return;
    RUN = { P: P, b: bits(), t: {}, at: -1, trace: [], loop: !!loop, started: false };
  }
  ["sim-run", "sim-loop", "sim-step", "sim-stop", "sim-reset", "sim-exit", "sb-run", "sb-loop", "sb-step", "sb-reset"].forEach(function (id) { var e = $(id); if (e) e.addEventListener("click", function () { RUN = null; }, true); });

  /* ---------- 畫面 ---------- */
  var card = document.createElement("div"); card.className = "card";
  card.innerHTML = '<h3>階梯圖</h3><div class="note">依動作順序產生步進式階梯圖。位址用上面 I/O 表填的，沒填的自動往下編；X0 啟動、X1 自動連續、M 是步驟。</div>' +
    '<div class="row2" style="max-width:640px;margin-top:8px"><div><label class="f">動作順序</label><input type="text" id="ld180-q" placeholder="例：A+ B+ B- A-"></div></div>' +
    '<div class="btnrow" style="margin-top:8px"><button class="btn pri" id="ld180-run">用階梯圖跑模擬</button><button class="btn" id="ld180-svg">下載 SVG</button><button class="btn" id="ld180-cp">複製指令表</button></div><div id="ld180-w" class="note" style="margin-top:8px"></div><div id="ld180" style="margin-top:8px;overflow-x:auto"></div>' +
    '<div class="note" style="margin-top:6px">指令表是三菱 FX 的寫法，FX 的 X、Y 位址是八進位（沒有 X8、X9），請依實際 PLC 修改。急停、安全門、雙手啟動必須走安全繼電器或安全 PLC，不能只靠這張階梯圖。</div>';
  $("pg-io").querySelector(".main").appendChild(card);
  function show() {
    var q = $("ld180-q"), box = $("ld180"), w = $("ld180-w"); if (document.activeElement !== q) q.value = window.__sim.actList().length ? seqText() : "";
    cur = null; ["ld180-run", "ld180-svg", "ld180-cp"].forEach(function (i) { $(i).disabled = true; });
    if (!window.__sim.actList().length) { box.innerHTML = ""; w.textContent = "圖面沒有氣缸、夾爪或吸盤。"; return; }
    try { cur = gen(q.value); box.innerHTML = svg(cur); w.innerHTML = cur.warn.map(function (t) { return '<div class="wn160">' + esc(t) + "</div>"; }).join(""); ["ld180-run", "ld180-svg", "ld180-cp"].forEach(function (i) { $(i).disabled = false; }); }
    catch (e) { box.innerHTML = ""; w.innerHTML = '<span class="ng160">' + esc(typeof e === "string" ? e : "無法產生：" + e.message) + "</span>"; }
  }
  $("ld180-q").addEventListener("change", function () { state.meta.simSeq = this.value.trim(); var t = $("sim-seq"); if (t) t.value = this.value; autosave(); this.blur(); show(); });
  $("ld180-run").addEventListener("click", function () { run(false); });
  $("ld180-svg").addEventListener("click", function () { if (cur) deliverFile((state.meta.name || "氣壓迴路") + "_階梯圖.svg", svg(cur), "image/svg+xml"); });
  $("ld180-cp").addEventListener("click", function () { if (!cur) return; var t = list(cur); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { uiAlert("已複製指令表"); }, function () { openModal("指令表", t, ""); }); });
  $("io160").addEventListener("change", show);
  var _io = window.__io160; window.__io160 = function () { _io(); show(); };
})();
