/* ===== v1.7.0 操作：放置元件、管徑預設、大圖拖曳局部重畫、重新開啟時接續上次的圖 ===== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var cv = $("cv"), pal = $("palette");
  function simOn() { try { return !!(window.__sim && window.__sim.S.on); } catch (e) { return false; } }
  function say(t) { if (window.__toast) window.__toast(t); }

  /* =====================================================================
     1. 放置元件：從元件庫按住拖到畫布，或點一下後到畫布上點位置。
        元件跟著游標走，移動時就有對齊線、對接、閥島與插入管線的提示。
     ===================================================================== */
  var P = null;      /* { type, mode: "drag" | "click", id } */
  var press = null;  /* 在元件庫按下、還沒決定是點還是拖 */

  function start(type, mode) {
    if (!SYM[type]) return;
    cancel();
    if (simOn()) { try { window.__sim.stop(); } catch (e) {} }
    var t = document.querySelector('.tab[data-tab="draw"]'); if (t && !t.classList.contains("on")) t.click();
    wiring = null; uiMode = ""; hoverPort = null; hoverIsl = null; sel = null; selMulti = null; render();
    P = { type: type, mode: mode || "click", id: null };
    histLock = true;   /* 放下之前不記復原步驟 */
    window.__placeHint170 = "點畫布放下「" + SYM[type].nm + "」　R 旋轉、M 鏡射、按住 Shift 可連續放、Esc 取消";
    updateHint(); document.body.classList.add("placing170");
  }
  function spawn(w) {
    var s = sizeOf({ type: P.type, props: { stations: 4 }, rot: 0, mir: 0 });
    window.__mfQuiet = 1; var c; try { c = addComp(P.type, w.x - s.w / 2, w.y - s.h / 2); } finally { window.__mfQuiet = 0; }   /* 連座：放下後才問連數 */ s = sizeOf(c);
    P.id = c.id; if (P.rot) c.rot = P.rot; if (P.mir) c.mir = P.mir;
    drag = { kind: "comp", id: c.id, dx: s.w / 2, dy: s.h / 2, ox: c.x, oy: c.y, mv: 1, placing: true };
  }
  function lift() {    /* 游標離開畫布：先把元件收起來 */
    if (!P || !P.id) return;
    var c = findComp(P.id); if (c) { P.rot = c.rot; P.mir = c.mir; }
    state.comps = state.comps.filter(function (x) { return x.id !== P.id; });
    P.id = null; drag = null; alignGuide = null; dockHint = null; sel = null; renumber(); render();
  }
  function end() {
    P = null; histLock = false; window.__placeHint170 = ""; document.body.classList.remove("placing170"); updateHint();
  }
  function cancel() { if (!P) return; lift(); end(); autosave(); }
  function finish(e) {
    var c = findComp(P.id), type = P.type, free = drag && drag.free, again = e.shiftKey && P.mode === "click";
    if (c && !free) settleComp(c);
    if (window.__autoTag180) window.__autoTag180(c);
    drag = null; alignGuide = null; dockHint = null; end();
    if (c) sel = { t: "comp", id: c.id };
    render(); autosave();
    if (c && type === "island" && window.__mfAsk) { window.__mfAsk(c); return; }
    if (again) start(type, "click");
  }
  window.__place170 = { start: start, cancel: cancel, active: function () { return !!P; } };

  pal.addEventListener("pointerdown", function (e) {
    var it = e.target.closest(".pi[data-type]"); if (!it || e.button !== 0 || !SYM[it.dataset.type]) return;
    press = { type: it.dataset.type, x: e.clientX, y: e.clientY, touch: e.pointerType === "touch" };
    if (!press.touch) e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  });
  window.addEventListener("pointermove", function (e) {
    if (press && !press.touch && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 4) { var t = press.type; press = null; start(t, "drag"); }
    if (!P || !e.isTrusted) return;
    if (P.mode === "drag" && !(e.buttons & 1)) { cancel(); return; }   /* 在視窗外放開 */
    if (cv.contains(e.target)) { if (!P.id) spawn(evtW(e)); }
    else lift();
  }, true);
  window.addEventListener("pointerup", function (e) {
    if (press) { var p = press; press = null; if (e.target.closest && e.target.closest(".pi[data-type]")) start(p.type, "click"); return; }
    if (!P || P.mode !== "drag" || e.button !== 0) return;
    if (P.id) { e.stopImmediatePropagation(); finish(e); } else cancel();
  }, true);
  window.addEventListener("pointercancel", function () { press = null; if (P && P.mode === "drag") cancel(); }, true);
  var eat = false;
  window.addEventListener("pointerdown", function (e) {
    eat = false; if (!P || P.mode !== "click" || spaceDown) return;
    if (!cv.contains(e.target)) { cancel(); return; }
    if (e.button !== 0) return;
    e.stopImmediatePropagation(); e.preventDefault(); eat = true;
    if (!P.id) spawn(evtW(e));
    finish(e);
  }, true);
  window.addEventListener("pointerup", function (e) { if (eat) { eat = false; e.stopImmediatePropagation(); } }, true);
  window.addEventListener("contextmenu", function (e) {
    if (!P || !cv.contains(e.target) || e.defaultPrevented) return;
    e.preventDefault(); e.stopImmediatePropagation(); cancel();
  }, true);
  window.addEventListener("keydown", function (e) {
    if (!P) return;
    var k = (e.key || "").toLowerCase();
    if (k === "escape" || k === "delete" || ((e.ctrlKey || e.metaKey) && /^[zyvda]$/.test(k))) { e.preventDefault(); e.stopImmediatePropagation(); cancel(); return; }
    if (/^arrow/.test(k)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener("blur", function () { press = null; });

  /* =====================================================================
     2. 管徑：沒選管線時＝新管線的預設；選了管線＝直接改選取的管線
     ===================================================================== */
  var dia = $("b-dia170");
  [["", "不標"], "φ4", "φ6", "φ8", "φ10", "φ12", "真空φ4", "真空φ6"].forEach(function (d) {
    var o = document.createElement("option"); o.value = d[1] === "不標" ? "" : d; o.textContent = d[1] === "不標" ? d[1] : d; dia.appendChild(o);
  });
  function selWires() {
    var ids = selMulti ? selMulti.wires : (sel && sel.t === "wire" ? [sel.id] : []);
    return ids.length ? state.wires.filter(function (w) { return ids.indexOf(w.id) >= 0; }) : [];
  }
  function syncDia() {
    var ws = selWires(), v = newDia();
    if (ws.length) v = ws.every(function (w) { return (w.dia || "") === (ws[0].dia || ""); }) ? ws[0].dia || "" : null;
    if (v === null) dia.selectedIndex = -1; else if (dia.value !== v || dia.selectedIndex < 0) dia.value = v;
  }
  dia.addEventListener("change", function () {
    var ws = selWires(), v = dia.value;
    if (ws.length) { if(!setDiameter(ws,v)){syncDia();return} render(); autosave(); say("已改 " + ws.length + " 條管線：" + (v || "不標管徑")); }
    else { lsSet("pt170_dia", v); say(v ? "之後拉的管線都標 " + v : "之後拉的管線不標管徑"); }
    dia.blur();
  });

  /* =====================================================================
     3. 大圖拖曳：只搬動的元件與相連的管線重畫，放開時再整張重畫一次
     ===================================================================== */
  var BIG = 40;
  function each(q) { return [].slice.call(cv.querySelectorAll(q)); }
  function fast() {
    var d = drag; if (!d || !d.mv || state.comps.length <= BIG || simOn()) return false;
    var ids = d.kind === "comp" ? [d.id] : d.kind === "multi" ? Object.keys(d.mo) : d.kind === "dockmove" ? Object.keys(d.co) : (d.kind === "wseg" || d.kind === "wvertex") ? [] : null;
    if (!ids) return false;
    var on = {}, i; ids.forEach(function (id) { on[id] = 1; });
    var own = function (r) { return on[String(r).split(".")[0]] === 1; };
    var D = state.docks || [];
    for (i = 0; i < D.length; i++) if (own(D[i].a) !== own(D[i].b)) return false;
    for (i = 0; i < ids.length; i++) { var c0 = findComp(ids[i]); if (!c0 || c0.type === "island") return false; }
    /* 群組框：整組一起動就平移，只動一部分就整張重畫 */
    var G = (state.groups || []).filter(function (g) { return g.members && g.members.some(function (m) { return on[m]; }); });
    if (G.length) {
      window.__grp150.fit();
      for (i = 0; i < G.length; i++) { var ge = cv.querySelector('[data-grp="' + G[i].id + '"]'), b = ge && ge.getAttribute("data-gb").split(",").map(Number); if (!b || b[2] !== G[i].w || b[3] !== G[i].h) return false; }
      G.forEach(function (g) { var e = cv.querySelector('[data-grp="' + g.id + '"]'), q = e.getAttribute("data-gb").split(","); e.setAttribute("transform", "translate(" + (g.x - q[0]) + "," + (g.y - q[1]) + ")"); });
    }
    var g1 = {}, g2 = {}, gw = {};
    each("[data-comp]").forEach(function (e) { g1[e.getAttribute("data-comp")] = e; });
    each("[data-lg]").forEach(function (e) { g2[e.getAttribute("data-lg")] = e; });
    for (i = 0; i < ids.length; i++) if (!g1[ids[i]] || !g2[ids[i]]) return false;
    ids.forEach(function (id) {
      var c = findComp(id), t = "translate(" + c.x + "," + c.y + ")", e = g1[id];
      e.setAttribute("transform", e.getAttribute("transform").replace(/^translate\([^)]*\)/, t)); g2[id].setAttribute("transform", t);
    });
    each("[data-nbof]").forEach(function (e) { if (on[e.getAttribute("data-nbof")]) e.style.display = "none"; });
    each("[data-hop130],[data-hop131]").forEach(function (e) { e.style.display = "none"; });
    each("[data-wire]").forEach(function (e) { gw[e.getAttribute("data-wire")] = e; });
    state.wires.forEach(function (w) {
      if (!(own(w.from) || own(w.to) || w.id === d.id)) return;
      var old = gw[w.id], P2 = wirePts(w); if (!P2 || !old) return;
      w._pts = P2;
      var n = drawWire(w, [], old.parentNode); old.parentNode.replaceChild(n, old);
      if (w.pilot && !w.hose) { var p = n.querySelectorAll("path")[1]; if (p) p.setAttribute("stroke-dasharray", "7 4"); }
    });
    D.forEach(function (k, di) {
      if (!own(k.a)) return; var e = cv.querySelector('[data-dock="' + di + '"]'), p = portPos(k.a), c = e && e.querySelector("circle"); if (!c || !p) return;
      e.setAttribute("transform", "translate(" + (p.x - c.getAttribute("cx")) + "," + (p.y - c.getAttribute("cy")) + ")");
    });
    renderOv();
    return true;
  }
  var _render = window.render;
  window.render = function () {
    window.__fast170 = true;
    try { if (fast()) { Promise.resolve().then(function () { Promise.resolve().then(function () { window.__fast170 = false; }); }); return; } } catch (e) { console.warn(e); }
    window.__fast170 = false;
    var r = _render.apply(this, arguments); syncDia(); return r;
  };

  /* =====================================================================
     4. 重新開啟：直接接續上次的圖，不再先問一次
     ===================================================================== */
  window.addEventListener("DOMContentLoaded",function(){
    if(!window.__resume170)return;
    var a=window.__resume170;window.__resume170=null;
    try{
      loadState(parseDrawing(a));hist=[];histK=[];hptr=-1;pushHist();gpdoDirty=false;
      if(state.comps.length)setTimeout(function(){say(location.hash.indexOf("#d=")===0?"已載入分享圖面":"已接續上次的圖面；要重畫請按「檔案 → 開新圖面」")},300)
    }catch(e){uiAlert("無法還原圖面："+e.message)}
  });
  try { render(); } catch (e) {}
})();
