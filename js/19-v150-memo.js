/* ===== v1.5.0 元件規格紀錄：右側欄可加文字、截圖、附件 =====
   資料：c.props.memo（文字）、c.props.att=[{id,n,t,s,k}]（k：img／file）
   檔案內容另外放（不進復原紀錄，避免吃記憶體）：記憶體 + IndexedDB；另存 .json 時一併寫進 assets。 */
(function () {
  "use strict";
  var A = window.__assets150 = window.__assets150 || {};
  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function kb(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function aid() { return "a" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ---------- IndexedDB ---------- */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res) {
      try { var rq = indexedDB.open("gpdo_assets150", 1); rq.onupgradeneeded = function () { rq.result.createObjectStore("a"); }; rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { res(null); }; }
      catch (e) { res(null); }
    });
    return dbp;
  }
  function idbPut(id, v) { db().then(function (d) { if (!d) return; try { d.transaction("a", "readwrite").objectStore("a").put(v, id); } catch (e) {} }); }
  function idbGet(id) { return db().then(function (d) { return new Promise(function (res) { if (!d) return res(null); try { var r = d.transaction("a").objectStore("a").get(id); r.onsuccess = function () { res(r.result || null); }; r.onerror = function () { res(null); }; } catch (e) { res(null); } }); }); }
  function put(id, data) { A[id] = data; idbPut(id, data); }
  function refs() { var o = []; (state.comps || []).forEach(function (c) { (c.props && c.props.att || []).forEach(function (a) { o.push(a.id); }); }); (state.anns || []).forEach(function (n) { (n.att || []).forEach(function (a) { o.push(a.id); }); }); return o; }
  function preload() { var miss = refs().filter(function (id) { return !A[id]; }); if (!miss.length) return; Promise.all(miss.map(function (id) { return idbGet(id).then(function (v) { if (v) A[id] = v; }); })).then(function () { try { refreshAll(); } catch (e) {} }); }

  /* ---------- 存檔：另存 .json、儲存到瀏覽器時帶檔案內容；分享連結、自動暫存太大時不帶 ---------- */
  var noAssets = false;
  var _ser = window.serialize;
  window.serialize = function () {
    var s = _ser.apply(this, arguments);
    if (noAssets) return s;
    var ids = refs(), a = {}, n = 0; ids.forEach(function (id) { if (A[id]) { a[id] = A[id]; n++; } });
    if (!n) return s;
    return s.replace(/\}\s*$/, ',"assets":' + JSON.stringify(a) + "}");
  };
  $("b-share").addEventListener("click", function () { noAssets = true; setTimeout(function () { noAssets = false; }, 0); }, true);
  var _ls = window.lsSet, warned = false;
  window.lsSet = function (k, v) {
    if ((k === "gpdo_auto") && typeof v === "string" && v.length > 1500000 && v.indexOf('"assets"') >= 0) {
      try { var o = JSON.parse(v); delete o.assets; v = JSON.stringify(o); } catch (e) {}
    }
    if (k === "gpdo_saves" && typeof v === "string" && v.length > 3000000) {
      try { var m = JSON.parse(v); Object.keys(m).forEach(function (n) { if (m[n] && typeof m[n].data === "string" && m[n].data.indexOf('"assets"') >= 0) { var d = JSON.parse(m[n].data); delete d.assets; m[n].data = JSON.stringify(d); } }); v = JSON.stringify(m); } catch (e) {}
      if (!warned) { warned = true; setTimeout(function () { uiAlert("附件比較大：瀏覽器存檔只存文字，附件留在這台電腦。要帶著走，請用「檔案 → 另存 .json」。"); }, 300); }
    }
    return _ls.call(this, k, v);
  };
  var _load = window.loadState;
  window.loadState = function (o) {
    if (o && o.assets) { for (var id in o.assets) put(id, o.assets[id]); try { delete o.assets; } catch (e) {} }
    var r = _load.apply(this, arguments);
    setTimeout(preload, 0);
    return r;
  };

  /* ---------- 加入檔案 ---------- */
  function readFile(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(f); }); }
  function shrink(url, type, size) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, m = 1800, k = Math.min(1, m / Math.max(w, h));
        if (k === 1 && size < 700000) return res(url);
        var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        var png = /png|gif|bmp/.test(type) && size < 1500000 ? c.toDataURL("image/png") : null;
        var jpg = c.toDataURL("image/jpeg", 0.9);
        res(png && png.length < jpg.length * 1.6 ? png : jpg);
      };
      im.onerror = function () { res(url); };
      im.src = url;
    });
  }
  /* h＝附件的擁有者：元件用 c.props，標註（筆記、備註）用 ann 本身 */
  var after = function () {};
  function addFiles(h, files) {
    files = [].slice.call(files || []); if (!files.length) return;
    var big = files.filter(function (f) { return f.size > 15 * 1048576; });
    if (big.length) { uiAlert("檔案太大（超過 15 MB）：" + big.map(function (f) { return f.name; }).join("、") + "。請改放連結或檔名在文字欄。"); files = files.filter(function (f) { return f.size <= 15 * 1048576; }); }
    Promise.all(files.map(function (f) {
      return readFile(f).then(function (url) {
        var img = /^image\//.test(f.type);
        return (img ? shrink(url, f.type, f.size) : Promise.resolve(url)).then(function (u) {
          var id = aid(); put(id, u);
          return { id: id, n: f.name && f.name !== "image.png" ? f.name : ("截圖 " + new Date().toLocaleString()), t: img ? (u.slice(5, u.indexOf(";")) || f.type) : (f.type || "application/octet-stream"), s: Math.round(u.length * 0.75), k: img ? "img" : "file" };
        });
      });
    })).then(function (list) {
      if (!list.length) return;
      try { pushHist(); } catch (e) {}
      h.att = (h.att || []).concat(list);
      autosave(); render(); refreshAll();
      uiAlert("已加入 " + list.length + " 個" + (list.every(function (a) { return a.k === "img"; }) ? "截圖／圖片" : "附件"));
    });
  }
  function dl(a) { var u = A[a.id]; if (!u) { uiAlert("找不到這個附件的內容（可能在別台電腦加入的）"); return; } var e = document.createElement("a"); e.href = u; e.download = a.n || "附件"; document.body.appendChild(e); e.click(); e.remove(); }
  function del(h, a) { uiConfirm("刪除「" + a.n + "」？", function () { try { pushHist(); } catch (e) {} h.att = (h.att || []).filter(function (x) { return x.id !== a.id; }); if (!h.att.length) delete h.att; autosave(); render(); refreshAll(); }, "刪除"); }

  /* ---------- 看大圖 ---------- */
  function viewer(h, i) {
    var imgs = (h.att || []).filter(function (a) { return a.k === "img"; }); if (!imgs.length) return;
    var ov = document.createElement("div"); ov.className = "lb150";
    function show() {
      var a = imgs[i];
      ov.innerHTML = '<div class="lbt"><b>' + esc(a.n) + "</b><span>" + (i + 1) + " / " + imgs.length + "・" + kb(a.s || 0) + '</span><button data-d>下載</button><button data-x aria-label="關閉">×</button></div>' +
        '<div class="lbi">' + (A[a.id] ? '<img alt="' + esc(a.n) + '" src="' + A[a.id] + '">' : "<p>圖片內容不在這台電腦</p>") + "</div>" +
        (imgs.length > 1 ? '<button class="lbp" data-p aria-label="上一張">‹</button><button class="lbn" data-n aria-label="下一張">›</button>' : "");
    }
    function close() { ov.remove(); document.removeEventListener("keydown", kd, true); }
    function kd(e) { e.stopPropagation(); if (e.key === "Escape") { close(); } else if (e.key === "ArrowLeft") { i = (i + imgs.length - 1) % imgs.length; show(); } else if (e.key === "ArrowRight") { i = (i + 1) % imgs.length; show(); } }
    ov.addEventListener("click", function (e) {
      if (e.target === ov || e.target.closest("[data-x]")) return close();
      if (e.target.closest("[data-d]")) return dl(imgs[i]);
      if (e.target.closest("[data-p]")) { i = (i + imgs.length - 1) % imgs.length; show(); }
      if (e.target.closest("[data-n]")) { i = (i + 1) % imgs.length; show(); }
    });
    document.addEventListener("keydown", kd, true);
    show(); document.body.appendChild(ov);
  }

  /* ---------- 附件小工具（右側欄、筆記／備註編輯窗共用） ---------- */
  var fi = document.createElement("input"); fi.type = "file"; fi.multiple = true; fi.style.display = "none"; document.body.appendChild(fi);
  function attHTML(h, ro) {
    var att = h.att || [], imgs = att.filter(function (a) { return a.k === "img"; }), files = att.filter(function (a) { return a.k !== "img"; });
    return (imgs.length ? '<div class="ntimgs">' + imgs.map(function (a, i) { return '<div class="ntim" data-i="' + i + '" title="' + esc(a.n) + '（點一下放大）">' + (A[a.id] ? '<img alt="" src="' + A[a.id] + '">' : "<span>載入中</span>") + (ro ? "" : '<button data-del="' + a.id + '" aria-label="刪除">×</button>') + "</div>"; }).join("") + "</div>" : "") +
      (files.length ? '<div class="ntfiles">' + files.map(function (a) { var ext = (a.n.split(".").pop() || "").slice(0, 4).toUpperCase(); return '<div class="ntf"><span class="ext">' + esc(ext || "檔") + '</span><span class="fn" title="' + esc(a.n) + '">' + esc(a.n) + "<small>" + kb(a.s || 0) + '</small></span><button data-dl="' + a.id + '">下載</button>' + (ro ? "" : '<button data-del="' + a.id + '" aria-label="刪除">×</button>') + "</div>"; }).join("") + "</div>" : "");
  }
  function bindAtt(el, h) {
    el.addEventListener("click", function (e) {
      var att = h.att || [];
      var d = e.target.closest("[data-del]"); if (d) { e.stopPropagation(); var a = att.filter(function (x) { return x.id === d.getAttribute("data-del"); })[0]; if (a) del(h, a); return; }
      var l = e.target.closest("[data-dl]"); if (l) { e.stopPropagation(); var a2 = att.filter(function (x) { return x.id === l.getAttribute("data-dl"); })[0]; if (a2) dl(a2); return; }
      var im = e.target.closest(".ntim"); if (im) { e.stopPropagation(); viewer(h, +im.getAttribute("data-i")); }
    });
  }
  function dropZone(dz, h, onText) {
    dz.addEventListener("click", function () { dz.focus(); fi.onchange = function () { addFiles(h, fi.files); fi.value = ""; }; fi.click(); });
    dz.addEventListener("keydown", function (e) { if (e.key === "Tab") return; e.stopPropagation(); if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dz.click(); } });
    dz.addEventListener("paste", function (e) {
      var items = [].slice.call((e.clipboardData && e.clipboardData.files) || []);
      if (!items.length) { var tx = e.clipboardData && e.clipboardData.getData("text"); if (tx && onText) { onText(tx); e.preventDefault(); } return; }
      e.preventDefault(); e.stopPropagation(); addFiles(h, items);
    });
    ["dragenter", "dragover"].forEach(function (t) { dz.addEventListener(t, function (e) { if ([].indexOf.call(e.dataTransfer.types || [], "Files") >= 0) { e.preventDefault(); e.stopPropagation(); dz.classList.add("hov"); } }); });
    dz.addEventListener("dragleave", function () { dz.classList.remove("hov"); });
    dz.addEventListener("drop", function (e) { e.preventDefault(); e.stopPropagation(); dz.classList.remove("hov"); addFiles(h, e.dataTransfer.files); });
  }
  var DZ = '<div class="ntdrop" tabindex="0" role="button" aria-label="加入截圖或附件"><b>貼上截圖或加入檔案</b><span>點這裡後按 Ctrl+V 貼上截圖；也可以把圖片、PDF、型錄拖進來，或點一下選檔案</span></div>';

  /* ---------- 右側欄（元件） ---------- */
  var box = document.createElement("div"); box.className = "nt150"; var boxFor = null;
  bindAtt(box, { get att() { var c = cur(); return c ? c.props.att : []; }, set att(v) { var c = cur(); if (c) c.props.att = v; } });
  function cur() { return window.sel && sel.t === "comp" ? findComp(sel.id) : null; }
  function sigOf(id, h) { return id + "|" + (h.att || []).map(function (a) { return a.id + (A[a.id] ? 1 : 0); }).join(","); }
  function build(c) {
    box.innerHTML = '<div class="nth"><b>規格紀錄</b><small>特殊規格、型號資訊、截圖、附件</small></div>' +
      '<textarea rows="3" placeholder="例：行程 50 改 55、要磁簧 D-M9B×2、交期 3 週、替代型號…">' + esc(c.props.memo || "") + "</textarea>" +
      '<div class="ntatt">' + attHTML(c.props) + "</div>" + DZ;
    var ta = box.querySelector("textarea"), t0 = null;
    ta.addEventListener("input", function () { clearTimeout(t0); var v = ta.value; t0 = setTimeout(function () { if (v.trim()) c.props.memo = v; else delete c.props.memo; autosave(); mark(); }, 350); });
    ta.addEventListener("keydown", function (e) { e.stopPropagation(); });
    dropZone(box.querySelector(".ntdrop"), c.props, function (tx) { ta.value = (ta.value ? ta.value + "\n" : "") + tx; ta.dispatchEvent(new Event("input")); });
    boxFor = sigOf(c.id, c.props);
  }
  function panel(force) {
    var c = cur(), P = $("props");
    if (!c || !P || P.hidden || !P.children.length) { if (box.parentNode) box.remove(); return; }
    if (force || sigOf(c.id, c.props) !== boxFor) build(c);
    var host = P.querySelector(".propbox") || P;
    if (box.parentNode !== host || host.lastChild !== box) host.appendChild(box);
  }

  /* ---------- 筆記、備註的編輯窗也能加附件 ---------- */
  var ab = document.createElement("div"); ab.className = "nt150 ann150"; var abFor = null, abA = null;
  bindAtt(ab, { get att() { return abA ? abA.att : []; }, set att(v) { if (abA) abA.att = v; } });
  function annBox(force) {
    var ed = $("anned"); if (!ed) return;
    var a = window.__annEdA150 ? window.__annEdA150() : null;
    if (!a || ed.style.display === "none" || (a.t !== "note" && a.t !== "call")) { if (ab.parentNode) ab.remove(); abA = null; return; }
    if (force || a !== abA || sigOf(a.id, a) !== abFor) {
      abA = a;
      ab.innerHTML = '<div class="nth"><b>截圖・附件</b><small>會跟著這個' + (a.t === "note" ? "筆記" : "備註") + "存</small></div>" + '<div class="ntatt">' + attHTML(a) + "</div>" + DZ;
      dropZone(ab.querySelector(".ntdrop"), a, function (tx) { var x = $("anned-x"); if (x) { x.value += (x.value ? "\n" : "") + tx; } });
      abFor = sigOf(a.id, a);
    }
    var row = ed.querySelector(".r:last-child"); if (ab.parentNode !== ed) ed.insertBefore(ab, row);
    var r = ed.getBoundingClientRect(); if (r.bottom > innerHeight - 8) ed.style.top = Math.max(8, innerHeight - r.height - 8) + "px";
  }
  window.__annEdClose150 = function () { if (ab.parentNode) ab.remove(); abA = null; };
  try { new MutationObserver(function () { annBox(false); }).observe($("anned"), { attributes: true, attributeFilter: ["style"] }); } catch (e) {}
  function refreshAll() { panel(true); annBox(true); }

  /* ---------- 明細表：有紀錄的元件旁邊出現迴紋針，點一下看內容 ---------- */
  document.addEventListener("pointerdown", function (e) { if (e.target.closest && e.target.closest("[data-nb]")) e.stopPropagation(); }, true);
  window.__nbBtn150 = function (id) { var c = findComp(id); if (!c || !(c.props.memo || (c.props.att && c.props.att.length))) return ""; return '<button class="nbb150" data-nb="' + id + '" title="看規格紀錄" aria-label="看規格紀錄"></button>'; };
  var pop = document.createElement("div"); pop.id = "nbp150"; pop.className = "nt150"; document.body.appendChild(pop);
  var popH = null;
  bindAtt(pop, { get att() { return popH ? popH.att : []; }, set att(v) { if (popH) popH.att = v; } });
  function hidePop() { pop.style.display = "none"; popH = null; }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-nb]");
    if (!b) { if (!pop.contains(e.target) && !e.target.closest(".lb150")) hidePop(); return; }
    e.stopPropagation(); var c = findComp(b.getAttribute("data-nb")); if (!c) return;
    popH = c.props;
    pop.innerHTML = '<div class="nth"><b>' + esc((c.no ? c.no + ". " : "") + (SYM[c.type] ? SYM[c.type].nm : c.type) + (c.props.tag ? "（" + c.props.tag + "）" : "")) + '</b><button class="x" data-close aria-label="關閉">×</button></div>' +
      (c.props.memo ? '<div class="memo">' + esc(c.props.memo).replace(/\n/g, "<br>") + "</div>" : "") +
      '<div class="ntatt">' + attHTML(c.props, true) + "</div>" +
      '<button class="btn go" data-go="' + c.id + '">到圖上編輯</button>';
    pop.style.display = "block";
    var r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(r.right + 8, innerWidth - w - 8)) + "px";
    pop.style.top = Math.max(8, Math.min(r.top - 10, innerHeight - h - 8)) + "px";
  }, true);
  pop.addEventListener("click", function (e) {
    if (e.target.closest("[data-close]")) return hidePop();
    var g = e.target.closest("[data-go]"); if (g) { var id = g.getAttribute("data-go"); hidePop(); var t = document.querySelector('.tab[data-tab="draw"]'); if (t) t.click(); setTimeout(function () { sel = { t: "comp", id: id }; selMulti = null; render(); try { if (window.__openRight138) window.__openRight138(); } catch (er) {} }, 60); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && pop.style.display === "block") { hidePop(); } }, true);

  window.__notes150 = { panel: panel, add: function (id, files) { var c = findComp(id); if (c) addFiles(c.props, files); }, viewer: viewer };

  /* ---------- 圖面上標示：有紀錄的元件右上角出現迴紋針 ---------- */
  var NS = "http://www.w3.org/2000/svg";
  function mark() {
    var cv = $("cv"); if (!cv) return;
    [].forEach.call(cv.querySelectorAll(".nb150"), function (e) { e.remove(); });
    (state.comps || []).forEach(function (c) {
      if (!(c.props && (c.props.memo || (c.props.att && c.props.att.length)))) return;
      var g0 = cv.querySelector('[data-comp="' + c.id + '"]'); if (!g0 || !g0.parentNode) return;
      var s = sizeOf(c), r = c.rot === 90 || c.rot === 270, w = r ? s.h : s.w, h = r ? s.w : s.h, cx = c.x + s.w / 2, cy = c.y + s.h / 2;
      var g = document.createElementNS(NS, "g"); g.setAttribute("class", "nb150"); g.setAttribute("pointer-events", "none");
      g.setAttribute("data-nbof", c.id); g.setAttribute("transform", "translate(" + (cx - w / 2 - 6) + "," + (cy - h / 2 - 6) + ")");
      g.innerHTML = '<circle r="7" fill="#111"/><path d="M1.8-2.4v4.1a1.8 1.8 0 0 1-3.6 0v-4.6a1.1 1.1 0 0 1 2.2 0v4.1" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>';
      var tt = document.createElementNS(NS, "title"); tt.textContent = "有規格紀錄：" + (c.props.memo ? c.props.memo.slice(0, 60) : "") + ((c.props.att || []).length ? "（附件 " + c.props.att.length + "）" : ""); g.appendChild(tt);
      g0.parentNode.appendChild(g);
    });
    (state.anns || []).forEach(function (a) {
      if (!(a.att && a.att.length) || (a.t !== "note" && a.t !== "call")) return;
      var g1 = cv.querySelector('[data-ann="' + a.id + '"]'); if (!g1) return;
      var x = a.t === "note" ? a.x + a.w - 2 : a.x - 2, y = a.y + 2;
      var g = document.createElementNS(NS, "g"); g.setAttribute("class", "nb150"); g.setAttribute("pointer-events", "none");
      g.setAttribute("transform", "translate(" + x + "," + y + ")");
      g.innerHTML = '<rect x="-9" y="-8" width="' + (a.att.length > 9 ? 30 : 26) + '" height="16" rx="8" fill="#111"/><path d="M-1.6-3.4v4.1a1.8 1.8 0 0 1-3.6 0v-4.6a1.1 1.1 0 0 1 2.2 0v4.1" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/><text x="3" y="4" font-size="10" font-weight="700" fill="#fff" font-family="Arial">' + a.att.length + "</text>";
      g1.appendChild(g);
    });
  }
  var _render = window.render;
  window.render = function () { var r = _render.apply(this, arguments); try { panel(false); mark(); } catch (e) {} return r; };
  var _bx = window.buildExportSVG;
  window.buildExportSVG = function () { var cv = $("cv"); [].forEach.call(cv.querySelectorAll(".nb150"), function (e) { e.remove(); }); var r = _bx.apply(this, arguments); setTimeout(mark, 0); return r; };

  var css = [
    ".nt150{margin:14px 0 0;padding:12px 0 0;border-top:1px solid #EEF0F3}",
    ".nt150 .nth{display:flex;align-items:baseline;gap:8px;margin-bottom:8px}.nt150 .nth b{font-size:12.5px}.nt150 .nth small{font-size:11.5px;color:#6B7280}",
    ".nt150 textarea{width:100%;min-height:72px;resize:vertical;border:1px solid #E3E7EC;border-radius:6px;padding:8px 10px;font:inherit;font-size:13px;line-height:1.55;background:#fff}",
    ".nt150 textarea:focus{outline:none;border-color:#111}",
    ".nt150 .ntimgs{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:8px}",
    ".nt150 .ntim{position:relative;aspect-ratio:4/3;border:1px solid #E3E7EC;border-radius:6px;overflow:hidden;background:#F8FAFC;cursor:zoom-in;display:flex;align-items:center;justify-content:center}",
    ".nt150 .ntim img{width:100%;height:100%;object-fit:cover;display:block}.nt150 .ntim span{font-size:11px;color:#999}",
    ".nt150 [data-del]{position:absolute;top:4px;right:4px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(17,17,17,.72);color:#fff;font-size:14px;line-height:1;cursor:pointer;display:none}",
    ".nt150 .ntim:hover [data-del]{display:block}",
    ".nt150 .ntfiles{display:flex;flex-direction:column;gap:6px;margin-top:8px}",
    ".nt150 .ntf{display:flex;align-items:center;gap:8px;border:1px solid #E3E7EC;border-radius:6px;padding:6px 8px;background:#fff}",
    ".nt150 .ntf .ext{flex:none;font-size:9.5px;font-weight:800;letter-spacing:.04em;background:#111;color:#fff;border-radius:3px;padding:3px 5px;min-width:30px;text-align:center}",
    ".nt150 .ntf .fn{flex:1;min-width:0;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nt150 .ntf small{display:block;color:#9CA3AF;font-size:11px}",
    ".nt150 .ntf button{flex:none;border:1px solid #E3E7EC;background:#fff;border-radius:5px;height:26px;padding:0 8px;font:inherit;font-size:12px;cursor:pointer}",
    ".nt150 .ntf [data-del]{position:static;display:block;width:26px;padding:0;color:#C62828;background:#fff;border-radius:5px;font-size:15px}",
    ".nt150 .ntdrop{margin-top:8px;border:1.5px dashed #C9CDD3;border-radius:8px;padding:12px;text-align:center;cursor:pointer;background:#FAFAFA;transition:.15s;outline:none}",
    ".nt150 .ntdrop b{display:block;font-size:12.5px;color:#111}.nt150 .ntdrop span{display:block;font-size:11.5px;color:#6B7280;margin-top:3px;line-height:1.5}",
    ".nt150 .ntdrop:hover{border-color:#111;background:#fff}.nt150 .ntdrop:focus{border-color:#111;border-style:solid;background:#fff;box-shadow:0 0 0 3px rgba(17,17,17,.08)}",
    ".nt150 .ntdrop:focus b::after{content:'　← 現在可以按 Ctrl+V';font-weight:400;color:#1D66AD}",
    ".nt150 .ntdrop.hov{border-color:#1D66AD;background:#EEF5FD}",
    ".lb150{position:fixed;inset:0;background:rgba(10,10,10,.86);z-index:9200;display:flex;flex-direction:column}",
    ".lb150 .lbt{display:flex;align-items:center;gap:12px;color:#fff;padding:10px 16px;flex:none}.lb150 .lbt b{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lb150 .lbt span{color:#aaa;font-size:12px;flex:1}",
    ".lb150 .lbt button{height:32px;border:1px solid #555;background:transparent;color:#fff;border-radius:4px;padding:0 12px;font:inherit;cursor:pointer}.lb150 .lbt [data-x]{font-size:20px;width:36px;padding:0}",
    ".lb150 .lbi{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 60px 24px}.lb150 .lbi img{max-width:100%;max-height:100%;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.5)}.lb150 .lbi p{color:#ccc}",
    ".lb150 .lbp,.lb150 .lbn{position:absolute;top:50%;width:44px;height:64px;margin-top:-32px;border:0;background:rgba(255,255,255,.08);color:#fff;font-size:30px;cursor:pointer;border-radius:4px}.lb150 .lbp{left:10px}.lb150 .lbn{right:10px}",
    ".lb150 .lbp:hover,.lb150 .lbn:hover{background:rgba(255,255,255,.18)}",
    ".ann150{margin:8px 0 0}.ann150 .ntimgs{grid-template-columns:repeat(3,1fr)}.ann150 .ntdrop{padding:8px}",
    "button.nbb150{display:inline-block;vertical-align:middle;width:22px;height:22px;margin-left:6px;border:0;border-radius:50%;background:#111 url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-7 -7 14 14'%3E%3Cpath d='M1.8-2.4v4.1a1.8 1.8 0 0 1-3.6 0v-4.6a1.1 1.1 0 0 1 2.2 0v4.1' fill='none' stroke='%23fff' stroke-width='1.1' stroke-linecap='round'/%3E%3C/svg%3E\") no-repeat center/18px;cursor:pointer;flex:none}",
    "button.nbb150:hover{box-shadow:0 0 0 3px rgba(17,17,17,.15)}",
    "#nbp150{display:none;position:fixed;z-index:9070;width:320px;max-height:70vh;overflow:auto;background:#fff;border:1px solid #E3E7EC;border-radius:10px;box-shadow:0 14px 36px rgba(0,0,0,.22);padding:12px 14px 14px;margin:0}",
    "#nbp150 .nth{justify-content:space-between}#nbp150 .x{border:0;background:none;font-size:20px;line-height:1;color:#888;cursor:pointer}",
    "#nbp150 .memo{font-size:13px;line-height:1.6;color:#1f2937;background:#F8FAFC;border:1px solid #EEF0F3;border-radius:6px;padding:8px 10px;white-space:normal}",
    "#nbp150 .go{margin-top:10px;width:100%;height:32px}",
    "@media print{.nb150{display:none}}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  setTimeout(function () { preload(); try { mark(); } catch (e) {} }, 0);
})();
