/* ===== v1.38 版面與操作：三欄版面、檔案選單、右側屬性、起手卡片、快捷鍵、工具列圖示 ===== */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var simOn = function () { try { return !!(window.__sim && window.__sim.S.on); } catch (e) { return false; } };

  /* ---------- CSS（最後載入，蓋過舊版樣式） ---------- */
  var css = [
    ":root{--tb:48px;--lw:276px;--rw:300px;--acc:#1D66AD;--accs:#E8F2FC;--bd:#E3E7EC;--mut:#6B7280}",
    "html,body{height:100%}body.tab-draw{overflow:hidden}",
    /* 頂列 */
    ".topbar{height:var(--tb);padding:0 10px 0 14px;display:flex;align-items:center;gap:12px;flex-wrap:nowrap;position:relative;z-index:60}",
    ".topbar .tb-l{display:flex;align-items:center;gap:10px;flex:1;min-width:0}",
    ".topbar .logo{display:flex;flex-direction:column;line-height:1.1;flex:none}",
    ".topbar .brand{font-size:9.5px;letter-spacing:3px;color:#9aa0a6}",
    ".topbar .apptitle{font-size:15px;font-weight:700;margin:0;letter-spacing:.3px;white-space:nowrap}",
    ".topbar .apptitle .ver{font-size:11px;font-weight:600;color:#9aa0a6;margin-left:6px}",
    ".tbtn{height:32px;padding:0 12px;border:1px solid #3a3d42;background:transparent;color:#e6e6e6;border-radius:6px;font:inherit;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;flex:none}",
    ".tbtn:hover,.tbtn[aria-expanded=true]{background:#2b2e34;border-color:#555}",
    ".tbtn.ic{width:34px;padding:0;justify-content:center}",
    ".tbtn .caret{width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid #bbb}",
    ".tbtn .i-pl,.tbtn .i-pr{width:16px;height:12px;border:1.5px solid #ccc;border-radius:2px;position:relative;display:block}",
    ".tbtn .i-pl::after,.tbtn .i-pr::after{content:'';position:absolute;top:0;bottom:0;width:5px;background:#ccc}.tbtn .i-pl::after{left:0}.tbtn .i-pr::after{right:0}",
    "body.nol .tbtn .i-pl::after,body.nor .tbtn .i-pr::after{background:transparent}",
    ".docname{flex:1;min-width:120px;max-width:420px;height:32px;background:#26292e!important;border:1px solid #3a3d42!important;color:#fff!important;border-radius:6px!important;padding:0 10px!important;font-size:14px!important;font-weight:600}",
    ".docname::placeholder{color:#8b9097;font-weight:400}.docname:focus{outline:none!important;border-color:var(--acc)!important}",
    ".topbar .tabs{flex:none;gap:4px}.topbar .tab{height:32px;padding:0 12px;border-radius:6px;font-size:13px}",
    ".topbar .tb-r{display:flex;gap:6px;flex:none}",
    /* 檔案選單 */
    ".menu{position:relative;flex:none}",
    ".dd{display:none;position:absolute;left:0;top:38px;width:300px;max-height:calc(100vh - 60px);overflow:auto;background:#fff;color:#222;border:1px solid var(--bd);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.22);padding:6px;z-index:80}",
    ".menu.open .dd{display:block}",
    ".dd .ddsec{font-size:11px;color:var(--mut);font-weight:700;letter-spacing:1px;padding:8px 10px 4px}",
    ".dd .ddi{display:flex;width:100%;align-items:center;justify-content:space-between;gap:8px;border:0;background:none;text-align:left;padding:8px 10px;border-radius:6px;font:inherit;font-size:13.5px;color:#222;cursor:pointer}",
    ".dd .ddi:hover,.dd .ddi:focus{background:var(--accs);outline:none}",
    ".dd .ddi kbd{font-family:inherit;font-size:11px;line-height:1;color:#888;background:#f3f4f6;border:1px solid #e5e7eb;border-radius:4px;padding:3px 5px}",
    ".dd .ddrow{display:flex;gap:4px}.dd .ddrow .ddi{flex:1}",
    ".dd .ddsub{padding:2px 10px 6px}.dd .ddsub .note{margin:2px 0 4px}.dd .savelist{max-height:160px;overflow:auto;border-radius:6px}",
    ".dd .grp130{display:contents}",
    /* 三欄 */
    "#pg-draw.wrap{display:grid;grid-template-columns:var(--lw) minmax(0,1fr) var(--rw);gap:0;padding:0;height:calc(100vh - var(--tb));align-items:stretch}",
    "body.nol #pg-draw.wrap{grid-template-columns:0 minmax(0,1fr) var(--rw)}body.nor #pg-draw.wrap{grid-template-columns:var(--lw) minmax(0,1fr) 0}",
    "body.nol.nor #pg-draw.wrap{grid-template-columns:0 minmax(0,1fr) 0}",
    "body.nol #side-l,body.nor #side-r{display:none}",
    "#side-l{grid-column:1;grid-row:1}#pg-draw>.main{grid-column:2;grid-row:1}#side-r{grid-column:3;grid-row:1}",
    /* 模擬時：右欄讓給模擬面板 */
    "body.sim138{--rw:420px}",
    "@media (min-width:1101px){body.sim138 #simpanel{top:var(--tb)!important;right:0!important;bottom:0;width:var(--rw)!important;max-height:none!important;border-radius:0!important;border-width:0 0 0 1px!important;box-shadow:none!important}body.sim138.nor #pg-draw.wrap{grid-template-columns:var(--lw) minmax(0,1fr) var(--rw)}body.sim138.nor.nol #pg-draw.wrap{grid-template-columns:0 minmax(0,1fr) var(--rw)}}",
    "#pg-draw #simbar{position:absolute!important;left:0!important;right:0;margin:0 auto;width:max-content;transform:none!important;bottom:44px;max-width:calc(100% - 24px)!important;flex-wrap:wrap}#pg-draw #simbar select{width:auto}",
    "body.sim138 #zoom138{bottom:96px}",
    "#pg-draw .side{position:static;width:auto;flex:none;max-height:none;height:100%;overflow:auto;border:0;border-radius:0;padding:0;background:#fff}",
    "#side-l{border-right:1px solid var(--bd)!important;display:flex;flex-direction:column}",
    "#side-r{border-left:1px solid var(--bd)!important;padding:0 14px 16px!important}",
    "#pg-draw .main{display:flex;flex-direction:column;min-width:0;min-height:0;padding:8px;gap:8px}",
    "#pg-draw .toolbar{margin:0;flex:none;border-radius:10px;padding:6px 8px;gap:4px;row-gap:4px}",
    "#pg-draw .canvasbox{flex:1;min-height:0;display:flex;flex-direction:column;border-radius:10px;overflow:hidden;border:1px solid var(--bd)}",
    "#pg-draw #cv{flex:1;height:auto!important;min-height:0!important;width:100%}",
    "#pg-draw .hint{flex:none;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    /* 左側 */
    ".ltabs{display:flex;gap:0;border-bottom:1px solid var(--bd);flex:none;position:sticky;top:0;background:#fff;z-index:3}",
    ".ltab{flex:1;height:40px;border:0;background:none;font:inherit;font-size:13.5px;color:var(--mut);cursor:pointer;border-bottom:2px solid transparent;display:flex;align-items:center;justify-content:center;gap:6px}",
    ".ltab.on{color:#111;font-weight:700;border-bottom-color:var(--acc)}.ltab:hover{color:#111}",
    ".ltab .cnt{font-size:11px;font-weight:600;color:var(--acc);background:var(--accs);border-radius:9px;padding:1px 6px}",
    ".lpane{padding:10px 12px 16px;overflow:auto;flex:1;min-height:0}",
    ".lpane[hidden]{display:none}",
    "#pal-q,#lib-q{width:100%;height:34px;margin:0 0 10px;padding:0 10px;border:1px solid var(--bd);border-radius:8px;font-size:13px;background:#F8FAFC}",
    "#pal-q:focus,#lib-q:focus{outline:none;border-color:var(--acc);background:#fff}",
    /* 右側 */
    ".ihead{display:flex;align-items:center;gap:8px;height:44px;border-bottom:1px solid var(--bd);margin:0 -14px 4px;padding:0 14px;position:sticky;top:0;background:#fff;z-index:3}",
    ".ihead b{flex:1;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".ihead .x{display:none;border:0;background:none;font-size:20px;line-height:1;color:#888;cursor:pointer;width:28px;height:28px;border-radius:6px}.ihead .x:hover{background:#f1f3f5;color:#111}",
    "body.isel .ihead .x,body.imod .ihead .x{display:block}",
    "#side-r h3{font-size:12.5px;margin:14px 0 8px}",
    "#side-r .propbox{border:0;background:none;padding:0;margin:0}#side-r .propbox h4{display:none}",
    "#side-r .howto{margin:0 0 0 18px;font-size:12.5px;line-height:1.65;color:#374151}#side-r .howto li{margin-bottom:4px}",
    "#side-r table.keys{width:100%;border-collapse:collapse;font-size:12.5px}#side-r table.keys td{padding:4px 0;border-bottom:1px solid #f1f3f5;vertical-align:top}#side-r table.keys td:first-child{color:var(--mut);width:84px}",
    "#insp-page[hidden],#props[hidden]{display:none}",
    /* 拿掉「常用模組」「初階教學範例」，保留我的常用模組 */
    "#pal-mod-h,#pal-mod-grid,#pal-tpl-h,#pal-tpl-grid{display:none!important}",
    ".bomsw138{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:14px 0 0;padding:10px 0 0;border-top:1px solid #EEF0F3;cursor:pointer}",
    ".bomsw138 b{display:block;font-size:12.5px}.bomsw138 small{display:block;font-size:11.5px;color:var(--mut);margin-top:2px}",
    "body.sim138 #side-r{visibility:hidden}",
    /* 起手卡片 */
    "#start138{position:absolute;inset:0;display:none;align-items:center;justify-content:center;pointer-events:none;z-index:4}",
    "#start138.on{display:flex}",
    "#start138 .card{pointer-events:auto;width:min(560px,92%);background:#fff;border:1px solid var(--bd);border-radius:14px;box-shadow:0 10px 30px rgba(16,24,40,.10);padding:22px 22px 18px;margin:0}",
    "#start138 h2{font-size:18px;margin:0 0 4px}#start138 p{font-size:13px;color:var(--mut);margin:0 0 16px}",
    "#start138 .opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
    "#start138 .opt{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;border:1px solid var(--bd);border-radius:10px;background:#fff;padding:12px 14px;cursor:pointer;font:inherit}",
    "#start138 .opt:hover{border-color:var(--acc);background:#F7FAFE}#start138 .opt b{font-size:14px}#start138 .opt span{font-size:12px;color:var(--mut);line-height:1.45}",
    "#start138 .opt.pri{border-color:var(--acc);background:var(--accs)}",
    /* 工具列圖示 */
    ".toolbar .btn .ic138{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    ".toolbar .btn .ic130{display:none}",
    ".toolbar #zl{font-size:12px}",
    "#zoom138{position:absolute;right:12px;bottom:40px;display:flex;align-items:center;gap:2px;background:#fff;border:1px solid var(--bd);border-radius:10px;box-shadow:0 2px 8px rgba(16,24,40,.10);padding:3px;z-index:5}",
    "#zoom138 .btn{height:30px;width:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;border:0;background:none;border-radius:7px;cursor:pointer;color:#2C3440}",
    "#zoom138 .btn:hover{background:#EEF5FD;color:#1F5FA8}#zoom138 .lb138{display:none}",
    "#zoom138 .ic138{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    "#zoom138 #zl{min-width:46px;text-align:center;font-size:12px;font-weight:600;color:#4A5563;border-radius:6px;padding:6px 0}#zoom138 #zl:hover{background:#F1F4F8}",
    "body.sim138 #zoom138{bottom:84px}",
    "#pg-draw .toolbar .btn{height:32px;padding:0 9px;gap:5px}",
    "#pg-draw .toolbar .grp130{gap:1px}",
    "#b-undo .lb138,#b-redo .lb138{display:none}",
    "#pg-draw .toolbar>.sp:last-of-type{flex:1;background:transparent}",
    "@media (max-width:1650px){#b-group .lb138,#b-ann-rect .lb138,#b-ann-line .lb138,#b-ann-call .lb138,#b-ann-note .lb138,#b-fit .lb138{display:none}}",
    "@media (max-width:1560px){#b-rot .lb138,#b-mir .lb138,#b-del .lb138,#b-ovl .lb138{display:none}}",
    /* 右鍵選單 */
    "#cmenu138{display:none;position:fixed;z-index:9050;min-width:220px;background:#fff;border:1px solid var(--bd);border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.2);padding:5px}",
    "#cmenu138 .hd{font-size:12px;font-weight:700;color:#374151;padding:6px 10px 4px;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#cmenu138 button{display:flex;width:100%;justify-content:space-between;gap:16px;border:0;background:none;padding:7px 10px;border-radius:6px;font:inherit;font-size:13px;color:#222;cursor:pointer;text-align:left}",
    "#cmenu138 button:hover,#cmenu138 button:focus{background:var(--accs);outline:none}#cmenu138 button.dg{color:#C62828}#cmenu138 button.dg:hover{background:#FDECEC}",
    "#cmenu138 kbd{font-family:inherit;font-size:11px;color:#9CA3AF}#cmenu138 .sep{height:1px;background:#EEF0F3;margin:4px 6px}",
    "#v127toast{background:#1f2937!important;color:#fff!important;border-radius:8px!important;font-size:13.5px!important;box-shadow:0 6px 18px rgba(0,0,0,.25)!important}",
    /* 對話框與訊息 */
    ".dlg138{position:fixed;inset:0;background:rgba(15,23,42,.42);display:flex;align-items:center;justify-content:center;z-index:9000}",
    ".dlgbox{background:#fff;border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.3);padding:20px;width:min(420px,92vw)}",
    ".dlgmsg{font-size:14px;line-height:1.6;color:#1f2937;margin-bottom:14px}",
    ".dlgin{width:100%;height:36px;border:1px solid var(--bd);border-radius:8px;padding:0 10px;font-size:14px;margin-bottom:14px}",
    ".dlgbtn{display:flex;gap:8px;justify-content:flex-end}.dlgbtn .btn{height:34px;padding:0 16px;border-radius:8px;font-size:13.5px}",
    ".btn.pri.danger{background:#D93F44;border-color:#D93F44}",
    "#toast138{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);display:flex;flex-direction:column;gap:6px;align-items:center;z-index:9100;pointer-events:none}",
    ".t138{background:#1f2937;color:#fff;font-size:13.5px;padding:9px 16px;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.25);transition:opacity .3s,transform .3s;max-width:80vw}",
    ".t138.err{background:#B42318}.t138.out{opacity:0;transform:translateY(6px)}",
    /* 窄螢幕：右側變抽屜；更窄時左側也變抽屜 */
    "@media (max-width:1100px){#pg-draw.wrap,body.nor #pg-draw.wrap{grid-template-columns:var(--lw) minmax(0,1fr) 0}",
    " body.nol #pg-draw.wrap{grid-template-columns:0 minmax(0,1fr) 0}",
    " #side-r{position:fixed!important;right:0;top:var(--tb);bottom:0;width:min(var(--rw),88vw)!important;z-index:50;box-shadow:-8px 0 24px rgba(0,0,0,.15);display:none}",
    " body.ropen #side-r{display:block}}",
    "@media (max-width:760px){#pg-draw.wrap,body.nol #pg-draw.wrap,body.nor #pg-draw.wrap{grid-template-columns:0 minmax(0,1fr) 0}",
    " #side-l{position:fixed!important;left:0;top:var(--tb);bottom:0;width:min(var(--lw),88vw)!important;z-index:50;box-shadow:8px 0 24px rgba(0,0,0,.15);display:none!important}",
    " body.lopen #side-l{display:flex!important}",
    " .topbar .logo .brand,.topbar .apptitle .ver{display:none}.topbar .apptitle{font-size:13px}",
    " .docname{min-width:60px}.topbar .tabs .tab{padding:0 8px;font-size:12px}",
    " #pg-draw .main{padding:4px;gap:4px}#pg-draw .toolbar{flex-wrap:nowrap;overflow-x:auto}#pg-draw .toolbar .btn{flex:none}",
    " #b-help138{display:none}#start138 .opts{grid-template-columns:1fr}}",
    "@media print{#zoom138,#start138,#toast138,#cmenu138,.dlg138,#side-r,#side-l{display:none!important}#pg-draw.wrap{display:block;height:auto}}",
    "@media (max-width:520px){.topbar .logo{display:none}.topbar .tabs .tab{padding:5px 7px!important;font-size:12px!important}.topbar .tabs{gap:2px}}"
  ].join("\n");
  var st = document.createElement("style"); st.id = "css138"; st.textContent = css; document.head.appendChild(st);

  /* ---------- 版本號 ---------- */
  var ver = $("app-ver"); if (ver) ver.textContent = "v" + window.APP_VER;
  document.title = "氣壓迴路圖工具 v" + window.APP_VER;

  /* ---------- 分頁：繪圖頁不捲動 ---------- */
  function onTab() { var t = document.querySelector(".tab.on"); document.body.classList.toggle("tab-draw", !t || t.getAttribute("data-tab") === "draw"); }
  [].forEach.call(document.querySelectorAll(".tab"), function (b) { b.addEventListener("click", function () { setTimeout(function () { onTab(); fitCanvas(); }, 0); }); });
  onTab();

  /* ---------- 檔案選單 ---------- */
  var menu = $("m-file"), bf = $("b-file");
  function closeMenu() { menu.classList.remove("open"); bf.setAttribute("aria-expanded", "false"); }
  bf.addEventListener("click", function (e) { e.stopPropagation(); var o = !menu.classList.contains("open"); menu.classList.toggle("open", o); bf.setAttribute("aria-expanded", o ? "true" : "false"); if (o) { try { refreshSaves(); } catch (er) {} } });
  document.addEventListener("pointerdown", function (e) { if (!menu.contains(e.target)) closeMenu(); });
  $("dd-file").addEventListener("click", function (e) { var b = e.target.closest(".ddi"); if (b) closeMenu(); var r = e.target.closest(".savelist button"); if (r && /讀取/.test(r.textContent)) closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("open")) { closeMenu(); e.stopPropagation(); } }, true);

  /* 開新圖面 */
  function blank() { return { schemaVersion: 2, meta: { name: "", dwg: "", ver: "", by: "", date: "" }, comps: [], wires: [], buses: [], groups: [], notes: [], docks: [], anns: [] }; }
  function newDoc() {
    var go = function () { try { if (simOn()) window.__sim.stop(); } catch (e) {} loadState(blank()); try { autosave(); } catch (e) {} uiAlert("已開新圖面（按上一步可回到剛才的圖）"); };
    if (state.comps.length || (state.buses || []).length) uiConfirm("目前的圖面會被清空。\n要先存檔的話，請按取消，再用「檔案 → 儲存到瀏覽器」或「另存 .json」。", go, "清空並開新圖面"); else go();
  }
  $("b-new138").addEventListener("click", newDoc);
  window.__newDoc138 = newDoc;

  /* ---------- 左側：元件／模組庫 分頁 ---------- */
  function setLeft(k) {
    [].forEach.call(document.querySelectorAll(".ltab"), function (b) { b.classList.toggle("on", b.getAttribute("data-l") === k); b.setAttribute("aria-selected", b.getAttribute("data-l") === k ? "true" : "false"); });
    $("lp-parts").hidden = k !== "parts"; $("lp-lib").hidden = k !== "lib"; ls("pt138_left", k);
    if (k === "lib" && window.__lib138) window.__lib138.show();
  }
  [].forEach.call(document.querySelectorAll(".ltab"), function (b) { b.addEventListener("click", function () { setLeft(b.getAttribute("data-l")); }); });
  window.__setLeft138 = setLeft;

  /* ---------- 面板開關 ---------- */
  function narrowR() { return innerWidth <= 1100; }
  function narrowL() { return innerWidth <= 760; }
  function toggleL() { if (narrowL()) document.body.classList.toggle("lopen"); else { document.body.classList.toggle("nol"); ls("pt138_nol", document.body.classList.contains("nol") ? "1" : ""); } fitCanvas(); }
  function toggleR() { if (narrowR()) document.body.classList.toggle("ropen"); else { document.body.classList.toggle("nor"); ls("pt138_nor", document.body.classList.contains("nor") ? "1" : ""); } fitCanvas(); }
  $("b-tgl-l").addEventListener("click", toggleL); $("b-tgl-r").addEventListener("click", toggleR);
  if (ls("pt138_nol")) document.body.classList.add("nol");
  if (ls("pt138_nor")) document.body.classList.add("nor");
  window.__openRight138 = function () { if (narrowR()) document.body.classList.add("ropen"); else if (document.body.classList.contains("nor")) { document.body.classList.remove("nor"); fitCanvas(); } };
  /* 手機：在畫布上點一下就收起抽屜 */
  $("cv").addEventListener("pointerdown", function () { if (narrowL()) document.body.classList.remove("lopen"); });

  var fitT = null;
  function fitCanvas() { clearTimeout(fitT); fitT = setTimeout(function () { try { applyView(); } catch (e) {} }, 30); }
  try { new ResizeObserver(fitCanvas).observe($("cv")); } catch (e) { addEventListener("resize", fitCanvas); }

  /* ---------- 右側屬性 ---------- */
  var mode = "";
  function inspUpdate() {
    var modOpen = !$("insp-mod").hidden;
    var hasSel = !!(window.sel || (window.selMulti && ((selMulti.comps || []).length || (selMulti.wires || []).length)));
    var propsFilled = $("props").children.length > 0;
    var m = modOpen ? "mod" : (hasSel && propsFilled ? "sel" : (hasSel ? "multi" : "page"));
    $("insp-page").hidden = m !== "page" && m !== "multi";
    $("props").hidden = m !== "sel";
    document.body.classList.toggle("isel", m === "sel" || m === "multi");
    document.body.classList.toggle("imod", m === "mod");
    var t = "圖面";
    if (m === "mod") t = $("insp-mod").getAttribute("data-title") || "模組";
    else if (m === "sel") { var h = $("props").querySelector("h4"); t = h ? h.textContent.replace(/^已選：/, "") : "屬性"; }
    else if (m === "multi") t = "已選 " + ((selMulti.comps || []).length + (selMulti.wires || []).length) + " 項";
    $("insp-title").textContent = t;
    if (m !== mode && m === "sel" && narrowR() === false && document.body.classList.contains("nor")) { /* 收起時不強制打開 */ }
    mode = m;
    /* 右側屬性：列入 BOM 開關 */
    if (m === "sel" && window.sel && sel.t === "comp" && !$("props").querySelector(".bomsw138")) {
      var c0 = findComp(sel.id);
      if (c0 && SYM[c0.type] && SYM[c0.type].no) {
        var row = document.createElement("label"); row.className = "bomsw138";
        row.innerHTML = '<span><b>列入 BOM</b><small>' + (c0.props.bomEx ? "已排除：不編號、不計數量" : "關掉就從明細表排除，不編號") + '</small></span><span class="sw138"><input type="checkbox"' + (c0.props.bomEx ? "" : " checked") + "><i></i></span>";
        row.querySelector("input").addEventListener("change", function (ev) { window.__bomEx138(c0.id, !ev.target.checked); });
        var box = $("props").querySelector(".propbox") || $("props"); box.appendChild(row);
      }
    }
    document.body.classList.toggle("sim138", simOn());
    startCard();
  }
  window.__insp138 = inspUpdate;
  $("insp-close").addEventListener("click", function () {
    if (!$("insp-mod").hidden && window.__lib138) { window.__lib138.closeDetail(); return; }
    window.sel = null; window.selMulti = null; render();
    if (narrowR()) document.body.classList.remove("ropen");
  });
  /* 右側欄正在輸入時不重建屬性欄（避免數字欄位一刪就跳回 0、游標亂跑） */
  var _rp = window.renderProps, rpKey = null;
  if (typeof _rp === "function") window.renderProps = function () {
    var a = document.activeElement, Pp = $("props");
    var key = JSON.stringify(window.sel || null) + "|" + (window.selMulti ? 1 : 0);
    if (Pp && a && Pp.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && key === rpKey && Pp.children.length) return;
    rpKey = key; return _rp.apply(this, arguments);
  };
  var _render = window.render;
  /* 右側欄打字時畫面會重畫，重畫後把游標放回原來的輸入框（連按 Backspace 也不會跳出去） */
  function focusKey() {
    var a = document.activeElement, P = $("props");
    if (!a || !P || !P.contains(a) || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return null;
    var all = [].slice.call(P.querySelectorAll("input,textarea,select"));
    var k = { id: a.id, i: all.indexOf(a), tag: a.tagName, type: a.type };
    try { k.s = a.selectionStart; k.e = a.selectionEnd; } catch (e) {}
    return k;
  }
  function restore(k) {
    if (!k) return; var P = $("props"); if (!P) return;
    var el = k.id ? P.querySelector("#" + CSS.escape(k.id)) : null;
    if (!el) { var all = [].slice.call(P.querySelectorAll("input,textarea,select")); el = all[k.i]; if (el && (el.tagName !== k.tag || el.type !== k.type)) el = null; }
    if (!el || el === document.activeElement) return;
    el.focus({ preventScroll: true });
    try { if (k.s != null) el.setSelectionRange(k.s, k.e); } catch (e) {}
  }
  window.render = function () { var fk = focusKey(); var r = _render.apply(this, arguments); try { inspUpdate(); } catch (e) {} try { restore(fk); } catch (e) {} return r; };
  /* 雙擊元件：窄螢幕時打開右側抽屜 */
  $("cv").addEventListener("dblclick", function (e) { if (e.target.closest && e.target.closest("[data-comp]") && narrowR()) document.body.classList.add("ropen"); });

  /* ---------- 起手卡片（空白畫布） ---------- */
  var sc = document.createElement("div"); sc.id = "start138";
  sc.innerHTML = '<div class="start170" role="region" aria-label="開始">' +
    '<button data-go="lib"><b>從模組庫插入迴路</b><span>' + ((window.MODLIB && window.MODLIB.mods.length) || 116) + ' 個常用迴路</span></button>' +
    '<button data-go="mach"><b>從整機範本開始</b><span>取放、壓合等 10 種</span></button>' +
    '<button data-go="parts"><b>從元件開始畫</b><span>左側點選或拖曳到圖上</span></button>' +
    '<button data-go="open"><b>開啟檔案</b><span>.json，也可直接拖進視窗</span></button></div>';
  document.querySelector("#pg-draw .canvasbox").appendChild(sc);
  var startHidden = false;
  sc.addEventListener("click", function (e) {
    var b = e.target.closest("[data-go]"); if (!b) return; var g = b.getAttribute("data-go");
    if (g === "open") { $("b-open-json").click(); return; }
    if (narrowL()) document.body.classList.add("lopen"); else if (document.body.classList.contains("nol")) toggleL();
    if (g === "parts") { setLeft("parts"); startHidden = true; startCard(); setTimeout(function () { $("pal-q").focus(); }, 0); return; }
    startHidden = true; startCard(); setLeft("lib"); if (window.__lib138) window.__lib138.filter(g === "mach" ? "M" : "", true);
    setTimeout(function () { $("lib-q").focus(); }, 0);
  });
  function startCard() {
    var empty = !state.comps.length && !(state.buses || []).length && !(state.anns || []).length;
    if (!empty) startHidden = false;
    sc.classList.toggle("on", empty && !startHidden && !simOn());
  }

  /* ---------- 工具列圖示 ---------- */
  var IC = {
    "b-sel170": '<path d="M6 3l12 9-5.5 1L15.5 19l-2.6 1.2L10 14l-4 4z"/>',
    "b-pan170": '<path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
    "b-wire": '<circle cx="4" cy="12" r="2"/><circle cx="20" cy="12" r="2"/><path d="M6 12h4v-6h4v12h4"/>',
    "b-group": '<rect x="3" y="5" width="18" height="14" rx="1" stroke-dasharray="3 2"/>',
    "b-rot": '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
    "b-mir": '<path d="M12 3v18" stroke-dasharray="2 2"/><path d="M9 7L3 17h6zM15 7l6 10h-6z"/>',
    "b-del": '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    "b-undo": '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    "b-redo": '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
    "b-ann-rect": '<rect x="4" y="6" width="16" height="12" rx="1"/>',
    "b-ann-line": '<path d="M4 18L18 6"/><path d="M12 6h6v6"/>',
    "b-ann-call": '<path d="M4 5h16v10H10l-4 4v-4H4z"/>',
    "b-ann-note": '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/>',
    "b-ovl": '<rect x="3" y="7" width="9" height="9"/><rect x="12" y="4" width="9" height="9"/>',
    "b-drc": '<path d="M4 12l5 5L20 6"/>',
    "b-sim": '<path d="M7 4l13 8-13 8z"/>',
    "b-zo": '<circle cx="10" cy="10" r="6"/><path d="M7 10h6M15 15l5 5"/>',
    "b-zi": '<circle cx="10" cy="10" r="6"/><path d="M7 10h6M10 7v6M15 15l5 5"/>',
    "b-fit": '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
  };
  function icons() {
    Object.keys(IC).forEach(function (id) {
      var b = $(id); if (!b || b.querySelector(".ic138")) return;
      var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "ic138"); s.setAttribute("aria-hidden", "true"); s.innerHTML = IC[id];
      b.insertBefore(s, b.firstChild);
      if (id === "b-zo" || id === "b-zi") { [].slice.call(b.childNodes).forEach(function (n) { if (n.nodeType === 3) n.textContent = ""; }); b.setAttribute("aria-label", id === "b-zo" ? "縮小" : "放大"); }
      [].slice.call(b.childNodes).forEach(function (n) { if (n.nodeType === 3 && n.textContent.trim()) { var sp = document.createElement("span"); sp.className = "lb138"; sp.textContent = n.textContent.trim(); b.replaceChild(sp, n); if (!b.getAttribute("aria-label")) b.setAttribute("aria-label", sp.textContent); } });
    });
    var tips = { "b-zo": "縮小（滾輪往下）", "b-zi": "放大（滾輪往上）", "b-fit": "整張圖放進畫面（F）", "b-undo": "上一步（Ctrl+Z）", "b-redo": "下一步（Ctrl+Y）", "b-del": "刪除選取（Delete）", "b-rot": "旋轉 90°（R）", "b-mir": "鏡射（M）", "b-wire": "連線（W）：連續拉線。選取工具下也能直接從接點拖出管線" };
    Object.keys(tips).forEach(function (id) { var b = $(id); if (b) b.title = tips[id]; });
  }
  icons(); setTimeout(icons, 300);
  /* 縮放控制移到畫布右下角 */
  (function () {
    var zo = $("b-zo"); if (!zo) return; var g = zo.parentNode; var box = document.querySelector("#pg-draw .canvasbox");
    var z = document.createElement("div"); z.id = "zoom138"; z.setAttribute("role", "group"); z.setAttribute("aria-label", "縮放");
    ["b-zo", "zl", "b-zi", "b-fit"].forEach(function (id) { var e = $(id); if (e) z.appendChild(e); });
    if (g && g.classList && g.classList.contains("grp130") && !g.children.length) g.remove();
    [].forEach.call(document.querySelectorAll("#pg-draw .toolbar > .sp"), function (e) { if (!e.nextElementSibling) e.remove(); });
    (document.getElementById("status170") || box).appendChild(z);
    $("zl").title = "點一下回到 100%"; $("zl").style.cursor = "pointer";
    $("zl").addEventListener("click", function () { var r = cv.getBoundingClientRect(), cx = view.x + r.width / 2 / view.z, cy = view.y + r.height / 2 / view.z; view.z = 1; view.x = cx - r.width / 2; view.y = cy - r.height / 2; applyView(); render(); });
  })();

  /* ---------- 快捷鍵 ---------- */
  function inField(e) { var t = e.target; return t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable); }
  document.addEventListener("keydown", function (e) {
    if (simOn()) return;
    var k = (e.key || "").toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey && k === "s") { e.preventDefault(); $("b-save-local").click(); return; }
    if (mod && e.shiftKey && k === "s") { e.preventDefault(); $("b-save-json").click(); return; }
    if (mod && k === "o") { e.preventDefault(); $("b-open-json").click(); return; }
    if (mod && k === "p") { e.preventDefault(); $("b-print").click(); return; }
    if (mod && e.altKey && k === "n") { e.preventDefault(); newDoc(); return; }
    if (inField(e)) return;
    if (mod && k === "[") { e.preventDefault(); toggleL(); return; }
    if (mod && k === "]") { e.preventDefault(); toggleR(); return; }
    if (!mod && !e.altKey && k === "f") { e.preventDefault(); try { fitView(); } catch (er) {} return; }
  }, true);

  /* ---------- 右鍵選單（單一元件） ---------- */
  var cm = document.createElement("div"); cm.id = "cmenu138"; cm.setAttribute("role", "menu"); document.body.appendChild(cm);
  function hideCm() { cm.style.display = "none"; }
  function showCm(items, x, y) {
    items = items.filter(function (it) { return it; });
    cm.innerHTML = items.map(function (it, i) { return it === "-" ? '<div class="sep"></div>' : (it.head ? '<div class="hd">' + it.head + "</div>" : '<button role="menuitem" data-i="' + i + '"' + (it.danger ? ' class="dg"' : "") + ">" + it.t + (it.k ? "<kbd>" + it.k + "</kbd>" : "") + "</button>"); }).join("");
    cm.style.display = "block";
    var w = cm.offsetWidth, h = cm.offsetHeight;
    cm.style.left = Math.min(x, innerWidth - w - 8) + "px"; cm.style.top = Math.min(y, innerHeight - h - 8) + "px";
    cm.onclick = function (e) { var b = e.target.closest("[data-i]"); if (!b) return; hideCm(); items[+b.getAttribute("data-i")].fn(); };
    var f = cm.querySelector("button"); if (f) f.focus();
  }
  window.__cm138 = showCm;
  document.addEventListener("pointerdown", function (e) { if (!cm.contains(e.target)) hideCm(); }, true);
  document.addEventListener("keydown", function (e) { if (cm.style.display === "block" && e.key === "Escape") { hideCm(); e.stopPropagation(); } }, true);
  addEventListener("blur", hideCm);
  function dup() { var keep = null; try { keep = clipboard; } catch (er) {} try { copySel(); pasteClip(); } catch (er) {} try { clipboard = keep; } catch (er) {} }
  $("cv").addEventListener("contextmenu", function (ev) {
    if (simOn()) return;
    if (!ev.isTrusted && !window.__ctxReplay170) return; /* v1.6：雙擊（程式模擬的右鍵事件）交給資料視窗，不開右鍵選單 */
    if (window.selMulti && ((selMulti.comps || []).length || (selMulti.wires || []).length)) return;
    var g = ev.target.closest && ev.target.closest("[data-comp]"); if (!g) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    var id = g.getAttribute("data-comp"), c = findComp(id); if (!c) return;
    sel = { t: "comp", id: id }; selMulti = null; render();
    var x = ev.clientX, y = ev.clientY, nm = (c.no ? c.no + ". " : "") + (SYM[c.type] ? SYM[c.type].nm : c.type) + (c.props.tag ? "（" + c.props.tag + "）" : "");
    showCm([
      { head: nm },
      { t: "填資料（品牌、型號、配件…）", k: "雙擊", fn: function () { palMenu._noHide = true; showCompMenu(id, x, y); setTimeout(function () { palMenu._noHide = false; }, 400); } },
      "-",
      { t: "旋轉 90°", k: "R", fn: function () { $("b-rot").click(); } },
      { t: "鏡射", k: "M", fn: function () { $("b-mir").click(); } },
      { t: "複製一份", k: "Ctrl+D", fn: dup },
      { t: "存成我的常用模組", fn: function () { var b = $("um-save"); if (b) b.click(); } },
      (SYM[c.type] && SYM[c.type].no) ? { t: c.props.bomEx ? "列回 BOM" : "從 BOM 排除", fn: function () { window.__bomEx138(id, !c.props.bomEx); } } : null,
      (window.__grp150 && window.__grp150.of(id)) ? { t: "解除群組「" + (window.__grp150.of(id).label || "群組") + "」", k: "Ctrl+Shift+G", fn: function () { window.__grp150.ungroup([id]); } } : null,
      "-",
      { t: "刪除", k: "Delete", danger: true, fn: function () { delSel(); } }
    ], x, y);
  }, true);

  /* ---------- 說明 ---------- */
  $("b-help138").addEventListener("click", function () { if (typeof window.__keys134 === "function") window.__keys134(); else if ($("b-keys134")) $("b-keys134").click(); });

  /* ---------- 初始 ---------- */
  setLeft(ls("pt138_left") === "lib" ? "lib" : "parts");
  setTimeout(function () { try { applyView(); render(); } catch (e) {} }, 0);
})();
