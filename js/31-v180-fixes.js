/* ===== v1.8.0 修正：口語搜尋、接錯管的檢查、空白圖模擬提示、放元件自動編標籤、手機面板 ===== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  /* =====================================================================
     1. 口語搜尋：現場常講的說法 → 程式裡用的名稱（元件庫、模組庫共用）
     ===================================================================== */
  var SYN = [
    ["氣缸", "汽缸", "風缸", "推桿", "cylinder"], ["壓力錶", "壓力表", "氣壓表", "gauge"], ["真空錶", "真空表"],
    ["止回閥", "單向閥", "逆止閥", "防逆流", "check valve"], ["調壓閥", "減壓閥", "調壓器", "regulator"],
    ["消音器", "消聲器", "silencer", "muffler"], ["調速", "節流閥", "調速閥", "速度控制", "節流", "快一點", "慢一點", "speed"],
    ["夾爪", "夾子", "夾具", "手指缸", "爪子", "gripper"], ["吸盤", "吸嘴", "真空墊", "suction"],
    ["連座", "閥島", "匯流板", "歧管", "manifold"], ["電磁閥", "solenoid", "線圈"],
    ["三點組合", "三聯件", "調理組", "frl"], ["二點組合", "二聯件"], ["氣源", "空壓機", "氣壓源", "空壓", "壓縮空氣", "air source"],
    ["接頭", "風管接頭", "管接頭", "快插", "fitting"], ["三通", "t型", "分岔"], ["l 接頭", "l型", "彎頭"], ["塞頭", "堵頭", "悶頭", "plug"],
    ["氣吹", "風槍", "吹氣", "噴嘴", "吹塵"], ["開關", "感應器", "感測器", "傳感器", "sensor"], ["按鈕", "push button"],
    ["殘壓", "洩壓", "排氣閥"], ["快速排氣", "快排"], ["梭動閥", "或閥"], ["雙壓閥", "與閥"], ["緩衝器", "避震器"],
    ["膠筒", "針筒", "膠管筒"], ["膠桶", "壓力桶"], ["儲氣罐", "風桶", "氣桶"], ["潤滑", "給油器"], ["真空產生器", "真空發生器", "ejector"],
    /* 動作與情境（模組庫） */
    ["升降", "上下", "垂直"], ["斷電", "停電", "沒電"], ["斷氣", "沒氣", "停氣"], ["掉落", "防掉", "防墜", "下滑", "不掉"], ["急停", "緊急停止", "e-stop"],
    ["取放", "手臂", "搬運", "pick"], ["同步", "一起動", "同時動"], ["推料", "推送", "推出"], ["擋停", "擋料", "阻擋"], ["壓合", "壓入", "沖壓"], ["旋轉", "轉動", "翻轉"], ["雙手", "兩手"], ["兩支", "雙缸", "兩缸"]
  ];
  function norm(s) { return String(s || "").toLowerCase().replace(/汽缸/g, "氣缸").replace(/錶/g, "表").replace(/臺/g, "台").replace(/\s+/g, " "); }
  var SN = SYN.map(function (g) { return g.map(norm); });
  function alts(w) {
    var out = [w];
    SN.forEach(function (g) { if (g.some(function (t) { return t === w || (w.length >= 2 && t.length >= 2 && w.indexOf(t) >= 0); })) g.forEach(function (t) { if (out.indexOf(t) < 0) out.push(t); }); });
    return out;
  }
  window.__syn180 = function (nm) { var t = norm(nm), o = []; SN.forEach(function (g) { if (g.some(function (w) { return w.length > 1 && t.indexOf(w) >= 0; })) g.forEach(function (w) { if (w.length > 1) o.push(w); }); }); return o; };
  window.__hit180 = function (text, q) {
    var t = norm(text), qn = norm(q).trim(); if (!qn) return true;
    if (t.indexOf(qn) >= 0) return true;
    if (alts(qn).some(function (a) { return t.indexOf(a) >= 0; })) return true;
    var ws = qn.split(" "); if (ws.length < 2) return false;
    return ws.every(function (w) { return alts(w).some(function (a) { return t.indexOf(a) >= 0; }); });
  };

  /* =====================================================================
     2. 迴路檢查：順著管線追氣，找出「有接、但接錯」的地方
        x 狀態＝控制閥全關，只剩直通元件 → 一開氣就會有壓力的地方
        * 狀態＝所有閥位都算通 → 再怎麼切閥都不會有氣的地方
     ===================================================================== */
  var CH = { cyl: /^cyl_|^gripper|^rodless$|^rotary$|^bellows$/ };
  function has(c, id) { return portsOf(c).some(function (p) { return p.id === id; }); }
  function netAt(st) {
    var S = window.__sim, K = S.S, keep = { force: K.force, pilot: K.pilot, cut: K.cut, virt: K.virt, vs:K.vs };
    try {
      K.force = {}; K.pilot = {}; K.cut = false; K.vs=Object.assign({},K.vs);
      state.comps.forEach(function (c) { if (S.ELEC[c.type] || S.vstate(c) !== undefined) K.force[c.id] = st; });
      return S.compute();
    } finally { Object.assign(K,keep); }
  }
  function dirValve(c) { return !!(window.__sim && window.__sim.valveConn(c.type, "*").length) && has(c, "1") && (has(c, "2") || has(c, "4")) && (has(c, "3") || has(c, "5")); }
  window.__drcX180 = function (nm) {
    var out = [], S = window.__sim, cs = state.comps;
    if (!S || !cs.some(function (c) { return /^(air_source|compressor)$/.test(c.type); })) return dup(nm, out);
    var X = netAt("x"), A = netAt("*"), wired = X.deg;
    function add(lv, ids, m) { out.push({ lv: lv, ids: ids, msg: m }); }
    function P(n, c, p) { return !!n.P[n.n(c.id + "." + p)]; }
    var plugs = {}; cs.forEach(function (c) { if (c.type === "plug") plugs[X.n(c.id + ".1")] = 1; });
    var bad = {};
    cs.forEach(function (c) {
      if (!dirValve(c)) return;
      var wk = ["2", "4"].filter(function (p) { return has(c, p) && P(X, c, p); });
      if (wk.length && !(/^(residual|hand32)$/.test(c.type) && P(X, c, "1"))) { add(0, [c.id], nm(c) + "：氣源直接接到工作口 " + wk.join("、") + "，閥怎麼切都控制不了。氣源要接 1 口"); bad[c.id] = 1; }
      var ex = ["3", "5"].filter(function (p) { return has(c, p) && P(X, c, p); });
      if (ex.length) {
        if (ex.length === 2 && !P(X, c, "1")) add(1, [c.id], nm(c) + "：3、5 口都接氣源。只有雙壓供氣才這樣接，不是的話請改接 1 口");
        else { add(0, [c.id], nm(c) + "：氣源接到排氣口 " + ex.join("、") + "。氣源要接 1 口，3、5 口接消音器"); bad[c.id] = 1; }
      }
      if (!bad[c.id] && wired[c.id + ".1"] && !P(A, c, "1") && !ex.length) { add(0, [c.id], nm(c) + "：1 口有接管，但往前找不到氣源"); bad[c.id] = 1; }
      [["5", "4"], ["3", "2"]].forEach(function (e) {
        if (!has(c, e[0]) || !wired[c.id + "." + e[0]]) return;
        var r = X.n(c.id + "." + e[0]), w = has(c, e[1]) ? X.n(c.id + "." + e[1]) : null;
        if (plugs[r] && !X.V[r] && !X.P[r] && w && wired[c.id + "." + e[1]] && !plugs[w]) add(0, [c.id], nm(c) + "：排氣口 " + e[0] + " 被塞頭堵住，氣排不掉，致動器會卡住。請改接消音器");
      });
    });
    cs.forEach(function (c) {
      if (CH.cyl.test(c.type) && has(c, "A") && has(c, "B") && wired[c.id + ".A"] && wired[c.id + ".B"] && X.n(c.id + ".A") === X.n(c.id + ".B"))
        add(0, [c.id], nm(c) + "：A、B 口接在同一條管，兩邊壓力一樣，推不動。請分別接到閥的 4、2 口");
      if (/^(check|pcheck)$/.test(c.type) && P(X, c, "2") && !P(A, c, "1")) add(0, [c.id], nm(c) + "：裝反了，氣從 2 口進來會被擋住。請按 M 鏡射或旋轉 180°，讓 1 口朝氣源");
      if (/^(silencer|silencer_v|silencer_t|exh_clean)$/.test(c.type) && P(X, c, "1")) add(0, [c.id], nm(c) + "：直接接到氣源，會一直漏氣。消音器要接在閥的排氣口");
      if (c.type === "blowoff" && P(X, c, "1")) add(1, [c.id], nm(c) + "：中間沒有閥，會一直吹氣");
    });
    if (cs.some(function (c) { return CH.cyl.test(c.type) || dirValve(c); }) && !cs.some(function (c) { return /^(frl|frl_e|fr2|filter|aff|afm|energy)$/.test(c.type); }))
      add(2, [], "氣源後面沒有過濾調壓（三點或二點組合），水分和雜質會直接進到閥和氣缸");
    loads(nm, add);
    return dup(nm, out);
  };
  /* 負載率、垂直軸防墜：填過負載的氣缸才檢查 */
  function loads(nm, add) {
    var bar = workingBar(), risky = null;
    state.comps.forEach(function (c) {
      var ld = c.props.load, kg = ld && parseFloat(ld.kg), cc = c.props.calc; if (!kg || !cc || !/^(cyl_|rodless$)/.test(c.type)) return;
      var v = /^v/.test(ld.mt || "h"), F = window.__sel180 ? window.__sel180.force(c, bar) : null; if (!F) return;
      var f = loadForce(c,F), r = f > 0 ? kg * 9.81 * (v ? 1 : 0.3) / f * 100 : null, lim = loadLimit(c);
      if(!cylinderEstimate(c))add(1,[c.id],nm(c)+"：特殊致動器，請依型錄核對負載");
      else if(designPressure(c,bar).missing)add(0,[c.id],nm(c)+"：供氣路徑不完整，無法判定負載率");
      else if (!f) add(0,[c.id],nm(c)+"：此方向無氣壓出力，請核對安裝方向與彈簧規格");
      else if (r > 100) add(0, [c.id], nm(c) + "：負載 " + kg + " kg 超過出力（負載率 " + r.toFixed(0) + "%）");
      else if (r > lim) add(1, [c.id], nm(c) + "：負載率 " + r.toFixed(0) + "%，超過建議的 " + lim + "%，請加大缸徑");
      if (v) {
        if (!risky) { risky = {}; try { window.__v160.safeRows().forEach(function (q) { if (/下滑/.test(q.risk)) risky[q.id] = 1; }); } catch (e) {} }
        if (risky[c.id] && !(c.props && c.props.lock)) add(1, [c.id], nm(c) + "：垂直負載可能下滑，需另行驗證失效及復歸狀態");
      }
    });
  }
  function dup(nm, out) {
    var m = {};
    state.comps.forEach(function (c) {
      var t = String((c.props || {}).tag || "").trim().toUpperCase(); if (!t || c.type === "note" || c.type === "blank" || c.type === "island") return;
      if (!(CH.cyl.test(c.type) || dirValve(c) || (window.__sim && window.__sim.ELEC[c.type]) || /^(pad|pad_bel|psw_e|vac_sw)$/.test(c.type))) return;
      (m[t] = m[t] || []).push(c);
    });
    Object.keys(m).forEach(function (t) { if (m[t].length > 1) out.push({ lv: 1, ids: m[t].map(function (c) { return c.id; }), msg: "標籤「" + m[t][0].props.tag + "」有 " + m[t].length + " 個元件重複，動作順序和 I/O 表會分不清楚" }); });
    return out;
  }

  /* =====================================================================
     3. 空白圖按「動作模擬」：不進模擬，改問要不要放一個範例
     ===================================================================== */
  window.__simGuard180 = function () {
    var S = window.__sim; if (!S) return false;
    if (S.actList().length || S.valveList().length) return false;
    var none = !state.comps.length;
    if (none && window.__lib138) uiConfirm("圖面是空的，還沒有東西可以模擬。\n要放一個基本範例（電磁閥控制一支氣缸）嗎？", function () { window.__lib138.insert("H01", { supply: true }); narrowClose(); setTimeout(function () { S.start(); }, 60); }, "放範例並模擬", false);
    else uiAlert("圖上還沒有氣缸、夾爪或閥，放上去接好管再模擬");
    return true;
  };

  /* =====================================================================
     4. 放元件、貼上時自動編標籤：圖上看到的代號就是模擬和動作順序用的代號
     ===================================================================== */
  function usedTags(skip) { var u = {}; state.comps.forEach(function (c) { var t = String((c.props || {}).tag || "").trim(); if (t && !(skip && skip[c.id])) u[t.toUpperCase()] = 1; }); return u; }
  function freshTag(c, u) {
    var t = null, k;
    if (CH.cyl.test(c.type)) { for (k = 0; k < 260 && !t; k++) { var s = String.fromCharCode(65 + k % 26) + (k >= 26 ? Math.floor(k / 26) : ""); if (!u[s]) t = s; } }
    else if (window.__sim && window.__sim.ELEC[c.type]) { for (k = 1; k < 999 && !t; k++) if (!u["SV" + k]) t = "SV" + k; }
    return t;
  }
  function bump(t, u) { var m = /^(.*?)(\d+)$/.exec(t); if (!m || /^(note|blank|island)$/.test(t)) return null; for (var k = +m[2] + 1; k < 9999; k++) if (!u[(m[1] + k).toUpperCase()]) return m[1] + k; return null; }
  window.__autoTag180 = function (c) { if (!c || !c.props || String(c.props.tag || "").trim()) return; var t = freshTag(c, usedTags()); if (t) c.props.tag = t; };
  var _paste = window.pasteClip;
  window.pasteClip = function () {
    var before = {}; state.comps.forEach(function (c) { before[c.id] = 1; });
    var r = _paste.apply(this, arguments), u = usedTags(), nw = state.comps.filter(function (c) { return !before[c.id]; }), skip = {}, ch = 0;
    if (!nw.length) return r;
    nw.forEach(function (c) { skip[c.id] = 1; }); u = usedTags(skip);
    nw.forEach(function (c) { var t = String(c.props.tag || "").trim(); if (t && u[t.toUpperCase()]) { var n = freshTag(c, u) || bump(t, u); if (n) { c.props.tag = n; t = n; ch = 1; } } if (t) u[t.toUpperCase()] = 1; });
    if (ch) { render(); try { refreshBOM(); } catch (e) {} autosave(); }
    return r;
  };

  /* =====================================================================
     5. 手機：插入模組後收起面板；模擬面板改成下半部，圖留在上半部
     ===================================================================== */
  function narrow() { return window.innerWidth <= 760; }
  function narrowClose() { if (!narrow()) return; document.body.classList.remove("lopen", "ropen"); }
  document.addEventListener("click", function (e) {
    if (!narrow() || !e.target.closest) return;
    if (e.target.closest("#lib-ins,[data-ins]")) setTimeout(function () { narrowClose(); fitView(); }, 0);
    if (e.target.closest("#b-sim")) narrowClose();
  });
  var _start = 0;
  setInterval(function () {
    var on = !!(window.__sim && window.__sim.S.on);
    if (on === !!_start) return; _start = on ? 1 : 0;
    document.body.classList.toggle("simm180", on);
    if (narrow()) narrowClose();
    if (narrow()||matchMedia("(min-width:761px) and (max-width:1100px)").matches) {
      setTimeout(function () { window.dispatchEvent(new Event("resize")); fitView(); }, 30);
    }
  }, 120);
  var css = document.createElement("style");
  css.textContent = "@media (max-width:760px){#pg-draw .toolbar{display:flex}#b-sim{order:-2}#b-drc{order:-1}" +
    "body.simm180 #simpanel{left:0!important;right:0!important;top:auto!important;bottom:0!important;width:auto!important;max-height:46vh!important;border-radius:0!important;box-sizing:border-box;z-index:80}" +
    "body.simm180 #simbar{display:none!important}body.simm180 #pg-draw .canvasbox{max-height:calc(54vh - 71px)}" +
    "#simtour{width:auto!important;left:12px!important;right:12px!important;transform:none!important;bottom:auto!important;top:90px;position:fixed!important;z-index:96}" +
    "#airwrap,#force160,#io160,#safe160,#bomwrap,#bomagg{overflow-x:auto}#drc134{left:8px;right:8px!important;width:auto!important}}";
  document.head.appendChild(css);
})();
