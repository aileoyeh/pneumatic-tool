/* ===== v2.7.0 配件規則：填了主件型號，列出要另外買的配件（資料來自 Notion「配件規則庫」） =====
   規則 = { id, cat 主件類別, brand, series[], kind 配件類別, name, model 建議型號, cond 適用條件, must, ok 已確認, note }
   條件能從型號判斷的自動判斷（yes／no），不能的列出來讓人決定（ask）。改規則請改 Notion。 */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, RULES = [];
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function up(s) { return String(s || "").toUpperCase().replace(/[－–—]/g, "-").replace(/[×＊*]/g, "X").replace(/\s+/g, " ").trim(); }
  /* 前面的料號拿掉：170903 DFM-12-40 */
  function core(m) { return up(m).replace(/^\d{5,8}[\s:：-]+(?=[A-Z])/, ""); }
  function brandOf(b) { b = up(b); return /FESTO/.test(b) ? "Festo" : /SMC/.test(b) ? "SMC" : /AIRTAC|亞德客/.test(b) ? "AirTAC" : /金器|MINDMAN/.test(b) ? "金器" : String(b || ""); }
  function set(list) {
    RULES = (Array.isArray(list) ? list : []).filter(function (r) { return r && r.name && Array.isArray(r.series) && r.series.length && (!r.status || r.status === "啟用"); }).map(function (r) { var o = {}; ["id", "cat", "brand", "kind", "name", "model", "cond", "note"].forEach(function (k) { o[k] = String(r[k] == null ? "" : r[k]).slice(0, 600); }); o.series = r.series.map(up).filter(Boolean); o.must = !!r.must; o.ok = !!r.ok; return o; });
    try { render(); refreshBOM(); } catch (e) {} return RULES.length;
  }

  /* ---------- 型號 → 系列 ---------- */
  function hit(r, model, brand) {
    if (brand && brandOf(r.brand) !== brand) return null; var L = [model]; if (/^(CD|MD)/.test(model)) L.push(model[0] + model.slice(2));   /* SMC 附磁環 CDQ2 → CQ2 */
    var best = null; r.series.forEach(function (s) { L.forEach(function (m) { var k = /^([A-Z]+\d)000$/.exec(s); if (k) { if (new RegExp("^" + k[1] + "\\d{3}").test(m)) best = best || s; return; }   /* SY5000 系列＝SY5120、SY5220… */
      if (m.indexOf(s) !== 0) return; var nx = m.charAt(s.length); if (r.brand === "AirTAC" && !/\d/.test(nx)) return; if (/[A-Z]$/.test(s) && r.brand !== "SMC" && r.brand !== "AirTAC" && /[A-Z]/.test(nx)) return; if (!best || s.length > best.length) best = s; }); }); return best;
  }
  function sizeOf2(model, calc) {
    var m; try { var p = window.__model162.parse(model); if (p && p.bore) return p.bore; } catch (e) {}
    if ((m = /^VUV[GS]-[A-Z]+(\d{2})/.exec(model)) || (m = /^[A-Z]{2,6}-(\d{1,3})(?:-|$)/.exec(model))) return +m[1]; return calc && calc.bore || 0;
  }

  /* ---------- 建議型號文字 → 這個主件能用的選項 ---------- */
  function inList(t, n) { return t.split(/[、,，\/及和]/).some(function (x) { var m = /(\d+)\s*[~～]\s*(\d+)/.exec(x); if (m) return n >= +m[1] && n <= +m[2]; m = /(\d+)/.exec(x); return !!m && +m[1] === n; }); }
  function guide(model) { return (/^[A-Z]{2,5}-\d.*?-(GF|KF|FA|G)(?:-|$)/.exec(model) || [])[1] || ""; }
  /* 只切括號外面的分隔 */
  function cutAt(t, re) { var out = [], d = 0, c = ""; for (var i = 0; i < t.length; i++) { var h = t[i]; if (h === "（") d++; if (h === "）") d--; var m = !d && re.exec(t.slice(i)); if (m && m.index === 0) { out.push(c); c = ""; i += m[0].length - 1; } else c += h; } out.push(c); return out; }
  var THR = { "G1/8": "G18", "G1/4": "G14", "G3/8": "G38" };
  function options(r, model, size) {
    var out = [], sized = false, heads = [], any = /□＝缸徑/.test(r.model), map = {}, mp = /（(\d+[^）]*：M[^）]*)）/.exec(r.model);
    if (mp) mp[1].split(/；/).forEach(function (x) { var k = /^\s*([\d\/、~]+)：(.+)$/.exec(x); if (k && size && inList(k[1], size)) map.th = k[2].replace(/^M/, "").trim(); });
    cutAt(r.model.replace(/（(?:□＝|\d+[^）]*：M)[^）]*）/g, "").replace(/；?□＝[^；]*/g, ""), /^[；;]/).forEach(function (seg) {
      seg = seg.trim(); if (!seg) return; var lab = "", keep = true, m = /^([^：:（]{1,24}|[^：:]*（[^）]*）)[：:]\s*([\s\S]+)$/.exec(seg);
      if (m) { lab = m[1].trim(); seg = m[2]; } else if ((m = /^((?:[A-Z]\s)?[\u4e00-\u9fff＋]{1,12}(?:（[^）]*）)?)\s+(?=[A-Z0-9])([\s\S]+)$/.exec(seg))) { lab = m[1]; seg = m[2]; }
      if (/^(缸徑|尺寸|閥尺寸)/.test(lab) || /^[\d\s、~～\/，]+$/.test(lab)) { sized = true; keep = !size || inList(lab.replace(/^[^\d]+/, ""), size); lab = ""; }
      seg = seg.replace(/\s*(?:搭配|加訊號)[\s\S]*$/, ""); var got = [], prev = "";
      cutAt(seg, /^(?:\s*\/\s+|\s+\/\s*|、(?=[A-Z…-])|，)/).forEach(function (x) {
        x = x.trim(); if (/^例/.test(x)) return; var u = /^([\d~～\/、]+)\s*用\s*([\s\S]+)$/.exec(x), ok = true; if (u) { sized = true; ok = !size || inList(u[1], size); x = u[2]; }
        var q = /（([^）]*)）/.exec(x), tip = q ? q[1] : "", v = x.replace(/（[^）]*）/g, "").replace(/\s*[\u4e00-\u9fff][\s\S]*$/, "").replace(/[，、,;\s]+$/, "").trim(); if (!v) return;
        if (v[0] === "…") { heads.forEach(function (h) { got.push({ v: h + v.slice(1).trim(), lab: lab, tip: tip, ok: ok }); }); return; }
        if (v[0] === "-" && prev) { var p = prev.split("-"), k = v.slice(1).split("-"); v = p.slice(0, p.length - k.length).concat(k).join("-"); }   /* 「…-M5 / -M7」：換掉最後幾段 */
        if (!/[A-Z]/.test(v)) return; prev = v; if (any && size) v = v.replace(/□/g, size); else if (map.th) v = v.replace(/M□/, "M" + map.th); got.push({ v: v, lab: lab, tip: tip, ok: ok });
      });
      var h2 = got.map(function (o) { return (/^([A-Z]+-)M\d/.exec(o.v) || [])[1]; }).filter(Boolean); h2.forEach(function (h) { if (heads.indexOf(h) < 0) heads.push(h); });
      var last = got[got.length - 1], n = /每缸\s*(\d+)\s*個/.exec(seg); if (last && last.tip && got.every(function (o) { return o === last || !o.tip; })) got.forEach(function (o) { o.tip = last.tip; }); if (n) got.forEach(function (o) { o.q = +n[1]; });
      if (keep) out = out.concat(got.filter(function (o) { return o.ok; }));
    });
    function only(f) { var g = out.filter(f); if (g.length) out = g; return g.length; }
    /* 用 020、032 標缸徑的 */
    if (size) { var pad = ("00" + size).slice(-3), z = out.filter(function (o) { return /-[A-Z]?0\d\d(?!\d)/.test(o.v); }); if (z.some(function (o) { return o.v.indexOf(pad) > 0; })) out = out.filter(function (o) { return z.indexOf(o) < 0 || o.v.indexOf(pad) > 0; }); }
    /* 註明給哪個分型用的：VUVG-L、VUVG-LK */
    var sub = (/^([A-Z]+-[A-Z]+)\d/.exec(model) || [])[1]; if (sub && out.some(function (o) { return o.tip === sub; })) out = out.filter(function (o) { return !/^[A-Z]+-[A-Z]+$/.test(o.tip) || o.tip === sub; });
    /* 註明導軌型式的（KF、GF、G）：型號裡有就只留那一種 */
    var gd = guide(model); if (gd && out.some(function (o) { return o.tip === gd; })) out = out.filter(function (o) { return !/^(G|GF|KF|FA)$/.test(o.tip) || o.tip === gd; });
    /* 牙口：先看括號註明，再看型號裡的牙口 */
    var pt = (/-(M3|M5|M7|G18|G14|G38)(?:-|$)/.exec(model) || [])[1]; if (pt && !only(function (o) { return o.tip.replace(/G\d\/\d/g, function (x) { return THR[x] || x; }).split(/[\/、，\s]/).indexOf(pt) >= 0; })) only(function (o) { return new RegExp("-" + pt + "(?:-|$)").test(o.v); });
    var fam = (/^([A-Z]+\d+)-/.exec(model) || [])[1]; if (fam) only(function (o) { return o.v.indexOf(fam + "-") === 0; });
    var seen = {}; return { list: out.filter(function (o) { return seen[o.v] ? false : (seen[o.v] = 1); }), miss: sized && !!size && !out.length };
  }

  /* ---------- 適用條件：能從型號看出來的就判斷 ---------- */
  function toks(t) { return (t.match(/[+-]?[A-Z][A-Z0-9+.]*|\+[A-Z0-9.]+/gi) || []).map(up); }
  function has(model, k) { k = k.replace(/[.+*?^${}()|[\]\\]/g, "\\$&"); return new RegExp("(?:^|[^A-Z])" + k.replace(/^-/, "") + "(?![A-Z0-9])|\\d" + k.replace(/^-/, "") + "(?![A-Z0-9])").test(model); }
  function judge(r, model, c, size) {
    var t = r.cond.replace(/，?例\s*[A-Z][^，。）]*/g, "").replace(/（[^）]*）/g, " "), st = t.trim() ? "ask" : "yes", m, onBase = !!(c && c.type !== "island" && onIsland(c));
    if (/依[^，。]{0,16}(?:選|尺寸|機種|型式)|排氣口$|口排氣|出貨沒有/.test(t.trim())) st = "yes"; var zs = /（尺寸\s*([\d\/]+)）/.exec(r.name); if (zs && size && !inList(zs[1], size)) return "no";
    var ser = hit(r, model, "") || ""; if (/^[A-Z]+$/.test(ser)) { var sub = []; (t + " " + r.name).replace(new RegExp(ser + "-([A-Z]+(?:\\/-?[A-Z]+)*)(?!\\d)", "g"), function (x, s) { s.split(/\/-?/).forEach(function (y) { sub.push(y); }); }); if (sub.length) { var me = (new RegExp("^" + ser + "-([A-Z]+)").exec(model) || [])[1]; var g = guide(model), gs = sub.filter(function (x) { return /^(G|GF|KF|FA)$/.test(x); }); if (me && sub.indexOf(me) < 0 || g && gs.length && gs.indexOf(g) < 0) return "no"; if (/匯流排板/.test(t)) return onBase ? "yes" : "ask"; } }
    if ((m = /(?:尾碼不是|型號沒有|沒帶|沒有\s*(?=\+))\s*((?:[+-]?[A-Z][A-Z0-9+]*(?:[\/、或 ]+)?)+)/i.exec(t))) { if (toks(m[1]).some(function (k) { return has(model, k); })) return "no"; if (/型號沒有/.test(m[0]) || /^型號沒帶/.test(t.trim())) st = "yes"; }
    if ((m = /型號(?:結尾|尾碼)是\s*(-?[A-Z0-9]+)/i.exec(t))) return new RegExp(m[1].replace(/^-/, "-") + "$").test(model) ? "yes" : "no";
    if ((m = /(?:型號含|型號帶|帶 E-box|型號選)\s*(?:E-box\s*)?((?:[A-Z]+\d*[A-Z0-9]*(?:\s*[\/、或]\s*)?)+)/i.exec(t)) && !/連接板|S（/.test(r.cond)) { var k = toks(m[1]).filter(function (x) { return x !== "E" && x !== "BOX"; }); if (k.length) { if (!k.some(function (x) { return has(model, x); })) return "no"; st = "yes"; } }
    if ((m = /電氣代碼是([\s\S]+)$/.exec(t))) return (m[1].match(/[A-Z]{2}/g) || []).some(function (x) { return new RegExp("\\d" + x + "|-" + x).test(model); }) ? "yes" : "no";
    return st;
  }
  function onIsland(c) { try { return state.comps.some(function (i) { return i.type === "island" && window.__isl.valves(i).some(function (v) { return v.id === c.id; }); }); } catch (e) { return false; } }

  /* ---------- 一個主件的建議 ---------- */
  function suggest(model, brand, c) {
    var m = core(model), b = brandOf(brand); if (!m || !RULES.length) return []; if (["Festo", "SMC", "AirTAC", "金器"].indexOf(b) < 0) b = "";
    var size = sizeOf2(m, c && c.props.calc), L = RULES.filter(function (r) { return hit(r, m, b); }); if (!b) { var bs = {}; L.forEach(function (r) { bs[r.brand] = 1; }); if (Object.keys(bs).length > 1) return []; }
    return L.map(function (r) { var o = options(r, m, size), st = judge(r, m, c, size); return { r: r, st: o.miss ? "no" : st, opts: o.list, qty: o.list.length === 1 && o.list[0].q || 1 }; });
  }
  function added(c, s) { return (c.props.accessories || []).some(function (a) { return a.nm === s.r.name || a.model && s.opts.some(function (o) { return up(o.v) === up(a.model); }); }); }
  function skipped(c, s) { return (c.props.accSkip || []).indexOf(s.r.id) >= 0; }
  /* 主件＋已加的配件（感測器還要線） */
  function forComp(c) {
    var L = suggest(c.props.model, c.props.brand, c), seen = {}; L.forEach(function (s) { seen[s.r.id] = 1; });
    (c.props.accessories || []).forEach(function (a) { suggest(a.model, a.brand || c.props.brand, null).forEach(function (s) { if (!seen[s.r.id]) { seen[s.r.id] = 1; s.from = a.nm; s.qty = Number(a.qty) || 1; L.push(s); } }); });
    var rk = { yes: 0, ask: 1, no: 2 }; return L.sort(function (x, y) { return rk[x.st] - rk[y.st] || (y.r.must ? 1 : 0) - (x.r.must ? 1 : 0); });
  }
  function add(c, s, model, qty) { c.props.accessories = c.props.accessories || []; c.props.accessories.push({ nm: s.r.name, brand: s.r.brand, model: model || "", qty: Math.max(1, parseInt(qty, 10) || 1) }); }

  /* ---------- 右側屬性：建議配件 ---------- */
  var draft = {};   /* 還沒加入前，記住勾選和輸入 */
  function panel() {
    var pb = document.querySelector("#props .propbox"), old = $("acc270"); if (old) old.remove(); if (!pb || !sel || sel.t !== "comp" || !RULES.length || !$("pp-accs")) return; var c = findComp(sel.id); if (!c || !c.props.model) return;
    var L = forComp(c), box = document.createElement("div"); box.id = "acc270"; box.style.order = 53;
    if (!L.length) { var b0 = brandOf(c.props.brand); if (!/^(Festo|SMC|AirTAC|金器)$/.test(b0) || !/\d/.test(c.props.model)) return; box.innerHTML = '<p class="nt">規則庫還沒有這個型號的配件規則，請自行確認要不要另外買配件。</p>'; pb.appendChild(box); return; }
    var act = L.filter(function (s) { return s.st !== "no"; }), no = L.filter(function (s) { return s.st === "no"; }), todo = act.filter(function (s) { return !added(c, s) && !skipped(c, s); }), done = act.filter(function (s) { return added(c, s); }), sk = act.filter(function (s) { return !added(c, s) && skipped(c, s); }), D = draft[c.id + "|" + c.props.model] = draft[c.id + "|" + c.props.model] || {};
    var h = '<div class="ah"><b>建議配件</b><span>' + (todo.length ? "還有 " + todo.length + " 項要決定" : "都處理完了") + "</span></div>";
    h += todo.map(function (s, i) {
      var k = s.r.id, d = D[k] = D[k] || { on: s.r.must && s.st === "yes" && s.r.ok, m: s.opts.length === 1 ? s.opts[0].v : "", q: s.qty };
      return '<div class="ai" data-r="' + esc(k) + '"><label><input type="checkbox" data-f="on"' + (d.on ? " checked" : "") + "><b>" + esc(s.r.name) + '</b><i class="' + (s.r.must ? "mu" : "") + '">' + (s.r.must ? "必買" : "選配") + "</i>" + (s.r.ok ? "" : '<i class="un">待確認</i>') + "</label>" +
        (s.st === "ask" && s.r.cond ? '<div class="co">什麼時候要：' + esc(s.r.cond) + "</div>" : "") + (s.from ? '<div class="co">搭配：' + esc(s.from) + "</div>" : "") +
        '<div class="ar"><input type="text" data-f="m" list="acl' + i + '" value="' + esc(d.m) + '" placeholder="' + (s.opts.length > 1 ? "選型號（" + s.opts.length + " 種）" : "型號待填") + '" aria-label="' + esc(s.r.name) + ' 型號"><input type="number" data-f="q" min="1" value="' + esc(d.q) + '" aria-label="數量"><button type="button" data-a="skip" title="這個元件不用買這項">不用</button></div>' +
        '<datalist id="acl' + i + '">' + s.opts.map(function (o) { return '<option value="' + esc(o.v) + '">' + esc([o.lab, o.tip].filter(Boolean).join("，")) + "</option>"; }).join("") + "</datalist>" + (s.r.note ? "<details><summary>備註</summary>" + esc(s.r.note) + "</details>" : "") + "</div>";
    }).join("");
    if (todo.length) h += '<button type="button" class="btn pri" data-a="add">加入勾選的配件</button>';
    if (done.length) h += '<div class="co">已加入：' + esc(done.map(function (s) { return s.r.name; }).join("、")) + "</div>";
    if (sk.length) h += '<div class="co">標為不用：' + sk.map(function (s) { return esc(s.r.name) + ' <a href="#" data-back="' + esc(s.r.id) + '">改回</a>'; }).join("、") + "</div>";
    if (no.length) h += "<details><summary>依型號判斷不需要（" + no.length + "）</summary><ul>" + no.map(function (s) { return "<li>" + esc(s.r.name) + "：" + esc(s.r.cond || "沒有對應這個缸徑的型號") + "</li>"; }).join("") + "</ul></details>";
    box.innerHTML = h; pb.appendChild(box);
    box.addEventListener("input", function (e) { var f = e.target.getAttribute("data-f"), r = e.target.closest(".ai"); if (!f || !r) return; var d = D[r.getAttribute("data-r")]; if (f === "on") d.on = e.target.checked; else { d[f] = e.target.value; if (f === "m") todo.forEach(function (s) { if (s.r.id !== r.getAttribute("data-r")) return; var o = s.opts.filter(function (x) { return x.v === e.target.value; })[0]; if (o && o.q) { d.q = o.q; r.querySelector("[data-f=q]").value = o.q; } }); if (f === "m" && e.target.value && !d.on) { d.on = true; r.querySelector("[data-f=on]").checked = true; } } e.stopPropagation(); });
    box.addEventListener("click", function (e) {
      var bk = e.target.getAttribute("data-back"), a = e.target.getAttribute("data-a"), r = e.target.closest(".ai"); if (bk) { e.preventDefault(); c.props.accSkip = c.props.accSkip.filter(function (x) { return x !== bk; }); if (!c.props.accSkip.length) delete c.props.accSkip; fin(); }
      else if (a === "skip") { (c.props.accSkip = c.props.accSkip || []).push(r.getAttribute("data-r")); fin(); }
      else if (a === "add") { var n = 0, blank = 0; todo.forEach(function (s) { var d = D[s.r.id]; if (!d.on) return; add(c, s, d.m.trim(), d.q); if (!d.m.trim() || /□/.test(d.m)) blank++; n++; }); if (!n) { uiAlert("請先勾選要買的配件"); return; } fin(); uiAlert("已加入 " + n + " 項配件" + (blank ? "，其中 " + blank + " 項型號還要補" : "") + "（Ctrl+Z 復原）"); }
    });
  }
  function fin() { render(); autosave(); try { refreshBOM(); } catch (e) {} }

  /* ---------- 明細表：整張圖的配件檢查 ---------- */
  function pending() { var out = []; state.comps.forEach(function (c) { if (!c.props || !c.props.model || c.props.bomEx) return; forComp(c).forEach(function (s) { if (s.st !== "no" && s.r.must && !added(c, s) && !skipped(c, s)) out.push({ c: c, s: s }); }); }); return out.sort(function (a, b) { return (a.c.no || 0) - (b.c.no || 0); }); }
  function sure(x) { return x.s.st === "yes" && x.s.r.ok && x.s.opts.length === 1 && !/□/.test(x.s.opts[0].v); }
  function card() {
    var w = $("bomwrap"), old = $("accc270"); if (!w) return; if (!RULES.length || !state.comps.some(function (c) { return c.props.model; })) { if (old) old.remove(); return; }
    var P = pending(), S = P.filter(sure), k = old || document.createElement("div"); if (!old) { k.id = "accc270"; k.className = "card"; w.closest(".card").after(k); }
    k.innerHTML = "<h3>配件檢查</h3>" + (P.length ? '<p class="nt">這些主件有必買的配件還沒決定。點編號會跳到圖上，在右側加入或標「不用」。</p>' + (S.length ? '<p><button type="button" class="btn pri" data-a="all">一次加入條件和型號都確定的 ' + S.length + " 項</button></p>" : "") + '<table class="t"><tr><th>編號</th><th>主件型號</th><th>要另外買的配件</th><th>型號</th><th>什麼時候要</th><th>規則</th></tr>' + P.map(function (x) { return '<tr><td class="go160" data-go="' + esc(x.c.id) + '">' + esc(x.c.no || "") + "</td><td>" + esc(x.c.props.model) + "</td><td>" + esc(x.s.r.name) + "</td><td>" + (x.s.opts.length ? esc(x.s.opts.slice(0, 2).map(function (o) { return o.v; }).join(" 或 ")) + (x.s.opts.length > 2 ? " 等 " + x.s.opts.length + " 種" : "") : "待查") + "</td><td>" + (x.s.st === "yes" ? "需要" : esc(x.s.r.cond)) + "</td><td>" + (x.s.r.ok ? "已確認" : '<span class="wn160">待確認</span>') + "</td></tr>"; }).join("") + "</table>" : '<p class="nt">規則庫裡查得到的主件，必買配件都處理完了。沒有列在規則庫的型號不會出現在這裡。</p>');
    k.onclick = function (e) { var td = e.target.closest("[data-go]"), b = e.target.closest("[data-a=all]"); if (td) { window.__goComp160(td.getAttribute("data-go")); return; } if (!b) return; pushHist(); S.forEach(function (x) { add(x.c, x.s, x.s.opts[0].v, x.s.qty); }); fin(); uiAlert("已加入 " + S.length + " 項配件（Ctrl+Z 復原）"); };
  }

  var _r = window.render; window.render = function () { var a = document.activeElement, keepF = a && a.closest && a.closest("#acc270") ? [a.closest(".ai") && a.closest(".ai").getAttribute("data-r"), a.getAttribute("data-f")] : null, r = _r.apply(this, arguments); try { if (!(window.__sim && window.__sim.S.on)) panel(); if (keepF && keepF[0]) { var n = document.querySelector('#acc270 [data-r="' + CSS.escape(keepF[0]) + '"] [data-f="' + keepF[1] + '"]'); if (n) n.focus(); } } catch (e) { console.warn(e); } return r; };
  var _b = window.refreshBOM; window.refreshBOM = function () { var r = _b.apply(this, arguments); try { card(); } catch (e) { console.warn(e); } return r; };
  window.__acc270 = { set: set, suggest: suggest, forComp: forComp, pending: pending, options: options, get rules() { return RULES; } };
  var css = document.createElement("style"); css.textContent = "#acc270{margin-top:12px;border:1px solid #AEC9E7;border-radius:8px;padding:10px;background:#F6FAFE;font-size:12.5px}#acc270 .ah{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px}#acc270 .ah b{font-size:13.5px}#acc270 .ah span,#acc270 .co,.nt{color:var(--sub);font-size:12px;line-height:1.55}#acc270 .ai{padding:8px 0;border-top:1px solid #D9E5F1}#acc270 .ai label{display:flex;align-items:center;gap:6px;flex-wrap:wrap;cursor:pointer}#acc270 input[type=checkbox]{width:auto;margin:0}#acc270 .ai b{font-weight:600}#acc270 .ai i{font-style:normal;font-size:11px;border-radius:4px;padding:1px 5px;background:#E7EAEE;color:#56616D}#acc270 .ai i.mu{background:#FBE9E7;color:#A92F27}#acc270 .ai i.un{background:#FFF1DC;color:#8A5200}#acc270 .ar{display:grid;grid-template-columns:minmax(0,1fr) 52px auto;gap:5px;margin-top:5px}#acc270 .ar input{margin:0;width:100%;box-sizing:border-box;padding:4px 7px;font-size:12.5px}#acc270 .ar button{border:0;background:none;color:#1D66AD;cursor:pointer;font:inherit;padding:0 4px}#acc270 details{margin-top:4px;color:var(--sub);line-height:1.55}#acc270 summary{cursor:pointer;color:#1D66AD}#acc270 ul{margin:4px 0;padding-left:18px}#acc270 .btn.pri{width:100%;margin:6px 0}#accc270 p{margin:0 0 10px}"; document.head.appendChild(css);
  set(window.__accPending270 || (window.__OFFLINE_DATA && window.__OFFLINE_DATA.accessories || {}).rules || []);
})();
