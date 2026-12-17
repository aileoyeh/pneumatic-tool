/* ===== v1.6.1：氣壓符號改為 JIS B 0125-1（＝ISO 1219-1）正式畫法 =====
   只改圖形，元件大小與接口位置不變，舊圖面、模組庫可以直接沿用。
   - 過濾器：菱形＋垂直虛線（濾芯），下方橫線＋排水（手動／自動 V）
   - 潤滑器：菱形＋垂直實線
   - 調壓閥：方框＋流向箭頭、可調彈簧、出口回授虛線（引導線）
   - 壓力錶／真空錶：圓＋指針箭頭
   - 消音器：方框內左右交錯短線＋排氣三角
   - 真空產生器：方框內噴嘴（上下圓弧），排氣三角
   - 吸盤：杯形（梯形）
   - 儲氣罐：膠囊形；乾燥機：菱形＋上下橫線；自動排水器：菱形＋橫線＋V
   - 快速排氣閥、雙壓閥、安全閥、壓力開關、真空泵：改為 JIS 畫法
*/
(function () {
  "use strict";
  var DK = "#111";
  function DL(g, x1, y1, x2, y2) { return el("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: DK, "stroke-width": 1.2, "stroke-dasharray": "3 2.5", fill: "none" }, g); }
  function dia(g, cx, cy, hw, hh) { return P(g, "M" + (cx - hw) + "," + cy + " L" + cx + "," + (cy - hh) + " L" + (cx + hw) + "," + cy + " L" + cx + "," + (cy + hh) + " Z"); }
  function hw(cx, cy, w, h, y) { return w * (1 - Math.abs(y - cy) / h); }   /* 菱形在高度 y 的半寬 */
  /* 過濾器：drain = "m" 手動排水、"a" 自動排水、"" 無 */
  function filt(g, cx, cy, w, h, drain, two) {
    dia(g, cx, cy, w, h);
    var yy = cy + h * 0.5, half = hw(cx, cy, w, h, yy);
    var top = cy - h;
    if (two) { var o = w * 0.22; DL(g, cx - o, top + h * (o / w), cx - o, drain ? yy : cy + h - h * (o / w)); DL(g, cx + o, top + h * (o / w), cx + o, drain ? yy : cy + h - h * (o / w)); }
    else DL(g, cx, top, cx, drain ? yy : cy + h);
    if (drain) {
      L(g, cx - half, yy, cx + half, yy, 1.3);
      if (drain === "a") P(g, "M" + (cx - half * 0.55) + "," + yy + " L" + cx + "," + (yy + half * 0.7) + " L" + (cx + half * 0.55) + "," + yy);
    }
  }
  function lub(g, cx, cy, w, h) { dia(g, cx, cy, w, h); L(g, cx, cy - h, cx, cy + h * 0.45, 1.3); }
  function mano(g, cx, cy, r, vac) {
    C(g, cx, cy, r);
    if (vac) AR(g, cx - r * 0.55, cy - r * 0.55, cx + r * 0.6, cy + r * 0.6);
    else AR(g, cx - r * 0.55, cy + r * 0.55, cx + r * 0.6, cy - r * 0.6);
  }
  function sprV(g, x, y1, y2) {   /* 垂直彈簧 */
    var n = 4, d = (y2 - y1) / n, s = "M" + x + "," + y1;
    for (var i = 0; i < n; i++) s += " L" + (x + (i % 2 ? -4 : 4)) + "," + (y1 + d * (i + 0.5)) ;
    s += " L" + x + "," + y2; P(g, s);
  }
  function adj(g, x1, y1, x2, y2) {   /* 可調斜箭頭（細線＋小箭頭） */
    L(g, x1, y1, x2, y2, 1.1); var a = Math.atan2(y2 - y1, x2 - x1), k = 4;
    el("path", { d: "M" + x2 + "," + y2 + " L" + (x2 - k * Math.cos(a - 0.45)) + "," + (y2 - k * Math.sin(a - 0.45)) + " L" + (x2 - k * Math.cos(a + 0.45)) + "," + (y2 - k * Math.sin(a + 0.45)) + " Z", fill: DK, stroke: "none" }, g);
  }
  /* 調壓閥本體：方框＋流向箭頭＋下方可調彈簧＋出口回授虛線 */
  function reg(g, x, y, w, h, fy, spr, pil) {
    R(g, x, y, w, h);
    AR(g, x + 3, fy, x + w - 3, fy);
    if (spr) { L(g, spr[0], y + h, spr[0], spr[1]); sprV(g, spr[0], spr[1], spr[2]); adj(g, spr[0] - 8, spr[2], spr[0] + 9, spr[1] - 2); }
    if (pil) { var s = "M" + pil[0][0] + "," + pil[0][1]; for (var i = 1; i < pil.length; i++) s += " L" + pil[i][0] + "," + pil[i][1]; el("path", { d: s, fill: "none", stroke: DK, "stroke-width": 1.2, "stroke-dasharray": "3 2.5" }, g); }
  }
  function tri(g, d) { return el("path", { d: d, fill: "#fff", stroke: DK, "stroke-width": 1.5, "stroke-linejoin": "round" }, g); }

  function set(k, f) { if (SYM[k]) SYM[k].draw = f; }

  /* ---- 氣源處理 ---- */
  set("filter", function (g) { L(g, 0, 18, 12, 18); filt(g, 24, 18, 12, 14, "m"); L(g, 24, 32, 24, 35); L(g, 36, 18, 48, 18); });
  set("lubricator", function (g) { L(g, 0, 18, 12, 18); lub(g, 24, 18, 12, 14); L(g, 36, 18, 48, 18); });
  set("aff", function (g) { L(g, 0, 22, 6, 22); filt(g, 22, 22, 16, 18, "a"); L(g, 22, 40, 22, 46); L(g, 38, 22, 44, 22); });
  set("afm", function (g) { L(g, 0, 22, 6, 22); filt(g, 22, 22, 16, 18, "a", true); L(g, 22, 40, 22, 44); L(g, 38, 22, 44, 22); });
  set("drain", function (g) { L(g, 15, 0, 15, 4); dia(g, 15, 18, 12, 14); var yy = 25, h2 = hw(15, 18, 12, 14, yy); L(g, 15 - h2, yy, 15 + h2, yy, 1.3); P(g, "M" + (15 - h2 * 0.55) + "," + yy + " L15," + (yy + h2 * 0.7) + " L" + (15 + h2 * 0.55) + "," + yy); L(g, 15, 32, 15, 38); });
  set("dryer", function (g) { L(g, 0, 22, 8, 22); dia(g, 24, 22, 16, 16); L(g, 16, 14, 32, 14, 1.3); L(g, 16, 30, 32, 30, 1.3); L(g, 40, 22, 48, 22); });
  set("tank", function (g) { el("rect", { x: 4, y: 10, width: 56, height: 22, rx: 11, ry: 11, fill: "none", stroke: DK, "stroke-width": 1.5 }, g); L(g, 16, 10, 16, 2); L(g, 48, 10, 48, 2); });
  set("gauge", function (g) { mano(g, 16, 12, 11); L(g, 16, 23, 16, 34); });
  set("vac_gauge", function (g) { mano(g, 18, 16, 14, true); L(g, 18, 30, 18, 44); });
  set("regulator", function (g) {
    L(g, 0, 32, 16, 32); reg(g, 16, 20, 28, 24, 32, [30, 45, 52], [[49, 32], [49, 14], [40, 14], [40, 20]]);
    mano(g, 30, 10, 7); L(g, 30, 17, 30, 20); L(g, 44, 32, 60, 32);
  });
  set("regline", function (g) { L(g, 0, 22, 14, 22); reg(g, 14, 6, 32, 32, 22, [30, 39, 44], [[52, 22], [52, 2], [38, 2], [38, 6]]); L(g, 46, 22, 60, 22); });
  set("fr2", function (g) {
    R(g, 0, 0, 88, 56, 1); L(g, 0, 30, 10, 30); filt(g, 22, 30, 12, 16, "m"); L(g, 34, 30, 46, 30);
    reg(g, 46, 18, 26, 24, 30, [59, 43, 52], [[78, 30], [78, 12], [68, 12], [68, 18]]);
    mano(g, 57, 9, 6); L(g, 57, 15, 57, 18); L(g, 72, 30, 88, 30);
  });
  set("frl", function (g) {
    R(g, 0, 0, 124, 56, 1); L(g, 0, 30, 10, 30); filt(g, 22, 30, 12, 16, "m"); L(g, 34, 30, 46, 30);
    reg(g, 46, 18, 26, 24, 30, [59, 43, 52], [[78, 30], [78, 12], [68, 12], [68, 18]]);
    mano(g, 57, 9, 6); L(g, 57, 15, 57, 18); L(g, 72, 30, 84, 30);
    lub(g, 96, 30, 12, 16); L(g, 108, 30, 124, 30);
  });
  set("frl_e", function (g, c) {
    R(g, 2, 6, 168, 52, 1); L(g, 0, 32, 12, 32); filt(g, 24, 32, 12, 14, "a"); L(g, 24, 46, 24, 64); tri(g, "M18,64 L30,64 L24,70 Z");
    L(g, 36, 32, 48, 32); reg(g, 48, 20, 26, 24, 32, null, null);
    L(g, 61, 44, 61, 47); sprV(g, 61, 47, 56); adj(g, 54, 56, 69, 46); mano(g, 59, 11, 5); L(g, 59, 16, 59, 20);
    L(g, 74, 32, 86, 32); R(g, 86, 20, 24, 24); R(g, 110, 20, 24, 24); AR(g, 92, 42, 98, 24); blockT(g, 122, 32, 1); solen(g, 134, 20); sprH(g, 82, 26, -1);
    R(g, 140, 18, 20, 20); L(g, 140, 38, 160, 18, 1.2); tri(g, "M146,38 L154,38 L150,33 Z"); L(g, 134, 32, 140, 32); L(g, 160, 28, 172, 28); L(g, 160, 28, 160, 32);
    var tm = (c && c.props && c.props.term) || "X39"; var tt = el("text", { x: 110, y: 14, "font-size": 9, "font-family": "Arial", "text-anchor": "middle", fill: "#E56458" }, g); tt.textContent = tm;
  });

  /* ---- 閥類 ---- */
  set("silencer_v", function (g) { L(g, 12, 0, 12, 8); R(g, 4, 8, 16, 20); L(g, 4, 13, 11, 13, 1.2); L(g, 20, 18, 13, 18, 1.2); L(g, 4, 23, 11, 23, 1.2); tri(g, "M6,28 L18,28 L12,37 Z"); });
  set("silencer", function (g) { L(g, 0, 12, 8, 12); R(g, 8, 4, 20, 16); L(g, 13, 4, 13, 11, 1.2); L(g, 18, 20, 18, 13, 1.2); L(g, 23, 4, 23, 11, 1.2); tri(g, "M28,6 L37,12 L28,18 Z"); });
  set("qexh", function (g) {
    R(g, 10, 6, 36, 22); L(g, 0, 17, 13, 17); P(g, "M18,11 L13,17 L18,23"); C(g, 21, 17, 4); L(g, 25, 17, 56, 17);
    el("circle", { cx: 30, cy: 17, r: 1.8, fill: DK }, g); L(g, 30, 17, 30, 36); tri(g, "M24,36 L36,36 L30,43 Z");
    T(g, 5, 13, "1", 7); T(g, 52, 13, "2", 7);
  });
  set("twop", function (g) {
    R(g, 6, 12, 48, 16); L(g, 0, 20, 6, 20); L(g, 54, 20, 60, 20);
    L(g, 14, 14, 14, 26); L(g, 46, 14, 46, 26); L(g, 18, 18, 42, 18, 1.3); L(g, 18, 22, 42, 22, 1.3); L(g, 18, 15, 18, 25); L(g, 42, 15, 42, 25);
    L(g, 30, 18, 30, 0); T(g, 35, 8, "2", 7);
  });
  set("relief", function (g) {
    R(g, 8, 8, 24, 24); L(g, 20, 32, 20, 44); AR(g, 14, 29, 14, 11); L(g, 20, 8, 20, 4); tri(g, "M15,4 L25,4 L20,0 Z");
    P(g, "M32,20 L34,16 L37,24 L40,16 L42,20"); adj(g, 32, 26, 43, 12);
    el("path", { d: "M20,38 L3,38 L3,20 L8,20", fill: "none", stroke: DK, "stroke-width": 1.2, "stroke-dasharray": "3 2.5" }, g);
  });

  /* ---- 真空 ---- */
  set("vac_gen", function (g) {
    R(g, 4, 4, 48, 26); L(g, 0, 16, 52, 16, 1.3); P(g, "M25,9 Q32,14 39,9"); P(g, "M25,25 Q32,20 39,25"); L(g, 32, 22.5, 32, 44);
    L(g, 52, 16, 55, 16); tri(g, "M55,10.5 L64,16 L55,21.5 Z"); T(g, 41, 42, "V", 7);
  });
  set("pad", function (g) { L(g, 20, 0, 20, 9); R(g, 13, 9, 14, 5); P(g, "M13,14 L4,24 L36,24 L27,14"); });
  set("pad_bel", function (g) { L(g, 20, 0, 20, 5); R(g, 13, 5, 14, 4); P(g, "M13,9 L10,12 L13,15 L10,18 L13,21 M27,9 L30,12 L27,15 L30,18 L27,21"); P(g, "M13,21 L4,29 L36,29 L27,21"); });
  set("vac_pump", function (g) { C(g, 22, 20, 16); P(g, "M22,4 L12.6,33 M22,4 L31.4,33"); L(g, 0, 17, 6, 17, 1.2); L(g, 0, 23, 6, 23, 1.2); L(g, 22, 36, 22, 50); T(g, 27, 48, "V", 7); });

  /* ---- 壓力開關：方框＋斜線＋訊號輸入三角＋接點 ---- */
  function psw(g, x, y, w, h, px, py) {
    R(g, x, y, w, h); L(g, x, y + h, x + w, y, 1.2);
    tri(g, "M" + (px - 4) + "," + (y + h + 5) + " L" + (px + 4) + "," + (y + h + 5) + " L" + px + "," + (y + h) + " Z");
    var cx = x + w * 0.62, cy = y + h * 0.72;
    el("circle", { cx: cx - 5, cy: cy, r: 1.5, fill: DK }, g); el("circle", { cx: cx + 5, cy: cy, r: 1.5, fill: DK }, g); L(g, cx - 5, cy, cx + 4, cy - 6, 1.3);
    L(g, px, y + h + 5, px, py);
  }
  set("psw_e", function (g) { psw(g, 6, 2, 32, 24, 22, 36); });
  set("vac_sw", function (g) { psw(g, 2, 0, 34, 30, 19, 46); T(g, 9, 9, "−", 8); });

  try { buildPalette(); } catch (e) {}
  try { render(); } catch (e) {}
})();
