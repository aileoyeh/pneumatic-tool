/* ===== v1.6：實測問題修正＋操作優化＋新功能 =====
   1. 新元件：直接頭、L 接頭
   2. 接點防誤接：同一元件的接點不能互接、太近的接點不會被吸過去
   3. 拉線：新拉的管線依接點方向自動走線（rt2），可「重新走線」
   4. 多選：Shift／Ctrl 點選加減元件或管線；Ctrl+A 全選；多選時右側欄可統一改管徑、顏色
   5. 元件拖到管路上自動插入
   6. 明細表點編號跳回圖上；Ctrl+F 搜尋元件
   7. 模擬：面板不蓋其他分頁、下方重複按鈕收起、步驟圖可放大下載、找不到閥位時說明原因
   8. 出力與負載率、I/O 點位表、斷電斷氣狀態表
*/
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function simOn() { try { return !!(window.__sim && __sim.S.on); } catch (e) { return false; } }
  function say(m) { try { uiAlert(m); } catch (e) {} }
  function esc(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function onDraw() { return document.body.classList.contains("tab-draw"); }
  function inInput(t) { return !!(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)); }
  function cmp(ref) { return findComp(String(ref).split(".")[0]); }
  function wById(id) { return state.wires.filter(function (w) { return w.id === id; })[0]; }
  var cvE = $("cv");

  /* =====================================================================
     1. 新元件：直接頭、L 接頭（配管接頭分類）
     ===================================================================== */
  SYM.fit_s = { nm: "直接頭", cat: "配管接頭", no: 1, w: 40, h: 16,
    draw: function (g) { L(g, 0, 8, 10, 8); R(g, 10, 2, 20, 12); L(g, 20, 2, 20, 14); L(g, 30, 8, 40, 8); },
    ports: function () { return [{ id: "1", x: 0, y: 8 }, { id: "2", x: 40, y: 8 }]; } };
  SYM.fit_l = { nm: "L 接頭", cat: "配管接頭", no: 1, w: 32, h: 32,
    draw: function (g) { L(g, 0, 8, 14, 8); R(g, 14, 2, 16, 16); L(g, 22, 18, 22, 32); },
    ports: function () { return [{ id: "1", x: 0, y: 8 }, { id: "2", x: 22, y: 32 }]; } };
  try { buildPalette(); } catch (e) {}

  /* =====================================================================
     2. 接點防誤接
     ===================================================================== */
  var NEAR = 16;   /* 兩個接點距離小於這個值，不能用管線相接（應該直接貼齊對接） */
  var _np = window.nearestPort;
  window.nearestPort = function (pt, excl, maxD) {
    if (!excl) return _np(pt, excl, maxD === 14 ? 11 : maxD);
    var src = null; try { src = portPos(excl); } catch (e) {}
    var cid = String(excl).split(".")[0], best = null;
    state.comps.forEach(function (c) {
      if (c.id === cid) return;
      portsOf(c).forEach(function (p) {
        var pw = portWorld(c, p);
        if (src && Math.hypot(pw.x - src.x, pw.y - src.y) < NEAR) return;
        var d = Math.hypot(pw.x - pt.x, pw.y - pt.y);
        if (d <= (maxD || 20) && (!best || d < best.d)) best = { ref: c.id + "." + p.id, x: pw.x, y: pw.y, d: d };
      });
    });
    return best;
  };
  function selfW(w) { var a = String(w.from).split(".")[0]; return a && a === String(w.to).split(".")[0]; }
  function dropSelfWires() {
    if (!state.wires.some(selfW)) return;
    for (var i = state.wires.length - 1; i >= 0; i--) if (selfW(state.wires[i])) state.wires.splice(i, 1);
    say("同一個元件的接點不能互相連接，已取消");
  }

  /* =====================================================================
     3. 依接點方向自動走線（rt2：v1.6 之後新拉的管線）
     ===================================================================== */
  function pdir(ref) {
    var a = String(ref).split("."), c = findComp(a[0]);
    if (!c || !SYM[c.type] || c.type === "island" || c.type === "note") return null;
    var p = portsOf(c).filter(function (q) { return q.id === a[1]; })[0]; if (!p) return null;
    var sz = sizeOf(c);
    var cand = [[p.x, -1, 0], [sz.w - p.x, 1, 0], [p.y, 0, -1], [sz.h - p.y, 0, 1]].sort(function (m, n) { return m[0] - n[0]; })[0];
    var vx = cand[1], vy = cand[2]; if (c.mir) vx = -vx;
    var an = (c.rot || 0) * Math.PI / 180;
    return [Math.round(vx * Math.cos(an) - vy * Math.sin(an)), Math.round(vx * Math.sin(an) + vy * Math.cos(an))];
  }
  function snapv(v) { return Math.round(v / 10) * 10; }
  function busy(w, ax, v, lo, hi) {
    /* 其他管線在同一條水平（ax="y"）或垂直（ax="x"）線上、範圍重疊 */
    for (var i = 0; i < state.wires.length; i++) {
      var o = state.wires[i]; if (o === w || !o._pts) continue;
      for (var k = 0; k < o._pts.length - 1; k++) {
        var a = o._pts[k], b = o._pts[k + 1];
        if (ax === "y" && Math.abs(a[1] - b[1]) < .5 && Math.abs(a[1] - v) < 4) { if (Math.min(hi, Math.max(a[0], b[0])) - Math.max(lo, Math.min(a[0], b[0])) > 6) return true; }
        if (ax === "x" && Math.abs(a[0] - b[0]) < .5 && Math.abs(a[0] - v) < 4) { if (Math.min(hi, Math.max(a[1], b[1])) - Math.max(lo, Math.min(a[1], b[1])) > 6) return true; }
      }
    }
    return false;
  }
  function free(w, ax, v, lo, hi) {
    var offs = [0, 10, -10, 20, -20, 30, -30, 40, -40];
    for (var i = 0; i < offs.length; i++) if (!busy(w, ax, v + offs[i], Math.min(lo, hi), Math.max(lo, hi))) return v + offs[i];
    return v;
  }
  function simplify(P) {
    var o = [];
    P.forEach(function (p) { var l = o[o.length - 1]; if (!l || Math.abs(l[0] - p[0]) > .5 || Math.abs(l[1] - p[1]) > .5) o.push([p[0], p[1]]); });
    var ch = true;
    while (ch && o.length > 2) {
      ch = false;
      for (var i = 1; i < o.length - 1; i++) {
        var a = o[i - 1], b = o[i], c = o[i + 1];
        if ((Math.abs(a[0] - b[0]) < .5 && Math.abs(b[0] - c[0]) < .5) || (Math.abs(a[1] - b[1]) < .5 && Math.abs(b[1] - c[1]) < .5)) { o.splice(i, 1); ch = true; break; }
      }
    }
    return o;
  }
  function avoid(w,base,a,b,d1,d2) {
    var first=base[0],last=base[base.length-1],gh=ghostComp(),boxes=state.comps.filter(function(c){return c.id!==gh}).map(v127Box),labels=textObstacles(w);
    var previous=[];
    for(var line of state.wires){
      if(line===w)break;
      if(!line._pts)continue;
      for(var i=1;i<line._pts.length;i++)previous.push([line._pts[i-1],line._pts[i]])
    }
    var best=base,bestCost=Infinity,blocked=new Set();
    function tryPath(pts,initial){
      var cost=pts.length*10,conflict=false;
      for(var i=1;i<pts.length;i++){
        var p=pts[i-1],q=pts[i],dx=q[0]-p[0],dy=q[1]-p[1];
        if(i===1&&dx*d1[0]+dy*d1[1]<0||i===pts.length-1&&dx*d2[0]+dy*d2[1]>0){cost+=50000;conflict=true}
        var l=Math.min(p[0],q[0]),r=Math.max(p[0],q[0]),t=Math.min(p[1],q[1]),u=Math.max(p[1],q[1]);
        cost+=r-l+u-t;
        function intersects(rect,m){return r>rect.x+m&&l<rect.x+rect.w-m&&u>rect.y+m&&t<rect.y+rect.h-m}
        for(var rect of boxes)if(intersects(rect,3)){cost+=20000;conflict=true;if(initial)blocked.add(rect)}
        for(var lab of labels)if(intersects(lab,1)){cost+=130;conflict=true;if(initial)blocked.add(lab)}
        for(var pair of previous){
          var x=pair[0],y=pair[1],xl=Math.min(x[0],y[0]),xr=Math.max(x[0],y[0]),yt=Math.min(x[1],y[1]),yb=Math.max(x[1],y[1]);
          if(r<xl-3||l>xr+3||u<yt-3||t>yb+3)continue;
          if(dx===0&&xl===xr||dy===0&&yt===yb){
            var overlap=dx===0?Math.min(u,yb)-Math.max(t,yt):Math.min(r,xr)-Math.max(l,xl);
            if(overlap>5){cost+=250+overlap;conflict=true}
          }else if(dx===0?t<yt&&u>yt&&l>xl&&l<xr:l<xl&&r>xl&&t>yt&&t<yb){cost+=180;conflict=true}
        }
        if(!initial&&cost>=bestCost)return
      }
      if(cost<bestCost){best=pts;bestCost=cost}
      return conflict
    }
    if(!tryPath(base,true))return base;
    var xs=new Set([a[0]-20,a[0]+20,b[0]-20,b[0]+20]),ys=new Set([a[1]-20,a[1]+20,b[1]-20,b[1]+20]);
    for(var box of blocked){
      xs.add(snapv(box.x-15));xs.add(snapv(box.x+box.w+15));
      ys.add(snapv(box.y-15));ys.add(snapv(box.y+box.h+15))
    }
    xs.forEach(function(x){tryPath(simplify([first,a,[x,a[1]],[x,b[1]],b,last]))});
    ys.forEach(function(y){tryPath(simplify([first,a,[a[0],y],[b[0],y],b,last]))});
    // 兩端背向、且中間有障礙時，單一走線通道可能無法繞過。
    if(bestCost>=20000){
      for(var rect of blocked){
        for(var x of [snapv(rect.x-15),snapv(rect.x+rect.w+15)]){
          for(var y of [snapv(rect.y-15),snapv(rect.y+rect.h+15)]){
            tryPath(simplify([first,a,[x,a[1]],[x,y],[b[0],y],b,last]));
            tryPath(simplify([first,a,[a[0],y],[x,y],[x,b[1]],b,last]))
          }
        }
      }
    }
    return best
  }
  function smart(w) {
    var p1 = portPos(w.from), p2 = portPos(w.to); if (!p1 || !p2) return null;
    var d1 = pdir(w.from), d2 = pdir(w.to); if (!d1 || !d2) return null;
    var v1 = d1[0] === 0, v2 = d2[0] === 0, S = 16;
    var a = [p1.x + d1[0] * S, p1.y + d1[1] * S], b = [p2.x + d2[0] * S, p2.y + d2[1] * S], mid;
    if (v1 && v2) {
      var ym = d1[1] === d2[1] ? (d1[1] > 0 ? Math.max(a[1], b[1]) : Math.min(a[1], b[1])) : snapv((a[1] + b[1]) / 2);
      ym = free(w, "y", ym, a[0], b[0]); mid = [[a[0], ym], [b[0], ym]];
    } else if (!v1 && !v2) {
      var xm = d1[0] === d2[0] ? (d1[0] > 0 ? Math.max(a[0], b[0]) : Math.min(a[0], b[0])) : snapv((a[0] + b[0]) / 2);
      xm = free(w, "x", xm, a[1], b[1]); mid = [[xm, a[1]], [xm, b[1]]];
    } else if (v1) mid = [[a[0], b[1]]];
    else mid = [[b[0], a[1]]];
    var base=simplify([[p1.x, p1.y], a].concat(mid, [b, [p2.x, p2.y]]));
    return w.hose?base:avoid(w,base,a,b,d1,d2);
  }
  var _wp = window.wirePts;
  window.wirePts = function (w) {
    if (w && w.rt2 && !(w.route && w.route.length)) { var r = smart(w); if (r) return r; }
    return _wp.apply(this, arguments);
  };
  function reroute(ids) {
    var n = 0;
    if(ids.length)pushHist();
    ids.forEach(function (id) { var w = wById(id); if (!w) return; delete w.route; w.rt2 = 1; n++; });
    if (n) { render(); autosave(); say("已重新走線 " + n + " 條管線"); }
  }
  window.__reroute160 = reroute;

  /* =====================================================================
     4. 每次在畫布上操作：記錄前後差異（新拉的管線、拖到管線上的元件）
     ===================================================================== */
  var gest = null;
  window.addEventListener("pointerdown", function (ev) {
    if (simOn()) { gest = null; return; }
    var w = {}, c = {};
    state.wires.forEach(function (x) { w[x.id] = 1; });
    state.comps.forEach(function (x) { c[x.id] = x.x + "," + x.y + "," + (x.rot || 0); });
    gest = { w: w, c: c, cv: !!(ev.target && ev.target.closest && ev.target.closest("#cv")), x: ev.clientX, y: ev.clientY };
  }, true);
  window.addEventListener("pointerup", function (ev) {
    var g = gest; gest = null; if (!g) return;
    var moved = Math.hypot(ev.clientX - g.x, ev.clientY - g.y);
    setTimeout(function () { try { after(g, moved); } catch (e) { console.warn(e); } }, 0);
  });
  function after(g, moved) {
    if (simOn()) return;
    var chg = false;
    var nw = state.wires.filter(function (w) { return !g.w[w.id]; });
    if (g.cv && nw.length && nw.length <= 2) {
      nw.forEach(function (w) {
        var a = portPos(w.from), b = portPos(w.to);
        if (a && b && Math.hypot(a.x - b.x, a.y - b.y) < NEAR) {
          state.wires.splice(state.wires.indexOf(w), 1); chg = true;
          say("兩個接點太近，不用拉管：把元件拖到接點貼齊就會自動對接");
          return;
        }
        if (!w.route || !w.route.length) { w.rt2 = 1; chg = true; }
      });
    }
    if (chg) { render(); autosave(); }
    /* 平板：點選元件後打開右側屬性抽屜 */
    if (g.cv && moved < 5 && innerWidth <= 1100 && innerWidth > 760 && sel && sel.t === "comp") document.body.classList.add("ropen");
  }
  /* 可以插進管線的元件：用 1、2 口接在線上，其他口（三通的 3、快排的 3、先導的 X）留著 */
  var INL = { check: 1, pcheck: 1, qexh: 1, qexh_s: 1, qexh_t: 1, flowin: 1, flowout: 1, flowmid: 1, flow_pc: 1, filter: 1, regulator: 1, regline: 1, lubricator: 1, frl: 1, frl_e: 1, fr2: 1, energy: 1, itv: 1, booster: 1, aff: 1, afm: 1, qcoup: 1, fitting: 1, fit_s: 1, tee: 1, ballv: 1, vac_filter: 1, flowsw: 1, residual: 1, dryer: 1 };
  var SYMM = { fitting: 1, fit_s: 1, tee: 1, qcoup: 1, ballv: 1, flowmid: 1, orifice: 1, rjoint: 1 };   /* 不分方向，提示不用寫口號 */
  function inline(t) { return !!(INL[t] || INL[window.__sim.bt(t)]); }
  function thru(c) { return portsOf(c).filter(function (p) { return p.id === "1" || p.id === "2"; }); }
  /* 還沒接任何管線、也沒對接 */
  function loose(c) {
    if (!inline(c.type) || thru(c).length !== 2) return false;
    var pre = c.id + ".", at = function (r) { return String(r).indexOf(pre) === 0; };
    return !state.wires.some(function (w) { return at(w.from) || at(w.to); }) && !(state.docks || []).some(function (d) { return at(d.a) || at(d.b); });
  }
  function findInsert(c) {
    if (!loose(c)) return null;
    var ps = thru(c), refs = ps.map(function (p) { return c.id + "." + p.id; });
    var A = portWorld(c, ps[0]), B = portWorld(c, ps[1]), mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    var sz = sizeOf(c), tol = Math.max(pxW(20, 18, 40), Math.min(24, Math.min(sz.w, sz.h) / 2)), L = Math.hypot(A.x - B.x, A.y - B.y), best = null, bx = v127Box(c), cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2;
    state.wires.forEach(function (w) {
      var P = w._pts || wirePts(w); if (!P) return;
      for (var i = 0; i < P.length - 1; i++) {
        var a = P[i], b = P[i + 1], len = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (len < 1 || Math.abs(a[0] - b[0]) >= .5 && Math.abs(a[1] - b[1]) >= .5) continue;
        var d = Math.min(__segd(mx, my, a[0], a[1], b[0], b[1]), __segd(cx, cy, a[0], a[1], b[0], b[1])); if (d >= tol) continue;
        var s = d + (len < L ? 8 : 0);   /* 差不多近時，選放得下的那一段 */
        if (!best || s < best.s) best = { w: w, i: i, s: s, P: P, len: len };
      }
    });
    if (best) return { best: best, ps: ps, refs: refs, A: A, B: B, L: L };
    /* 放在已接管的接點旁：貼上那個接點，原本的管線改接到另一端 */
    var tn = pxW(12, 8, 30), e = null;
    state.wires.forEach(function (w) {
      ["from", "to"].forEach(function (k) {
        var q = portPos(w[k]); if (!q || state.wires.some(function (o) { return o !== w && (o.from === w[k] || o.to === w[k]); })) return;
        [A, B].forEach(function (z, i) { var d = Math.hypot(z.x - q.x, z.y - q.y); if (d <= tn && (!e || d < e.d)) e = { w: w, k: k, d: d, i: i, q: q }; });
      });
    });
    return e && { end: e, best: { w: e.w }, ps: ps, refs: refs };
  }
  /* 放開後會插入哪一條管線（拖曳時的預覽用） */
  function canInsert(c) { var f = findInsert(c); return f ? f.best.w.id : null; }
  /* 這一端通到氣缸（act）或氣源（src）：不穿過方向閥 */
  function sideOf(ref, W) {
    var M = {}, add = function (a, b) { (M[a] = M[a] || []).push(b); (M[b] = M[b] || []).push(a); }, r = { act: false, src: false };
    state.wires.forEach(function (w) { if (w !== W) add(w.from, w.to); }); (state.docks || []).forEach(function (d) { add(d.a, d.b); });
    reach(ref, M, true).forEach(function (x) {
      var k = cmp(x); if (!k) return;
      if (window.__sim.ACTS[k.type]) r.act = true;
      if (/^(air_source|compressor)$/.test(window.__sim.bt(k.type)) || isValveC(k) && /\.[24]$/.test(x)) r.src = true;
    });
    return r;
  }
  function putEnd(c, f) {
    var e = f.end, W = e.w, ref = W[e.k], s = sideOf(ref, W), o = sideOf(W[e.k === "from" ? "to" : "from"], W), flow = /^(flowin|flowout)$/.test(window.__sim.bt(c.type)), want = -1;
    if (s.act !== o.act) want = s.act === flow ? 0 : 1; else if (s.src !== o.src) want = s.src === flow ? 1 : 0;
    if (want >= 0 && want !== e.i) { c.rot = ((c.rot || 0) + 180) % 360; e.i = want; }
    var z = portWorld(c, f.ps[e.i]); c.x += e.q.x - z.x; c.y += e.q.y - z.y;
    state.docks = state.docks || []; state.docks.push({ a: f.refs[e.i], b: ref });
    W[e.k] = f.refs[1 - e.i]; W.route = null; W.rt2 = 1;
    try { renumber(); refreshBOM(); } catch (er) {}
    say("「" + SYM[c.type].nm + "」已貼上接點，管線改接到另一端" + (want >= 0 && !SYMM[c.type] ? "，1 口接" + (flow ? "氣缸" : "供氣") + "側" : ""));
    return true;
  }
  function tryInsert(c) {
    var f = findInsert(c); if (!f) return false;
    if (f.end) return putEnd(c, f);
    var ps = f.ps, refs = f.refs, A = f.A, B = f.B, W = f.best.w, i = f.best.i, P = f.best.P, a = P[i], b = P[i + 1];
    var segH = Math.abs(a[1] - b[1]) < .5, compH = Math.abs(A.y - B.y) < .5;
    if (segH !== compH) { c.rot = ((c.rot || 0) + 90) % 360; A = portWorld(c, ps[0]); B = portWorld(c, ps[1]); }
    /* 決定 1 口朝哪一端：調速閥 1 口接氣缸；其他（單向閥、快排、過濾調壓…）1 口在供氣側 */
    var s0 = sideOf(W.from, W), s1 = sideOf(W.to, W), flow = /^(flowin|flowout)$/.test(window.__sim.bt(c.type)), one = 0;
    if (s0.act !== s1.act) one = s0.act === flow ? 1 : 2;
    else if (s0.src !== s1.src) one = s0.src === flow ? 2 : 1;
    var fwd = segH ? b[0] - a[0] : b[1] - a[1], now = (segH ? B.x - A.x : B.y - A.y) * fwd > 0 ? 1 : 2;   /* 1：1 口靠近管線起點 */
    if (one && one !== now) { c.rot = ((c.rot || 0) + 180) % 360; A = portWorld(c, ps[0]); B = portWorld(c, ps[1]); now = one; }
    /* 對齊到管線上，並盡量留在這一段裡 */
    var ax = segH ? "x" : "y", k = segH ? 0 : 1, lo = Math.min(a[k], b[k]), hi = Math.max(a[k], b[k]), mid = (A[ax] + B[ax]) / 2, h = f.L / 2, fit = f.best.len >= f.L + 20;
    var t = fit ? Math.max(lo + h + 10, Math.min(hi - h - 10, mid)) : (lo + hi) / 2;
    c[ax] = Math.round(c[ax] + t - mid);
    if (segH) c.y += a[1] - (A.y + B.y) / 2; else c.x += a[0] - (A.x + B.x) / 2;
    if (Math.abs(c.x - Math.round(c.x)) < .01) c.x = Math.round(c.x); if (Math.abs(c.y - Math.round(c.y)) < .01) c.y = Math.round(c.y);
    var near = refs[now - 1], far = refs[2 - now];
    /* 手動拉過的轉折點留著 */
    var R = W.route && W.route.length && fit && P.length === W.route.length + 2 ? W.route : null;
    state.wires.splice(state.wires.indexOf(W), 1);
    [[W.from, near, R && R.slice(0, i)], [far, W.to, R && R.slice(i)]].forEach(function (pr) {
      var n = { id: uid(), from: pr[0], to: pr[1], dia: W.dia || "" };
      ["color", "hose", "pilot", "innerMm"].forEach(function (q) { if (W[q] != null && W[q] !== "") n[q] = W[q]; });
      if (W.lengthM) n.lengthM = Math.round(W.lengthM * 500) / 1000;   /* 填過的管長平分成兩段 */
      if (pr[2] && pr[2].length) n.route = pr[2].map(function (q) { return { x: q.x, y: q.y }; }); else n.rt2 = 1;
      state.wires.push(n);
    });
    try { renumber(); refreshBOM(); } catch (e) {}
    say("「" + SYM[c.type].nm + "」已接進管線" + (one && !SYMM[c.type] ? "，1 口接" + (flow ? "氣缸" : "供氣") + "側" : ""));
    return true;
  }

  /* =====================================================================
     5. 多選：Shift／Ctrl 點選加減、Ctrl+A 全選
     ===================================================================== */
  cvE.addEventListener("pointerdown", function (ev) {
    if (simOn() || ev.button !== 0 || !(ev.shiftKey || ev.ctrlKey || ev.metaKey)) return;
    if (uiMode === "wire" || wiring) return;
    var t = ev.target; if (!t || !t.closest) return;
    if (t.closest("[data-port],[data-wend],[data-wv],[data-pg],[data-pgh]")) return;
    var wg = t.closest("[data-wire]"), cg = t.closest("[data-comp]");
    if (!wg && !cg) return;
    ev.stopImmediatePropagation(); ev.preventDefault();
    var M = { comps: selMulti ? selMulti.comps.slice() : [], wires: selMulti ? selMulti.wires.slice() : [] };
    if (sel && sel.t === "comp" && M.comps.indexOf(sel.id) < 0) M.comps.push(sel.id);
    if (sel && sel.t === "wire" && M.wires.indexOf(sel.id) < 0) M.wires.push(sel.id);
    var arr = wg ? M.wires : M.comps, id = wg ? wg.getAttribute("data-wire") : cg.getAttribute("data-comp");
    var i = arr.indexOf(id); if (i >= 0) arr.splice(i, 1); else arr.push(id);
    var n = M.comps.length + M.wires.length;
    if (n === 0) { sel = null; selMulti = null; }
    else if (n === 1) { selMulti = null; sel = M.comps.length ? { t: "comp", id: M.comps[0] } : { t: "wire", id: M.wires[0] }; }
    else { sel = null; selMulti = M; }
    render();
  }, true);
  function selectAll() {
    if (!state.comps.length && !state.wires.length) return;
    sel = null;
    selMulti = { comps: state.comps.map(function (c) { return c.id; }), wires: state.wires.map(function (w) { return w.id; }) };
    render();
  }
  function selWires(ids, msg) {
    if (!ids.length) return;
    if (ids.length === 1) { selMulti = null; sel = { t: "wire", id: ids[0] }; }
    else { sel = null; selMulti = { comps: [], wires: ids }; }
    render(); if (msg) say(msg);
  }
  function sameDia(dia) {
    var ids = state.wires.filter(function (w) { return (w.dia || "") === (dia || ""); }).map(function (w) { return w.id; });
    selWires(ids, "已選取 " + ids.length + " 條" + (dia ? " " + dia + " " : "未標管徑的") + "管線，可在右側一次修改");
  }
  window.__sameDia160 = sameDia;

  document.addEventListener("keydown", function (ev) {
    if (inInput(ev.target) || simOn() || !onDraw()) return;
    if (document.querySelector(".dlg138,.pv150,#keys134,#find160")) return;
    var k = (ev.key || "").toLowerCase();
    if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && !ev.altKey && k === "a") { ev.preventDefault(); ev.stopImmediatePropagation(); selectAll(); return; }
    if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && !ev.altKey && k === "f") { ev.preventDefault(); ev.stopImmediatePropagation(); openFind(); return; }
  }, true);

  /* =====================================================================
     6. 右側欄：多選時統一修改；單選管線多兩個按鈕
     ===================================================================== */
  var DIAS = ["φ12", "φ10", "φ8", "φ6", "φ4", "真空φ6", "真空φ4"];
  var COLS = [["", "依管徑"], ["#1565C0", "藍"], ["#2E7D32", "綠"], ["#E65100", "橘"], ["#8E24AA", "紫"], ["#C62828", "紅"], ["#00838F", "青"], ["#111111", "黑"]];
  var mbox = document.createElement("div"); mbox.id = "insp-m160"; mbox.hidden = true;
  (function () { var pg = $("insp-page"); if (pg && pg.parentNode) pg.parentNode.insertBefore(mbox, pg); })();
  var mKey = "";
  function common(arr, f) { var v = null, mix = false; arr.forEach(function (x) { var y = f(x); if (v === null) v = y; else if (v !== y) mix = true; }); return mix ? null : v; }
  function multiPanel() {
    var on = !simOn() && onDraw() && selMulti && ((selMulti.comps || []).length + (selMulti.wires || []).length) > 0;
    mbox.hidden = !on;
    var pg = $("insp-page");
    if (!on) { mKey = ""; if (pg && pg.getAttribute("data-m160")) { pg.removeAttribute("data-m160"); } return; }
    if (pg) { pg.hidden = true; pg.setAttribute("data-m160", "1"); }
    var key = JSON.stringify(selMulti) + "|" + state.wires.filter(function (w) { return selMulti.wires.indexOf(w.id) >= 0; }).map(function (w) { return (w.dia || "") + (w.color || "") + (w.hose ? 1 : 0); }).join(",");
    if (key === mKey) return; mKey = key;
    var a = document.activeElement; if (a && mbox.contains(a)) return;
    var nc = selMulti.comps.length, nw = selMulti.wires.length;
    var W = state.wires.filter(function (w) { return selMulti.wires.indexOf(w.id) >= 0; });
    var h = '<div class="m160h">已選 ' + (nc ? nc + " 個元件" : "") + (nc && nw ? "、" : "") + (nw ? nw + " 條管線" : "") + '</div>';
    h += '<div class="m160t">Shift／Ctrl＋點選可以加入或移除；Esc 取消選取</div>';
    if (nw) {
      var cd = common(W, function (w) { return w.dia || ""; }), cc = common(W, function (w) { return w.color || ""; }), ch = common(W, function (w) { return w.hose ? "1" : ""; });
      h += '<div class="m160s"><b>管線（' + nw + ' 條）</b>';
      h += '<label class="f">管徑</label><select data-a="dia"><option value="__"' + (cd === null ? " selected" : "") + '>（不一樣，選一個統一）</option><option value=""' + (cd === "" ? " selected" : "") + '>（不標註）</option>' + DIAS.map(function (o) { return '<option' + (cd === o ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select>";
      h += '<label class="f">顏色</label><div class="m160c">' + COLS.map(function (c) { return '<button type="button" data-col="' + c[0] + '" title="' + c[1] + '" class="' + (cc === c[0] ? "on" : "") + '" style="background:' + (c[0] || "linear-gradient(135deg,#607D8B 50%,#fff 50%)") + '"></button>'; }).join("") + "</div>";
      h += '<label class="f">類型</label><select data-a="hose"><option value="__"' + (ch === null ? " selected" : "") + '>（不一樣）</option><option value=""' + (ch === "" ? " selected" : "") + '>氣管（實線）</option><option value="1"' + (ch === "1" ? " selected" : "") + ">膠管（粗虛線）</option></select>";
      h += '<div class="m160b"><button type="button" class="btn" data-a="rr" title="依接點方向重新自動走線">重新走線</button>' + (cd !== null ? '<button type="button" class="btn" data-a="same">選取同管徑全部</button>' : "") + "</div></div>";
    }
    if (nc >= 2) {
      h += '<div class="m160s"><b>元件（' + nc + ' 個）</b><div class="m160b">' +
        '<button type="button" class="btn" data-al="h">水平對齊</button><button type="button" class="btn" data-al="v">垂直對齊</button>' +
        '<button type="button" class="btn" data-al="dh">水平等距</button><button type="button" class="btn" data-al="dv">垂直等距</button></div>' +
        '<div class="m160b"><button type="button" class="btn" data-a="grp">建立群組</button><button type="button" class="btn" data-a="batch">批次修改品牌型號…</button></div></div>';
    } else if (nc === 1) {
      h += '<div class="m160s"><div class="m160b"><button type="button" class="btn" data-a="batch">批次修改…</button></div></div>';
    }
    h += '<div class="m160b"><button type="button" class="btn dg" data-a="del">刪除所選</button></div>';
    mbox.innerHTML = h;
  }
  mbox.addEventListener("change", function (e) {
    var s = e.target.closest("select[data-a]"); if (!s || !selMulti) return;
    var v = s.value; if (v === "__") return;
    var W = state.wires.filter(function (w) { return selMulti.wires.indexOf(w.id) >= 0; });
    try { pushHist(); } catch (er) {}
    if (s.getAttribute("data-a") === "dia"&&!setDiameter(W,v)){mKey="";render();return}
    if (s.getAttribute("data-a") === "hose") W.forEach(function (w) { if (v) { w.hose = true; if (!w.color) w.color = "#C77800"; } else {delete w.hose;if(w.dia==="膠管")w.dia=""} });
    mKey = ""; render(); autosave(); say("已套用到 " + W.length + " 條管線");
  });
  mbox.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !selMulti) return;
    var W = state.wires.filter(function (w) { return selMulti.wires.indexOf(w.id) >= 0; });
    if (b.hasAttribute("data-col")) { try { pushHist(); } catch (er) {} var v = b.getAttribute("data-col"); W.forEach(function (w) { if (v) w.color = v; else delete w.color; }); mKey = ""; render(); autosave(); return; }
    if (b.hasAttribute("data-al")) { try { window.__align(b.getAttribute("data-al")); } catch (er) {} return; }
    var a = b.getAttribute("data-a");
    if (a === "rr") reroute(selMulti.wires.slice());
    if (a === "same") sameDia(W.length ? (W[0].dia || "") : "");
    if (a === "grp" && window.__grp150) window.__grp150.create(selMulti.comps.slice());
    if (a === "batch") { var r = b.getBoundingClientRect(); palMenu._noHide = true; showMultiMenu(Math.max(10, r.left - 270), r.top); setTimeout(function () { palMenu._noHide = false; }, 400); }
    if (a === "del") { try { pushHist(); } catch (er) {} delSel(); render(); autosave(); }
  });
  /* 單選管線：右側欄加「重新走線」「選取同管徑全部」 */
  var _rp = window.renderProps;
  if (typeof _rp === "function") window.renderProps = function () {
    var r = _rp.apply(this, arguments);
    try {
      var P = $("props");
      if (sel && sel.t === "wire" && P && !P.querySelector(".w160")) {
        var w = wById(sel.id);
        if (w) {
          var d = document.createElement("div"); d.className = "w160 m160b";
          d.innerHTML = '<button type="button" class="btn" data-a="rr">重新走線</button><button type="button" class="btn" data-a="same">選取同管徑全部（' + state.wires.filter(function (x) { return (x.dia || "") === (w.dia || ""); }).length + '）</button><div class="m160t" style="width:100%">Shift／Ctrl＋點其他管線可以多選，一次改管徑、顏色。右鍵有更多設定。</div>';
          d.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.getAttribute("data-a") === "rr") reroute([w.id]); else sameDia(w.dia || ""); });
          (P.querySelector(".propbox") || P).appendChild(d);
        }
      }
    } catch (e) {}
    return r;
  };

  /* 管線右鍵選單多三個動作 */
  var _swm = window.showWireMenu;
  window.showWireMenu = function (wid) {
    var r = _swm.apply(this, arguments);
    try {
      var cx = $("ctxmenu"), w = wById(wid);
      if (cx && w && !cx.querySelector(".w160")) {
        var d = document.createElement("div"); d.className = "w160 m160b"; d.style.marginTop = "10px";
        d.innerHTML = '<button type="button" class="btn" data-a="rr">重新走線</button><button type="button" class="btn" data-a="same">選取同管徑全部</button><button type="button" class="btn dg" data-a="del">刪除</button>';
        d.addEventListener("click", function (e) {
          var b = e.target.closest("button"); if (!b) return; var a = b.getAttribute("data-a");
          cx.style.display = "none";
          if (a === "rr") reroute([wid]);
          if (a === "same") sameDia(w.dia || "");
          if (a === "del") { try { pushHist(); } catch (er) {} state.wires.splice(state.wires.indexOf(w), 1); sel = null; render(); autosave(); }
        });
        cx.appendChild(d);
      }
    } catch (e) {}
    return r;
  };

  /* 空白處右鍵選單 */
  window.showCanvasMenu = function (x, y) {
    if (!window.__cm138) return;
    var hasClip = false; try { hasClip = !!(clipboard && ((clipboard.comps || []).length)); } catch (e) {}
    window.__cm138([
      { head: "畫布" },
      hasClip ? { t: "貼上", k: "Ctrl+V", fn: function () { pasteClip(evtW({ clientX: x, clientY: y })); } } : null,
      { t: "全選", k: "Ctrl+A", fn: selectAll },
      { t: "搜尋元件…", k: "Ctrl+F", fn: openFind },
      { t: uiMode === "wire" ? "結束連線模式" : "連線模式", k: "W", fn: function () { var b = $("b-wire"); if (b) b.click(); } },
      "-",
      { t: "整張圖放進畫面", k: "F", fn: function () { fitView(); } },
      { t: "迴路檢查", fn: function () { var b = $("b-drc"); if (b) b.click(); } }
    ].filter(Boolean), x, y);
  };

  /* =====================================================================
     7. 跳到元件（明細表點編號、搜尋）
     ===================================================================== */
  function goComp(id) {
    var c = findComp(id); if (!c) return;
    var t = document.querySelector('.tab[data-tab="draw"]'); if (t && !t.classList.contains("on")) t.click();
    setTimeout(function () {
      try {
        var r = cvE.getBoundingClientRect(), sz = sizeOf(c);
        if (view.z < 0.8) view.z = 1;
        view.x = c.x + sz.w / 2 - r.width / view.z / 2; view.y = c.y + sz.h / 2 - r.height / view.z / 2; applyView();
      } catch (e) {}
      selMulti = null; sel = { t: "comp", id: c.id }; render(); flash(c);
    }, 30);
  }
  window.__goComp160 = goComp;
  function flash(c) {
    var g = $("drawing") || cvE; var sz = sizeOf(c);
    var r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    r.setAttribute("x", c.x - 10); r.setAttribute("y", c.y - 10); r.setAttribute("width", sz.w + 20); r.setAttribute("height", sz.h + 20); r.setAttribute("rx", 8);
    r.setAttribute("class", "fl160"); cvE.appendChild(r);
    setTimeout(function () { r.remove(); }, 1600);
  }
  /* 明細表：點編號跳回圖上 */
  var _rb = window.refreshBOM;
  window.refreshBOM = function () {
    var r = _rb.apply(this, arguments);
    try {
      var t = $("bomwrap").querySelector("table"); if (!t) return r;
      var rows = bomRows(true), hs = [].slice.call(t.rows[0].cells), ni = -1;
      hs.forEach(function (h, i) { if (/^\s*編號/.test(h.textContent)) ni = i; });
      if (ni < 0) return r;
      for (var i = 1; i < t.rows.length; i++) {
        var rw = rows[i - 1], td = t.rows[i].cells[ni]; if (!rw || !td || rw.ex) continue;
        td.classList.add("go160"); td.setAttribute("data-go", rw.id); td.title = "點一下跳到圖上這個元件";
      }
    } catch (e) {}
    return r;
  };
  $("bomwrap").addEventListener("click", function (e) {
    var td = e.target.closest && e.target.closest("td.go160"); if (!td) return;
    var s = window.getSelection && String(getSelection()); if (s && s.length > 1) return;
    goComp(td.getAttribute("data-go"));
  });

  /* Ctrl+F 搜尋元件 */
  var fd = null;
  function openFind() {
    if (fd) { fd.querySelector("input").focus(); return; }
    fd = document.createElement("div"); fd.id = "find160";
    fd.innerHTML = '<div class="fb"><input type="search" placeholder="搜尋標籤、型號、品牌、元件名稱、編號…" aria-label="搜尋元件"><button type="button" class="x" aria-label="關閉">×</button></div><div class="fl"></div>';
    document.body.appendChild(fd);
    var inp = fd.querySelector("input"), ls = fd.querySelector(".fl"), hit = [], cur = 0;
    function draw() {
      var q = inp.value.trim().toLowerCase(); hit = [];
      if (q) state.comps.forEach(function (c) {
        if (c.type === "note") return;
        var nm = (SYM[c.type] || {}).nm || c.type, p = c.props || {};
        var acc = (p.accessories || []).map(function (a) { return [a.nm, a.brand, a.model].join(" "); }).join(" ");
        var s = [c.no ? String(c.no) : "", p.tag, p.model, p.brand, nm, p.rlabel, p.memo, acc].join(" ").toLowerCase();
        if (s.indexOf(q) >= 0 || (c.no && String(c.no) === q)) hit.push(c);
      });
      hit.sort(function (a, b) { return (a.no || 999) - (b.no || 999); });
      cur = 0;
      ls.innerHTML = hit.length ? hit.slice(0, 30).map(function (c, i) { var p = c.props || {}; return '<div class="fi' + (i === 0 ? " on" : "") + '" data-i="' + i + '"><span class="n">' + (c.no || "") + '</span><b>' + esc(p.tag || "") + "</b> " + esc((SYM[c.type] || {}).nm || c.type) + '<span class="m">' + esc([p.brand, p.model].filter(Boolean).join(" ")) + "</span></div>"; }).join("") : (inp.value.trim() ? '<div class="no">找不到符合的元件</div>' : "");
    }
    function go(i) { var c = hit[i]; if (!c) return; goComp(c.id); }
    inp.addEventListener("input", draw);
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "Enter") { e.preventDefault(); go(cur); }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); var n = Math.min(hit.length, 30); if (!n) return; cur = (cur + (e.key === "ArrowDown" ? 1 : n - 1)) % n; [].forEach.call(ls.children, function (d, i) { d.classList.toggle("on", i === cur); }); go(cur); }
    });
    ls.addEventListener("click", function (e) { var d = e.target.closest(".fi"); if (d) { cur = +d.getAttribute("data-i"); [].forEach.call(ls.children, function (x, i) { x.classList.toggle("on", i === cur); }); go(cur); } });
    fd.querySelector(".x").addEventListener("click", close);
    function close() { if (fd) { fd.remove(); fd = null; } }
    setTimeout(function () { inp.focus(); }, 0);
  }
  window.__find160 = openFind;

  /* =====================================================================
     8. 模擬介面
     ===================================================================== */
  /* 找不到閥位時，說明是哪裡沒接好 */
  var PASSD = { vac_filter: 1, vac_sw: 1, psw_e: 1, vac_gauge: 1, tee: 1, ytee: 1, cross: 1, fit_s: 1, fit_l: 1, fitting: 1, check: 1, pcheck: 1, flowin: 1, flowout: 1, flowmid: 1, qexh: 1, filter: 1, regulator: 1, regline: 1, lubricator: 1, frl: 1, frl_e: 1, fr2: 1, energy: 1, aff: 1, afm: 1, dryer: 1, tank: 1, qcoup: 1, ballv: 1, residual: 1, booster: 1, flowsw: 1, itv: 1, shuttle: 1 };
  function isValveC(c) { return !!c && c.type !== "island" && !!SYM[c.type] && window.__sim.valveConn(c.type, "*").length > 0; }
  function adj() {
    var m = {}; function add(a, b) { (m[a] = m[a] || []).push(b); (m[b] = m[b] || []).push(a); }
    state.wires.forEach(function (w) { if (!w.hose) add(w.from, w.to); });
    (state.docks || []).forEach(function (d) { add(d.a, d.b); });
    return m;
  }
  function reach(start, M, stopValve) {
    /* 回傳碰到的接口 refs（穿過直通元件；碰到方向閥就停） */
    var seen = {}, q = [start], out = [];
    while (q.length) {
      var r = q.shift(); if (seen[r]) continue; seen[r] = 1; out.push(r);
      (M[r] || []).forEach(function (n) { if (!seen[n]) q.push(n); });
      var c = cmp(r); if (!c) continue;
      var base=__sim.bt(c.type);
      if (PASSD[base] && !(stopValve && isValveC(c))) portsOf(c).forEach(function (p) {
        if((base==="pcheck"||base==="qexh")&&(!/\.[12]$/.test(r)||!/^[12]$/.test(p.id)))return;
        var n = c.id + "." + p.id; if (!seen[n]) q.push(n);
      });
      else if (c.type === "vac_gen" && /\.(V|1)$/.test(r)) { var o = c.id + (/\.V$/.test(r) ? ".1" : ".V"); if (!seen[o]) q.push(o); }
    }
    return out;
  }
  function vLab(c) { return String(c.props.tag || "").trim() || ((c.no ? c.no + ". " : "") + (SYM[c.type] || {}).nm); }
  function aLab(c) { var L = {}; try { L = __sim.labels(); } catch (e) {} return L[c.id] || String(c.props.tag || "") || (SYM[c.type] || {}).nm; }
  function ctrlValves(act) {
    var M = adj(), vs = {};
    /* 只算從方向閥的工作口（2／4）接過來的；供氣口 1、排氣口 3／5 不算 */
    portsOf(act).forEach(function (p) { reach(act.id + "." + p.id, M, true).forEach(function (r) { var c = cmp(r), pid = String(r).split(".")[1]; if (c && c.id !== act.id && isValveC(c) && (pid === "2" || pid === "4")) vs[c.id] = c; }); });
    return Object.keys(vs).map(function (k) { return vs[k]; });
  }
  function fedOK(v) {
    if (v.props.station) return true;
    var M = adj(); return reach(v.id + ".1", M, true).some(function (r) { var c = cmp(r); return c && /^(air_source|compressor)$/.test(c.type); });
  }
  function diagnose(act) {
    var vs = ctrlValves(act), lab = aLab(act);
    var open = portsOf(act).filter(function (p) { var ref = act.id + "." + p.id; return !state.wires.some(function (w) { return w.from === ref || w.to === ref; }); });
    if (open.length) return { id: act.id, t: "「" + lab + "」的 " + open.map(function (p) { return p.id; }).join("、") + " 口沒有接管路" };
    if (!vs.length) return { id: act.id, t: "「" + lab + "」的管路沒有接到任何方向閥" };
    var nf = vs.filter(function (v) { return !fedOK(v); });
    if (nf.length && state.comps.some(function (c) { return /^(air_source|compressor)$/.test(c.type); })) return { id: nf[0].id, t: nf.map(vLab).join("、") + " 的 1 口沒有接到氣源（請接到三點組合出口或主管路）" };
    return null;
  }
  var dObs = new MutationObserver(function () {
    var m = $("sim-msg"); if (!m || m.getAttribute("data-d160") === m.textContent) return;
    var tx = m.textContent; if (tx.indexOf("找不到能驅動的閥位組合") < 0) return;
    var mm = /「(.+?)」/.exec(tx); if (!mm) return;
    var acts = []; mm[1].split("&").forEach(function (p) { var k = /^(.+?)[+\-]$/.exec(p.trim()); if (!k) return; try { var L = __sim.labels(); Object.keys(L).forEach(function (id) { if (String(L[id]).toUpperCase() === k[1].toUpperCase()) acts.push(findComp(id)); }); } catch (e) {} });
    var ds = acts.filter(Boolean).map(diagnose).filter(Boolean);
    if (ds.length) {
      m.innerHTML = esc(tx.replace(/——.*$/, "")) + '<br><b>原因：</b>' + ds.map(function (d) { return '<a href="#" class="dg160" data-id="' + d.id + '">' + esc(d.t) + "</a>"; }).join("<br>");
      m.setAttribute("data-d160", m.textContent);
      ds.forEach(function (d) { var c = findComp(d.id); if (c) flash(c); });
    } else m.setAttribute("data-d160", m.textContent);
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.dg160"); if (!a) return; e.preventDefault();
    var c = findComp(a.getAttribute("data-id")); if (!c) return;
    try { var r = cvE.getBoundingClientRect(), sz = sizeOf(c); view.x = c.x + sz.w / 2 - r.width / view.z / 2; view.y = c.y + sz.h / 2 - r.height / view.z / 2; applyView(); } catch (er) {}
    flash(c);
  });
  function hookSim() { var m = $("sim-msg"); if (m && !m.__d160) { m.__d160 = 1; dObs.observe(m, { childList: true, characterData: true, subtree: true }); } }
  /* 位移步驟圖：放大、下載 */
  function diaTools() {
    var d = $("sim-dia"); if (!d || $("dia160")) return;
    var b = document.createElement("div"); b.id = "dia160";
    b.innerHTML = '<button type="button" class="btn" data-a="big">放大檢視</button><button type="button" class="btn" data-a="svg">下載 SVG</button><button type="button" class="btn" data-a="png">下載 PNG</button>';
    d.parentNode.insertBefore(b, d);
    b.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      var sv = d.querySelector("svg"); if (!sv) { say("先執行一次動作順序，才會畫出位移步驟圖"); return; }
      var src = svgText(sv), nm = (state.meta.name ? state.meta.name + "_" : "") + "位移步驟圖";
      if (t.getAttribute("data-a") === "svg") return deliverFile(nm + ".svg", src, "image/svg+xml");
      if (t.getAttribute("data-a") === "png") return pngOf(src, sv, function (u) { var a = document.createElement("a"); a.href = u; a.download = nm + ".png"; document.body.appendChild(a); a.click(); a.remove(); });
      var o = document.createElement("div"); o.className = "dlg138 big160";
      o.innerHTML = '<div class="dlgbox"><div class="bh"><b>位移步驟圖</b><span>' + esc(($("sim-seq") || {}).value || "") + '</span><button type="button" class="btn" data-x>關閉</button></div><div class="bb">' + src + "</div></div>";
      o.addEventListener("click", function (ev) { if (ev.target === o || ev.target.closest("[data-x]")) o.remove(); });
      document.body.appendChild(o);
      var bs = o.querySelector(".bb svg"), w0 = sv.getBoundingClientRect().width; if (bs) bs.style.width = Math.min(1040, w0 * 2.4) + "px";
    });
  }
  function svgText(sv) {
    var c = sv.cloneNode(true), bb = sv.getBoundingClientRect();
    if (!c.getAttribute("viewBox")) c.setAttribute("viewBox", "0 0 " + Math.ceil(bb.width) + " " + Math.ceil(bb.height));
    c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", Math.ceil(bb.width)); c.setAttribute("height", Math.ceil(bb.height));
    c.setAttribute("style", "background:#fff;font-family:Arial,'Noto Sans TC',sans-serif");
    return new XMLSerializer().serializeToString(c);
  }
  function pngOf(src, sv, cb) {
    var bb = sv.getBoundingClientRect(), img = new Image();
    img.onload = function () { var k = 3, cv = document.createElement("canvas"); cv.width = bb.width * k; cv.height = bb.height * k; var x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height); x.scale(k, k); x.drawImage(img, 0, 0); cb(cv.toDataURL("image/png")); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
  }
  setInterval(function () { if (simOn()) { hookSim(); diaTools(); } }, 400);

  /* =====================================================================
     9. 拖曳時合併重畫（大圖拖曳比較順）
     ===================================================================== */
  var inMove = false, raf = 0;
  window.addEventListener("pointermove", function () { inMove = true; }, true);
  window.addEventListener("pointermove", function () { inMove = false; });
  var _render = window.render;
  window.render = function () {
    if (inMove && typeof drag !== "undefined" && drag && /^(comp|multi|dockmove|wseg|wvertex|lbl|grp)$/.test(drag.kind) && state.comps.length > 60) {
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; _render(); });
      return;
    }
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    try { dropSelfWires(); } catch (e) {}
    var r = _render.apply(this, arguments);
    try { multiPanel(); } catch (e) { console.warn(e); }
    return r;
  };

  /* =====================================================================
     10. 氣缸出力與負載率（耗氣量分頁）
     ===================================================================== */
  /* 建議負載率上限 %：只在這裡改（出力表、選型助手、迴路檢查共用） */
  window.__loadLim = function (mt) { return !mt || mt === "h" ? 80 : 60; };
  var CYL = /^(cyl_|rodless$|gripper|rotary|bellows$)/;
  function forceTable() {
    var box = $("force160"); if (!box) return;
    var acts = state.comps.filter(function (c) { return CYL.test(c.type) && c.type !== "rotary" && c.type !== "bellows"; }).sort(function (a, b) { return (a.no || 0) - (b.no || 0); });
    if (!acts.length) { box.innerHTML = '<div class="note">圖面沒有氣缸或夾爪。</div>'; return; }
    var P = workingBar();
    var MT = [["h", "水平"], ["vu", "垂直（往上推）"], ["vd", "垂直（往上拉）"]];
    var h = '<table class="t f160"><tr><th>編號</th><th>元件</th><th>缸徑 mm</th><th>桿徑 mm</th><th>推力 N</th><th>拉力 N</th><th>負載 kg</th><th>安裝方向</th><th>負載率</th><th>判定</th></tr>';
    acts.forEach(function (c) {
      if(!cylinderEstimate(c)){h+='<tr data-f="'+c.id+'"><td>'+(c.no||"—")+"</td><td>"+esc(SYM[c.type].nm)+'</td><td colspan="8">特殊致動器，請依型錄核對出力、夾持力或扭矩；不判定負載率。</td></tr>';return}
      var cc = c.props.calc || (c.props.calc = { bore: 20, rod: 8, stroke: 100, cpm: 10, _d: 1 });
      var D = cc.bore || 0, d = cc.rod || 0;
      var f = theoreticalForce(c,P), Fp = f.push, Fr = f.pull;
      var ld = c.props.load || {}, kg = parseFloat(ld.kg) || 0, mt = ld.mt || "h";
      var F = loadForce(c,f), need = mt === "h" ? kg * 9.81 * 0.3 : kg * 9.81;
      var lim = loadLimit(c), pct = F > 0 && kg > 0 ? need / F * 100 : null, p=designPressure(c,P);
      var ok = kg>0&&!F ? '<span class="ng160">此方向無氣壓出力，請核對規格</span>' : pct == null ? "未填負載" : (pct <= lim ? '<span class="ok160">負載率符合估算</span>' : '<span class="ng160">負載率過高</span>');
      ok+="<br><small>上限 "+lim+"% · "+(lim===40?"高速 · ":"")+"供壓上限 A "+p.push+(window.__sim.ACTS[c.type]===2?" / B "+p.pull:"")+" bar</small>";
      if(p.missing){pct=null;ok='<span class="ng160">供氣路徑不完整，未確認端不計出力，不判定負載率</span>'}
      h += '<tr data-f="' + c.id + '"><td>' + (c.no || "—") + "</td><td>" + esc((c.props.tag ? c.props.tag + " " : "") + (SYM[c.type] || {}).nm) + (c.props.model ? "<br><small>" + esc(c.props.model) + "</small>" : "") + "</td><td>" + D + (cc.twin ? "×2" : "") + (cc.thru ? "（雙出桿）" : "") + "</td><td>" + d + "</td><td>" + Fp.toFixed(0) + "</td><td>" + (Fr ? Fr.toFixed(0) : "—") + '</td><td><input type="number" min="0" step="0.1" data-k="kg" value="' + (kg || "") + '" placeholder="0" style="width:70px"></td><td><select data-k="mt">' + MT.map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === mt ? " selected" : "") + ">" + m[1] + "</option>"; }).join("") + "</select></td><td>" + (pct == null ? "—" : pct.toFixed(0) + "%") + "</td><td>" + ok + "</td></tr>";
    });
    h += "</table><div class=\"note\" style=\"margin-top:6px\">理論氣壓出力＝壓力×有效面積。雙出桿兩側都扣桿面積，無桿缸兩側都不扣。單動缸只列供氣方向，未扣彈簧力或摩擦力，實際出力請核對型錄。水平負載以摩擦係數 0.3 估算。</div>";
    if (window.__patch180) window.__patch180(box, h); else box.innerHTML = h;
  }
  $("pg-air").addEventListener("change", function (e) {
    var t = e.target, tr = t.closest && t.closest("tr[data-f]"); if (!tr) return;
    var c = findComp(tr.getAttribute("data-f")); if (!c) return;
    c.props.load = c.props.load || {};
    if (t.getAttribute("data-k") === "kg") {
      if(t.validity.badInput||t.valueAsNumber<0){t.value=c.props.load.kg||"";uiAlert("負載不得為負數");return}
      c.props.load.kg=t.valueAsNumber||0;
    } else c.props.load.mt = t.value;
    autosave(); forceTable();
  });
  $("pg-air").addEventListener("input", function (e) { if (e.target.id === "air-p" || e.target.closest("#airwrap,#force160")) setTimeout(forceTable, 0); });
  var _ra = window.refreshAir;
  window.refreshAir = function () { var r = _ra.apply(this, arguments); try { forceTable(); } catch (e) {} return r; };

  /* =====================================================================
     11. I/O 點位表
     ===================================================================== */
  var COIL = { v52s: ["14"], v32s: ["14"], v32so: ["14"], v22: ["14"], v22no: ["14"], v52d: ["14", "12"], v53c: ["14", "12"], v53o: ["14", "12"], v53e: ["14", "12"], vac_mod: ["14", "12"] }; COIL = Object.assign(window.__sim.maps.COIL, COIL);
  var INP = { psw_e: "壓力開關", vac_sw: "真空開關", flowsw: "流量開關", reed: "磁簧開關" }; INP = Object.assign(window.__sim.maps.INP, INP);
  var verb=actVerb;
  function coilEffect(v, coil) {
    /* 用模擬器算：只有這個線圈通電時，接在這顆閥後面的致動器會怎麼動 */
    var S = window.__sim; if (!S) return "";
    var keep = { coil: S.S.coil, vs: S.S.vs, man: S.S.man, pilot: S.S.pilot, force: S.S.force, cut: S.S.cut, virt:S.S.virt };
    var out = [];
    try {
      S.S.coil = {}; S.S.vs = {}; S.S.man = {}; S.S.pilot = {}; S.S.force = {}; S.S.cut = false;
      S.S.force[v.id] = coil === "14" ? "a" : "b";
      var net = S.compute();
      ctrlActs(v).forEach(function (a) {
        if (/^pad/.test(a.type)) { var vp = S.pst(net, a.id + ".V"); if (vp === "Q") out.push((aLab(a) || "吸盤") + " 吸真空"); else if (vp === "P") out.push((aLab(a) || "吸盤") + " 破真空（吹氣）"); return; }
        var r = S.actTarget(a, net); if (r && r.t != null) out.push(aLab(a) + " " + verb(a, r.t));
      });
      if (v.type === "vac_mod") out = [coil === "14" ? "真空吸附" : "真空破壞"];
      if(S.S.virt&&out.length)out.unshift("虛擬供氣推估");
    } finally { Object.assign(S.S,keep); }
    return out.join("、");
  }
  function ctrlActs(v) {
    var M = adj(), acts = {};
    portsOf(v).forEach(function (p) {
      if (p.id === "1" || p.id === "3" || p.id === "5") return;
      reach(v.id + "." + p.id, M, true).forEach(function (r) { var c = cmp(r); if (c && c.id !== v.id && (CYL.test(c.type) || /^pad/.test(c.type) || c.type === "vac_gen")) acts[c.id] = c; });
    });
    /* 真空產生器 → 找它的吸盤 */
    Object.keys(acts).forEach(function (id) { var c = acts[id]; if (c.type === "vac_gen") { delete acts[id]; reach(c.id + ".V", M, false).forEach(function (r) { var p = cmp(r); if (p && /^pad/.test(p.type)) acts[p.id] = p; }); } });
    return Object.keys(acts).map(function (k) { return acts[k]; });
  }
  function ioRows() {
    var out = [], inp = [];
    state.comps.slice().sort(function (a, b) { return (a.no || 0) - (b.no || 0); }).forEach(function (c) {
      var p = c.props, io = p.io || {};
      if (COIL[c.type]) COIL[c.type].forEach(function (k) {
        var auto = coilEffect(c, k);
        out.push({ kind: "Y", id: c.id, k: k, no: c.no, tag: vLab(c), what: "線圈 " + k + (COIL[c.type].length === 1 ? "" : (k === "14" ? "（左）" : "（右）")), auto: auto, addr: io[k] || "", memo: (p.ioMemo || {})[k] || "", model: p.model || "" });
      });
      if (c.type === "itv") out.push({ kind: "AO", id: c.id, k: "AO", no: c.no, tag: vLab(c), what: "壓力設定（類比輸出）", auto: "", addr: io.AO || "", memo: (p.ioMemo || {}).AO || "", model: p.model || "" });
      if (INP[c.type]) inp.push({ kind: "X", id: c.id, k: "S", no: c.no, tag: vLab(c), what: INP[c.type], auto: "", addr: io.S || "", memo: (p.ioMemo || {}).S || "", model: p.model || "" });
      if (CYL.test(c.type)) {
        var rs = switchAccessories(c);
        var nr = rs.reduce(function (s, a) { return s + (a.qty || 1); }, 0);
        if (nr) [["r1", verb(c, 1) + "端"], ["r0", verb(c, 0) + "端"]].slice(0, Math.min(2, nr)).forEach(function (x,i) {
          var sensor=i<(rs[0].qty||1)?rs[0]:rs[1];
          inp.push({ kind: "X", id: c.id, k: x[0], no: c.no, tag: aLab(c), what: "磁簧開關：" + x[1], auto: nr>2?"僅推估兩端，其他點位請另核對":"", addr: io[x[0]] || "", memo: (p.ioMemo || {})[x[0]] || "", model: sensor.model || "" });
        });
      }
    });
    return out.concat(inp);
  }
  function ioTable() {
    var box = $("io160"); if (!box) return;
    var R = ioRows();
    if (!R.length) { box.innerHTML = '<div class="note">圖面沒有電磁閥、壓力開關或磁簧開關。（氣缸配件加入「磁簧開關」會自動列入輸入）</div>'; return; }
    var h = '<table class="t io160"><tr><th>類別</th><th>位址</th><th>編號</th><th>標籤</th><th>點位</th><th>動作（自動判斷）</th><th>型號</th><th>備註</th></tr>';
    R.forEach(function (r, i) {
      h += '<tr data-i="' + i + '"><td><span class="k160 ' + r.kind + '">' + (r.kind === "Y" ? "輸出" : r.kind === "X" ? "輸入" : "類比輸出") + "</span></td>" +
        '<td><input data-k="addr" value="' + esc(r.addr) + '" placeholder="' + r.kind + '0" style="width:70px"></td><td class="go160" data-go="' + r.id + '" title="點一下跳到圖上">' + (r.no || "") + "</td><td>" + esc(r.tag) + "</td><td>" + esc(r.what) + "</td><td>" + esc(r.auto) + "</td><td>" + esc(r.model) + '</td><td><input data-k="memo" value="' + esc(r.memo) + '" placeholder="例：A 缸上升" style="width:100%;min-width:120px"></td></tr>';
    });
    box.innerHTML = h + "</table>";
    box.__rows = R;
  }
  $("io160").addEventListener("input", function (e) {
    var t = e.target, tr = t.closest("tr[data-i]"); if (!tr) return;
    var r = ($("io160").__rows || [])[+tr.getAttribute("data-i")]; if (!r) return;
    var c = findComp(r.id); if (!c) return;
    if (t.getAttribute("data-k") === "addr") { c.props.io = c.props.io || {}; c.props.io[r.k] = t.value.trim(); }
    else { c.props.ioMemo = c.props.ioMemo || {}; c.props.ioMemo[r.k] = t.value; }
    autosave();
  });
  $("io160").addEventListener("click", function (e) { var td = e.target.closest("td.go160"); if (td) goComp(td.getAttribute("data-go")); });
  function ioData() { var R = ioRows(); return [["類別", "位址", "編號", "標籤", "點位", "動作", "型號", "備註"]].concat(R.map(function (r) { return [r.kind === "Y" ? "輸出" : r.kind === "X" ? "輸入" : "類比輸出", r.addr, r.no || "", r.tag, r.what, r.auto, r.model, r.memo]; })); }
  $("b-io-csv").addEventListener("click", function () {
    var L = ioData().map(function (r) { return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(","); });
    deliverFile((state.meta.name || "IO") + "_IO表.csv", "﻿" + L.join("\r\n"), "text/csv");
  });
  function copyTSV(rows, msg) {
    var t = rows.map(function (r) { return r.map(function (v) { return String(v == null ? "" : v).replace(/\t|\n/g, " "); }).join("\t"); }).join("\n");
    var ok = function () { say(msg); };
    try { navigator.clipboard.writeText(t).then(ok, function () { fb(); }); } catch (e) { fb(); }
    function fb() { var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { if(document.execCommand("copy"))ok();else say("複製失敗"); } catch (er) { say("複製失敗"); } ta.remove(); }
  }
  $("b-io-copy").addEventListener("click", function () { copyTSV(ioData(), "已複製 I/O 表，到 Excel 按 Ctrl+V"); });
  $("b-io-auto").addEventListener("click", function () {
    var R = ioRows(), y = 0, x = 0, a = 0, filled = R.some(function (r) { return r.addr; });
    var go = function () { R.forEach(function (r) { var c = findComp(r.id); if (!c) return; c.props.io = c.props.io || {}; c.props.io[r.k] = r.kind === "Y" ? "Y" + (y++) : r.kind === "X" ? "X" + (x++) : "AO" + (a++); }); autosave(); ioTable(); say("已依順序編好位址，可以再手動修改"); };
    if (filled) uiConfirm("自動編位址會覆蓋已經填的位址，要繼續嗎？", go, "覆蓋", true); else go();
  });

  /* =====================================================================
     12. 斷電・斷氣狀態
     ===================================================================== */
  function holdType(vs) { return vs.some(function (v) { return __sim.ELEC[v.type]==="d" || __sim.maps.PIL2[v.type]&&!__sim.maps.V3[v.type]; }); }
  function stateOf(c, cut, powerOff) {
    var S = window.__sim, keep = { coil: S.S.coil, vs: S.S.vs, man: S.S.man, pilot: S.S.pilot, force: S.S.force, cut: S.S.cut, virt:S.S.virt };
    try {
      S.S.coil = cut&&!powerOff?Object.assign({},keep.coil):{}; S.S.vs = Object.assign({},keep.vs); S.S.man = keep.man; S.S.pilot = {}; S.S.force = null; S.S.cut = !!cut;
      var net = S.compute();
      if (/^pad/.test(c.type)) return { pad: S.pst(net, c.id + ".V"),virtual:S.S.virt };
      var A = S.pst(net, c.id + ".A"), B = hasP(c, "B") ? S.pst(net, c.id + ".B") : null;
      return { r: S.actTarget(c, net), A: A, B: B, virtual: S.S.virt };
    } finally {
      Object.assign(S.S,keep);
    }
  }
  function hasP(c, id) { return portsOf(c).some(function (p) { return p.id === id; }); }
  function lossSummary(c,b){
    if(c.type==="cyl_ext")return "外力復位，需核對外力方向與殘壓";
    if(/^pad/.test(c.type))return b.pad==="Q"?"真空源仍連通，吸力未驗證":"真空可能衰減，保持時間未知";
    if(b.B===null&&b.A==="-")return "氣室封閉，可能有殘壓，彈簧復位未確認";
    if(b.B===null&&b.r&&b.r.t!=null)return "彈簧可能使致動器"+verb(c,b.r.t);
    if(b.A==="-"&&b.B==="-")return "兩側封閉，殘壓與洩漏可能造成位移";
    if(b.A==="-"||b.B==="-")return "單側封閉，殘壓及負載可能造成移動";
    return "可能失去出力，可被外力推動"
  }
  function safeRows() {
    if (!window.__sim) return [];
    var rows = [];
    state.comps.filter(function (c) { return CYL.test(c.type) || /^pad/.test(c.type); }).sort(function (a, b) { return (a.no || 0) - (b.no || 0); }).forEach(function (c) {
      var vs = ctrlValves(c), off = "", air = "", risk = "", lab = aLab(c);
      if (/^pad/.test(c.type)) {
        var s1 = stateOf(c, false), s2 = stateOf(c, true);
        off = s1.virtual?"僅有虛擬氣源，無法驗證吸附":s1.pad === "Q" ? "真空路徑連通，泵供電與吸力未驗證" : "可能失去真空";
        air = lossSummary(c,s2);
        risk = "工件可能掉落";
      } else {
        if (!vs.length) { off = "未辨識方向閥"; air = "未判定";risk="需檢查供氣及負載"; }
        else {
          var a = stateOf(c, false);
          if (a.virtual) off = "僅有虛擬氣源，無法驗證斷電狀態";
          else if (holdType(vs)) off = "閥位可能保持，致動器仍可能繼續動作";
          else if (a.A === "P" && a.B === "P") off = "兩側加壓，面積差、壓差或負載可能造成移動";
          else if (a.r && a.r.t != null) off = "可能"+verb(c,a.r.t)+"，不保證到位";
          else if (a.A === "V" && a.B === "V") off = "兩側排氣，可能受外力移動";
          else if (a.A === "-" && a.B === "-") off = "兩側封閉，洩漏仍可能造成位移";
          else off = "單側封閉或通路未明，可能移動";
          air = lossSummary(c,stateOf(c,true));
          var mt = (c.props.load || {}).mt;
          risk = /^gripper/.test(c.type) ? "夾持力未驗證，工件可能掉落" : (mt === "vu" || mt === "vd" ? "垂直負載可能下滑" : "~復電或復氣時可能意外動作");
        }
      }
      var both=lossSummary(c,stateOf(c,true,true));
      if(holdType(vs))both+="（依記憶閥最後閥位）";
      rows.push({ id: c.id, no: c.no, lab: lab, nm: (SYM[c.type] || {}).nm, valve: vs.map(vLab).join("、") || "—", off: off, air: air, both:both,risk: risk });
    });
    return rows;
  }
  function safeTable() {
    var box = $("safe160"); if (!box) return;
    var R = safeRows();
    if (!R.length) { box.innerHTML = '<div class="note">圖面沒有氣缸、夾爪或吸盤。</div>'; return; }
    box.innerHTML = '<table class="t sf160"><tr><th>編號</th><th>代號</th><th>元件</th><th>控制閥</th><th>斷電時</th><th>斷氣時</th><th>同時斷電斷氣</th><th>注意</th></tr>' + R.map(function (r) {
      return '<tr><td class="go160" data-go="' + r.id + '" title="點一下跳到圖上">' + (r.no || "") + "</td><td><b>" + esc(r.lab) + "</b></td><td>" + esc(r.nm) + "</td><td>" + esc(r.valve) + "</td><td>" + esc(r.off) + "</td><td>" + esc(r.air) + "</td><td>"+esc(r.both)+"</td><td>" + (r.risk ? (r.risk.charAt(0) === "~" ? '<span class="wn160">' + esc(r.risk.slice(1)) + "</span>" : '<span class="ng160">' + esc(r.risk) + "</span>") : "") + "</td></tr>";
    }).join("") + "</table><div class=\"note\" style=\"margin-top:6px\">斷電假設仍供氣；斷氣假設主管排空並維持目前電控指令。雙失效及復歸時可能有殘壓、下滑或意外再動作。此表僅作風險提示，不代表安全認證或保持能力。</div>";
  }
  $("safe160").addEventListener("click", function (e) { var td = e.target.closest("td.go160"); if (td) goComp(td.getAttribute("data-go")); });
  window.safeSheet=function(){return [["編號","代號","元件","控制閥","斷電時","斷氣時","同時斷電斷氣","注意"]].concat(safeRows().map(function(r){return [r.no||"",r.lab,r.nm,r.valve,r.off,r.air,r.both,String(r.risk).replace(/^~/,"")]}))};
  $("b-safe-copy").addEventListener("click",function(){copyTSV(window.safeSheet(),"已複製斷電・斷氣狀態表")});
  window.__io160 = function () { try { ioTable(); } catch (e) { console.warn(e); } try { safeTable(); } catch (e) { console.warn(e); } };
  window.__v160 = { ctrlValves: ctrlValves, reach: reach, adj: adj, isValveC: isValveC, aLab: aLab, smart: smart, pdir: pdir, ioRows: ioRows, safeRows: safeRows, diagnose: diagnose, canInsert: canInsert, loose: loose, onWire: function (c) { var f = findInsert(c); return !!f && !f.end && f.best.s <= 10; },   /* 明顯壓在管線上：接管線優先於對接 */
    inline: inline, tryInsert: tryInsert, selectAll: selectAll, goComp: goComp };

  /* =====================================================================
     13. 樣式
     ===================================================================== */
  var st = document.createElement("style");
  st.textContent = [
    /* 模擬：不蓋其他分頁；寬螢幕時收起下方重複的按鈕列、左欄 */
    "body:not(.tab-draw) #simpanel,body:not(.tab-draw) #simbar,body:not(.tab-draw) #simtour{display:none!important}",
    "@media (min-width:1101px){body.sim138 #simbar{display:none!important}body.sim138 #pg-draw.wrap{grid-template-columns:0 minmax(0,1fr) var(--rw)!important}body.sim138 #side-l{visibility:hidden}}",
    "#dia160{display:flex;gap:6px;margin:4px 0 6px;flex-wrap:wrap}#dia160 .btn{padding:3px 9px;font-size:12px}",
    ".big160 .dlgbox{width:min(1100px,94vw);max-width:none}.big160 .bh{display:flex;align-items:center;gap:10px;margin-bottom:10px}.big160 .bh span{flex:1;color:#607D8B;font-size:12px}.big160 .bb{overflow:auto;max-height:76vh}.big160 .bb{text-align:center}.big160 .bb svg{max-width:100%;height:auto!important}",
    "a.dg160{color:#C62828;text-decoration:underline;cursor:pointer}",
    /* 多選面板 */
    "#insp-m160{padding:12px 14px;display:flex;flex-direction:column;gap:10px}#insp-m160[hidden]{display:none}",
    ".m160h{font-weight:700;font-size:14px;color:#111}.m160t{font-size:11.5px;color:#78909C;line-height:1.5}",
    ".m160s{border:1px solid #E5E7EB;border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px}.m160s b{font-size:12.5px}.m160s select{width:100%}",
    ".m160b{display:flex;flex-wrap:wrap;gap:6px}.m160b .btn{padding:4px 10px;font-size:12px}.m160b .btn.dg,.btn.dg{color:#C62828;border-color:#F3C2C2}",
    ".m160c{display:flex;flex-wrap:wrap;gap:5px}.m160c button{width:22px;height:22px;border-radius:4px;border:2px solid #E6E5E3;cursor:pointer;padding:0}.m160c button.on{border-color:#111;box-shadow:0 0 0 1px #fff inset}",
    ".w160{margin-top:10px}",
    /* 跳到元件 */
    "td.go160{color:#1565C0;cursor:pointer;text-decoration:underline;text-underline-offset:2px}td.go160:hover{background:#EEF5FF}",
    ".fl160{fill:none;stroke:#E4002B;stroke-width:3;vector-effect:non-scaling-stroke;pointer-events:none;animation:fl160 .5s ease-in-out 3}@keyframes fl160{50%{stroke-opacity:.15}}",
    /* 搜尋 */
    "#find160{position:fixed;top:64px;left:50%;transform:translateX(-50%);width:min(460px,92vw);background:#fff;border:1px solid #D0D7DE;border-radius:10px;box-shadow:0 12px 32px rgba(0,0,0,.2);z-index:9300;overflow:hidden}",
    "#find160 .fb{display:flex;align-items:center;border-bottom:1px solid #ECEFF1}#find160 input{flex:1;border:0;padding:11px 14px;font-size:14px;outline:none}#find160 .x{border:0;background:none;font-size:20px;padding:0 12px;cursor:pointer;color:#78909C}",
    "#find160 .fl{max-height:50vh;overflow:auto}#find160 .fi{padding:7px 14px;cursor:pointer;font-size:13px;display:flex;gap:8px;align-items:baseline}#find160 .fi.on,#find160 .fi:hover{background:#F1F6FD}#find160 .fi .n{color:#90A4AE;min-width:22px}#find160 .fi .m{margin-left:auto;color:#78909C;font-size:12px}#find160 .no{padding:12px 14px;color:#90A4AE;font-size:13px}",
    /* 配件列：名稱、廠商、型號、數量 */
    ".acc-it{display:grid;grid-template-columns:1fr 1fr 1fr 44px 26px;gap:4px;margin-bottom:4px}.acc-it input{min-width:0;width:100%!important}.acc-it .a-x{padding:2px 0!important}",
    "#cm-accw .r input{min-width:0}",
    /* 出力、I/O、安全表 */
    ".ok160{color:#2E7D32;font-weight:700}.ng160{color:#C62828;font-weight:700}.wn160{color:#B26A00}",
    "table.f160 input,table.f160 select,table.io160 input{font-size:12px}",
    ".k160{display:inline-block;padding:1px 7px;border-radius:4px;font-size:11px;font-weight:700}.k160.Y{background:#E8F1FB;color:#1565C0}.k160.X{background:#E8F5E9;color:#2E7D32}.k160.AO{background:#FFF3E0;color:#E65100}",
    "table.ag160,input.ag160{font-size:12px}#bomagg input.ag160{width:100%;min-width:90px;border:1px solid transparent;background:transparent;padding:3px 4px;border-radius:4px}#bomagg input.ag160:hover,#bomagg input.ag160:focus{border-color:#CFD8DC;background:#fff}",
    "@media (max-width:520px){.topbar .tabs .tab{font-size:0!important;padding:0 7px!important}.topbar .tabs .tab::after{content:attr(data-s);font-size:12px}#m-name{min-width:0;width:100%}#b-help138{display:none}.topbar .tb-l{gap:6px}}"
  ].join("\n");
  document.head.appendChild(st);
  try { render(); } catch (e) {}
})();
