/* ===== v1.38 BOM：單列排除（變淡、鎖定、不編號、不計數）＋拿掉提示列 ===== */
(function () {
  "use strict";
  var css = [
    /* 提示列只留按鈕 */
    ".bomtip135 .sp,.bomtip135 .chip136{display:none!important}",
    ".bomtip135{justify-content:flex-end!important;background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0 0 6px!important;animation:none!important}",
    /* 排除的列 */
    "table.t tr.ex138 td{color:#B0B4BA!important;background:#F7F7F8!important}",
    "table.t tr.ex138 td:not(.bx138){text-decoration:line-through;text-decoration-color:#D0D3D8}",
    "table.t tr.ex138 input:not([type=checkbox]){color:#B0B4BA!important;background:transparent!important;border-color:transparent!important;cursor:not-allowed;pointer-events:none}",
    /* 開關：黑白、帶勾勾與橫線的圓鈕 */
    "td.bx138{text-align:center!important;padding-left:4px!important;padding-right:4px!important}",
    ".sw138{display:inline-flex;align-items:center;cursor:pointer;position:relative;vertical-align:middle;-webkit-tap-highlight-color:transparent}",
    ".sw138 input{position:absolute;opacity:0;width:0;height:0}",
    ".sw138 i{display:block;width:42px;height:24px;border-radius:12px;background:#E4E6EA;position:relative;transition:background .22s cubic-bezier(.4,0,.2,1),box-shadow .22s;box-shadow:inset 0 1px 2px rgba(0,0,0,.12)}",
    ".sw138 i::after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff no-repeat center/10px 10px;box-shadow:0 1px 3px rgba(0,0,0,.28);transition:left .22s cubic-bezier(.4,0,.2,1),background-image .1s;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 5h6' stroke='%23A0A4AB' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E\")}",
    ".sw138 input:checked+i{background:#111;box-shadow:inset 0 1px 2px rgba(0,0,0,.35)}",
    ".sw138 input:checked+i::after{left:21px;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 5.2l2 2L8 3' fill='none' stroke='%23111' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")}",
    ".sw138:hover i{box-shadow:inset 0 1px 2px rgba(0,0,0,.12),0 0 0 3px rgba(17,17,17,.08)}",
    ".sw138:active i::after{width:22px}.sw138 input:checked:active+i::after{left:17px}",
    ".sw138 input:focus-visible+i{box-shadow:0 0 0 3px rgba(39,131,222,.45)}",
    /* 品牌下拉 */
    "input.bdd138{cursor:pointer;padding-right:22px!important;background:#fff url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23666' stroke-width='1.4'/%3E%3C/svg%3E\") no-repeat right 7px center/9px 6px!important}",
    "input.bdd138:hover{border-color:#999!important}",
    "#bdm138{position:fixed;z-index:9060;min-width:200px;max-height:340px;overflow:auto;background:#fff;border:1px solid #E3E7EC;border-radius:8px;box-shadow:0 12px 30px rgba(0,0,0,.2);padding:5px;display:none}",
    "#bdm138 .hd{font-size:11.5px;color:#6B7280;padding:6px 10px 4px}#bdm138 .hd b{color:#111}",
    "#bdm138 button{display:flex;width:100%;align-items:center;gap:8px;border:0;background:none;padding:7px 10px;border-radius:6px;font:inherit;font-size:13px;color:#222;cursor:pointer;text-align:left}",
    "#bdm138 button:hover,#bdm138 button:focus{background:#F1F3F5;outline:none}#bdm138 button.on{font-weight:700}#bdm138 button.on::after{content:'✓';margin-left:auto}",
    "#bdm138 .sep{height:1px;background:#EEF0F3;margin:4px 6px}#bdm138 button.mut{color:#6B7280}",
    "#bomex138{font-size:12px;color:#6B7280;margin:6px 0 0}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* 表格下方顯示排除數量 */
  var _rb = window.refreshBOM;
  window.refreshBOM = function () {
    var r = _rb.apply(this, arguments);
    try {
      var w = document.getElementById("bomwrap"), n = state.comps.filter(function (c) { return c.props && c.props.bomEx && SYM[c.type] && SYM[c.type].no; }).length;
      var e = document.getElementById("bomex138");
      if (!e) { e = document.createElement("div"); e.id = "bomex138"; w.parentNode.insertBefore(e, w.nextSibling); }
      e.textContent = n ? "已排除 " + n + " 項：不編號、不計數量，也不會出現在彙總、CSV 和複製內容裡。打開左邊的開關就能列回。" : "";
    } catch (er) {}
    return r;
  };

  /* ---------- 品牌下拉（可一次套用到多列） ---------- */
  var BR = ["SMC", "FESTO", "AirTAC 亞德客", "CKD", "KOGANEI", "MINDMAN 金器", "Parker", "Norgren", "PISCO", "Chelic 氣立", "STNC", "自製"];
  var dm = document.createElement("div"); dm.id = "bdm138"; dm.setAttribute("role", "menu"); document.body.appendChild(dm);
  function hideDm() { dm.style.display = "none"; }
  document.addEventListener("pointerdown", function (e) { if (!dm.contains(e.target) && !(e.target.classList && e.target.classList.contains("bdd138"))) hideDm(); }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dm.style.display === "block") { hideDm(); e.stopPropagation(); } }, true);
  function targets(inp) {
    var t = inp.closest("table"), tr = inp.closest("tr"), S = null;
    try { S = window.__bom135.sel(); } catch (e) {}
    var list = [inp];
    if (S && S.t === t) {
      var r0 = Math.min(S.r0, S.r1), r1 = Math.max(S.r0, S.r1);
      if (r1 > r0 && tr.rowIndex >= r0 && tr.rowIndex <= r1) {
        list = [];
        for (var r = r0; r <= r1; r++) { var row = t.rows[r]; if (!row) continue; var x = row.querySelector("input.bdd138:not([disabled])"); if (x) list.push(x); }
      }
    }
    return list;
  }
  function apply(list, v) { list.forEach(function (x) { x.value = v; x.dispatchEvent(new Event("input", { bubbles: true })); }); uiAlert(list.length > 1 ? "已把 " + list.length + " 列的品牌改成「" + (v || "空白") + "」" : "品牌：" + (v || "已清除")); }
  document.addEventListener("click", function (e) {
    var inp = e.target.closest && e.target.closest("input.bdd138"); if (!inp || inp.disabled) return;
    var list = targets(inp), used = {};
    try { state.comps.forEach(function (c) { if (c.props && c.props.brand) used[c.props.brand] = 1; }); } catch (er) {}
    var all = BR.slice(); Object.keys(used).forEach(function (b) { if (all.indexOf(b) < 0) all.unshift(b); });
    var cur = inp.value;
    dm.innerHTML = '<div class="hd">' + (list.length > 1 ? "套用到已選的 <b>" + list.length + " 列</b>" : "選擇品牌（先拖曳選取多列，可一次改）") + "</div>" +
      all.map(function (b) { return '<button data-v="' + b.replace(/"/g, "&quot;") + '"' + (b === cur ? ' class="on"' : "") + ">" + b + "</button>"; }).join("") +
      '<div class="sep"></div><button data-other>其他品牌…</button><button class="mut" data-v="">清除</button>';
    var r = inp.getBoundingClientRect();
    dm.style.display = "block"; dm.style.left = Math.min(r.left, innerWidth - dm.offsetWidth - 8) + "px";
    var top = r.bottom + 4; if (top + dm.offsetHeight > innerHeight - 8) top = Math.max(8, r.top - dm.offsetHeight - 4); dm.style.top = top + "px";
    dm.onclick = function (ev) {
      var b = ev.target.closest("button"); if (!b) return; hideDm();
      if (b.hasAttribute("data-other")) { uiPrompt("輸入品牌名稱", cur, function (v) { v = (v || "").trim(); if (v) apply(list, v); }); return; }
      apply(list, b.getAttribute("data-v"));
    };
  });

  /* 右鍵選單、右側屬性也能切換 */
  window.__bomEx138 = function (id, on) {
    var c = findComp(id); if (!c) return;
    if (on) c.props.bomEx = true; else delete c.props.bomEx;
    renumber(); render(); autosave(); try { refreshBOM(); refreshAir(); } catch (e) {}
    uiAlert(on ? "已從 BOM 排除（不編號）" : "已列回 BOM");
  };
})();
