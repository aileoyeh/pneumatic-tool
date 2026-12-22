/* ===== v1.7.0 移動圖面：中鍵、右鍵、空白鍵＋左鍵、「移動畫面」工具，在任何位置（包含元件上）都能平移；
   拖曳元件或拉線到畫布邊緣時自動捲動；大圖拖曳時合併重畫 ===== */
(function () {
  "use strict";
  var cv = document.getElementById("cv"), box = cv.parentNode;
  function simOn() { try { return !!(window.__sim && window.__sim.S.on); } catch (e) { return false; } }
  function inInput(t) { return !!(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)); }
  function onDraw() { return document.body.classList.contains("tab-draw"); }

  /* ---------- 工具：選取 / 移動畫面 / 連線 ---------- */
  function setTool(m) {
    uiMode = m || ""; wiring = null; hoverPort = null; hoverIsl = null;
    if (m) { sel = null; selMulti = null; }
    render();
  }
  function paint() {
    var ids = { "b-sel170": "", "b-pan170": "pan", "b-wire": "wire" };
    Object.keys(ids).forEach(function (id) { var b = document.getElementById(id); if (b) { b.classList.toggle("on", uiMode === ids[id]); b.setAttribute("aria-pressed", uiMode === ids[id] ? "true" : "false"); } });
    box.classList.toggle("tool-pan", uiMode === "pan" || spaceDown);
    box.classList.toggle("tool-wire", uiMode === "wire" || !!wiring);
  }
  window.__tool170 = { set: setTool, paint: paint };
  var s170 = document.getElementById("b-sel170"), p170 = document.getElementById("b-pan170");
  if (s170) s170.addEventListener("click", function () { setTool(""); });
  if (p170) p170.addEventListener("click", function () { setTool(uiMode === "pan" ? "" : "pan"); });
  var _render = window.render;
  window.render = function () { var r = _render.apply(this, arguments); paint(); return r; };

  /* ---------- 平移 ---------- */
  var pan = null;
  window.addEventListener("pointerdown", function (e) {
    if (pan || !cv.contains(e.target)) return;
    var left = e.button === 0, blankSim = left && simOn() && !e.target.closest("[data-comp],[data-wire],[data-port],[data-lbl],[data-bus],[data-grp]");
    if (!(e.button === 1 || e.button === 2 || (left && (spaceDown || uiMode === "pan" || blankSim)))) return;
    pan = { id: e.pointerId, b: e.button, x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, mv: false, ctx: null };
    if (e.button === 2) return;               /* 右鍵：先不攔，沒拖曳就照樣開選單 */
    e.preventDefault(); e.stopImmediatePropagation();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    box.classList.add("panning");
  }, true);
  window.addEventListener("pointermove", function (e) {
    if (!pan || e.pointerId !== pan.id) return;
    var dx = e.clientX - pan.x, dy = e.clientY - pan.y;
    if (!pan.mv) { if (Math.hypot(dx, dy) < 4) return; pan.mv = true; box.classList.add("panning"); }
    e.stopImmediatePropagation();
    view.x = pan.vx - dx / view.z; view.y = pan.vy - dy / view.z; applyView();
  }, true);
  function endPan(e) {
    if (!pan || e.pointerId !== pan.id) return;
    var q = pan; pan = null; box.classList.remove("panning");
    if (q.mv) { if (q.b === 2) noCtx = Date.now(); render(); }
    else if (q.ctx) { /* 右鍵在原地放開：補送剛才攔下的選單 */
      window.__ctxReplay170 = true;
      try { q.ctx.t.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: q.x, clientY: q.y, button: 2 })); } finally { window.__ctxReplay170 = false; }
    }
    if (q.b !== 2) e.stopImmediatePropagation();
  }
  window.addEventListener("pointerup", endPan, true);
  window.addEventListener("pointercancel", endPan, true);
  /* Windows 在放開右鍵後才送 contextmenu；Mac／Linux 在按下時就送。兩種都要能拖曳 */
  var noCtx = 0;
  window.addEventListener("contextmenu", function (e) {
    if (!e.isTrusted || !cv.contains(e.target)) return;
    if (pan && pan.b === 2) { pan.ctx = { t: e.target }; e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (Date.now() - noCtx < 400) { noCtx = 0; e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  /* 圖上的文字被反白後，瀏覽器會把拖曳當成「拖文字」而中斷拉線或移動；整個畫布都不允許 */
  cv.addEventListener("dragstart", function (e) { e.preventDefault(); });
  cv.addEventListener("pointerdown", function () { var s = window.getSelection && getSelection(); if (s && s.rangeCount && !s.isCollapsed) s.removeAllRanges(); }, true);
  cv.addEventListener("pointercancel", function () { if (!drag) return; drag = null; wiring = null; hoverPort = null; hoverIsl = null; alignGuide = null; dockHint = null; mqDiv.style.display = "none"; render(); });
  /* 中鍵按下時不要出現瀏覽器的自動捲動圖示 */
  cv.addEventListener("mousedown", function (e) { if (e.button === 1) e.preventDefault(); });

  /* ---------- 鍵盤：空白鍵、V 選取、H 移動畫面 ---------- */
  window.addEventListener("keydown", function (e) {
    if (inInput(e.target) || !onDraw() || document.querySelector(".dlg138,.pv150,#keys134,#find160,.modal.on")) return;
    if (simOn()) return;                      /* 模擬中空白鍵＝執行順序 */
    if (e.key === " ") { e.preventDefault(); e.stopPropagation(); if (!spaceDown) { spaceDown = true; paint(); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = (e.key || "").toLowerCase();
    if (k === "v") setTool(""); else if (k === "h") setTool(uiMode === "pan" ? "" : "pan");
  }, true);
  window.addEventListener("keyup", function (e) {
    if (e.key !== " " || !spaceDown) return;
    spaceDown = false; paint(); if (!inInput(e.target)) e.preventDefault();
  }, true);
  window.addEventListener("blur", function () { spaceDown = false; if (pan) { pan = null; box.classList.remove("panning"); } paint(); });

  /* ---------- 拖到畫布邊緣自動捲動 ---------- */
  var last = null, timer = 0;
  function edge() {
    timer = 0;
    var active = (drag && /^(comp|multi|dockmove|wireDrag|wend|grp|bus)$/.test(drag.kind) && (drag.mv || drag.kind === "wireDrag") && !drag.placing);
    if (!active || !last) return;
    var r = cv.getBoundingClientRect(), m = 28;
    var f = function (v, a, b) { return v < a + m ? -Math.min(1, (a + m - v) / m) : (v > b - m ? Math.min(1, (v - b + m) / m) : 0); };
    var dx = f(last.x, r.left, r.right), dy = f(last.y, r.top, r.bottom);
    if (dx || dy) {
      view.x += dx * 14 / view.z; view.y += dy * 14 / view.z; applyView();
      cv.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: last.x, clientY: last.y, pointerId: last.id, ctrlKey: last.c }));
    }
    timer = requestAnimationFrame(edge);
  }
  window.addEventListener("pointermove", function (e) {
    if (!e.isTrusted) return;
    last = { x: e.clientX, y: e.clientY, id: e.pointerId, c: e.ctrlKey };
    if (drag && !timer) timer = requestAnimationFrame(edge);
  });
  paint();
})();
