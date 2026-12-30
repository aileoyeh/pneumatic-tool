/* ===== v1.8.0 匯出：DXF（AutoCAD R12 文字格式）與 Excel .xlsx，不需要任何外部程式庫 ===== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function save(name, data, mime) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); if (window.__toast) window.__toast("已送出下載要求，請確認檔案：" + name); }

  /* =====================================================================
     DXF：把畫布上的圖形逐一轉成 LINE／POLYLINE／CIRCLE／TEXT
     單位 mm，畫布 1 格（20 px）＝5 mm。圖層：PIPE_管徑、SYMBOL、TEXT、NOTE
     ===================================================================== */
  var K = 0.25;
  /* AutoCAD 1～249 號色的 RGB；把畫面上的顏色換成最接近的色號（R12 沒有全彩） */
  var ACI = "ff0000ffff0000ff0000ffff0000ffff00ffffffff808080c0c0c0ff0000ff7f7fa50000a552527f00007f3f3f4c00004c2626260000261313ff3f00ff9f7fa52900a567527f1f007f4f3f4c13004c2f26260900261713ff7f00ffbf7fa55200a57c527f3f007f5f3f4c26004c3926261300261c13ffbf00ffdf7fa57c00a591527f5f007f6f3f4c39004c4226261c00262113ffff00ffff7fa5a500a5a5527f7f007f7f3f4c4c004c4c26262600262613bfff00dfff7f7ca50091a5525f7f006f7f3f394c00424c261c26002126137fff00bfff7f52a5007ca5523f7f005f7f3f264c00394c261326001c26133fff009fff7f29a50067a5521f7f004f7f3f134c002f4c2609260017261300ff007fff7f00a50052a552007f003f7f3f004c00264c2600260013261300ff3f7fff9f00a52952a567007f1f3f7f4f004c13264c2f00260913581700ff7f7fffbf00a55252a57c007f3f3f7f5f004c26264c3900261313581c00ffbf7fffdf00a57c52a591007f5f3f7f6f004c39264c4200261c13585800ffff7fffff00a5a552a5a5007f7f3f7f7f004c4c264c4c00262613585800bfff7fdfff007ca55291a5005f7f3f6f7f00394c26427e001c26135858007fff7fbfff0052a5527ca5003f7f3f5f7f00264c26397e001326131c58003fff7f9fff0029a55267a5001f7f3f4f7f00134c262f7e0009261317580000ff7f7fff0000a55252a500007f3f3f7f00004c26267e0000261313583f00ff9f7fff2900a56752a51f007f4f3f7f13004c2f267e0900261713587f00ffbf7fff5200a57c52a53f007f5f3f7f26004c39267e1300261c1358bf00ffdf7fff7c00a59152a55f007f6f3f7f39004c42264c1c0026581358ff00ffff7fffa500a5a552a57f007f7f3f7f4c004c4c264c260026581358ff00bfff7fdfa5007ca552917f005f7f3f6f4c00394c264226001c581358ff007fff7fbfa50052a5527c7f003f7f3f5f4c00264c263926001358131cff003fff7f9fa50029a552677f001f7f3f4f4c00134c262f260009581317", acic = {};
  function aci(c) {
    if (acic[c] != null) return acic[c]; var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ""); if (!m) return 7; var R = +m[1], G = +m[2], B = +m[3], mx = Math.max(R, G, B), mn = Math.min(R, G, B), best = 7, bd = 1e9;
    if (mx - mn < 24) best = mx < 100 || mn > 225 ? 7 : 8;   /* 黑白用 7 號：白底顯示黑、黑底顯示白 */
    else for (var i = 1; i < 250; i++) { if (i > 6 && i < 10) continue; var v = parseInt(ACI.substr((i - 1) * 6, 6), 16), dr = R - (v >> 16), dg = G - (v >> 8 & 255), db = B - (v & 255), d = 2 * dr * dr + 4 * dg * dg + 3 * db * db; if (d < bd) { bd = d; best = i; } }
    return acic[c] = best;
  }
  function num(v) { return (Math.round(v * 1e4) / 1e4).toString(); }
  function uni(s) { return String(s).replace(/[\r\n]+/g, " ").split("").map(function (ch) { var c = ch.charCodeAt(0); return ch === "φ" ? "%%c" : c > 126 ? "\\U+" + ("000" + c.toString(16).toUpperCase()).slice(-4) : ch; }).join(""); }
  /* SVG path → 折線（曲線取樣） */
  function pathPolys(d) {
    var tk = String(d || "").match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [], i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, out = [], cur = null, pc = "";
    function n() { return parseFloat(tk[i++]); }
    function start() { if (!cur) { cur = { p: [[x, y]], c: false }; out.push(cur); } }
    function to(a, b) { start(); cur.p.push([a, b]); x = a; y = b; }
    function bez(p) { start(); var N = 12, m = p.length - 1, x0 = x, y0 = y, Q = [[x0, y0]].concat(p); for (var t = 1; t <= N; t++) { var u = t / N, W = Q.map(function (q) { return q.slice(); }); for (var k = m + 1; k > 0; k--) for (var j = 0; j < k; j++) if (j + 1 <= k) { if (W[j + 1]) W[j] = [W[j][0] + (W[j + 1][0] - W[j][0]) * u, W[j][1] + (W[j + 1][1] - W[j][1]) * u]; } cur.p.push(W[0]); } var e = p[m]; x = e[0]; y = e[1]; }
    function arc(rx, ry, rot, big, sw, ex, ey) {
      if (!rx || !ry || (x === ex && y === ey)) { to(ex, ey); return; }
      start(); var f = rot * Math.PI / 180, c = Math.cos(f), s = Math.sin(f), dx = (x - ex) / 2, dy = (y - ey) / 2, a = c * dx + s * dy, b = -s * dx + c * dy;
      rx = Math.abs(rx); ry = Math.abs(ry); var l = a * a / rx / rx + b * b / ry / ry; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
      var q = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a))) * (big === sw ? -1 : 1), cx1 = q * rx * b / ry, cy1 = -q * ry * a / rx, cx = c * cx1 - s * cy1 + (x + ex) / 2, cy = s * cx1 + c * cy1 + (y + ey) / 2;
      var t0 = Math.atan2((b - cy1) / ry, (a - cx1) / rx), t1 = Math.atan2((-b - cy1) / ry, (-a - cx1) / rx), dt = t1 - t0; if (sw && dt < 0) dt += 2 * Math.PI; if (!sw && dt > 0) dt -= 2 * Math.PI;
      var N = Math.max(4, Math.ceil(Math.abs(dt) / (Math.PI / 12))); for (var k = 1; k <= N; k++) { var t = t0 + dt * k / N, u = rx * Math.cos(t), v = ry * Math.sin(t); cur.p.push([c * u - s * v + cx, s * u + c * v + cy]); } x = ex; y = ey;
    }
    while (i < tk.length) {
      if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++]; var r = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = r ? x : 0, oy = r ? y : 0;
      if (C === "Z") { if (cur) { cur.c = true; cur = null; } x = sx; y = sy; }
      else if (C === "M") { x = ox + n(); y = oy + n(); sx = x; sy = y; cur = null; cmd = r ? "l" : "L"; }
      else if (C === "L") to(ox + n(), oy + n()); else if (C === "H") to(ox + n(), y); else if (C === "V") to(x, oy + n());
      else if (C === "C" || C === "S") { var c1 = C === "C" ? [ox + n(), oy + n()] : (/[CS]/.test(pc) ? [2 * x - px, 2 * y - py] : [x, y]), c2 = [ox + n(), oy + n()], e = [ox + n(), oy + n()]; px = c2[0]; py = c2[1]; bez([c1, c2, e]); }
      else if (C === "Q" || C === "T") { var q1 = C === "Q" ? [ox + n(), oy + n()] : (/[QT]/.test(pc) ? [2 * x - px, 2 * y - py] : [x, y]), e2 = [ox + n(), oy + n()]; px = q1[0]; py = q1[1]; bez([q1, e2]); }
      else if (C === "A") { var A = [n(), n(), n(), n(), n()]; arc(A[0], A[1], A[2], A[3], A[4], ox + n(), oy + n()); }
      else i++;
      pc = C;
    }
    return out.filter(function (o) { return o.p.length > 1; });
  }
  function buildDXF() {
    try { if (window.__upr133) window.__upr133(); } catch (e) {}
    var root = $("drawing"), bb = contentBBox(); if (!root || !bb) return null;
    var base = root.getScreenCTM().inverse(), H = bb.y + bb.h, ents = [], layers = { "0": 7, SYMBOL: 7, TEXT: 7, NOTE: 7 }, cnt = { line: 0, poly: 0, circle: 0, text: 0 };
    var COL = { "4": 1, "6": 6, "8": 30, "10": 3, "12": 5 }, wm = {}; state.wires.forEach(function (w) { wm[w.id] = w; });
    function layer(el) {
      var w = el.closest("[data-wire]"); if (w) { var d = (wm[w.getAttribute("data-wire")] || {}).dia || "", m = /(\d+)/.exec(d), L = "PIPE" + (/真空/.test(d) ? "_VAC" : "") + (m ? "_" + m[1] : ""); layers[L] = m ? COL[m[1]] || 7 : 7; return L; }
      return el.closest("[data-comp]") ? "SYMBOL" : "NOTE";
    }
    var cc = 256;   /* 目前物件的顏色；256＝依圖層 */
    function g(a) { ents.push(a.join("\n")); }
    function colr(L, c) { var w = /^PIPE/.test(L), n = aci(c); return n === (layers[L] || 7) ? 256 : n; }
    function P(M, x, y) { var a = M.a * x + M.c * y + M.e, b = M.b * x + M.d * y + M.f; return [num((a - bb.x) * K), num((H - b) * K)]; }
    function poly(L, lt, pts, closed) {
      if (pts.length === 2 && !closed) { if (pts[0][0] === pts[1][0] && pts[0][1] === pts[1][1]) return; g([0, "LINE", 8, L, 62, cc, 6, lt, 10, pts[0][0], 20, pts[0][1], 30, 0, 11, pts[1][0], 21, pts[1][1], 31, 0]); cnt.line++; return; }
      var o = [0, "POLYLINE", 8, L, 62, cc, 6, lt, 66, 1, 10, 0, 20, 0, 30, 0, 70, closed ? 1 : 0]; pts.forEach(function (p) { o.push(0, "VERTEX", 8, L, 10, p[0], 20, p[1], 30, 0); }); o.push(0, "SEQEND", 8, L); g(o); cnt.poly++;
    }
    /* 實心：三角形拼成（SOLID），箭頭、實心點才不會變成空心 */
    function fill(L, p) { for (var i = 1; i + 1 < p.length; i++) { var a = p[0], b = p[i], c = p[i + 1]; g([0, "SOLID", 8, L, 62, cc, 10, a[0], 20, a[1], 30, 0, 11, b[0], 21, b[1], 31, 0, 12, c[0], 22, c[1], 32, 0, 13, c[0], 23, c[1], 33, 0]); cnt.solid = (cnt.solid || 0) + 1; } }
    function convex(p) { var sg = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 1e-6) continue; if (sg && z * sg < 0) return false; sg = z; } return !!sg; }
    function dark(c, op) { var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ""); return !!m && op > .5 && Math.min(+m[1], +m[2], +m[3]) < 170; }
    /* 跨線處：畫面用白底蓋住直線再畫半圓，CAD 沒有白底，所以把直線在那一段真的斷開 */
    var gaps = [].map.call(root.querySelectorAll("[data-hopcover]"), function (e) { var M = base.multiply(e.getScreenCTM()), a = P(M, +e.getAttribute("x1"), +e.getAttribute("y1")), b = P(M, +e.getAttribute("x2"), +e.getAttribute("y2")); return { x: +a[0], lo: Math.min(a[1], b[1]), hi: Math.max(a[1], b[1]) }; });
    function cut(pts) {
      if (!gaps.length) return [pts]; var out = [], cur = [pts[0]];
      for (var i = 0; i + 1 < pts.length; i++) {
        var a = pts[i], b = pts[i + 1], x = +a[0], up = +b[1] > +a[1], lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]);
        if (Math.abs(x - b[0]) < .05) gaps.filter(function (q) { return Math.abs(q.x - x) < .05 && q.lo >= lo - .01 && q.hi <= hi + .01; }).sort(function (p, q) { return up ? p.lo - q.lo : q.lo - p.lo; }).forEach(function (q) { cur.push([a[0], num(up ? q.lo : q.hi)]); out.push(cur); cur = [[a[0], num(up ? q.hi : q.lo)]]; });
        cur.push(b);
      }
      out.push(cur); return out;
    }
    function hidden(e) { for (var p = e; p && p !== root.parentNode; p = p.parentNode) { var s = getComputedStyle(p); if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return true; } return false; }
    [].forEach.call(root.querySelectorAll("line,rect,circle,ellipse,path,polyline,polygon,text"), function (e) {
      if (e.closest("[data-port],defs,.nb150,[data-simov]")) return;
      var s = getComputedStyle(e), tag = e.tagName.toLowerCase(), st = s.stroke, fl = s.fill, no = function (c) { return !c || c === "none" || c === "transparent" || /rgba\([^)]*,\s*0\)$/.test(c); };
      if (tag !== "text" && no(st) && (no(fl) || /^rgb\(255, 255, 255\)$/.test(fl))) return; if (/^rgb\(255, 255, 255\)$/.test(st) && tag !== "text" || (+s.strokeOpacity === 0 && no(fl)) || hidden(e)) return;
      var M = base.multiply(e.getScreenCTM()), L = layer(e), lt = s.strokeDasharray && s.strokeDasharray !== "none" ? "DASHED" : "CONTINUOUS", at = function (k) { return parseFloat(e.getAttribute(k)) || 0; }, sc = Math.sqrt(Math.abs(M.a * M.d - M.b * M.c));
      var wo = e.closest("[data-wire]"), wd = wo && wm[wo.getAttribute("data-wire")], ink = tag === "text" || no(st) ? fl : st; cc = wd && !wd.color && !wd.hose ? 256 : colr(tag === "text" ? "0" : L, ink);
      var solid = tag !== "text" && !no(fl) && dark(fl, +s.fillOpacity), F = function (p, c) { if (solid && p.length > 2 && convex(p)) fill(L, p); poly(L, lt, p, c); };
      if (tag === "line") poly(L, lt, [P(M, at("x1"), at("y1")), P(M, at("x2"), at("y2"))]);
      else if (tag === "rect") { var x = at("x"), y = at("y"), w = at("width"), h = at("height"); if (w && h) {
        var rx = Math.min(w / 2, at("rx") || at("ry")), ry = Math.min(h / 2, at("ry") || at("rx")), q0 = [];
        if (rx > .5) [[x + w - rx, y + ry, -90], [x + w - rx, y + h - ry, 0], [x + rx, y + h - ry, 90], [x + rx, y + ry, 180]].forEach(function (k) { for (var j = 0; j <= 6; j++) { var an = (k[2] + j * 15) * Math.PI / 180; q0.push(P(M, k[0] + rx * Math.cos(an), k[1] + ry * Math.sin(an))); } });
        else q0 = [P(M, x, y), P(M, x + w, y), P(M, x + w, y + h), P(M, x, y + h)]; F(q0, true); } }
      else if (tag === "circle") { var c = P(M, at("cx"), at("cy")); if (solid) { var pc = []; for (var b0 = 0; b0 < 16; b0++) pc.push(P(M, at("cx") + at("r") * Math.cos(b0 * Math.PI / 8), at("cy") + at("r") * Math.sin(b0 * Math.PI / 8))); fill(L, pc); } g([0, "CIRCLE", 8, L, 62, cc, 6, lt, 10, c[0], 20, c[1], 30, 0, 40, num(at("r") * sc * K)]); cnt.circle++; }
      else if (tag === "ellipse") { var ps = []; for (var a = 0; a < 24; a++) ps.push(P(M, at("cx") + at("rx") * Math.cos(a * Math.PI / 12), at("cy") + at("ry") * Math.sin(a * Math.PI / 12))); F(ps, true); }
      else if (tag === "polyline" || tag === "polygon") { var v = (e.getAttribute("points") || "").match(/-?[\d.]+/g) || [], q = []; for (var i = 0; i + 1 < v.length; i += 2) q.push(P(M, +v[i], +v[i + 1])); if (q.length > 1) F(q, tag === "polygon"); }
      else if (tag === "path") pathPolys(e.getAttribute("d")).forEach(function (o) { var q = o.p.map(function (p) { return P(M, p[0], p[1]); }); if (wo && !o.c) cut(q).forEach(function (k) { poly(L, lt, k, false); }); else F(q, o.c); });
      else if (tag === "text") {
        if (no(fl)) return; var sp = e.querySelectorAll("tspan"), list = sp.length ? [].slice.call(sp) : [e];
        /* 給左下起點＋「布滿」終點：會重算對齊的 CAD 字寬和畫面一致；不重算的看圖軟體從起點開始寫，也不會跑掉 */
        list.forEach(function (t) {
          var raw = t.textContent || "", tx = raw.trim(); if (!tx) return; var i0 = raw.search(/\S/), i1 = i0 + tx.length - 1, p0, p1; try { p0 = t.getStartPositionOfChar(i0); p1 = t.getEndPositionOfChar(i1); } catch (er) { return; }
          var fs = parseFloat(getComputedStyle(t).fontSize) || 12, A = P(M, p0.x, p0.y), B = P(M, p1.x, p1.y), ang = Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI, tw = wd && !wd.color && !wd.hose;
          g([0, "TEXT", 8, tw ? L : L === "NOTE" ? "NOTE" : "TEXT", 62, tw ? 256 : cc, 10, A[0], 20, A[1], 30, 0, 40, num(fs * sc * K * .72), 1, uni(tx), 50, num(ang), 7, "CJK", 72, 5, 11, B[0], 21, B[1], 31, 0]); cnt.text++;
        });
      }
    });
    /* 接點：獨立圖層 PORT，可在 CAD 關閉。連座上的分接點畫實心，和跨過去的線分得開 */
    layers.PORT = 7; cc = 256;
    state.comps.forEach(function (c) {
      if (c.type === "note") return; var tap = {}; (c.type === "island" && c.props.taps || []).forEach(function (t) { tap[t.id] = 1; });
      portsOf(c).forEach(function (p) {
        var q = portPos(c.id + "." + p.id); if (!q) return; var x = (q.x - bb.x) * K, y = (H - q.y) * K, rr = tap[p.id] ? .6 : .75;
        if (tap[p.id]) { var v = []; for (var i = 0; i < 12; i++) v.push([num(x + rr * Math.cos(i * Math.PI / 6)), num(y + rr * Math.sin(i * Math.PI / 6))]); fill("PORT", v); }
        g([0, "CIRCLE", 8, "PORT", 62, 256, 6, "CONTINUOUS", 10, num(x), 20, num(y), 30, 0, 40, rr]); cnt.port = (cnt.port || 0) + 1;
      });
    });
    var W = num(bb.w * K), T = num(bb.h * K), nm = (state.meta.name || "未命名迴路") + (state.meta.ver ? "　版本 " + state.meta.ver : "") + (state.meta.date ? "　" + state.meta.date : "");
    g([0, "TEXT", 8, "NOTE", 10, 0, 20, num(bb.h * K + 6), 30, 0, 40, 4.5, 1, uni(nm), 7, "CJK"]);
    var ln = Object.keys(layers), head = [0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 9, "$INSUNITS", 70, 4, 9, "$EXTMIN", 10, 0, 20, 0, 30, 0, 9, "$EXTMAX", 10, W, 20, T, 30, 0, 9, "$LTSCALE", 40, 1, 0, "ENDSEC", 0, "SECTION", 2, "TABLES",
      0, "TABLE", 2, "LTYPE", 70, 2, 0, "LTYPE", 2, "CONTINUOUS", 70, 0, 3, "Solid line", 72, 65, 73, 0, 40, 0, 0, "LTYPE", 2, "DASHED", 70, 0, 3, "__ __ __", 72, 65, 73, 2, 40, 2.25, 49, 1.5, 49, -0.75, 0, "ENDTAB",
      0, "TABLE", 2, "LAYER", 70, ln.length];
    ln.forEach(function (L) { head.push(0, "LAYER", 2, L, 70, 0, 62, layers[L], 6, "CONTINUOUS"); });
    head.push(0, "ENDTAB", 0, "TABLE", 2, "STYLE", 70, 1, 0, "STYLE", 2, "CJK", 70, 0, 40, 0, 41, 1, 50, 0, 71, 0, 42, 3, 3, "msjh.ttc", 4, "", 0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");
    return { dxf: head.join("\n") + "\n" + ents.join("\n") + "\n0\nENDSEC\n0\nEOF\n", count: cnt, w: bb.w * K, h: bb.h * K };
  }

  /* =====================================================================
     XLSX：不壓縮的 zip＋最小必要的 XML
     ===================================================================== */
  var CT = null;
  function crc(u) { if (!CT) { CT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CT[n] = c >>> 0; } } var r = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) r = CT[(r ^ u[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], cd = [], off = 0;
    function rec(sig, f, extra) { var L = sig === 0x04034b50 ? 30 : 46, b = new DataView(new ArrayBuffer(L)), o = 0; function w2(v) { b.setUint16(o, v, true); o += 2; } function w4(v) { b.setUint32(o, v >>> 0, true); o += 4; } w4(sig); if (L === 46) w2(20); w2(20); w2(0x0800); w2(0); w2(0); w2(0x5A21); w4(f.crc); w4(f.d.length); w4(f.d.length); w2(f.n.length); w2(0); if (L === 46) { w2(0); w2(0); w2(0); w4(0); w4(extra); } return new Uint8Array(b.buffer); }
    files.forEach(function (x) { var f = { n: enc.encode(x[0]), d: enc.encode(x[1]) }; f.crc = crc(f.d); var h = rec(0x04034b50, f); parts.push(h, f.n, f.d); cd.push(rec(0x02014b50, f, off), f.n); off += h.length + f.n.length + f.d.length; });
    var cs = cd.reduce(function (s, x) { return s + x.length; }, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    var all = parts.concat(cd, [new Uint8Array(e.buffer)]), out = new Uint8Array(all.reduce(function (s, x) { return s + x.length; }, 0)), p = 0; all.forEach(function (x) { out.set(x, p); p += x.length; }); return out;
  }
  function xe(t) { return String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function col(i) { var s = ""; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
  function wid(v) { var n = 0; String(v == null ? "" : v).split("").forEach(function (c) { n += c.charCodeAt(0) > 255 ? 2 : 1; }); return n; }
  function buildXLSX(sheets) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PR = "http://schemas.openxmlformats.org/package/2006/relationships", F = [];
    F.push(["[Content_Types].xml", X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") + "</Types>"]);
    F.push(["_rels/.rels", X + '<Relationships xmlns="' + PR + '"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
    F.push(["xl/workbook.xml", X + '<workbook xmlns="' + M + '" xmlns:r="' + R + '"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + xe(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") + "</sheets></workbook>"]);
    F.push(["xl/_rels/workbook.xml.rels", X + '<Relationships xmlns="' + PR + '">' + sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>']);
    var fnt = '<sz val="11"/><name val="Microsoft JhengHei"/>', bd = ["left", "right", "top", "bottom"].map(function (k) { return "<" + k + ' style="thin"><color rgb="FFBFC5CC"/></' + k + ">"; }).join("") + "<diagonal/>";
    F.push(["xl/styles.xml", X + '<styleSheet xmlns="' + M + '"><fonts count="2"><font>' + fnt + "</font><font><b/>" + fnt + '</font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8ECF1"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>' + bd + '</border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']);
    sheets.forEach(function (s, si) {
      var nc = s.rows[0].length, w = []; for (var c = 0; c < nc; c++) w.push(Math.min(48, Math.max(8, Math.max.apply(null, s.rows.map(function (r) { return wid(r[c]); })) + 3)));
      F.push(["xl/worksheets/sheet" + (si + 1) + ".xml", X + '<worksheet xmlns="' + M + '"><sheetViews><sheetView workbookViewId="0"' + (si ? "" : ' tabSelected="1"') + '><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + w.map(function (v, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + v + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>" +
        s.rows.map(function (r, ri) { return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) { var ref = col(ci) + (ri + 1), st = ri ? 2 : 1; if (v == null || v === "") return '<c r="' + ref + '" s="' + st + '"/>'; return typeof v === "number" && isFinite(v) ? '<c r="' + ref + '" s="' + st + '"><v>' + v + "</v></c>" : '<c r="' + ref + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + xe(v) + "</t></is></c>"; }).join("") + "</row>"; }).join("") +
        '</sheetData><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape"/></worksheet>']);
    });
    return zip(F);
  }
  function book() {
    var S = [], V = window.__v160, Z = window.__sel180, r1 = function (x) { return Math.round(x * 10) / 10; };
    S.push({ name: "元件明細", rows: [["編號", "元件", "品牌", "型號", "數量", "標籤", "站位"]].concat(bomRows().map(function (r) { return [r.no, r.nm, r.brand || "", r.model || "", r.qty, r.tag || "", r.station || ""]; })) });
    S.push({ name: "型號彙總", rows: [["編號", "元件", "品牌", "型號", "數量"]].concat(aggData().map(function (r) { return [r.nos.join(", "), r.nm, r.brand || "", r.model || "", r.qty]; })) });
    var pipes=window.pipeSheet();if(pipes.length>1)S.push({name:"配管明細",rows:pipes});
    if (Z) {
      var A = Z.rows(), P = Z.bar(), lb = window.__sim.labels();
      if (A.length) S.push({ name: "選型", rows: [["代號","元件","缸徑 mm","桿徑 mm","行程 mm","次/分","氣源 bar","理論推力 N","理論拉力 N","負載 kg","行程時間 s","行程流量估值 Nl/min","閥需要 Qn Nl/min","分支管徑","建議缸徑","緩衝估算","A 上限 bar","B 上限 bar","負載率上限 %","說明"]].concat(A.map(function (x) {
        var c=x.c,k=Z.calc(c),r=x.r,p=designPressure(c,P),f=Z.force(c,P),kg=(c.props.load||{}).kg;
        var base=[lb[c.id],SYM[c.type].nm,k.bore,k.rod,k.stroke,k.cpm,P];
        if(r.unrated)return base.concat(["","",kg==null?"":kg,r.T,"","","","","","","","",r.note]);
        return base.concat([f.push?r1(f.push):"",f.pull?r1(f.pull):"",kg==null?"":kg,r.T,Math.ceil(r.q),Math.ceil(r.qn),r.od?"φ"+r.od:"φ12 以上",r.bore>0?"φ"+r.bore:r.bore===-1?"超過 φ200":"",r.cush||"",p.push,__sim.ACTS[c.type]===2?p.pull:"",loadLimit(c),r.note||"初估，未扣背壓、摩擦與彈簧力"]);
      })) });
    }
    if (V) {
      var io = V.ioRows(); if (io.length) S.push({ name: "IO 點位", rows: [["類別", "位址", "編號", "標籤", "點位", "動作", "型號", "備註"]].concat(io.map(function (r) { return [r.kind === "Y" ? "輸出" : r.kind === "X" ? "輸入" : "類比輸出", r.addr, r.no || "", r.tag, r.what, r.auto, r.model, r.memo]; })) });
      var sf=window.safeSheet();if(sf.length>1)S.push({name:"斷電斷氣狀態",rows:sf});
    }
    return S;
  }
  function empty() { if (state.comps.length) return false; uiAlert("圖面是空的，沒有東西可以匯出"); return true; }
  function doDXF() { if (empty()) return; try { if (window.__sim && window.__sim.S.on) window.__sim.stop(); } catch (e) {} showTab("draw"); var d = buildDXF(); if (d) save(expName() + ".dxf", d.dxf, "application/dxf"); }
  function doXLSX() { if (empty()) return; save((state.meta.name || "氣壓迴路") + "_明細與選型.xlsx", buildXLSX(book()), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"); }

  function item(after, id, txt, fn) { var a = $(after), b = document.createElement("button"); b.className = "ddi"; b.id = id; b.textContent = txt; a.parentNode.insertBefore(b, a.nextSibling); b.addEventListener("click", fn); return b; }
  item("b-svg", "b-dxf180", "匯出 DXF（CAD）", doDXF); item("b-dxf180", "b-xlsx180m", "匯出 Excel", doXLSX);
  ["b-csv", "b-io-csv"].forEach(function (id, i) { var a = $(id), b = document.createElement("button"); b.className = "btn"; b.id = "b-xlsx180" + i; b.textContent = "匯出 Excel（全部表格）"; a.parentNode.insertBefore(b, a.nextSibling); b.addEventListener("click", doXLSX); });
  window.__exp180 = { dxf: buildDXF, xlsx: function () { return buildXLSX(book()); }, pathPolys: pathPolys };
})();
