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
      wires: m.w.map(function (a, i) { var w = { id: "w" + i, from: a[0], to: a[1], dia: a[2] }; if(w.dia==="膠管")w.hose=true; if (a[3] && a[3].length) { w.route = []; for (var j = 0; j < a[3].length; j += 2) w.route.push({ x: a[3][j], y: a[3][j + 1] }); } if (a[4]) w.color = a[4]; return w; }), buses: [], groups: [], notes: [], docks: [] };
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
          var k = c.props.calc || (c.props.calc = { bore: 20, rod: 8, stroke: 100, cpm: 10, _d: 1 }); if (u.bore) { k.bore = u.bore; var bb = window.__sel180.BORE.filter(function (q) { return q[0] <= u.bore; }).pop(); k.rod = bb ? bb[1] : 2; delete k._d; } if (u.stroke) { k.stroke = u.stroke; delete k._d; }
          if (u.kg) c.props.load = { kg: u.kg, mt: u.dir || (/^(V|T04)/.test(u.m) ? (/^(V02|T04)/.test(u.m) ? "vu" : "vd") : "h") }; if (u.t) c.props.simT = u.t;
          if (u.kg && !u.bore) { var z = window.__sel180.size(c,5); if (z.bore > 0) { k.bore = z.bore; k.rod = z.rod; delete k._d; } }
        }
        if (t && c.type !== "note") { var g = t, m = /^(.*?)(\d+)$/.exec(t), q = 2; while (used[g.toUpperCase()]) g = m && !(isA && u.name) ? m[1] + (+m[2] + q++ - 1) : t + " " + q++; used[g.toUpperCase()] = 1; c.props.tag = g; }
        C.push(c);
      });
      b.w.forEach(function (w) { var line=wire(pre + w.from, pre + w.to, w.dia, (w.route || []).map(function (q) { return [q.x + dx, q.y + dy]; }));line.color=w.color;if(w.hose)line.hose=true; });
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
  /* 文字 → 規格：在 js/40-v210-nlu.js */
  function parseLocal(t) { return window.__nlu210.parse(t); }
  /* 規格裡每個迴路實際的致動器代號 */
  function acts(o) {
    var c = compose(o), S = window.__sim, r = {}; c.comps.forEach(function (x) { if (!S.ACTS[x.type] || !x.props.tag) return; var i = +/^u(\d+)_/.exec(x.id)[1]; (r[i] = r[i] || []).push(x.props.tag); }); return r;
  }
  function find(o, re) { var A = acts(o); for (var i = 0; i < o.units.length; i++) if (re.test(o.units[i].m) && A[i]) return A[i].join("&"); return null; }
  function mv(n, d) { return n.split("&").map(function (x) { return x + d; }).join("&"); }
  function defSeq(o) {
    if (o.units.length === 1 && o.units[0].m === "X10") { var q = acts(o)[0]; return [mv(q[0], "+"), mv(q[1], "+"), mv(q[0], "-"), mv(q[1], "-")].join(" "); }   /* 純氣動順序是接管決定的，只能照 A+ B+ A- B- */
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
    var S = window.__sim, c = compose(spec);
    for(var item of c.comps){var problem=engineeringError(item);if(problem){uiAlert("文字畫圖未套用："+problem);return}}
    if (S.S.on) S.stop(); showTab("draw"); loadState(c); fitView(); render(); try { autosave(); refreshBOM(); refreshAir(); } catch (e) {}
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
  var LOCAL = !window.claude && (location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));   /* 公開網站只用內建規則 */
  var d = null, spec = null, ai = null, abort = null;
  function close() { if (abort) { abort.abort(); abort = null; } if (d) { d.remove(); d = null; document.removeEventListener("keydown", key, true); } }
  function key(e) { if (!d) return; if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); go(); } else e.stopPropagation(); }
  function open() {
    close(); spec = null; try { if (window.__sim.S.on) window.__sim.stop(); } catch (e) {}
    var prev = state.meta && state.meta.t2d; d = document.createElement("div"); d.className = "dlg138 t2d";
    d.innerHTML = '<div class="dlgbox" role="dialog" aria-modal="true" aria-label="文字畫圖"><div class="th"><b>文字畫圖</b><button type="button" class="x" data-a="x" aria-label="關閉">×</button></div><div class="tb">' +
      '<textarea id="t2d-t" rows="4" placeholder="用平常講話的方式寫：有哪些機構、負載多重、斷電時要怎樣、動作順序。"></textarea><div class="ex"><span>範例</span>' + EX.map(function (t, i) { return '<button type="button" data-ex="' + i + '" title="' + esc(t) + '">' + esc(t.slice(0, 12)) + "…</button>"; }).join("") + "</div>" +
      (prev && state.comps.length ? '<label class="pv"><input type="checkbox" id="t2d-p"' + (ai ? " checked" : "") + '> 在目前這張圖上修改（例：再加一支夾爪）</label>' : "") +
      '<div class="ac"><button type="button" class="btn pri" data-a="go">' + (ai ? "請 AI 看懂並列出迴路" : "看懂並列出迴路") + '</button>' + (!LOCAL ? "" : '<button type="button" class="btn" data-a="la" id="t2d-la"></button>') + '<button type="button" class="btn" data-a="cp">改用其他 AI</button><button type="button" class="btn" data-a="tm">自訂說法</button><span id="t2d-s" role="status"></span></div><div id="t2d-o"></div><div id="t2d-r"></div></div></div>';
    document.body.appendChild(d); document.addEventListener("keydown", key, true); try { $("t2d-t").value = localStorage.getItem("pt200_text") || ""; } catch (e) {} $("t2d-t").focus(); if (window.__lai210) lab();
    d.addEventListener("click", function (e) {
      if (e.target === d) return close(); var b = e.target.closest("[data-a],[data-ex],[data-rm]"); if (!b) return; var a = b.getAttribute("data-a");
      if (b.hasAttribute("data-ex")) { $("t2d-t").value = EX[+b.getAttribute("data-ex")]; $("t2d-t").focus(); } else if (b.hasAttribute("data-rm")) { spec.why = null; spec.units.splice(+b.getAttribute("data-rm"), 1); if (!spec.units.length) { spec = null; $("t2d-r").innerHTML = ""; } else { spec.seq = defSeq(spec); review(); } }
      else if (a === "x") close(); else if (a === "go") go(); else if (a === "cp") other(); else if (a === "tm") terms(); else if (a === "ts") { try { localStorage.setItem("pt210_terms", $("t2d-tm").value); } catch (er) {} $("t2d-o").innerHTML = ""; say("已儲存，再按一次「看懂並列出迴路」就會套用"); } else if (a === "la") window.__lai210.panel($("t2d-o"), lab); else if (a === "use") { spec = d.__alt; d.__alt = null; $("t2d-o").innerHTML = ""; say("已改用 AI 的版本"); review(); } else if (a === "keep") { d.__alt = null; $("t2d-o").innerHTML = ""; say(""); } else if (a === "stop") { if (abort) abort.abort(); abort = null; say("已停止，保留內建規則的結果"); } else if (a === "pc") copyPrompt(); else if (a === "pr") { try { spec = fromAI(readJSON($("t2d-j").value)); $("t2d-o").innerHTML = ""; say(""); review(); } catch (er) { say(String(er), 1); } }
      else if (a === "add") { spec.units.push({ m: "H01", name: "" }); spec = Object.assign(normalize(spec), { note: spec.note, marks: spec.marks }); spec.seq = defSeq(spec); review(); } else if (a === "dr") finish(false); else if (a === "sim") finish(true);
    });
    d.addEventListener("change", function (e) {
      var t = e.target, i = t.getAttribute("data-i"); if (i == null || !spec) { if (t.id === "t2d-sup") spec.supply = t.value; if (t.id === "t2d-q") spec.seq = t.value; return; }
      var u = spec.units[+i], k = t.getAttribute("data-k"), old = acts(spec)[+i] || [], n0 = spec.note; if (k === "m" || k === "name") u[k] = t.value; else { var v = parseFloat(t.value); if (v > 0) u[k] = v; else delete u[k]; }
      var sq = spec.seq, mk = spec.marks; spec = normalize(spec); spec.marks = mk; spec.note = n0; if (k === "name" && old.length === 1) spec.seq = sq.split(old[0]).join((acts(spec)[+i] || [""])[0]); else if (k === "m") spec.seq = defSeq(spec); review();
    });
  }
  function lab() { var b = $("t2d-la"); if (b) b.textContent = window.__lai210.cfg.on ? "本機 AI：開" : "本機 AI：關"; }
  function terms() {
    var t = ""; try { t = localStorage.getItem("pt210_terms") || ""; } catch (e) {}
    $("t2d-o").innerHTML = '<div class="ot"><p>教它你們公司的用語，一行一個：<b>說法=迴路代號</b>。例如 <code>蓋章缸=V01</code>、<code>治具壓板=C10</code>。代號可在「模組庫」查。只存在這台電腦的這個瀏覽器。</p><textarea id="t2d-tm" rows="4"></textarea><button type="button" class="btn pri" data-a="ts">儲存</button></div>'; $("t2d-tm").value = t; $("t2d-tm").focus();
  }
  /* 本機 AI 複查：先用內建規則的結果，AI 看法不同才列出來讓人選 */
  async function second(t, prev) {
    var L = window.__lai210; if (!L || !L.cfg.on || !LOCAL || !spec) return; if (abort) abort.abort(); var ac = abort = new AbortController(), me = d, t0 = Date.now(), base0 = { name: spec.name, supply: spec.supply, units: spec.units, seq: spec.seq }, sig = JSON.stringify(base0);
    var tm = setInterval(function () { if (d !== me || abort !== ac) return clearInterval(tm); say("可以先用下面的結果；本機 AI 複查中 " + Math.round((Date.now() - t0) / 1000) + " 秒"); }, 500);
    try {
      var N = window.__nlu210, o = await L.json(N.aiPrompt(t), ac.signal, N.aiSchema()); clearInterval(tm); if (d !== me || abort !== ac) return; abort = null; var s2 = N.fromAI(o, t), nm = function (s) { return s.units.map(function (u) { return u.m; }).sort().join(); };
      if (!spec || JSON.stringify({ name: spec.name, supply: spec.supply, units: spec.units, seq: spec.seq }) !== sig) { say("你已經修改過內容，AI 的結果不套用"); return; }
      if (s2 && prev) { s2 = normalize({ name: prev.name, supply: prev.supply, units: prev.units.concat(s2.units) }); s2.seq = defSeq(s2); }
      if (!s2) { say("本機 AI 看不出機構，請看內建規則的結果"); return; }
      if (nm(s2) === nm(spec)) { say("本機 AI 複查：看法相同"); return; }
      d.__alt = s2; say("本機 AI 有不同看法"); $("t2d-o").innerHTML = '<div class="ot"><p><b>本機 AI 的版本</b>（AI 也會看錯，請自己判斷）</p><ul class="al">' + s2.units.map(function (u) { return "<li>" + esc(u.name) + "：" + u.m + " " + esc(mod(u.m).name) + "</li>"; }).join("") + '</ul><button type="button" class="btn pri" data-a="use">改用這個</button> <button type="button" class="btn" data-a="keep">維持下面的</button></div>';
    } catch (e) { clearInterval(tm); if (d !== me || abort !== ac) return; abort = null; say("本機 AI 沒有回答（" + String((e && e.message) || e).slice(0, 60) + "），已用內建規則的結果", 1); }
  }
  function say(t, bad) { var s = $("t2d-s"); if (s) { s.textContent = t; s.className = bad ? "bad" : ""; } }
  function text() { var t = $("t2d-t").value.trim(); try { localStorage.setItem("pt200_text", t); } catch (e) {} return t; }
  function base() { var p = $("t2d-p"); return p && p.checked ? state.meta.t2d : null; }
  async function go() {
    var t = text(); if (!t) { say("請先寫說明，或點一個範例", 1); return; } if (abort) { if (ai) return; abort.abort(); abort = null; } d.__alt = null;
    $("t2d-r").innerHTML = ""; $("t2d-o").innerHTML = "";
    if (ai) {
      abort = new AbortController(); var me = d, sg = abort.signal; say("AI 正在看說明…"); d.querySelector("[data-a=go]").disabled = true;
      try { var o = await ai.json(prompt(t, base()), { signal: sg, modelTier: "default" }); if (d !== me) return; spec = fromAI(o); abort = null; d.querySelector("[data-a=go]").disabled = false; say(""); review(); return; }
      catch (e) { if (d !== me || sg.aborted) return; abort = null; d.querySelector("[data-a=go]").disabled = false; if (e && e.code === "not_granted") ai = null; say("AI 沒有回答成功，先用內建規則", 1); }
    }
    local(t); if (spec) second(t, base());
  }
  function local(t) {
    var o = null, b = base(); try { o = parseLocal(t); } catch (e) { say(String(e), 1); return; }
    if (!o) { say("看不出要畫哪些機構。試著寫出來，例如「升降」「夾爪」「吸盤」「推料」", 1); return; }
    if (b) { var n = o.units.length; o = Object.assign(normalize({ name: b.name, supply: b.supply, units: b.units.concat(o.units) }), {}); o.seq = defSeq(o); o.note.push("已在原本的圖加上 " + n + " 個迴路"); }
    spec = o; o.marks = o.marks || window.__nlu210.marks(); if (!$("t2d-s").classList.contains("bad")) say(""); review();
  }
  function review() {
    var M = mods(), cats = window.MODLIB.cats;
    var opt = Object.keys(cats).filter(function (c) { return c !== "S" && c !== "M"; }).map(function (c) { return '<optgroup label="' + esc(cats[c]) + '">' + M.filter(function (m) { return m.cat === c; }).map(function (m) { return '<option value="' + m.id + '">' + m.id + " " + esc(m.name) + "</option>"; }).join("") + "</optgroup>"; }).join("");
    $("t2d-r").innerHTML = (spec.marks ? '<div class="mk"><b>讀到的字</b>' + spec.marks.map(function (q) { return q[0] ? "<mark>" + esc(q[1]) + "</mark>" : esc(q[1]); }).join("") + "<small>沒有標色的字沒有用到。重要的條件沒標到時，請換個說法，或直接改下面的迴路。</small></div>" : "") + "<h4>我的理解，不對可以直接改</h4><div class=\"us\">" + spec.units.map(function (u, i) {
      var m = mod(u.m); return '<div class="u"><input type="text" data-i="' + i + '" data-k="name" value="' + esc(u.name) + '" aria-label="名稱"><select data-i="' + i + '" data-k="m" aria-label="迴路">' + opt + '</select><label>負載 kg<input type="number" min="0" step="0.1" data-i="' + i + '" data-k="kg" value="' + (u.kg || "") + '"></label><label>缸徑<input type="number" min="0" data-i="' + i + '" data-k="bore" placeholder="' + (u.kg ? "自動" : "20") + '" value="' + (u.bore || "") + '"></label><label>行程<input type="number" min="0" data-i="' + i + '" data-k="stroke" placeholder="100" value="' + (u.stroke || "") + '"></label><button type="button" class="x" data-rm="' + i + '" aria-label="移除 ' + esc(u.name) + '">×</button><small>' + esc(m.sel || m.use) + (m.warn ? "　注意：" + esc(m.warn) : "") + (spec.why && spec.why[i] && spec.why[i].length ? "<br>依據：" + spec.why[i].map(function (w) { return "「" + esc(w) + "」"; }).join("") : "") + "</small></div>";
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
  function lockV6() { var v6 = window.MODLIB.mods.filter(function (m) { return m.id === "V06"; })[0]; if (v6) v6.c.forEach(function (c) { if (c[0] === "A") c[7] = Object.assign({ lock: 1 }, c[7]); }); }
  lockV6();   /* 附鎖氣缸：迴路檢查不報會下滑 */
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
  window.__t2d = { reset: function () { cache = {}; lockV6(); }, say: say, acts: acts, mv: mv, open: open, parse: parseLocal, compose: compose, normalize: normalize, fromAI: fromAI, prompt: prompt, readJSON: readJSON, draw: draw, defSeq: defSeq, mods: mods, setAI: function (s) { ai = s; } };
  var css = document.createElement("style");
  css.textContent = "#b-t2d{color:#1D66AD;font-weight:600;white-space:nowrap}.t2d .dlgbox{width:min(820px,96vw);max-height:92vh;display:flex;flex-direction:column;padding:0}.t2d .th{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line);font-size:15px}.t2d .tb{padding:12px 14px;overflow:auto}.t2d .x{border:0;background:none;font-size:18px;line-height:1;cursor:pointer;color:#5B636E;padding:4px 8px}" +
    ".t2d textarea{width:100%;box-sizing:border-box;font:inherit;font-size:14px;line-height:1.6;padding:8px;border:1px solid #B4B9C1;border-radius:2px;resize:vertical}.t2d .ex{display:flex;flex-wrap:wrap;gap:4px 10px;margin:4px 0 8px;font-size:12px;color:#5B636E;align-items:center}.t2d .ex button{border:0;background:none;color:#1D66AD;cursor:pointer;padding:3px 0;font:inherit;text-decoration:underline}.t2d .pv{display:block;font-size:13px;margin-bottom:8px}.t2d .pv input{width:auto;margin:0 6px 0 0;vertical-align:-1px}" +
    ".t2d .ac{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.t2d .ac .btn{min-height:32px;padding:4px 14px}.t2d #t2d-s{font-size:12.5px;color:#5B636E}.t2d #t2d-s.bad{color:#C62828}.t2d h4{margin:16px 0 6px;font-size:13.5px}.t2d .u{display:grid;grid-template-columns:110px minmax(0,1fr) 92px 78px 78px 28px;gap:4px 6px;align-items:end;padding:7px 0;border-top:1px solid var(--line)}.t2d .u small{grid-column:1/-1;color:#5B636E;font-size:12px;line-height:1.5}.t2d .u input,.t2d .u select,.t2d .r2 input,.t2d .r2 select{width:100%;box-sizing:border-box;height:28px;margin:0;font-size:13px}.t2d .u label,.t2d .r2 label{font-size:11.5px;color:#5B636E;display:block}" +
    ".t2d .us+.btn{margin-top:6px}.t2d .r2{display:grid;grid-template-columns:260px minmax(0,1fr);gap:10px;margin-top:10px}.t2d .nt{margin:10px 0 0;padding-left:18px;font-size:12.5px;color:#7A4B00;line-height:1.6}.t2d .mk{margin-top:14px;font-size:13.5px;line-height:1.9;color:#5B636E}.t2d .mk b{color:var(--ink);margin-right:8px}.t2d .mk mark{background:#D6E8FA;color:#0F3F70;padding:1px 2px;border-radius:2px}.t2d .mk small{display:block;font-size:12px;line-height:1.5}.t2d .al{margin:4px 0 8px;padding-left:18px;line-height:1.6}.t2d .ot code{background:#EEF1F4;padding:1px 4px}.t2d .ot select{height:28px;max-width:100%}.t2d .ot{border:1px solid var(--line);padding:4px 12px 12px;margin-top:10px;font-size:13px}@media(max-width:700px){.t2d .u{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) 28px}.t2d .u>input{grid-column:1/4}.t2d .u>select{grid-column:1/-1;grid-row:2}.t2d .u>.x{grid-column:4;grid-row:1}.t2d .r2{grid-template-columns:1fr}.t2d textarea,.t2d input,.t2d select{font-size:16px!important}}";
  document.head.appendChild(css);
})();
