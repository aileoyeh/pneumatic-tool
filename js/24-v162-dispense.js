/* ===== v1.6.2：膠水、點膠、灌膠系統元件（分類「點膠元件」） =====
   畫法依 ISO 1219-1／JIS B 0125-1：泵＝圓＋實心三角（指向出口），馬達驅動＝圓內 M，
   液體過濾＝菱形＋虛線，加熱＝菱形內實心三角朝內。膠路接口：1＝入口、2＝出口、A／B＝雙液、X＝氣控。 */
(function () {
  "use strict";
  var K = "#2C2C2B", CAT = "點膠元件";
  function F(g, d) { return el("path", { d: d, fill: K, stroke: K, "stroke-width": 1, "stroke-linejoin": "round" }, g); }
  function W(g, d, sw) { return el("path", { d: d, fill: "#fff", stroke: K, "stroke-width": sw || 1.4, "stroke-linejoin": "round" }, g); }
  function D(g, x1, y1, x2, y2) { return el("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: K, "stroke-width": 1.1, "stroke-dasharray": "3 2.5" }, g); }
  function mot(g, cx, cy, r) { C(g, cx, cy, r); var t = T(g, cx, cy + 4, "M", 11); t.setAttribute("text-anchor", "middle"); t.setAttribute("font-weight", "700"); t.setAttribute("pointer-events", "none"); }
  function lab(g, x, y, s, sz) { var t = T(g, x, y, s, sz || 8); t.setAttribute("font-size", sz || 8); t.setAttribute("fill", "#9B9891"); t.setAttribute("pointer-events", "none"); t.setAttribute("text-anchor", "middle"); return t; }
  function helix(g, x, y1, y2, a) { var n = Math.max(3, Math.round((y2 - y1) / 7)), d = (y2 - y1) / n, s = "M" + x + "," + y1; for (var i = 0; i < n; i++) s += " L" + (x + (i % 2 ? -a : a)) + "," + (y1 + d * (i + .5)) + " L" + x + "," + (y1 + d * (i + 1)); P(g, s); }
  function pump(g, cx, cy, r, dir) {   /* 泵：圓＋實心三角指向出口；dir: "u" 上、"r" 右 */
    C(g, cx, cy, r);
    if (dir === "r") F(g, "M" + (cx + r) + "," + cy + " L" + (cx + r - 9) + "," + (cy - 5.5) + " L" + (cx + r - 9) + "," + (cy + 5.5) + " Z");
    else F(g, "M" + cx + "," + (cy - r) + " L" + (cx - 5.5) + "," + (cy - r + 9) + " L" + (cx + 5.5) + "," + (cy - r + 9) + " Z");
  }
  /* 「膠桶」取代原本的「壓力桶」：元件庫不再列出，舊圖面照常顯示 */
  if (SYM.ptank) SYM.ptank.hidden = 1;
  function add(k, o) { o.cat = CAT; o.no = 1; SYM[k] = o; }

  /* 1. 螺桿閥（Auger valve）：馬達驅動螺桿，定量擠出 */
  add("augerv", { nm: "螺桿閥", ds: "auger valve 螺桿式點膠閥（馬達驅動、定量）", w: 60, h: 92,
    draw: function (g) {
      mot(g, 30, 11, 10); L(g, 30, 21, 30, 26, 1.6);
      R(g, 16, 26, 28, 44); helix(g, 30, 30, 66, 7);
      L(g, 0, 40, 16, 40);
      W(g, "M20,70 L40,70 L33,80 L27,80 Z", 1.3); L(g, 30, 80, 30, 92, 1.4);
    },
    ports: function () { return [{ id: "1", x: 0, y: 40 }, { id: "2", x: 30, y: 92 }]; } });

  /* 2. 氣動球閥：球閥本體＋氣動執行器（單動、彈簧復歸） */
  add("ballv_a", { nm: "氣動球閥", ds: "pneumatic ball valve 氣動開關閥，膠路開關、桶底出料", w: 64, h: 56,
    draw: function (g) {
      L(g, 0, 44, 18, 44); W(g, "M18,34 L32,44 L18,54 Z"); W(g, "M46,34 L32,44 L46,54 Z"); C(g, 32, 44, 3.5); L(g, 46, 44, 64, 44);
      L(g, 32, 40.5, 32, 26, 1.4);
      R(g, 18, 10, 28, 16); L(g, 22, 10, 22, 26, 1.2); P(g, "M38,12 L35,15 L41,18 L35,21 L41,24 L38,24");
      L(g, 18, 18, 8, 18); L(g, 8, 18, 8, 0); 
    },
    ports: function () { return [{ id: "1", x: 0, y: 44 }, { id: "2", x: 64, y: 44 }, { id: "X", x: 8, y: 0 }]; } });

  /* 3. 針頭 */
  add("needle", { nm: "針頭", ds: "點膠針頭（金屬／塑膠／斜口），規格寫在型號，如 22G", w: 20, h: 46,
    draw: function (g) { L(g, 10, 0, 10, 4); W(g, "M3,4 L17,4 L17,12 L13,20 L7,20 L3,12 Z", 1.3); L(g, 10, 20, 10, 44, 1.8); L(g, 8, 44, 12, 44, 1.2); },
    ports: function () { return [{ id: "1", x: 10, y: 0 }]; } });

  /* 4. 靜態混合管：A、B 兩液進，混合後出 */
  add("smixer", { nm: "靜態混合管", ds: "static mixer 雙液靜態混合管（AB 膠）", w: 40, h: 96,
    draw: function (g) {
      L(g, 10, 0, 10, 10); L(g, 30, 0, 30, 10); lab(g, 5, 8, "A", 7.5); lab(g, 35, 8, "B", 7.5);
      R(g, 4, 10, 32, 10);
      R(g, 12, 20, 16, 56);
      for (var i = 0; i < 7; i++) { var y = 23 + i * 7.5; L(g, 13, i % 2 ? y + 6 : y, 27, i % 2 ? y : y + 6, 1.1); }
      W(g, "M12,76 L28,76 L22,86 L18,86 Z", 1.2); L(g, 20, 86, 20, 96, 1.4);
    },
    ports: function () { return [{ id: "A", x: 10, y: 0 }, { id: "B", x: 30, y: 0 }, { id: "2", x: 20, y: 96 }]; } });

  /* 5. 齒輪泵（計量泵）：泵＋兩個齒輪＋馬達 */
  add("gearpump", { nm: "齒輪泵", ds: "gear pump 齒輪計量泵（馬達驅動、定量供膠）", w: 76, h: 60,
    draw: function (g) {
      L(g, 36, 0, 36, 12); pump(g, 36, 30, 18, "u"); C(g, 30, 33, 5.5); C(g, 42, 33, 5.5); L(g, 36, 48, 36, 60);
      mot(g, 64, 30, 10);
    },
    ports: function () { return [{ id: "1", x: 36, y: 60 }, { id: "2", x: 36, y: 0 }]; } });

  /* 6. 螺桿泵（單軸偏心螺桿泵／漸進腔泵）：高黏度、含填料膠 */
  add("screwpump", { nm: "螺桿泵", ds: "progressive cavity pump 單螺桿泵，高黏度、含填料膠定量輸送", w: 96, h: 44,
    draw: function (g) {
      L(g, 0, 22, 14, 22); R(g, 14, 10, 52, 24);
      var s = "M18,22"; for (var i = 0; i < 6; i++) s += " Q" + (22 + i * 8) + "," + (i % 2 ? 30 : 14) + " " + (26 + i * 8) + ",22"; P(g, s);
      F(g, "M66,22 L58,17 L58,27 Z"); L(g, 66, 22, 70, 22); L(g, 70, 22, 70, 44);
      L(g, 66, 16, 76, 16, 1.6); C(g, 86, 16, 10); var t = T(g, 86, 20, "M", 11); t.setAttribute("text-anchor", "middle"); t.setAttribute("font-weight", "700"); t.setAttribute("pointer-events", "none");
    },
    ports: function () { return [{ id: "1", x: 0, y: 22 }, { id: "2", x: 70, y: 44 }]; } });

  /* 9. 柱塞計量缸：單次定量（灌膠計量） */
  add("meterc", { nm: "柱塞計量缸", ds: "metering cylinder 柱塞式計量，單次定量吐出", w: 96, h: 40,
    draw: function (g) {
      R(g, 4, 8, 64, 24); L(g, 30, 8, 30, 32, 2.2); L(g, 30, 20, 76, 20, 2);
      C(g, 86, 20, 10); var t = T(g, 86, 24, "M", 11); t.setAttribute("text-anchor", "middle"); t.setAttribute("font-weight", "700"); t.setAttribute("pointer-events", "none");
      L(g, 12, 32, 12, 40);
    },
    ports: function () { return [{ id: "1", x: 12, y: 40 }]; } });

  /* 膠桶上方三個口：P 正壓、R 洩壓、G 錶頭；側邊：V 負壓、2 抽料 */
  function tankPorts(g, xs, top, w) {
    var nm = [["P", "正壓"], ["R", "洩壓"], ["G", "錶頭"]];
    xs.forEach(function (x, i) { L(g, x, 0, x, top); lab(g, x, top + 9, nm[i][1], 6); });
  }
  /* 膠桶 */
  add("gtank", { nm: "膠桶", ds: "glue tank 壓力膠桶：上方正壓、洩壓、錶頭，側邊負壓、抽料（相鄰），下方出料", w: 80, h: 96,
    draw: function (g) {
      el("rect", { x: 8, y: 10, width: 64, height: 76, rx: 8, fill: "none", stroke: K, "stroke-width": 1.5 }, g);
      tankPorts(g, [20, 40, 60], 10);
      L(g, 0, 30, 8, 30); lab(g, 20, 33, "負壓", 6);
      L(g, 0, 44, 8, 44); lab(g, 20, 47, "抽料", 6);
      L(g, 12, 56, 68, 56, 0.9); lab(g, 40, 74, "膠", 9);
      L(g, 40, 86, 40, 96, 1.4); lab(g, 40, 82, "出料", 6);
    },
    ports: function () { return [{ id: "P", x: 20, y: 0 }, { id: "R", x: 40, y: 0 }, { id: "G", x: 60, y: 0 }, { id: "V", x: 0, y: 30 }, { id: "S", x: 0, y: 44 }, { id: "2", x: 40, y: 96 }]; } });

  /* 馬達膠桶（攪拌、可抽真空脫泡） */
  add("mixtank", { nm: "馬達膠桶", ds: "agitator tank 馬達攪拌膠桶：上方正壓、洩壓、錶頭，側邊負壓、抽料（相鄰），下方出料", w: 96, h: 112,
    draw: function (g) {
      mot(g, 48, 12, 10);
      el("rect", { x: 8, y: 26, width: 80, height: 76, rx: 8, fill: "none", stroke: K, "stroke-width": 1.5 }, g);
      [[16, "P", "正壓"], [34, "R", "洩壓"], [80, "G", "錶頭"]].forEach(function (a) { L(g, a[0], 0, a[0], 26); lab(g, a[0], 35, a[2], 6); });
      L(g, 48, 22, 48, 86, 1.6); L(g, 36, 86, 60, 86, 2); L(g, 36, 76, 60, 76, 2);
      L(g, 0, 46, 8, 46); lab(g, 20, 49, "負壓", 6);
      L(g, 0, 60, 8, 60); lab(g, 20, 63, "抽料", 6);
      L(g, 48, 102, 48, 112, 1.4); lab(g, 66, 98, "出料", 6);
    },
    ports: function () { return [{ id: "P", x: 16, y: 0 }, { id: "R", x: 34, y: 0 }, { id: "G", x: 80, y: 0 }, { id: "V", x: 0, y: 46 }, { id: "S", x: 0, y: 60 }, { id: "2", x: 48, y: 112 }]; } });

  /* 雙液混合閥：A、B 入口，出口兩個接點（間距 20）剛好對上靜態混合管的 A、B */
  add("abvalve", { nm: "雙液混合閥", ds: "2K dispensing valve AB 雙液吐出閥，出口 2 個接點直接接靜態混合管", w: 72, h: 72,
    draw: function (g) {
      R(g, 22, 6, 28, 14); L(g, 36, 0, 36, 6);
      R(g, 16, 20, 40, 38); L(g, 0, 30, 16, 30); L(g, 72, 30, 56, 30); lab(g, 7, 26, "A", 7.5); lab(g, 65, 26, "B", 7.5);
      L(g, 26, 20, 26, 72, 1.4); L(g, 46, 20, 46, 72, 1.4);
    },
    ports: function () { return [{ id: "A", x: 0, y: 30 }, { id: "B", x: 72, y: 30 }, { id: "X", x: 36, y: 0 }, { id: "A2", x: 26, y: 72 }, { id: "B2", x: 46, y: 72 }]; } });

  /* 雙液螺桿閥：兩組馬達＋螺桿，出口兩個接點（間距 20）對上靜態混合管 */
  add("augerv2", { nm: "雙液螺桿閥", ds: "2K auger valve 雙液螺桿閥（兩組馬達定量），出口接靜態混合管", w: 76, h: 96,
    draw: function (g) {
      mot(g, 28, 14, 7.5); mot(g, 48, 14, 7.5);
      L(g, 28, 21.5, 28, 38, 1.6); L(g, 48, 21.5, 48, 38, 1.6);
      R(g, 16, 38, 44, 40); L(g, 38, 38, 38, 78, 1.1);
      helix(g, 28, 42, 74, 6); helix(g, 48, 42, 74, 6);
      L(g, 0, 50, 16, 50); L(g, 76, 50, 60, 50); lab(g, 7, 46, "A", 7.5); lab(g, 69, 46, "B", 7.5);
      L(g, 28, 78, 28, 96, 1.4); L(g, 48, 78, 48, 96, 1.4);
    },
    ports: function () { return [{ id: "A", x: 0, y: 50 }, { id: "B", x: 76, y: 50 }, { id: "A2", x: 28, y: 96 }, { id: "B2", x: 48, y: 96 }]; } });

  /* 11. 噴射閥（非接觸點膠） */
  add("jetv", { nm: "噴射閥", ds: "jet valve 壓電／氣動噴射閥，非接觸高速點膠", w: 56, h: 78,
    draw: function (g) {
      R(g, 14, 4, 28, 16); P(g, "M18,12 L22,8 L26,16 L30,8 L34,16 L38,12"); L(g, 0, 34, 12, 34);
      R(g, 12, 22, 32, 30); L(g, 28, 22, 28, 50, 1.8);
      W(g, "M18,54 L38,54 L30,62 L26,62 Z", 1.3);
      [66, 71, 76].forEach(function (y) { el("circle", { cx: 28, cy: y, r: 1.6, fill: K }, g); });
    },
    ports: function () { return [{ id: "1", x: 0, y: 34 }]; } });

  /* 12. 膠用過濾器 */
  add("lfilter", { nm: "膠用過濾器", ds: "liquid filter 膠路過濾器（濾除顆粒、膠渣）", w: 48, h: 36,
    draw: function (g) { L(g, 0, 18, 12, 18); W(g, "M12,18 L24,4 L36,18 L24,32 Z"); D(g, 24, 4, 24, 32); L(g, 36, 18, 48, 18); },
    ports: function () { return [{ id: "1", x: 0, y: 18 }, { id: "2", x: 48, y: 18 }]; } });

  /* 13. 加熱器（膠管／膠桶加溫） */
  add("heater", { nm: "加熱器", ds: "heater 膠路加熱（降低黏度）", w: 48, h: 36,
    draw: function (g) {
      L(g, 0, 18, 12, 18); W(g, "M12,18 L24,4 L36,18 L24,32 Z"); L(g, 12, 18, 36, 18, 1.1);
      F(g, "M24,6 L20.5,12 L27.5,12 Z"); F(g, "M24,30 L20.5,24 L27.5,24 Z"); L(g, 36, 18, 48, 18);
    },
    ports: function () { return [{ id: "1", x: 0, y: 18 }, { id: "2", x: 48, y: 18 }]; } });

  /* 15. 流量計 */
  add("lflowm", { nm: "流量計", ds: "flow meter 膠路流量計（齒輪式）", w: 48, h: 36,
    draw: function (g) { L(g, 0, 18, 10, 18); C(g, 24, 18, 14); C(g, 19, 18, 4.5); C(g, 29, 18, 4.5); AR(g, 14, 30, 34, 6); L(g, 38, 18, 48, 18); },
    ports: function () { return [{ id: "1", x: 0, y: 18 }, { id: "2", x: 48, y: 18 }]; } });

  /* 16. 背壓／回流閥 */
  add("bpr", { nm: "背壓閥 回流", ds: "back pressure valve 維持膠路壓力，多餘膠回流", w: 48, h: 48,
    draw: function (g) {
      R(g, 10, 8, 24, 24); L(g, 22, 0, 22, 8); L(g, 22, 32, 22, 48); AR(g, 16, 28, 16, 12);
      P(g, "M34,20 L36,16 L39,24 L42,16 L44,20"); el("path", { d: "M22,4 L4,4 L4,20 L10,20", fill: "none", stroke: K, "stroke-width": 1.1, "stroke-dasharray": "3 2.5" }, g);
    },
    ports: function () { return [{ id: "1", x: 22, y: 0 }, { id: "2", x: 22, y: 48 }]; } });

  /* 膠路接口也能在模擬中互通（不參與氣路計算） */
  try { buildPalette(); } catch (e) {}
  try { render(); } catch (e) {}
})();
