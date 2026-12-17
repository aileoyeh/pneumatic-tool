/* ===== v1.5.0 群組：框選元件後右鍵「建立群組」／「解除群組」
   群組＝群組框＋成員（g.members）。點成員會選到整組、拖曳整組一起動，框會自動包住成員。
   按住 Alt 點選，可以只選群組裡的單一元件。 ===== */
(function () {
  "use strict";
  function G() { return state.groups || (state.groups = []); }
  function of(id) { return G().filter(function (g) { return g.members && g.members.indexOf(id) >= 0; })[0] || null; }
  function box(ids) {
    var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    ids.forEach(function (id) {
      var c = findComp(id); if (!c) return;
      var s = sizeOf(c), r = c.rot === 90 || c.rot === 270, w = r ? s.h : s.w, h = r ? s.w : s.h, cx = c.x + s.w / 2, cy = c.y + s.h / 2;
      x1 = Math.min(x1, cx - w / 2); y1 = Math.min(y1, cy - h / 2 - 18); x2 = Math.max(x2, cx + w / 2 + 30); y2 = Math.max(y2, cy + h / 2 + 8);
    });
    state.wires.forEach(function (w) {
      if (ids.indexOf(w.from.split(".")[0]) < 0 || ids.indexOf(w.to.split(".")[0]) < 0) return;
      (w.route || []).forEach(function (p) { x1 = Math.min(x1, p.x); y1 = Math.min(y1, p.y); x2 = Math.max(x2, p.x); y2 = Math.max(y2, p.y); });
    });
    if (x1 > x2) return null;
    var P = 16; return { x: snap(x1 - P), y: snap(y1 - P), w: snap(x2 - x1 + 2 * P), h: snap(y2 - y1 + 2 * P) };
  }
  function inner(ids) { return state.wires.filter(function (w) { return ids.indexOf(w.from.split(".")[0]) >= 0 && ids.indexOf(w.to.split(".")[0]) >= 0; }).map(function (w) { return w.id; }); }
  function fit() {
    var keep = [];
    G().forEach(function (g) {
      if (!g.members) { keep.push(g); return; }
      g.members = g.members.filter(function (id) { return !!findComp(id); });
      if (!g.members.length) return;
      var b = box(g.members); if (b) { g.x = b.x; g.y = b.y; g.w = b.w; g.h = b.h; }
      keep.push(g);
    });
    if (keep.length !== G().length) state.groups = keep;
  }
  function create(ids) {
    ids = (ids || []).filter(function (id) { return !!findComp(id); });
    if (ids.length < 2) { uiAlert("先框選兩個以上的元件，再建立群組"); return; }
    var n = G().filter(function (g) { return g.members; }).length + 1;
    uiPrompt("群組名稱（會標在框的左下角）", "群組 " + n, function (nm) {
      try { pushHist(); } catch (e) {}
      /* 已經在別的群組的元件，先從舊群組移出 */
      G().forEach(function (g) { if (g.members) g.members = g.members.filter(function (id) { return ids.indexOf(id) < 0; }); });
      var b = box(ids) || { x: 0, y: 0, w: 200, h: 120 };
      G().push({ id: uid(), x: b.x, y: b.y, w: b.w, h: b.h, label: (nm || "").trim() || ("群組 " + n), members: ids.slice() });
      fit(); render(); autosave();
      uiAlert("已建立群組：點任一個元件就會選到整組；按住 Alt 點選可以只選單一元件");
    }, "建立群組");
  }
  function ungroup(ids) {
    var hit = G().filter(function (g) { return g.members && g.members.some(function (id) { return ids.indexOf(id) >= 0; }); });
    if (!hit.length) { uiAlert("選取的元件不在任何群組裡"); return; }
    try { pushHist(); } catch (e) {}
    state.groups = G().filter(function (g) { return hit.indexOf(g) < 0; });
    render(); autosave();
    uiAlert("已解除 " + hit.length + " 個群組（元件保留）");
  }
  window.__grp150 = { of: of, create: create, ungroup: ungroup, fit: fit };

  var _render = window.render;
  window.render = function () { try { fit(); } catch (e) {} return _render.apply(this, arguments); };

  var cv = document.getElementById("cv");
  function simOn() { try { return !!(window.__sim && window.__sim.S.on); } catch (e) { return false; } }
  function annMode() { var b = document.querySelector("[id^=b-ann-].on"); return !!b; }

  /* 點群組成員＝選整組（Alt：只選單一） */
  document.addEventListener("pointerdown", function (ev) {
    if (ev.button !== 0 || simOn() || annMode() || !cv.contains(ev.target)) return;
    var t = ev.target;
    /* 拖群組框（有成員的）＝整組移動 */
    var gf = t.closest && t.closest("[data-grp]");
    if (gf && !(t.closest && t.closest("[data-grh]"))) {
      var g = G().filter(function (x) { return x.id === gf.getAttribute("data-grp"); })[0];
      if (g && g.members && g.members.length) { ev.stopPropagation(); ev.preventDefault(); dragGroup(ev, g); return; }
    }
    var cg = t.closest && t.closest("[data-comp]"); if (!cg || ev.shiftKey) return;
    var id = cg.getAttribute("data-comp"), g2 = of(id);
    if (!g2) return;
    if (ev.altKey) { selMulti = null; return; }
    if (selMulti && g2.members.every(function (m) { return selMulti.comps.indexOf(m) >= 0; })) return;
    sel = null; selMulti = { comps: g2.members.slice(), wires: inner(g2.members) };
  }, true);
  function dragGroup(ev, g) {
    var r = cv.getBoundingClientRect(), z = view.z, x0 = ev.clientX, y0 = ev.clientY, moved = false;
    var mo = {}; g.members.forEach(function (id) { var c = findComp(id); if (c) mo[id] = { x: c.x, y: c.y }; });
    var iw = inner(g.members), mw = {}; state.wires.forEach(function (w) { if (iw.indexOf(w.id) >= 0 && w.route) mw[w.id] = w.route.map(function (p) { return { x: p.x, y: p.y }; }); });
    sel = null; selMulti = { comps: g.members.slice(), wires: iw }; render();
    function mv(e) {
      var dx = snap((e.clientX - x0) / z), dy = snap((e.clientY - y0) / z); if (!dx && !dy && !moved) return; moved = true;
      Object.keys(mo).forEach(function (id) { var c = findComp(id); if (c) { c.x = mo[id].x + dx; c.y = mo[id].y + dy; } });
      Object.keys(mw).forEach(function (wid) { var w = state.wires.filter(function (x) { return x.id === wid; })[0]; if (w) w.route = mw[wid].map(function (p) { return { x: p.x + dx, y: p.y + dy }; }); });
      render();
    }
    function up() { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); if (moved) autosave(); }
    addEventListener("pointermove", mv); addEventListener("pointerup", up);
  }

  /* 多選後按右鍵：群組／批次修改／複製／BOM／刪除 */
  cv.addEventListener("contextmenu", function (ev) {
    if (simOn() || !window.__cm138) return;
    if (!(selMulti && ((selMulti.comps || []).length || (selMulti.wires || []).length))) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    var ids = (selMulti.comps || []).slice(), x = ev.clientX, y = ev.clientY;
    var inG = ids.some(function (id) { return !!of(id); });
    var anyBom = ids.some(function (id) { var c = findComp(id); return c && SYM[c.type] && SYM[c.type].no; });
    var allEx = anyBom && ids.every(function (id) { var c = findComp(id); return !(c && SYM[c.type] && SYM[c.type].no) || c.props.bomEx; });
    window.__cm138([
      { head: "已選 " + ids.length + " 個元件" + ((selMulti.wires || []).length ? "、" + selMulti.wires.length + " 條管線" : "") },
      ids.length >= 2 ? { t: "建立群組", k: "Ctrl+G", fn: function () { create(ids); } } : null,
      inG ? { t: "解除群組", k: "Ctrl+Shift+G", fn: function () { ungroup(ids); } } : null,
      "-",
      { t: "批次修改（品牌、型號、標籤…）", fn: function () { showMultiMenu(x, y); } },
      ids.length ? { t: "複製一份", k: "Ctrl+D", fn: function () { var k = null; try { k = clipboard; } catch (e) {} try { copySel(); pasteClip(); } catch (e) {} try { clipboard = k; } catch (e) {} } } : null,
      anyBom ? { t: allEx ? "全部列回 BOM" : "全部從 BOM 排除", fn: function () { ids.forEach(function (id) { var c = findComp(id); if (c && SYM[c.type] && SYM[c.type].no) { if (allEx) delete c.props.bomEx; else c.props.bomEx = true; } }); renumber(); render(); autosave(); try { refreshBOM(); refreshAir(); } catch (e) {} uiAlert(allEx ? "已列回 BOM" : "已從 BOM 排除"); } } : null,
      "-",
      { t: "刪除", k: "Delete", danger: true, fn: function () { delSel(); } }
    ], x, y);
  }, true);

  /* Ctrl+G 建立、Ctrl+Shift+G 解除 */
  document.addEventListener("keydown", function (e) {
    if (simOn()) return; var t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === "g" || e.key === "G")) {
      e.preventDefault(); e.stopPropagation();
      var ids = selMulti ? (selMulti.comps || []).slice() : (sel && sel.t === "comp" ? [sel.id] : []);
      if (e.shiftKey) ungroup(ids); else create(ids);
    }
  }, true);

  /* 選到群組成員時，提示列說明 */
  var _uh = window.updateHint;
  if (typeof _uh === "function") window.updateHint = function () {
    var r = _uh.apply(this, arguments);
    try { if (selMulti && selMulti.comps && selMulti.comps.length) { var g = of(selMulti.comps[0]); if (g && g.members.length === selMulti.comps.length) { var h = document.getElementById("hint"); if (h) h.textContent = "已選群組「" + g.label + "」：拖曳整組移動｜Alt＋點選＝只選單一元件｜右鍵解除群組｜Delete 刪除"; } } } catch (e) {}
    return r;
  };
  var st = document.createElement("style");
  st.textContent = "[data-grp]{cursor:move}";
  document.head.appendChild(st);
})();
