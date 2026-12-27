/* ===== v2.0.0 文字畫圖：打一段說明，挑出對應的迴路模組，組成一張接好管的圖，並試跑動作順序 =====
   文字 → 規格（spec）→ 圖。規格有三種來源：內建規則（離線）、claude.ai 網頁版的 AI、從別的 AI 貼回來的答案。
   圖一律由模組庫組成，AI 只挑模組和排順序，不會自己畫線。
   spec = { name, supply: "basic|clean|full", units: [{ m: "V01", name: "Z 升降", kg, dir: "h|vu|vd", bore, stroke, t }], seq: "..." } */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function mods() { return window.MODLIB.mods.filter(function (m) { return !/^(S|M)\d/.test(m.id) && m.id !== "X03"; }); }
  function mod(id) { return mods().filter(function (m) { return m.id === id; })[0]; }
  var SUPN = { basic: "基本（三點組合）", clean: "潔淨（過濾調壓＋油霧分離）", full: "完整（關斷、緩啟動、殘壓釋放、壓力監控）" };

  /* =====================================================================
     1. 組圖：主管路在下方一條，每個迴路排在上面，用三通接下來
     ===================================================================== */
  var SUP = /^(s\d+\w*|t\d+|e\d+\w*)$/, cache = {};
  function branch(id) {
    if (cache[id]) return JSON.parse(cache[id]);
    var m = mod(id), keep = state, st = { schemaVersion: 2, meta: { sym190: 0 }, comps: m.c.map(function (a) { var p = { brand: "", model: "", tag: a[6] || "", station: "", accessories: [] }; if (a[7]) for (var k in a[7]) p[k] = a[7][k]; return { id: a[0], type: a[1], x: a[2], y: a[3], rot: a[4], mir: !!a[5], props: p }; }),
      wires: m.w.map(function (a, i) { var w = { id: "w" + i, from: a[0], to: a[1], dia: a[2] }; if (a[3] && a[3].length) { w.route = []; for (var j = 0; j < a[3].length; j += 2) w.route.push({ x: a[3][j], y: a[3][j + 1] }); } if (a[4]) w.color = a[4]; return w; }), buses: [], groups: [], notes: [], docks: [] };
    if (window.__mig190) window.__mig190(st);
    var isS = function (r) { return SUP.test(String(r).split(".")[0]); }, inl = [];
    try {
      state = st;
      st.wires.forEach(function (w) {
        var a = isS(w.from), b = isS(w.to); if (a === b) return;
        var P = wirePts(w).map(function (q) { return [q[0], q[1]]; }); if (b) P.reverse();
        var y0 = P[0][1], k = 0; P.forEach(function (q, i) { if (i < P.length - 1 && q[1] >= y0 - 24) k = i; });
        inl.push({ to: a ? w.to : w.from, x: P[k][0], r: P.slice(k + 1, -1), dia: w.dia });
      });
    } finally { state = keep; }
    st.comps = st.comps.filter(function (c) { return !isS(c.id); }); st.wires = st.wires.filter(function (w) { return !isS(w.from) && !isS(w.to); });
    var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; st.comps.forEach(function (c) { var s = sizeOf(c), r = (c.rot || 0) % 180, w = r ? s.h : s.w, h = r ? s.w : s.h, cx = c.x + s.w / 2, cy = c.y + s.h / 2; x1 = Math.min(x1, cx - w / 2); x2 = Math.max(x2, cx + w / 2 + (c.type === "note" ? 0 : 34)); y1 = Math.min(y1, cy - h / 2); y2 = Math.max(y2, cy + h / 2); });
    inl.forEach(function (n) { x1 = Math.min(x1, n.x - 18); x2 = Math.max(x2, n.x + 22); });
    cache[id] = JSON.stringify({ c: st.comps, w: st.wires, inl: inl, x1: x1, y1: y1, x2: x2, y2: y2 }); return JSON.parse(cache[id]);
  }
  function comp(id, type, x, y, rot, tag) { return { id: id, type: type, x: x, y: y, rot: rot || 0, mir: false, props: { brand: "", model: "", tag: tag || "", station: "", accessories: [] } }; }
  function compose(spec) {
    var C = [], W = [], B = spec.units.map(function (u) { return branch(u.m); }), H = Math.max.apply(null, B.map(function (b) { return b.y2 - b.y1; }).concat([120])), Y = 90 + H + 70, n = 0, used = {};
    function wire(a, b, d, r) { var w = { id: "w" + (++n), from: a, to: b, dia: d || "" }; if (r && r.length) w.route = r.map(function (q) { return { x: q[0], y: q[1] }; }); W.push(w); return w; }
    /* 氣源 */
    var last, x;
    C.push(comp("s1", "air_source", 30, Y - 12));
    if (spec.supply === "full") {
      C.push(comp("s2", "ballv", 110, Y - 18, 0, "V1"), comp("s3", "aff", 210, Y - 22, 0, "AF1"), comp("s4", "frl_e", 294, Y - 32, 0, "FR1"), comp("s5", "tee", 506, Y - 20, 180), comp("s5x", "psw_e", 502, Y - 82, 0, "PS1"));
      wire("s1.OUT", "s2.1", "φ8"); wire("s2.2", "s3.1", "φ8"); wire("s3.2", "s4.1", "φ8"); wire("s4.2", "s5.2", "φ8"); wire("s5.3", "s5x.1", "φ6"); last = "s5.1"; x = 600; used.PS1 = 1; used.V1 = 1; used.AF1 = 1;
    } else if (spec.supply === "clean") { C.push(comp("s2", "fr2", 110, Y - 30, 0, "FR1"), comp("s3", "afm", 238, Y - 22, 0, "AF1")); wire("s1.OUT", "s2.1", "φ8"); wire("s2.2", "s3.1", "φ8"); last = "s3.2"; x = 340; used.AF1 = 1; }
    else { C.push(comp("s2", "frl", 110, Y - 30, 0, "FR1")); wire("s1.OUT", "s2.1", "φ8"); last = "s2.2"; x = 290; }
    used.FR1 = 1;
    /* 迴路 */
    var drops = [];
    B.forEach(function (b, i) {
      var u = spec.units[i], pre = "u" + i + "_", dx = Math.round((x - b.x1) / 2) * 2, dy = Math.round((Y - 70 - b.y2) / 2) * 2, S = window.__sim, tg = b.c.filter(function (c) { return S.ACTS[c.type] && c.props.tag; });
      b.c.forEach(function (c) {
        c.id = pre + c.id; c.x += dx; c.y += dy; var t = String(c.props.tag || "").trim(), isA = !!S.ACTS[c.type];
        if (isA && u.name) t = tg.length < 2 ? (tg.length && !t ? "" : u.name) : t ? u.name + " " + t : "";
        if (isA && /^(cyl_|rodless$|gripper|rotary$|bellows$)/.test(c.type)) {
          var k = c.props.calc || (c.props.calc = { bore: 20, rod: 8, stroke: 100, cpm: 10, _d: 1 }); if (u.bore) { k.bore = u.bore; var bb = window.__sel180.BORE.filter(function (q) { return q[0] <= u.bore; }).pop(); if (bb) k.rod = bb[1]; delete k._d; } if (u.stroke) { k.stroke = u.stroke; delete k._d; }
          if (u.kg) c.props.load = { kg: u.kg, mt: u.dir || (/^(V|T04)/.test(u.m) ? (/^(V02|T04)/.test(u.m) ? "vu" : "vd") : "h") }; if (u.t) c.props.simT = u.t;
          if (u.kg && !u.bore) { var z = window.__sel180.size(c); if (z.bore > 0) { k.bore = z.bore; k.rod = z.rod; delete k._d; } }   /* 有負載沒寫缸徑：照選型助手選 */
        }
        if (t && c.type !== "note") { var g = t, m = /^(.*?)(\d+)$/.exec(t), q = 2; while (used[g.toUpperCase()]) g = m && !(isA && u.name) ? m[1] + (+m[2] + q++ - 1) : t + " " + q++; used[g.toUpperCase()] = 1; c.props.tag = g; }
        C.push(c);
      });
      b.w.forEach(function (w) { wire(pre + w.from, pre + w.to, w.dia, (w.route || []).map(function (q) { return [q.x + dx, q.y + dy]; })).color = w.color; });
      b.inl.forEach(function (l) { drops.push({ to: pre + l.to, x: l.x + dx, dia: l.dia || "", r: l.r.map(function (q) { return [q[0] + dx, q[1] + dy]; }) }); });
      x = b.x2 + dx + 60;
    });
    /* 主管三通，由左到右；太近的往右讓 */
    drops.sort(function (a, b) { return a.x - b.x; });
    drops.forEach(function (d, i) {
      if (i === drops.length - 1) { wire(last, d.to, "φ6", [[d.x, Y]].concat(d.r)); return; }
      var id = "t" + i; C.push(comp(id, "tee", d.x - 18, Y - 20, 180)); wire(last, id + ".2", "φ8"); wire(id + ".3", d.to, d.dia || "φ6", d.r); last = id + ".1";
    });
    W.forEach(function (w) { if (!w.color) delete w.color; });
    return { schemaVersion: 2, meta: { name: spec.name || "文字畫圖", dwg: "", ver: "", by: "", date: "", sym190: 1, simSeq: spec.seq || "", t2d: { units: spec.units, supply: spec.supply, seq: spec.seq || "", name: spec.name || "" } }, comps: C, wires: W, buses: [], groups: [], notes: [], docks: [], anns: [] };
  }

  /* =====================================================================
     2. 整理規格：不認得的模組拿掉、名稱不重複、順序對得上
     ===================================================================== */
  function num(v, a, b) { v = parseFloat(v); return v >= a && v <= b ? v : undefined; }
  function clean(s) { return String(s == null ? "" : s).replace(/[<>"'&`+＋\-－−.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 16); }
  function normalize(o) {
    if (!o || typeof o !== "object" || !Array.isArray(o.units)) throw "答案裡沒有迴路清單";
    var note = [], seen = {}, U = [];
    o.units.slice(0, 16).forEach(function (u) {
      var id = String((u && (u.m || u.module || u.id)) || "").toUpperCase().trim(), m = mod(id); if (!m) { note.push("模組「" + clean(id) + "」不存在，已略過"); return; }
      var nm = clean(u.name), b = nm || defName(id), k = 2; nm = b; while (seen[nm.replace(/\s/g, "").toUpperCase()]) nm = b + k++; seen[nm.replace(/\s/g, "").toUpperCase()] = 1;
      var r = { m: id, name: nm }; [["kg", 0.01, 5000], ["bore", 4, 320], ["stroke", 1, 3000], ["t", 0.05, 60]].forEach(function (f) { var v = num(u[f[0]], f[1], f[2]); if (v) r[f[0]] = v; }); if (/^(h|vu|vd)$/.test(u.dir)) r.dir = u.dir; U.push(r);
    });
    if (!U.length) throw "沒有可以畫的迴路";
    return { name: String(o.name || "").replace(/[<>&`]/g, "").slice(0, 40), supply: SUPN[o.supply] ? o.supply : "basic", units: U, seq: String(o.seq || "").replace(/[<>`]/g, " ").slice(0, 400), note: note };
  }
  function defName(id) { return { H: "推缸", V: "Z 升降", C: "夾緊", G: "夾爪", T: { T01: "擋停", T02: "擋停", T03: "分料", T04: "頂升", T05: "定位銷" }[id], R: "旋轉", VA: "吸盤", B: "吹氣", X: "氣缸" }[id.replace(/\d+$/, "")] || id; }

  /* =====================================================================
     3. 內建規則：看懂常見說法（離線可用）
     ===================================================================== */
  var CN = { "一": 1, "二": 2, "兩": 2, "雙": 2, "三": 3, "四": 4, "五": 5, "六": 6 };
  function has(s, re) { return re.test(s); }
  /* [關鍵字, 類別]；長的先比 */
  var KW = [
    [/真空吸盤|吸盤|吸嘴|真空吸[取附]?|吸取|吸附|真空/g, "pad"], [/三爪夾爪|三爪|角度夾爪|氣動夾爪|夾爪|夾子|夾取|抓取|抓料/g, "grip"],
    [/翻轉|旋轉缸|旋轉|擺動缸|擺動|轉向/g, "rot"], [/分料|一次放一個|單件分離/g, "sep"], [/擋停|擋料|阻擋|止動|擋塊/g, "stop"], [/頂升/g, "lift"], [/定位銷|插銷/g, "pin"],
    [/夾緊|壓緊|夾持|夾住治具|治具固定/g, "clamp"], [/壓入|壓合|鉚合|沖壓|壓裝/g, "press"], [/點膠|推膠|塗膠/g, "glue"], [/吹氣|吹屑|吹塵|清潔吹/g, "blow"],
    [/升降|上下|垂直|[zZ]\s*軸|下壓|舉升/g, "z"], [/橫移|水平|移載|[xXyY]\s*軸|滑台|無桿缸|推料|推出|推送|退料|推桿|導桿缸|單動缸|搬移/g, "h"], [/雙手/g, "two"], [/氣缸|汽缸|缸/g, "cyl"]
  ];
  function cnt(s) { var m = /(\d+|[一二兩雙三四五六])\s*(?:支|個|顆|組|隻|點)\s*(?:水平|垂直|真空|小|大|的)*\s*$/.exec(s) || /([二兩雙三四五六])\s*$/.exec(s); return m ? CN[m[1]] || Math.max(1, Math.min(8, +m[1])) : 1;   /* 沒有量詞的數字是尺寸，不是數量 */ }
  function pick(k, s, w, n) {   /* 類別、所在句子 → 模組與名稱 */
    var keep = has(s, /不(?:能|可|會|要)?.{0,2}(?:掉|落|鬆)|防落|防墜|防掉|保持|保壓/), offstay = has(s, /(?:斷電|停電|沒電).{0,6}(?:不動|不能動|停住|保持|不(?:能|可|會|要)?.{0,2}(?:掉|落|鬆))/), mid = has(s, /中間.{0,4}停|中途.{0,4}停|任意位置|停在中間|多段高度|寸動/), soft = has(s, /怕(?:壓|夾)|脆弱|易碎|輕夾|薄|玻璃/), save = has(s, /省氣/);
    if (k === "pad") return [offstay ? "VA12" : n >= 3 ? (has(s, /落空|尺寸.{0,3}變|大小不/) ? "VA07" : "VA06") : n === 2 ? (save ? "VA15" : "VA05") : save ? "VA04" : has(s, /確認|到壓/) ? "VA02" : "VA03", "吸盤", 1];
    if (k === "grip") return [has(w + s, /三爪/) ? "G06" : has(w + s, /角度|張角/) ? "G07" : soft && keep ? "G09" : soft ? "G05" : keep || offstay ? "G04" : "G01", "夾爪"];
    if (k === "rot") return [mid ? "R04" : has(s, /(?:斷電|停電).{0,4}(?:回|復)/) ? "R02" : "R01", has(w, /翻/) ? "翻轉" : "旋轉"];
    if (k === "sep") return ["T03", "分料", 1]; if (k === "stop") return [has(s, /放行/) ? "T02" : "T01", "擋停"]; if (k === "lift") return ["T04", "頂升"]; if (k === "pin") return ["T05", "定位銷"];
    if (k === "clamp") return n === 2 || has(s, /兩點/) ? ["C09", "夾緊", 1] : [soft ? "C03" : keep || offstay ? "C02" : has(s, /確認|壓力開關/) ? "C10" : "C01", "夾緊"];
    if (k === "press") return [has(s, /兩段|輕壓/) ? "C05" : "C06", has(w, /合/) ? "壓合" : "壓入"]; if (k === "glue") return [has(s, /壓力桶|點膠閥/) ? "B06" : has(s, /比例|穩定|精準/) ? "B05" : "B04", "點膠", 1]; if (k === "blow") return [has(s, /強力|脈衝/) ? "B03" : has(s, /輕|薄/) ? "B02" : "B01", "吹氣", 1];
    if (k === "two") return ["X01", "壓缸", 1];
    if (k === "z") return [has(s, /人員|人會|長時間/) ? "V06" : mid ? "V03" : has(s, /急停/) ? "V09" : offstay ? "V07" : has(s, /桿朝上|往上頂|舉升|舉起/) ? "V02" : "V01", has(w, /下壓/) ? "下壓" : has(w, /舉/) ? "舉升" : "Z 升降"];
    /* 水平缸 */
    var nm = has(w, /推/) ? "推料" : has(w, /退料/) ? "退料" : has(w, /[yY]/) ? "Y 橫移" : has(w, /橫移|移載|搬移|滑台|[xX]|無桿/) ? "X 橫移" : "推缸";
    return [has(s, /(?:斷電|停電).{0,4}伸出/) ? "H23" : mid ? (has(s, /無桿/) ? "H10" : "H08") : has(s, /無桿|長行程/) ? "H11" : has(s, /單動/) ? "H16" : has(s, /滑台/) ? "H12" : has(s, /導桿/) ? "H13" : has(s, /手動/) ? "H22" : has(s, /一閥.{0,2}[兩雙二]缸|同步|同時動/) && n === 2 ? "H25" : has(s, /快速縮|快回|回程快/) ? "H04" : has(s, /快速|搶節拍|高速/) ? "H05" : save ? "H14" : offstay || /橫移/.test(nm) ? "H02" : "H01", nm, has(s, /一閥|同步|同時動/) && n === 2 ? 1 : 0];
  }
  function params(s, u) {
    var m; if ((m = /(\d+(?:\.\d+)?)\s*(?:kg|公斤|KG|Kg)/.exec(s))) u.kg = +m[1]; else if ((m = /(\d+(?:\.\d+)?)\s*(?:g|公克|克)(?![a-z])/.exec(s))) u.kg = +m[1] / 1000;
    if ((m = /(?:缸徑|φ|Φ|ø|直徑)\s*(\d+)/.exec(s))) u.bore = +m[1]; if ((m = /行程\s*(?:約|為|是)?\s*(\d+)/.exec(s)) || (m = /(\d+)\s*(?:mm|公釐|毫米)\s*行程/.exec(s))) u.stroke = +m[1]; if ((m = /(\d+(?:\.\d+)?)\s*秒/.exec(s))) u.t = +m[1];
  }
  function parseLocal(text) {
    var T = String(text || "").replace(/汽缸/g, "氣缸").replace(/[（(]/g, "，").replace(/[)）]/g, "，"), sm = /(?:動作順序|動作流程|順序|流程|步驟|動作)\s*(?:是|為)?\s*[:：]\s*([\s\S]+)$/.exec(T), body = sm ? T.slice(0, sm.index) : T, st = sm ? sm[1] : "", U = [], tt = /^\s*([^，,。；;\n:：]{2,16})\s*[:：]\s*(?=\S)/.exec(body), all = body; if (tt) body = body.slice(tt[0].length);
    /* 「取放」：沒寫細節時補成橫移＋升降＋吸盤或夾爪 */
    body.split(/[。；;\n，,、]|然後|接著|再用|並用|以及|還有|搭配|再由/).forEach(function (s) {
      if (!s.trim()) return; var hits = [];
      KW.forEach(function (k) { k[0].lastIndex = 0; var m; while ((m = k[0].exec(s))) { var a = m.index, b = a + m[0].length; if (hits.some(function (h) { return a < h.b && b > h.a; })) continue; hits.push({ a: a, b: b, k: k[1], w: m[0] }); } });
      hits.sort(function (p, q) { return p.a - q.a; }); var kd = {}; if (hits.some(function (h) { return h.k === "h" && h.w !== "水平"; })) hits = hits.filter(function (h) { return h.w !== "水平"; });
      hits = hits.filter(function (h) { if (kd[h.k]) return false; kd[h.k] = 1; return true; });
      /* 「垂直氣缸」「夾緊氣缸」：氣缸是補語，不另外算一支 */
      var real = hits.filter(function (h) { return h.k !== "cyl"; }), L = real.length ? real : hits;
      L.forEach(function (h, i) {
        if (h.k === "press" && kd.two) return; if (h.k === "z" && L.some(function (q) { return /^(lift|press|clamp|two)$/.test(q.k); })) return; if (h.w === "水平" && L.length > 1) return;
        var part = L.length === 1 ? s : s.slice(i ? L[i - 1].b : 0, i + 1 < L.length ? L[i + 1].a : s.length), n = cnt(s.slice(0, h.a)), p; if (n === 1) { var c = hits.filter(function (q) { return q.k === "cyl"; })[0]; if (c && L.length === 1) n = cnt(s.slice(0, c.a)); }
        p = pick(h.k, part, h.w, n); var u = { m: p[0], name: p[1] }; params(part, u);
        var prev = U[U.length - 1]; if (prev && prev.m === u.m && prev.name === u.name && n === 1 && L.length === 1 && !/另|又|再加/.test(s)) { params(s, prev); return; }
        for (var q = 0; q < (p[2] ? 1 : n); q++) U.push(Object.assign({}, u));
      });
      if (!hits.length && U.length) {   /* 沒有新元件的補充句，當成上一個的條件 */
        var P = U[U.length - 1]; params(s, P); var rk = { H: "h", V: "z", C: "clamp", G: "grip", R: "rot", VA: "pad" }[P.m.replace(/\d+$/, "")]; if (rk && /斷電|停電|掉|落|鬆|中間|中途|任意|怕|省氣|急停|人員/.test(s)) P.m = pick(rk, s, P.name, 1)[0];
      }
    });
    if (/取放|pick/i.test(all)) { var fam = function (r) { return U.some(function (u) { return r.test(u.m); }); }; if (!fam(/^H/)) U.unshift({ m: "H12", name: "X 橫移" }); if (!fam(/^V\d/)) U.splice(1, 0, { m: "V01", name: "Z 升降" }); if (!fam(/^(VA|G)/)) U.push({ m: "VA03", name: "吸盤" }); }
    if (!U.length && tt) { var o2 = parseLocal(tt[1] + "。" + T.slice(tt[0].length)); if (o2) o2.name = tt[1]; return o2; }
    if (!U.length) return null;
    var sup = /急停|殘壓|緩啟動|安全|LOTO|上鎖|完整氣源/i.test(all) || U.length >= 4 ? "full" : /膠|潔淨|無油/.test(all) || U.some(function (u) { return /^VA/.test(u.m); }) ? "clean" : "basic";
    var o = normalize({ name: tt ? tt[1] : (/^\s*([^\s，,。:：]{2,14}(?:機|站|台|治具|設備))/.exec(all) || [])[1] || "", supply: sup, units: U, seq: "" });
    if (/[三3]\s*[個顆支]?\s*(?:真空)?吸[盤嘴]/.test(all)) o.note.push("沒有剛好三個吸盤的模組，用四吸盤代替；不用的那個可以刪掉並塞住");
    if (o.units.some(function (u) { return u.kg && !u.bore; })) o.note.push("有寫負載、沒寫缸徑的氣缸，會依 5 bar 自動選缸徑");
    o.seq = seqLocal(st, o) || defSeq(o); return o;
  }
  /* 規格裡每個迴路實際的致動器代號 */
  function acts(o) {
    var c = compose(o), S = window.__sim, r = {}; c.comps.forEach(function (x) { if (!S.ACTS[x.type] || !x.props.tag) return; var i = +/^u(\d+)_/.exec(x.id)[1]; (r[i] = r[i] || []).push(x.props.tag); }); return r;
  }
  function find(o, re) { var A = acts(o); for (var i = 0; i < o.units.length; i++) if (re.test(o.units[i].m) && A[i]) return A[i].join("&"); return null; }
  function mv(n, d) { return n.split("&").map(function (x) { return x + d; }).join("&"); }
  function seqLocal(s, o) {
    if (!s) return ""; if (/[+＋]/.test(s)) return s.replace(/[。\n]/g, " ").trim();
    var X = find(o, /^(H|X)/), Z = find(o, /^(V\d|T04|C0[56])/), G = find(o, /^(G|C)/), P = find(o, /^VA/), R = find(o, /^R/), D = find(o, /^T0[12]/), N = find(o, /^T05/), out = [];
    s.split(/[。；;\n，,、→>]|然後|接著|再/).forEach(function (q) {
      var m; if ((m = /(?:等|停)\D{0,3}(\d+(?:\.\d+)?)\s*秒/.exec(q))) { out.push("T" + m[1]); return; }
      var a = null, d = null;
      o.units.some(function (u, i) { if (q.indexOf(u.name.replace(/\s/g, "")) >= 0 || q.indexOf(u.name) >= 0) { a = (acts(o)[i] || []).join("&") || null; } return !!a; });
      if (/放開|鬆開|破真空|放下工件|釋放|放料|放件|放置/.test(q)) { a = a || P || G; d = "-"; } else if (/吸/.test(q)) { a = P; d = "+"; } else if (/夾/.test(q)) { a = a || G; d = "+"; } else if (/轉回|旋轉回|翻回/.test(q)) { a = R; d = "-"; } else if (/轉/.test(q)) { a = R; d = "+"; }
      else if (/下降|下壓|往下|頂升|頂起|壓下/.test(q)) { a = a || Z; d = "+"; } else if (/上升|往上|抬|頂升下|回升/.test(q)) { a = a || Z; d = "-"; } else if (/插銷|定位/.test(q)) { a = N || a; d = "+"; } else if (/放行/.test(q)) { a = D; d = "-"; } else if (/擋/.test(q)) { a = D; d = "+"; }
      else if (/縮回|退回|後退|返回|回原|移回|回到|退/.test(q)) { a = a || X; d = "-"; } else if (/橫移|前進|推|伸出|移到|移動|送出/.test(q)) { a = a || X; d = "+"; }
      if (a && d) out.push(mv(a, d));
    });
    return out.join(" ");
  }
  function defSeq(o) {
    var A = acts(o), X = find(o, /^H/), Z = find(o, /^V\d/), E = find(o, /^(G|VA)/), all = []; Object.keys(A).forEach(function (i) { if (o.units[i].m === "T03") all = all.concat(A[i]); else all.push(A[i].join("&")); });
    if (X && Z && E && all.length === 3) return [mv(Z, "+"), mv(E, "+"), mv(Z, "-"), mv(X, "+"), mv(Z, "+"), mv(E, "-"), mv(Z, "-"), mv(X, "-")].join(" ");
    return all.map(function (n) { return mv(n, "+"); }).concat(all.slice().reverse().map(function (n) { return mv(n, "-"); })).join(" ");
  }

  /* =====================================================================
     4. 給 AI 的指令
     ===================================================================== */
  function prompt(text, prev) {
    return "你是自動化設備的氣壓迴路工程師。把使用者的說明轉成 JSON，只能從下面的模組清單挑，不要自己發明模組。\n\n規則：\n" +
      "1. 一個會動的機構用一個 unit。同型的兩支就放兩個 unit；「一閥帶兩缸」類的模組本身已含兩支。\n2. m＝模組代號；name＝中文短名稱（8 字內、不要加減號、彼此不同），圖上和動作順序都用這個名稱。\n" +
      "3. 說明有寫才填：kg 負載公斤、dir（h 水平、vu 往上推、vd 桿朝下吊著）、bore 缸徑 mm、stroke 行程 mm、t 行程時間秒。沒寫不要猜。\n4. supply：basic 三點組合；clean 有真空或點膠；full 多工站、有急停或安全需求。\n" +
      "5. seq＝動作順序，用空白分隔：名稱+ 是伸出、夾持、吸附；名稱- 是縮回、放開。同時動作用 &，等待 1.5 秒寫 T1.5。每個伸出的最後都要回來。垂直缸桿朝下時 + 是下降。吹氣、點膠、推膠沒有致動器，不要寫進 seq。T03 的兩支固定叫「名稱 前擋」「名稱 後擋」。\n" +
      "6. 垂直軸要考慮掉落（V01、V07、V09），搬運不能掉件用 G04、VA12，說明裡有斷電、急停的要求一定要反映在模組選擇。\n7. note＝一到三句，說你做了什麼假設、使用者要確認什麼。\n\n" +
      '只輸出 JSON，格式：{"name":"設備名稱","supply":"basic","units":[{"m":"V01","name":"Z 升降","kg":3}],"seq":"Z 升降+ Z 升降-","note":["..."]}\n\n模組清單（代號｜名稱｜什麼時候用）：\n' +
      mods().map(function (m) { return m.id + "｜" + m.name + "｜" + (m.sel || m.use); }).join("\n") + (prev ? "\n\n目前的圖（使用者要在這上面修改，沒提到的保持不變）：\n" + JSON.stringify(prev) : "") + "\n\n使用者的說明：\n" + text;
  }
  function readJSON(t) { var s = String(t), a = s.indexOf("{"), b = s.lastIndexOf("}"); if (a < 0 || b < a) throw "找不到 JSON，請把 AI 的回答整段貼上"; try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { throw "AI 的回答格式不完整，請再問一次"; } }
  function fromAI(o) { var r = normalize(o); (Array.isArray(o.note) ? o.note : o.note ? [o.note] : []).slice(0, 4).forEach(function (n) { r.note.push(String(n).slice(0, 160)); }); r.seq = fixSeq(r) ; return r; }
  function fixSeq(r) { var c = compose(r), keep = state, ok = false; try { state = c; window.__sim.parse(r.seq || " "); ok = !!r.seq; } catch (e) { r.note.push("動作順序看不懂，已改用預設順序"); } finally { state = keep; } return ok ? r.seq : defSeq(r); }

  /* =====================================================================
     5. 畫到圖上，馬上檢查並試跑一輪
     ===================================================================== */
  function draw(spec) {
    var S = window.__sim, c = compose(spec); if (S.S.on) S.stop(); showTab("draw"); loadState(c); fitView(); render(); try { autosave(); refreshBOM(); refreshAir(); } catch (e) {}
    var D = __drc134().filter(function (x) { return x.lv < 2; }), run = "", keep = S.S.manualClock, m = "";
    if (S.actList().length) {
      try {
        var ph = window.__phys180, on = ph && ph.on; if (ph) ph.on = false; S.S.manualClock = true; S.start(); S.run("once"); for (var i = 0; i < 6000 && S.S.seq && S.S.seq.state === "run"; i++) S.tick(.02);
        run = S.S.seq ? S.S.seq.state : "err"; m = $("sim-msg").textContent; var T = S.S.seq && S.S.seq.last; S.stop(); if (ph) ph.on = on; if (run === "done") m = "動作順序試跑一輪正常（" + T.toFixed(1) + " 秒）";
      } catch (e) { run = "err"; m = String(e); try { S.stop(); } catch (er) {} } finally { S.S.manualClock = keep; }
    }
    return { drc: D, run: run, msg: m, comps: state.comps.length };
  }

  /* =====================================================================
     6. 畫面
     ===================================================================== */
  var EX = ["取放機：滑台橫移、垂直升降 3kg、真空吸盤吸取，斷電不能掉件", "輸送線工站，擋停、頂升 10kg、兩點夾緊，再用壓入缸壓合", "一支水平氣缸 φ32 行程 100 推料，斷電要縮回；一支夾爪，工件怕壓傷", "翻轉檢查：夾爪夾取不能掉，旋轉 180 度，Z 軸升降。動作順序：夾取，上升，翻轉，等 1 秒，翻回，下降，放開"];
  var d = null, spec = null, ai = null, abort = null;
  function close() { if (abort) { abort.abort(); abort = null; } if (d) { d.remove(); d = null; document.removeEventListener("keydown", key, true); } }
  function key(e) { if (!d) return; if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); go(); } else e.stopPropagation(); }
  function open() {
    close(); spec = null; try { if (window.__sim.S.on) window.__sim.stop(); } catch (e) {}
    var prev = state.meta && state.meta.t2d; d = document.createElement("div"); d.className = "dlg138 t2d";
    d.innerHTML = '<div class="dlgbox" role="dialog" aria-modal="true" aria-label="文字畫圖"><div class="th"><b>文字畫圖</b><button type="button" class="x" data-a="x" aria-label="關閉">×</button></div><div class="tb">' +
      '<textarea id="t2d-t" rows="4" placeholder="用平常講話的方式寫：有哪些機構、負載多重、斷電時要怎樣、動作順序。"></textarea><div class="ex"><span>範例</span>' + EX.map(function (t, i) { return '<button type="button" data-ex="' + i + '" title="' + esc(t) + '">' + esc(t.slice(0, 12)) + "…</button>"; }).join("") + "</div>" +
      (prev && state.comps.length ? '<label class="pv"><input type="checkbox" id="t2d-p"' + (ai ? " checked" : "") + '> 在目前這張圖上修改（例：再加一支夾爪）</label>' : "") +
      '<div class="ac"><button type="button" class="btn pri" data-a="go">' + (ai ? "請 AI 看懂並列出迴路" : "看懂並列出迴路") + '</button><button type="button" class="btn" data-a="cp">改用其他 AI</button><span id="t2d-s" role="status"></span></div><div id="t2d-o"></div><div id="t2d-r"></div></div></div>';
    document.body.appendChild(d); document.addEventListener("keydown", key, true); try { $("t2d-t").value = localStorage.getItem("pt200_text") || ""; } catch (e) {} $("t2d-t").focus();
    d.addEventListener("click", function (e) {
      if (e.target === d) return close(); var b = e.target.closest("[data-a],[data-ex],[data-rm]"); if (!b) return; var a = b.getAttribute("data-a");
      if (b.hasAttribute("data-ex")) { $("t2d-t").value = EX[+b.getAttribute("data-ex")]; $("t2d-t").focus(); } else if (b.hasAttribute("data-rm")) { spec.units.splice(+b.getAttribute("data-rm"), 1); if (!spec.units.length) { spec = null; $("t2d-r").innerHTML = ""; } else { spec.seq = defSeq(spec); review(); } }
      else if (a === "x") close(); else if (a === "go") go(); else if (a === "cp") other(); else if (a === "pc") copyPrompt(); else if (a === "pr") { try { spec = fromAI(readJSON($("t2d-j").value)); $("t2d-o").innerHTML = ""; say(""); review(); } catch (er) { say(String(er), 1); } }
      else if (a === "add") { spec.units.push({ m: "H01", name: "" }); spec = Object.assign(normalize(spec), { note: spec.note }); spec.seq = defSeq(spec); review(); } else if (a === "dr") finish(false); else if (a === "sim") finish(true);
    });
    d.addEventListener("change", function (e) {
      var t = e.target, i = t.getAttribute("data-i"); if (i == null || !spec) { if (t.id === "t2d-sup") spec.supply = t.value; if (t.id === "t2d-q") spec.seq = t.value; return; }
      var u = spec.units[+i], k = t.getAttribute("data-k"), old = acts(spec)[+i] || [], n0 = spec.note; if (k === "m" || k === "name") u[k] = t.value; else { var v = parseFloat(t.value); if (v > 0) u[k] = v; else delete u[k]; }
      var sq = spec.seq; spec = normalize(spec); spec.note = n0; if (k === "name" && old.length === 1) spec.seq = sq.split(old[0]).join((acts(spec)[+i] || [""])[0]); else if (k === "m") spec.seq = defSeq(spec); review();
    });
  }
  function say(t, bad) { var s = $("t2d-s"); if (s) { s.textContent = t; s.className = bad ? "bad" : ""; } }
  function text() { var t = $("t2d-t").value.trim(); try { localStorage.setItem("pt200_text", t); } catch (e) {} return t; }
  function base() { var p = $("t2d-p"); return p && p.checked ? state.meta.t2d : null; }
  async function go() {
    var t = text(); if (!t) { say("請先寫說明，或點一個範例", 1); return; } if (abort) return;
    $("t2d-r").innerHTML = ""; $("t2d-o").innerHTML = "";
    if (ai) {
      abort = new AbortController(); var me = d, sg = abort.signal; say("AI 正在看說明…"); d.querySelector("[data-a=go]").disabled = true;
      try { var o = await ai.json(prompt(t, base()), { signal: sg, modelTier: "default" }); if (d !== me) return; spec = fromAI(o); abort = null; d.querySelector("[data-a=go]").disabled = false; say(""); review(); return; }
      catch (e) { if (d !== me || sg.aborted) return; abort = null; d.querySelector("[data-a=go]").disabled = false; if (e && e.code === "not_granted") ai = null; say("AI 沒有回答成功，先用內建規則", 1); }
    }
    local(t);
  }
  function local(t) {
    var o = null, b = base(); try { o = parseLocal(t); } catch (e) { say(String(e), 1); return; }
    if (!o) { say("看不出要畫哪些機構。試著寫出來，例如「升降」「夾爪」「吸盤」「推料」", 1); return; }
    if (b) { var n = o.units.length; o = Object.assign(normalize({ name: b.name, supply: b.supply, units: b.units.concat(o.units) }), {}); o.seq = defSeq(o); o.note.push("已在原本的圖加上 " + n + " 個迴路"); }
    spec = o; if (!$("t2d-s").classList.contains("bad")) say(""); review();
  }
  function review() {
    var M = mods(), cats = window.MODLIB.cats;
    var opt = Object.keys(cats).filter(function (c) { return c !== "S" && c !== "M"; }).map(function (c) { return '<optgroup label="' + esc(cats[c]) + '">' + M.filter(function (m) { return m.cat === c; }).map(function (m) { return '<option value="' + m.id + '">' + m.id + " " + esc(m.name) + "</option>"; }).join("") + "</optgroup>"; }).join("");
    $("t2d-r").innerHTML = "<h4>我的理解，不對可以直接改</h4><div class=\"us\">" + spec.units.map(function (u, i) {
      var m = mod(u.m); return '<div class="u"><input type="text" data-i="' + i + '" data-k="name" value="' + esc(u.name) + '" aria-label="名稱"><select data-i="' + i + '" data-k="m" aria-label="迴路">' + opt + '</select><label>負載 kg<input type="number" min="0" step="0.1" data-i="' + i + '" data-k="kg" value="' + (u.kg || "") + '"></label><label>缸徑<input type="number" min="0" data-i="' + i + '" data-k="bore" placeholder="' + (u.kg ? "自動" : "20") + '" value="' + (u.bore || "") + '"></label><label>行程<input type="number" min="0" data-i="' + i + '" data-k="stroke" placeholder="100" value="' + (u.stroke || "") + '"></label><button type="button" class="x" data-rm="' + i + '" aria-label="移除 ' + esc(u.name) + '">×</button><small>' + esc(m.sel || m.use) + (m.warn ? "　注意：" + esc(m.warn) : "") + "</small></div>";
    }).join("") + '</div><button type="button" class="btn" data-a="add">加一個迴路</button><div class="r2"><label>氣源<select id="t2d-sup">' + Object.keys(SUPN).map(function (k) { return '<option value="' + k + '"' + (k === spec.supply ? " selected" : "") + ">" + SUPN[k] + "</option>"; }).join("") + '</select></label><label>動作順序（＋伸出、夾、吸；－縮回、放）<input type="text" id="t2d-q" value="' + esc(spec.seq) + '"></label></div>' +
      (spec.note.length ? '<ul class="nt">' + spec.note.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" : "") + '<div class="ac"><button type="button" class="btn pri" data-a="dr">' + (state.comps.length ? "畫出來（取代目前的圖）" : "畫出來") + '</button><button type="button" class="btn" data-a="sim">畫出來並播放動作</button></div>';
    [].forEach.call(d.querySelectorAll("select[data-k=m]"), function (s, i) { s.value = spec.units[i].m; });
  }
  function finish(play) {
    var q = $("t2d-q"); if (q) spec.seq = q.value.trim() || defSeq(spec); var r; try { r = draw(spec); } catch (e) { say("畫圖失敗：" + (e.message || e), 1); console.warn(e); return; }
    close(); var bad = r.drc.length || (r.run && r.run !== "done");
    uiAlert("已畫好 " + spec.units.length + " 個迴路、" + r.comps + " 個元件。" + (r.drc.length ? "迴路檢查有 " + r.drc.length + " 項要看。" : "迴路檢查通過。") + r.msg, bad ? "err" : "");
    if (r.drc.length) { if (!$("drc134")) $("b-drc").click(); } else if (play && window.__sim.actList().length) { window.__sim.start(); setTimeout(function () { window.__sim.run("once"); }, 500); }
  }
  /* 沒有內建 AI 的地方：複製指令去問任何 AI，再把答案貼回來 */
  function other() {
    $("t2d-o").innerHTML = '<div class="ot"><p>1. 按「複製指令」，貼到 Claude、ChatGPT 或 Gemini。指令裡已經包含你寫的說明和全部迴路清單。</p><button type="button" class="btn" data-a="pc">複製指令</button><p>2. 把 AI 的回答整段貼在這裡。</p><textarea id="t2d-j" rows="4" placeholder="{ &quot;units&quot;: … }"></textarea><button type="button" class="btn pri" data-a="pr">讀取回答</button></div>';
  }
  function copyPrompt() { var t = text(); if (!t) { say("請先寫說明", 1); return; } var p = prompt(t, base()); (navigator.clipboard ? navigator.clipboard.writeText(p) : Promise.reject()).then(function () { say("已複製，貼到 AI 對話就可以"); }, function () { $("t2d-j").value = p; $("t2d-j").select(); say("無法自動複製，請手動複製下面的文字", 1); }); }

  var bt = document.createElement("button"); bt.className = "tbtn"; bt.id = "b-t2d"; bt.textContent = "文字畫圖"; bt.title = "打字說明需求，自動挑迴路、接管、排動作順序"; var hl = document.querySelector('.menu[data-menu="help"]'); hl.parentNode.insertBefore(bt, hl.nextSibling); bt.addEventListener("click", open);
  /* claude.ai 網頁版：由 Claude 看懂文字，不需要金鑰 */
  if (window.claude && window.claude.use) window.claude.use("sample").then(function (s) { ai = s || null; if (d && ai && !spec) { var b = d.querySelector("[data-a=go]"); if (b) b.textContent = "請 AI 看懂並列出迴路"; } }).catch(function () {});
  /* claude.ai 頁面不能直接下載和列印：下載改走它的存檔視窗；.dxf 不在允許清單，加上 .txt */
  if (window.claude && window.claude.use) {
    var blobs = {}, mk = URL.createObjectURL, ck = HTMLAnchorElement.prototype.click, dl = null;
    URL.createObjectURL = function (b) { var u = mk.call(URL, b); if (b instanceof Blob) blobs[u] = b; return u; };
    var toBlob = function (h) { if (blobs[h]) return blobs[h]; var m = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(h); if (!m) return null; var t = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), a = new Uint8Array(t.length); if (!m[2]) return new Blob([t], { type: m[1] }); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return new Blob([a], { type: m[1] }); };
    var saveAs = function (a) {
      var b = toBlob(a.href), n = a.download || "檔案.txt"; if (!dl || !b) return false; var dxf = /\.dxf$/i.test(n); if (dxf) n += ".txt"; delete blobs[a.href];
      dl.save({ filename: n, data: b }).then(function () { if (dxf) uiAlert("已存成 .dxf.txt，請把檔名最後的 .txt 刪掉再用 CAD 開啟"); }, function (e) { if (e && e.code !== "declined") uiAlert("這裡無法存檔（" + ((e && e.code) || "") + "），請改用網站版", "err"); }); return true;
    };
    HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute("download") && saveAs(this)) return; return ck.call(this); };
    window.claude.use("downloads").then(function (d2) { dl = d2; }).catch(function () {});
    window.print = function () { uiAlert("這個頁面不能直接列印，請先匯出 PNG 或 SVG，或用網站版列印"); };
  }
  window.__t2d = { open: open, parse: parseLocal, compose: compose, normalize: normalize, fromAI: fromAI, prompt: prompt, readJSON: readJSON, draw: draw, defSeq: defSeq, mods: mods, setAI: function (s) { ai = s; } };
  var css = document.createElement("style");
  css.textContent = "#b-t2d{color:#1D66AD;font-weight:600;white-space:nowrap}.t2d .dlgbox{width:min(820px,96vw);max-height:92vh;display:flex;flex-direction:column;padding:0}.t2d .th{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line);font-size:15px}.t2d .tb{padding:12px 14px;overflow:auto}.t2d .x{border:0;background:none;font-size:18px;line-height:1;cursor:pointer;color:#5B636E;padding:4px 8px}" +
    ".t2d textarea{width:100%;box-sizing:border-box;font:inherit;font-size:14px;line-height:1.6;padding:8px;border:1px solid #B4B9C1;border-radius:2px;resize:vertical}.t2d .ex{display:flex;flex-wrap:wrap;gap:4px 10px;margin:4px 0 8px;font-size:12px;color:#5B636E;align-items:center}.t2d .ex button{border:0;background:none;color:#1D66AD;cursor:pointer;padding:3px 0;font:inherit;text-decoration:underline}.t2d .pv{display:block;font-size:13px;margin-bottom:8px}.t2d .pv input{width:auto;margin:0 6px 0 0;vertical-align:-1px}" +
    ".t2d .ac{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.t2d .ac .btn{min-height:32px;padding:4px 14px}.t2d #t2d-s{font-size:12.5px;color:#5B636E}.t2d #t2d-s.bad{color:#C62828}.t2d h4{margin:16px 0 6px;font-size:13.5px}.t2d .u{display:grid;grid-template-columns:110px minmax(0,1fr) 92px 78px 78px 28px;gap:4px 6px;align-items:end;padding:7px 0;border-top:1px solid var(--line)}.t2d .u small{grid-column:1/-1;color:#5B636E;font-size:12px;line-height:1.5}.t2d .u input,.t2d .u select,.t2d .r2 input,.t2d .r2 select{width:100%;box-sizing:border-box;height:28px;margin:0;font-size:13px}.t2d .u label,.t2d .r2 label{font-size:11.5px;color:#5B636E;display:block}" +
    ".t2d .us+.btn{margin-top:6px}.t2d .r2{display:grid;grid-template-columns:260px minmax(0,1fr);gap:10px;margin-top:10px}.t2d .nt{margin:10px 0 0;padding-left:18px;font-size:12.5px;color:#7A4B00;line-height:1.6}.t2d .ot{border:1px solid var(--line);padding:4px 12px 12px;margin-top:10px;font-size:13px}@media(max-width:700px){.t2d .u{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) 28px}.t2d .u>input{grid-column:1/4}.t2d .u>select{grid-column:1/-1;grid-row:2}.t2d .u>.x{grid-column:4;grid-row:1}.t2d .r2{grid-template-columns:1fr}.t2d textarea,.t2d input,.t2d select{font-size:16px!important}}";
  document.head.appendChild(css);
})();
