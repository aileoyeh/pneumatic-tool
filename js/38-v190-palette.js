/* ===== v1.9.0 元件庫：依配管順序分類，每類先放常用的，其他收在「更多」；搜尋可用口語、英文、SMC 系列，打錯字也找得到 ===== */
(function () {
  "use strict";
  /* 分類順序照氣流走：氣源 → 閥 → 流量 → 氣缸 → 真空 → 感測 → 配管。[名稱, 常用, 更多] */
  var CATS = [
    ["氣源處理", "air_source fr2 frl frl_e regline residual gauge itv tank", "regulator filter filter_a lfil aff afm afd lubricator frm mrg frlg svc regp regpil softst booster relief dryer dryer_ad aftercool drain compressor energy"],
    ["電磁閥", "v52s v52d v53c v53e v32s v22 island", "v53o v32so v32d v22no v42s v42d v43c v43e v43o v33c v33e v33o mf_blank"],
    ["氣控閥", "v52p v52pd v32p", "v53pc v53pe v53po v32pd v32po v22p"],
    ["手動閥・機械閥", "hand32 push32 ballv mech32", "hand52 hand53 push52 foot32 mech32i mech32p mech52"],
    ["流量與單向", "flowout flowin check pcheck qexh", "flowmid flowfix orifice flowdual flow_rel flow_pc ass_o ass_i qexh_s qexh_t shuttle twop seqv delayv"],
    ["氣缸", "cyl_double cyl_thin cyl_guide cyl_slide rodless cyl_single cyl_stop", "cyl_pen cyl_cush cyl_dblrod cyl_spe cyl_ext cyl_nr cyl_2nr cyl_snr cyl_spnr cyl_cush2 cyl_boss cyl_sc cyl_sc2 cyl_lock cyl_read cyl_brk cyl_clamp cyl_tandem multi_cyl cyl_hyd cyl_hyd2"],
    ["夾爪與擺動", "gripper gripper_a rotary blowoff", "gripper3 rotary_s motor_air bellows shock aoconv"],
    ["真空", "vac_gen vac_mod pad vac_filter vac_sw vac_rel", "vac_gens vac_ms vac_msg vac_mss vac_swu vac_gauge vac_pump pad_bel"],
    ["感測與開關", "psw_e flowsw", "pswm psen pe_relay fmeter indic"],
    ["配管與消音", "tee silencer_v silencer plug fit_s cross", "ytee fit_l qcoup rjoint silencer_t exh_clean exhport"],
    ["點膠元件", "dispv syr gtank needle", ""],
    ["其他", "note blank", ""]
  ];
  /* SMC 型錄英文名稱與代表系列（只供搜尋和提示，實際型號請查型錄） */
  var META = {
    air_source: "air supply", fr2: "filter regulator AW AC", frl: "air combination F.R.L. AC", frl_e: "soft start residual pressure AV", regline: "regulator AR", regulator: "regulator with gauge AR", regp: "precision regulator IR", regpil: "air operated regulator", itv: "electro-pneumatic regulator ITV", gauge: "pressure gauge G46", tank: "air tank VBAT", residual: "residual pressure relief VHS",
    filter: "air filter AF", filter_a: "air filter auto drain AF", lfil: "line filter", aff: "main line filter AFF", afm: "mist separator AFM AM", afd: "micro mist separator AFD AMD", lubricator: "lubricator AL", frm: "air combination mist separator AC", mrg: "air combination AC", frlg: "air combination gauge AC", svc: "service unit simplified", softst: "soft start valve AV", booster: "booster regulator VBA", relief: "relief valve safety", dryer: "refrigerated air dryer IDF IDG", dryer_ad: "desiccant dryer ID", aftercool: "aftercooler HAA cooler", drain: "auto drain AD", compressor: "air compressor",
    v52s: "5/2 single solenoid SY SYJ VF VQ SV 5口 2位", v52d: "5/2 double solenoid SY SYJ VF VQ SV 5口 2位", v53c: "5/3 closed center SY VF 5口 3位 中封", v53e: "5/3 exhaust center SY VF 5口 3位 中排 中洩", v53o: "5/3 pressure center SY VF 5口 3位 中壓", v32s: "3/2 single solenoid normally closed VT VK SYJ300 V100 3口 2位 常閉", v32so: "3/2 normally open VT VK 3口 常開", v32d: "3/2 double solenoid 3口", v22: "2/2 solenoid VX normally closed 2口 常閉 切斷", v22no: "2/2 solenoid VX normally open 2口 常開", v42s: "4/2 single solenoid 4口", v42d: "4/2 double solenoid 4口", v43c: "4/3 closed 4口 3位", v43e: "4/3 exhaust 4口 3位", v43o: "4/3 open 4口 3位", v33c: "3/3 closed 3口 3位", v33e: "3/3 exhaust 3口 3位", v33o: "3/3 open 3口 3位", island: "manifold SS5Y 閥座", mf_blank: "blanking plate",
    v52p: "5/2 air operated SYA VFA pilot", v52pd: "5/2 double air operated SYA VFA pilot", v32p: "3/2 air operated VTA SYJA pilot", v32po: "3/2 air operated normally open", v53pc: "5/3 air operated closed SYA VFA", v53pe: "5/3 air operated exhaust", v53po: "5/3 air operated pressure", v32pd: "3/2 double air operated", v22p: "2/2 air operated VXA",
    hand32: "hand valve lever VH VHK", hand52: "hand valve lever VH", hand53: "hand valve VH 5/3", push32: "push button VM", push52: "push button VFM", foot32: "foot pedal VM", mech32: "roller lever VM", mech32i: "one way roller idle return VM", mech32p: "plunger VM", mech52: "roller VFM", ballv: "ball valve finger valve VHK",
    flowout: "speed controller meter-out AS", flowin: "speed controller meter-in AS", flowmid: "throttle valve needle AS1002F", flowfix: "one way fixed", orifice: "fixed orifice", flowdual: "dual speed controller ASD", flow_rel: "speed controller residual pressure release AS-E", flow_pc: "speed controller pilot check ASP", ass_o: "safety speed control valve ASS meter-out", ass_i: "safety speed control valve ASS meter-in", check: "check valve non-return AK AKH", pcheck: "pilot check valve AKP ASP", qexh: "quick exhaust AQ", qexh_s: "quick exhaust silencer AQ", qexh_t: "quick exhaust throttle ASV", shuttle: "shuttle valve OR VR1210", twop: "dual pressure valve AND VR1211", seqv: "sequence valve", delayv: "time delay valve VR2110",
    cyl_double: "double acting CM2 CG1 MB CA2 CP96", cyl_thin: "compact cylinder CQ2 CDQ2 CQS", cyl_pen: "CJ2 CDJ2 pin", cyl_guide: "guide MGP MGPM", cyl_slide: "slide table MXQ MXS MXH", rodless: "magnetically coupled rodless CY3 CY1 MY1", cyl_single: "single acting spring return CJ2 CM2", cyl_stop: "stopper RSQ RSH RS2H", cyl_cush: "air cushion CG1 MB", cyl_dblrod: "double rod CXS CM2W CG1W", cyl_spe: "single acting spring extend", cyl_ext: "single acting external return", cyl_nr: "non-rotating CM2K CG1K", cyl_2nr: "double non-rotating", cyl_snr: "single non-rotating", cyl_spnr: "single non-rotating extend", cyl_cush2: "double rod cushion", cyl_boss: "rear boss mount", cyl_sc: "built in speed controller CVQ", cyl_sc2: "double rod built in speed controller", cyl_lock: "lock cylinder CNA CLQ CNG", cyl_read: "stroke reading CE1 CE2", cyl_brk: "stroke reading brake CE2 ML2B", cyl_clamp: "rotary clamp MK", cyl_tandem: "tandem", multi_cyl: "multi position double stroke", cyl_hyd: "air-hydro CC", cyl_hyd2: "air-hydro double rod CC",
    gripper: "air gripper parallel MHZ2 MHF2 MHL2", gripper_a: "air gripper angular MHC2 MHY2", gripper3: "3 finger MHS3", rotary: "rotary actuator CRQ2 CRB MSQ", rotary_s: "rotary single acting", motor_air: "air motor", blowoff: "blow gun nozzle KN VMG", shock: "shock absorber RB", bellows: "bellows",
    vac_gen: "vacuum ejector ZH ZU ZK2", vac_gens: "vacuum ejector silencer ZH ZK2", vac_ms: "multistage ejector ZL", vac_msg: "multistage ejector ZL gauge", vac_mss: "multistage ejector ZL switch", vac_mod: "vacuum unit ZK2 ZQ", pad: "vacuum pad ZP ZP3", pad_bel: "bellows pad ZP", vac_filter: "vacuum filter ZFC AFJ", vac_sw: "vacuum switch ZSE", vac_swu: "vacuum pressure switch unit", vac_rel: "vacuum release valve", vac_gauge: "vacuum gauge GZ46", vac_pump: "vacuum pump",
    psw_e: "digital pressure switch ISE", flowsw: "digital flow switch PFM PF2A", pswm: "pressure switch IS10", psen: "pressure sensor PSE", pe_relay: "pneumatic electric relay", fmeter: "flow meter", indic: "pneumatic indicator VR3110",
    tee: "union tee KQ2T", cross: "cross KQ2", ytee: "union Y KQ2U", fit_s: "straight KQ2H", fit_l: "elbow KQ2L", plug: "plug KQ2P", silencer: "silencer AN", silencer_v: "silencer AN", silencer_t: "silencer throttle ASN2", exh_clean: "exhaust cleaner AMC", exhport: "exhaust port", qcoup: "quick coupler KK S coupler", rjoint: "rotary joint KS MQR"
  };
  var POS = {}, KEY = "pt190_more", more = {}, fuse = null, sig = "";
  try { more = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  CATS.forEach(function (c) { c[1] = c[1].split(" "); c[2] = c[2] ? c[2].split(" ") : []; c[1].concat(c[2]).forEach(function (k, i) { POS[k] = [c[0], i < c[1].length]; }); });
  /* Notion 改過分類、或後端新增的符號：放進對應分類的「更多」 */
  var ALIAS = { "氣源與調理": "氣源處理", "手動閥": "手動閥・機械閥", "致動器": "夾爪與擺動", "真空模組": "真空", "閥類": "流量與單向", "配管接頭": "配管與消音", "塞頭與螺絲": "配管與消音", "方向閥": "電磁閥" };
  Object.keys(POS).forEach(function (k) { if (SYM[k]) SYM[k].cat = POS[k][0]; });
  function groups() {
    var G = CATS.map(function (c) { return { n: c[0], a: [], b: [] }; }), by = {}; G.forEach(function (g) { by[g.n] = g; });
    function put(k, common) { var s = SYM[k]; if (!s || s.hidden) return; var n = ALIAS[s.cat] || s.cat, g = by[n]; if (!g) { g = by[n] = { n: n, a: [], b: [] }; G.splice(G.length - 1, 0, g); } g[common && POS[k] && POS[k][0] === n ? "a" : "b"].push(k); }
    CATS.forEach(function (c) { c[1].forEach(function (k) { put(k, true); }); c[2].forEach(function (k) { put(k, false); }); });
    Object.keys(SYM).forEach(function (k) { if (!POS[k]) put(k, false); });
    return G;
  }
  function item(k) { var e = palItem(k), s = SYM[k]; e.title = s.nm + (META[k] ? "　" + META[k] : "") + (s.nosim ? "（只畫圖，不參與模擬）" : ""); return e; }
  function head(pal, t, id) { var h = document.createElement("div"); h.className = "pcat"; if (id) h.id = id; h.textContent = t; pal.appendChild(h); var g = document.createElement("div"); g.className = "pal"; pal.appendChild(g); return g; }
  function doc(k) { var s = SYM[k]; return { k: k, nm: s.nm, ds: (s.ds || "") + " " + (META[k] || ""), cat: s.cat, syn: window.__syn180 ? window.__syn180(s.nm) : [] }; }
  function docs() { return Object.keys(SYM).filter(function (k) { return !SYM[k].hidden; }).map(doc); }

  /* ---------- 搜尋：先找完全包含（含口語同義詞），再用 Fuse.js 找相近的 ---------- */
  function rank(k) { return POS[k] && POS[k][1] ? 0 : 1; }
  function typo(list, keys, q, th) { return new window.Fuse(list, { keys: keys, threshold: th, ignoreLocation: true, includeScore: true, minMatchCharLength: 1 }).search(q); }
  function find(q) {
    var D = docs(), ql = q.toLowerCase(), hit = [];
    D.forEach(function (d) {
      var nm = d.nm.toLowerCase(), all = (d.nm + " " + d.ds + " " + d.cat).toLowerCase(), s = nm === ql || d.k === ql ? 0 : nm.indexOf(ql) === 0 ? 1 : nm.indexOf(ql) >= 0 ? 2 : new RegExp("(^|\\s)" + ql.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(all) ? 3 : all.indexOf(ql) >= 0 ? 5 : window.__hit180(d.nm, q) ? 3 : window.__hit180(all, q) ? 6 : -1;
      if (s >= 0) hit.push([s + rank(d.k) * .5, d.k]);
    });
    hit.sort(function (a, b) { return a[0] - b[0]; });
    var out = hit.map(function (h) { return h[1]; }); if (out.length || !window.Fuse) return { l: out, fz: [] };
    var keys = [{ name: "nm", weight: 3 }, { name: "cat", weight: 2 }, { name: "syn", weight: 2 }, { name: "ds", weight: 1 }], qs = q.replace(/\s+/g, ""), r = typo(D, keys, qs, .4); if (!r.length) r = typo(D, ["nm"], qs, .55);
    return { l: [], fz: r.sort(function (a, b) { return Math.round((a.score - b.score) * 20) || rank(a.item.k) - rank(b.item.k); }).slice(0, 9).map(function (x) { return x.item.k; }) };
  }
  window.__fz190 = { find: find, groups: groups, mods: function (mods, q) { if (!window.Fuse) return []; var qs = q.replace(/\s+/g, ""), k = [{ name: "name", weight: 3 }, "use", "sel", "keys"], r = typo(mods, k, qs, .4); if (!r.length) r = typo(mods, ["name"], qs, .55); return r.slice(0, 12).map(function (x) { return x.item; }); } };

  window.__pal190 = function (pal, q) {
    var g;
    if (q) {
      var r = find(q), L0 = r.l.length ? r.l : r.fz;
      if (!L0.length) { var no = document.createElement("div"); no.style.cssText = "color:#666;font-size:12px;padding:8px"; no.textContent = "找不到「" + q + "」。換個說法試試，例如「調速」「SY」「單向閥」。"; pal.appendChild(no); return; }
      g = head(pal, r.l.length ? "找到 " + L0.length + " 個" : "沒有完全符合的，以下是相近的"); L0.forEach(function (k) { var e = item(k), c = document.createElement("div"); c.className = "pcn190"; c.textContent = SYM[k].cat; e.appendChild(c); g.appendChild(e); }); return;
    }
    g = head(pal, "最近使用", "pal-recent-h"); g.id = "pal-recent-grid"; buildRecent();
    groups().forEach(function (c) {
      if (!c.a.length && !c.b.length) return; var a = c.a, b = c.b; if (!a.length) { a = b.slice(0, 3); b = b.slice(3); }
      var gr = head(pal, c.n); a.forEach(function (k) { gr.appendChild(item(k)); }); if (!b.length) return;
      var on = !!more[c.n], bt = document.createElement("button"); bt.type = "button"; bt.className = "pmore190"; bt.setAttribute("data-more", c.n); bt.textContent = on ? "收起" : "更多 " + b.length + " 個"; bt.setAttribute("aria-expanded", on);
      if (on) b.forEach(function (k) { gr.appendChild(item(k)); }); gr.appendChild(bt);
    });
  };
  document.getElementById("palette").addEventListener("click", function (e) {
    var b = e.target.closest("[data-more]"); if (!b) return; var n = b.getAttribute("data-more"); if (more[n]) delete more[n]; else more[n] = 1;
    try { localStorage.setItem(KEY, JSON.stringify(more)); } catch (er) {}
    var sc = document.getElementById("side-l"), y = sc && sc.scrollTop, lp = document.getElementById("lp-parts"), y2 = lp && lp.scrollTop; buildPalette(); if (sc) sc.scrollTop = y; if (lp) lp.scrollTop = y2;
  });
  var css = document.createElement("style");
  css.textContent = ".pmore190{grid-column:1/-1;margin:2px 4px 0;height:26px;border:1px solid var(--line);border-radius:2px;background:#fff;color:#1D66AD;font:inherit;font-size:12px;cursor:pointer}.pmore190:hover{background:#EAF2FA}.pcn190{font-size:10px;color:var(--sub);line-height:1.2}";
  document.head.appendChild(css);
  try { buildPalette(); render(); } catch (e) { console.warn(e); }
})();
