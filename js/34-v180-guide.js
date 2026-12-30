/* ===== v1.8.0 新手引導：一步一步帶著畫「電磁閥控制一支氣缸」，做對才會到下一步 ===== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, G = null, timer = 0;
  function of(t) { return state.comps.filter(function (c) { return c.type === t; }); }
  function linked(t1, p1, t2, p2) {
    var A = of(t1).map(function (c) { return c.id + "." + p1; }), B = of(t2).map(function (c) { return c.id + "." + p2; });
    var ok = function (a, b) { return (A.indexOf(a) >= 0 && B.indexOf(b) >= 0) || (A.indexOf(b) >= 0 && B.indexOf(a) >= 0); };
    return state.wires.some(function (w) { return ok(w.from, w.to); }) || (state.docks || []).some(function (d) { return ok(d.a, d.b); });
  }
  function pal(t) { return function () { return document.querySelector('#palette .pi[data-type="' + t + '"]'); }; }
  function port(t, p) { return function () { var c = of(t)[0], w = c && window.__t.portPos(c.id + "." + p); if (!w) return null; return new DOMPoint(w.x,w.y).matrixTransform($("cv").getScreenCTM()); }; }
  var S = [
    { t: "放「氣源」", d: "點左邊亮框的「氣源」，再到畫布左下方點一下。", at: pal("air_source"), ok: function () { return of("air_source").length; } },
    { t: "放「5/2 單線圈」電磁閥", d: "這是控制氣往哪邊走的閥。點一下它，再點畫布中間。", at: pal("v52s"), ok: function () { return of("v52s").length; } },
    { t: "放「雙動氣缸」", d: "點一下它，再點電磁閥的上方，留一點距離。", at: pal("cyl_double"), ok: function () { return of("cyl_double").length; } },
    { t: "把氣接到閥的 1 口", d: "從氣源的小圓圈按住，拖到電磁閥下面的 1 口放開。方向閥的 1 口是進氣口。", pts: [port("air_source", "OUT"), port("v52s", "1")], ok: function () { return linked("air_source", "OUT", "v52s", "1"); } },
    { t: "閥的 4 口接氣缸左邊", d: "從 4 口拖到氣缸左邊的接點。通電時，4 口出氣，氣缸伸出。", pts: [port("v52s", "4"), port("cyl_double", "A")], ok: function () { return linked("v52s", "4", "cyl_double", "A"); } },
    { t: "閥的 2 口接氣缸右邊", d: "從 2 口拖到氣缸右邊的接點。斷電時，2 口出氣，氣缸縮回。", pts: [port("v52s", "2"), port("cyl_double", "B")], ok: function () { return linked("v52s", "2", "cyl_double", "B"); } },
    { t: "按「動作模擬」", d: "上方工具列的「動作模擬」。", at: function () { return $("b-sim"); }, ok: function () { return window.__sim.S.on; } },
    { t: "點圖上的電磁閥", d: "橘色虛線框的就是電磁閥，點它一下，氣缸會伸出；再點一下會縮回。", at: function () { var c = of("v52s")[0]; return c && document.querySelector('g[data-comp="' + c.id + '"]'); }, sim: 1, ok: function () { var c = of("cyl_double")[0]; return c && (window.__sim.S.pos[c.id] || 0) > .98; } }
  ];
  var ui = document.createElement("div"); ui.id = "guide180"; ui.hidden = true; document.body.appendChild(ui);
  var rings = [0, 1].map(function () { var e = document.createElement("div"); e.className = "gring180"; e.hidden = true; document.body.appendChild(e); return e; });
  function draw() {
    var done = G.i >= S.length, s = S[G.i];
    ui.innerHTML = '<div class="gh"><b>' + (done ? "完成" : "第 " + (G.i + 1) + " 步，共 " + S.length + " 步") + '</b><button class="btn" data-g="x">' + (done ? "關閉" : "離開") + "</button></div>" +
      '<div class="gb"><i style="width:' + G.i / S.length * 100 + '%"></i></div>' +
      (done ? '<div class="gt">氣缸會動了</div><p>下一步可以按「結束模擬」，再按「迴路檢查」看還能改什麼；或到左邊「模組庫」直接拿 ' + window.MODLIB.mods.length + " 種現成迴路。</p>" : '<div class="gt">' + s.t + "</div><p>" + s.d + "</p>");
  }
  function place(e, r, pad) { e.hidden = false; e.style.left = r.left - pad + "px"; e.style.top = r.top - pad + "px"; e.style.width = r.width + 2 * pad + "px"; e.style.height = r.height + 2 * pad + "px"; }
  function ring() {
    rings.forEach(function (e) { e.hidden = true; }); var s = S[G.i]; if (!s) return;
    if (s.pts) {
      var points=s.pts.map(function(f){return f()}).filter(Boolean);
      points.forEach(function(p,k){place(rings[k],{left:p.x-9,top:p.y-9,width:18,height:18},0)});
      var rect=ui.getBoundingClientRect();
      if(points.some(function(p){return p.x>=rect.left-14&&p.x<=rect.right+14&&p.y>=rect.top-14&&p.y<=rect.bottom+14})){
        var top=[80,innerHeight-rect.height-18].find(function(y){return points.every(function(p){return p.y<y-14||p.y>y+rect.height+14})});
        if(top!=null){ui.style.top=top+"px";ui.style.bottom="auto"}
        else{ui.style.left="12px";ui.style.transform="none"}
      }
      return
    }
    var el = s.at && s.at(); if (!el) return; var r = el.getBoundingClientRect(); if (!r.width) return;
    var sc = el.closest && el.closest(".side"); if (sc) { var q = sc.getBoundingClientRect(); if (r.top < q.top + 60 || r.bottom > q.bottom) return; }
    place(rings[0], r, 3);
  }
  function enter() {
    var s = S[G.i]; draw(); if (!s) return;
    ui.style.top=ui.style.bottom=ui.style.left=ui.style.transform="";
    if (s.at && G.i < 3) { document.querySelector('.ltab[data-l="parts"]').click(); if ($("pal-q").value) { $("pal-q").value = ""; buildPalette(); } var e = s.at(); if (e) { var g = e.closest(".pal"); if (g && g.style.display === "none" && g.previousElementSibling) g.previousElementSibling.click(); e.scrollIntoView({ block: "center" }); } }
    if (G.i === 3) setTimeout(fitView, 50);
  }
  function tick() {
    if (!G) return; var ch = 0;
    while (G.i < S.length && S[G.i].ok()) { if (window.__place170 && window.__place170.active()) break; G.i++; ch = 1; }
    if (!ch && G.i === S.length - 1 && !window.__sim.S.on) { G.i--; ch = 1; }
    if (ch) enter(); ring();
  }
  function stop() { G = null; document.body.classList.remove("guide180on"); clearInterval(timer); ui.hidden = true; rings.forEach(function (e) { e.hidden = true; }); }
  function begin() {
    try { if (window.__sim.S.on) window.__sim.stop(); } catch (e) {}
    showTab("draw"); loadState({ schemaVersion: 2, meta: { name: "練習：一支氣缸" }, comps: [], wires: [] }); view.x = 0; view.y = 0; view.z = 1; applyView(); render();
    try { window.__lib138.closeDetail(); localStorage.setItem("gpdo_sim_tour_v126", "1"); } catch (e) {}
    document.body.classList.remove("ropen"); if (window.innerWidth > 760) document.body.classList.remove("nol");
    document.body.classList.add("guide180on");
    G = { i: 0 }; ui.hidden = false; enter(); clearInterval(timer); timer = setInterval(tick, 150);
  }
  function start() { if (state.comps.length) uiConfirm("練習會用一張空白圖，目前的圖會被換掉。\n要保留的話，請先按取消，再用「檔案 → 儲存到瀏覽器」。", begin, "開始練習", false); else begin(); }
  ui.addEventListener("click", function (e) { if (e.target.closest("[data-g=x]")) stop(); });
  $("b-guide180").addEventListener("click", start);
  $("b-video180").addEventListener("click", function () { window.open("https://youtu.be/ku-vrebH5hM", "_blank", "noopener"); });
  var css = document.createElement("style");
  css.textContent = "body.guide180on #start138{display:none!important}#guide180{position:fixed;left:50%;bottom:44px;transform:translateX(-50%);width:380px;max-width:calc(100vw - 24px);box-sizing:border-box;background:#fff;border:1px solid #1D66AD;border-radius:2px;box-shadow:0 6px 20px rgba(0,0,0,.18);padding:10px 14px;z-index:97;font-size:13px}#guide180[hidden],.gring180[hidden]{display:none}" +
    "#guide180 .gh{display:flex;align-items:center;justify-content:space-between;color:#5B6570;font-size:12px}#guide180 .gb{height:3px;background:#E3E7EB;margin:6px 0 8px}#guide180 .gb i{display:block;height:100%;background:#1D66AD}#guide180 .gt{font-size:15px;font-weight:700}#guide180 p{margin:4px 0 2px;line-height:1.6}" +
    ".gring180{position:fixed;border:2px solid #E65100;border-radius:3px;pointer-events:none;z-index:96;box-sizing:border-box}@media print{#guide180,.gring180{display:none!important}}@media (max-width:760px){#guide180{bottom:auto;top:76px}}";
  document.head.appendChild(css);
  window.__guide180 = { begin: begin, stop: stop, step: function () { return G ? G.i : -1; } };
})();
