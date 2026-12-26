/* ===== v1.38 基礎：版本號（只寫在這裡）＋頁面內對話框（取代 alert / confirm / prompt） ===== */
window.APP_VER = "1.9.1";
(function () {
  "use strict";
  function box(html, onKey) {
    var ov = document.createElement("div");
    ov.className = "dlg138";
    ov.innerHTML = '<div class="dlgbox" role="dialog" aria-modal="true">' + html + "</div>";
    document.body.appendChild(ov);
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); document.removeEventListener("keydown", kd, true); }
    function kd(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === "Enter" && onKey) { e.preventDefault(); e.stopPropagation(); onKey(close); }
    }
    document.addEventListener("keydown", kd, true);
    ov.addEventListener("pointerdown", function (e) { if (e.target === ov) close(); });
    return { el: ov, close: close };
  }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>"); }

  /* 提示訊息：不擋操作，幾秒後自己消失 */
  window.uiAlert = function (msg, kind) {
    var w = document.getElementById("toast138");
    if (!w) { w = document.createElement("div"); w.id = "toast138"; w.setAttribute("role", "status"); document.body.appendChild(w); }
    /* v1.6：同一句不重複疊；最多同時 2 則；不擋滑鼠 */
    var last = w.lastElementChild; if (last && last.getAttribute("data-m") === String(msg) && !last.classList.contains("out")) return;
    while (w.children.length >= 2) w.removeChild(w.firstElementChild);
    var t = document.createElement("div");
    t.className = "t138 " + (kind || (/失敗|錯誤|無法/.test(msg) ? "err" : ""));
    t.setAttribute("data-m", String(msg));
    t.innerHTML = esc(msg);
    w.appendChild(t);
    setTimeout(function () { t.classList.add("out"); setTimeout(function () { t.remove(); }, 300); }, /失敗|錯誤/.test(msg) ? 5000 : 2600);
  };

  /* 確認：onOk 只在按確定時執行 */
  window.uiConfirm = function (msg, onOk, okLabel, danger) {
    var d = box('<div class="dlgmsg">' + esc(msg) + '</div><div class="dlgbtn"><button class="btn" data-x>取消</button><button class="btn pri' + (danger === false ? "" : " danger") + '" data-ok>' + esc(okLabel || "確定") + "</button></div>",
      function (close) { close(); if (onOk) onOk(); });
    d.el.querySelector("[data-x]").onclick = d.close;
    d.el.querySelector("[data-ok]").onclick = function () { d.close(); if (onOk) onOk(); };
    setTimeout(function () { d.el.querySelector("[data-ok]").focus(); }, 0);
  };

  /* 輸入：onOk(文字) */
  window.uiPrompt = function (msg, def, onOk, okLabel) {
    var d = box('<div class="dlgmsg">' + esc(msg) + '</div><input type="text" class="dlgin"><div class="dlgbtn"><button class="btn" data-x>取消</button><button class="btn pri" data-ok>' + esc(okLabel || "確定") + "</button></div>",
      function (close) { var v = inp.value; close(); onOk(v); });
    var inp = d.el.querySelector("input");
    inp.value = def || "";
    d.el.querySelector("[data-x]").onclick = d.close;
    d.el.querySelector("[data-ok]").onclick = function () { var v = inp.value; d.close(); onOk(v); };
    setTimeout(function () { inp.focus(); inp.select(); }, 0);
  };
})();
