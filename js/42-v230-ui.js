/* ===== v2.3.0 介面操作：檢查與模擬放右側、選取後的小工具列、屬性依使用順序排、模擬先看到執行、明細表看得到還缺幾個型號 ===== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, cvE = $("cv"), box = document.querySelector("#pg-draw .canvasbox");
  function simOn() { try { return window.__sim.S.on; } catch (e) { return false; } }

  function layoutIssues(){
    var boxes=state.comps.map(c=>({id:c.id,...v127Box(c)})),overlaps=0,hits=0,crossings=0,prior=[],blocked=[];
    boxes.forEach(function(a,i){
      for(var j=0;j<i;j++){
        var b=boxes[j];
        if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>3&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>3)overlaps++
      }
    });
    state.wires.forEach(function(w){
      if(!w._pts)return;
      var from=w.from.split(".")[0],to=w.to.split(".")[0],end=prior.length,hit=new Set();
      for(var i=1;i<w._pts.length;i++){
        var a=w._pts[i-1],b=w._pts[i];
        for(var box of boxes){
          if(box.id===from||box.id===to)continue;
          if(Math.max(a[0],b[0])>box.x+3&&Math.min(a[0],b[0])<box.x+box.w-3&&
             Math.max(a[1],b[1])>box.y+3&&Math.min(a[1],b[1])<box.y+box.h-3)hit.add(box.id)
        }
        for(var k=0;k<end;k++)if(segInt(a,b,prior[k][0],prior[k][1]))crossings++;
        prior.push([a,b])
      }
      if(hit.size)blocked.push(w);
      hits+=hit.size
    });
    return {overlaps:overlaps,hits:hits,crossings:crossings,blocked:blocked}
  }
  function layout(){
    if(simOn()||drag||wiring){uiAlert("請先結束模擬或按 Esc 取消目前操作");return}
    if(state.comps.length<2){uiAlert("放入兩個以上的元件，就能一鍵整理");return}
    var blocks=new Map(),s=window.__sim;
    state.comps.forEach(function(c){blocks.set(c.id,{list:[c],links:new Set()})});
    function join(a,b){
      var left=blocks.get(a),right=blocks.get(b);
      if(!left||!right||left===right)return;
      right.list.forEach(function(c){blocks.set(c.id,left);left.list.push(c)})
    }
    (state.docks||[]).forEach(function(d){join(d.a.split(".")[0],d.b.split(".")[0])});
    state.groups.forEach(function(g){(g.members||[]).forEach(function(id){join(g.members[0],id)})});
    state.comps.forEach(function(c){
      if(c.type==="island")__isl.valves(c).forEach(function(v){join(c.id,v.id)});
      if(c.type==="reed"){
        var min=260,near=null;
        s.actList().forEach(function(a){
          var z=sizeOf(a),d=Math.hypot(a.x+z.w/2-c.x-18,a.y+z.h/2-c.y-11);
          if(d<min){near=a;min=d}
        });
        if(near)join(c.id,near.id)
      }
    });
    function layer(c){
      var t=s.bt(c.type);
      if(s.ACTS[c.type])return 0;
      if(isRegulator(c)||/^(air_source|compressor|vac_source|filter|dryer|lubricator|tank|residual|ballv|afm|aff)$/.test(t))return 4;
      if(c.type==="island"||__v160.isValveC(c)||t==="vac_mod")return 2;
      if(/^silencer|^tee$|^cross$|^manifold/.test(t))return 3;
      return 1
    }
    var rows=[[],[],[],[],[]],fixed=[],all=Array.from(new Set(blocks.values()));
    all.forEach(function(b){
      var rects=b.list.map(v127Box),x0=Math.min(...rects.map(r=>r.x)),y0=Math.min(...rects.map(r=>r.y));
      b.x=x0;b.y=y0;b.w=Math.max(...rects.map(r=>r.x+r.w))-x0;b.h=Math.max(...rects.map(r=>r.y+r.h))-y0;
      b.cx=b.x+b.w/2;b.rank=b.cx;b.level=Math.min(...b.list.map(layer));
      b.pad=Math.max(...b.list.map(c=>16*((c.props.accessories||[]).length+!!c.props.model+!!c.props.brand+!!ACT[c.type])));
      if(b.list.some(c=>c.type==="note"))fixed.push(b);else rows[b.level].push(b)
    });
    var preset=window.MODLIB.mods.find(m=>m.id===state.meta.dwg);
    var lines=state.wires.map(function(w){
      var a=blocks.get(w.from.split(".")[0]),b=blocks.get(w.to.split(".")[0]);
      if(a&&b&&a!==b){a.links.add(b);b.links.add(a)}
      var known=preset&&w.route&&preset.w.some(function(item){
        var pts=item[3];
        return item[0]===w.from&&item[1]===w.to&&pts&&pts.length===2*w.route.length&&w.route.every((p,i)=>p.x===pts[i*2]&&p.y===pts[i*2+1])
      });
      return {w:w,a:a,b:b,known:known,from:portPos(w.from),to:portPos(w.to)}
    });
    var movable=all.filter(b=>!fixed.includes(b));
    if(!movable.length){uiAlert("只有固定的文字框或群組，不需移動");return}
    function mean(list){return list.reduce((sum,n)=>sum+n,0)/list.length}
    var top=snap(Math.min(...movable.map(b=>b.y))),gap=80;
    function pack(row){
      row.sort((a,b)=>a.rank-b.rank||a.cx-b.cx);
      var cursor=-Infinity;
      row.forEach(function(b){b.nextX=Math.max(b.rank-b.w/2,cursor);cursor=b.nextX+b.w+gap});
      if(!row.length)return;
      var shift=mean(row.map(b=>b.nextX+b.w/2-b.rank));
      row.forEach(function(b){b.nextX=snap(b.nextX-shift)})
    }
    var anchors=rows[2].length?rows[2]:rows[0];
    anchors.sort((a,b)=>a.cx-b.cx).forEach(function(b,i){b.rank=(i-(anchors.length-1)/2)*300});
    pack(anchors);
    [1,0,3,4].forEach(function(i){
      var row=rows[i];if(row===anchors)return;
      row.forEach(function(b,j){
        var targets=[];
        lines.forEach(function(e){
          var n=e.a===b?e.b:e.b===b?e.a:null,port=e.a===b?e.to:e.from;
          if(n&&port&&n.nextX!=null)targets.push(n.nextX+port.x-n.x)
        });
        b.rank=targets.length?mean(targets):(j-(row.length-1)/2)*220;
        if(i===4&&targets.length)b.rank-=b.w/2+50
      });
      if(i===4){
        // 進氣端與調理元件同行，由出口往上游排，避免氣源折返。
        var placed=new Set(row.filter(b=>Array.from(b.links).some(n=>n.nextX!=null)));
        for(var b of placed)for(var n of b.links){
          if(n.level!==4||placed.has(n))continue;
          n.rank=b.rank-(n.w+b.w)/2-gap;placed.add(n)
        }
      }
      pack(row)
    });
    var offset=snap(Math.min(...movable.map(b=>b.x)))-Math.min(...movable.map(b=>b.nextX));
    movable.forEach(function(b){b.nextX+=offset});
    var original=layoutIssues(),positions=state.comps.map(c=>[c,c.x,c.y]);
    function copyLine(w){return w.route?{...w,route:w.route.map(p=>({...p}))}:{...w}}
    var wires=state.wires.map(copyLine);
    pushHist();
    rows.forEach(function(row,index){
      if(!row.length)return;
      var height=Math.max(...row.map(b=>b.h+b.pad));
      fixed.slice().sort((a,b)=>a.y-b.y).forEach(function(f){
        if(top+height+40>f.y&&top<f.y+f.h+40&&row.some(b=>b.nextX+b.w+40>f.x&&b.nextX<f.x+f.w+40))top=snap(f.y+f.h+60)
      });
      row.forEach(function(b){
        b.dx=b.nextX-b.x;b.dy=top-b.y;
        if(index===4)b.dy+=(Math.max(...row.map(n=>n.h))-b.h)/2;
        b.list.forEach(function(c){c.x+=b.dx;c.y+=b.dy})
      });
      top+=snap(height+80)
    });
    lines.forEach(function(entry){
      var w=entry.w,a=entry.a,b=entry.b;
      if(!a||!b)return;
      if(a!==b&&entry.known&&!w.hose)delete w.route;
      if(!w.route||!w.route.length){if(!w.hose)w.rt2=1;return}
      // 保留自訂折點；同排或同列的整段跟著對應端點平移。
      ["x","y"].forEach(function(axis){
        var da=a["d"+axis]||0,db=b["d"+axis]||0;
        w.route.forEach(function(p){
          var onA=entry.from&&Math.abs(p[axis]-entry.from[axis])<1;
          var onB=entry.to&&Math.abs(p[axis]-entry.to[axis])<1;
          p[axis]+=onA?da:onB?db:(da+db)/2
        })
      })
    });
    routeAll();
    var next=layoutIssues();
    function worse(result){
      return result.overlaps>original.overlaps||result.hits>original.hits||result.crossings>original.crossings
    }
    function restore(){
      positions.forEach(function(p){p[0].x=p[1];p[0].y=p[2]});
      state.wires=wires.map(copyLine)
    }
    if(worse(next)){
      restore();
      // 既有圖面比整張重排更清楚時，只處理局部衝突。
      if(original.overlaps)movable.forEach(function(b){
        var c=b.list[0];
        if(b.list.length===1&&!c.props.station&&c.type!=="island"&&__ovl.hit(c,null,0,true))__ovl.fix(c,true)
      });
      original.blocked.forEach(function(w){
        var entry=lines.find(e=>e.w===w),current=state.wires.find(line=>line.id===w.id);
        if(!w.hose&&(entry.known||!current.route||!current.route.length)){
          delete current.route;current.rt2=1
        }
      });
      routeAll();next=layoutIssues();
      if(worse(next)||next.overlaps===original.overlaps&&next.hits===original.hits&&next.crossings===original.crossings){
        restore();fitView();uiAlert("重新排列會增加重疊或交叉，已保留原圖。可點單條管線選「自動走線」。");return
      }
    }
    sel=selMulti=null;__grp150.fit();fitView();autosave();
    uiAlert("已整理圖面，保留群組、對接及自訂折點。按 Ctrl+Z 復原")
  }

  var families=[
    ["cyl_double","cyl_thin","cyl_pen","cyl_cush","cyl_guide","cyl_slide","cyl_nr"],
    ["v52s","v52d","v53c","v53e","v53o"],["v32s","v32so","v32d","v33c","v33e","v33o"],
    ["v22","v22no"],["flowin","flowout"],["regulator","regline"],["frl","fr2"],
    ["silencer","silencer_t","silencer_v"],["pad","pad_bel"],["gripper","gripper_a","gripper3"]
  ];
  function choices(c){
    var family=c&&families.find(f=>f.includes(c.type));
    if(!family)return [];
    var ports=portsOf(c),docked=(state.docks||[]).some(d=>[d.a,d.b].some(r=>r.split(".")[0]===c.id));
    return family.filter(function(type){
      if(type===c.type||!SYM[type]||SYM[type].hidden)return false;
      var trial=Object.assign({},c,{type:type}),next=portsOf(trial);
      if(c.props.station||docked){
        var a=sizeOf(c),b=sizeOf(trial);if(a.w!==b.w||a.h!==b.h)return false
      }
      return ports.length===next.length&&ports.every(p=>next.some(n=>n.id===p.id&&
        (!(docked||c.props.station)||n.x===p.x&&n.y===p.y)))
    })
  }
  function swap(id,type){
    var c=findComp(id);
    if(simOn()||!choices(c).includes(type)){uiAlert("接點或安裝位置不相容，已保留原元件");return}
    var old=sizeOf(c),p=c.props;
    pushHist();
    c.type=type;
    var z=sizeOf(c);c.x+=(old.w-z.w)/2;c.y+=(old.h-z.h)/2;
    p.model="";
    if(p.calc){delete p.calc.twin;delete p.calc.thru}
    if(__sim.ELEC[type]==="s"){if(p.io)delete p.io["12"];if(p.ioMemo)delete p.ioMemo["12"]}
    state.wires.forEach(function(w){
      if(!w.hose&&[w.from,w.to].some(r=>r.split(".")[0]===id)&&!(w.route&&w.route.length))w.rt2=1
    });
    render();autosave();uiAlert("已換成 "+SYM[type].nm+"，請確認型號與動作。Ctrl+Z 復原")
  }
  function swapMenu(id){
    var c=findComp(id),options=choices(c);
    if(!options.length){uiAlert("找不到相容的接點及安裝位置");return}
    var menu=document.createElement("dialog");menu.id="swap250";
    menu.innerHTML='<form method="dialog"><button class="btn">取消</button><strong>替換元件</strong></form><p></p><div></div>';
    menu.querySelector("p").textContent="保留配管與代號，清除舊型號。"+
      (c.props.calc?"保留尺寸，重設雙軸及雙出桿設定。":__sim.ELEC[c.type]?"改為單線圈會移除 12 側位址。":"")+
      "替換後請確認動作與配件。";
    options.forEach(function(type){
      var opt=document.createElement("button");opt.type="button";opt.dataset.type=type;opt.textContent=SYM[type].nm;
      opt.onclick=function(){menu.close();swap(id,type)};
      menu.lastChild.appendChild(opt)
    });
    menu.addEventListener("close",function(){menu.remove()});
    menu.addEventListener("keydown",function(e){e.stopPropagation()});
    document.body.appendChild(menu);menu.showModal()
  }

  /* ---------- 工具列：檢查、模擬固定在右側 ---------- */
  var tbar = document.querySelector("#pg-draw .toolbar"), act = document.createElement("span"); act.id = "act230"; tbar.appendChild(act); act.appendChild($("b-drc")); act.appendChild($("b-sim"));
  var arrange=document.createElement("button");
  arrange.id="layout250";arrange.className="btn";arrange.textContent="一鍵整理";arrange.title="整張圖分層排列、自動走線（Ctrl+Z 復原）";
  arrange.onclick=layout;act.prepend(arrange);
  [["b-rot", "旋轉 90 度（R）"], ["b-mir", "左右鏡射（M）"], ["b-del", "刪除選取的東西（Delete）"], ["b-ovl", "把疊在一起的元件自動拉開"], ["b-drc", "檢查漏接、接錯、斷電風險"], ["b-sim", "讓圖動起來，看動作對不對（F8）"]].forEach(function (p) { var b = $(p[0]); if (b && !b.title) b.title = p[1]; });

  /* ---------- 起手卡片：加圖示（選項不變） ---------- */
  var IC = {
    lib: '<rect x="4" y="5" width="10" height="9" rx="1.5"/><rect x="18" y="5" width="10" height="9" rx="1.5"/><rect x="4" y="18" width="10" height="9" rx="1.5"/><path d="M23 18.5v8M19 22.5h8"/>',
    mach: '<path d="M4 27h24M7 27V11h7v16M7 15h7M18 27V16h8v11M22 16v-5M18 11h8M11 11V6"/>',
    parts: '<path d="M4 11h15v10H4zM19 16h9M9 11v10M7 21v5M16 21v5"/>',
    open: '<path d="M4 25V8h8l3 3h12v3M4 25l4-11h21l-4 11z"/>'
  };
  var st = document.querySelector("#start138 .start170");
  if (st) {
    var h = document.createElement("div"); h.className = "h230"; h.textContent = "從哪裡開始？"; st.insertBefore(h, st.firstChild);
    [].forEach.call(st.querySelectorAll("[data-go]"), function (b) { b.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' + (IC[b.getAttribute("data-go")] || "") + "</svg>"); });
    var demo=document.createElement("button");demo.id="demo250";demo.type="button";
    demo.innerHTML='<b>第一次用？試跑雙動氣缸</b><span>載入範例，伸出再縮回一次</span>';
    h.after(demo);
    demo.onclick=function(){
      if(state.comps.length||state.wires.length||state.groups.length||state.buses.length||state.anns.length||state.notes.length){
        uiAlert("圖上已有內容，請先開新圖再試跑");return
      }
      pushHist();__lib138.insert("H01",{supply:true});$("b-sim").click();
      if(simOn()){fitView();$("timing250").open=true;$("sim-run").click()}
    };
    var t = document.createElement("div"); t.className = "t230"; t.textContent = "直接從接點拖到另一個元件就能配管，不必先切換工具。按 Esc 取消。"; st.appendChild(t);
  }

  /* ---------- 整張圖：上下左右都置中 ---------- */
  window.fitView = function () {
    var bb = contentBBox(); if (!bb) return; var r = cvE.getBoundingClientRect(); if (!r.width || !r.height) return;
    view.z = Math.min(1.6, Math.max(.3, Math.min(r.width / (bb.w + 60), r.height / (bb.h + 60))));
    view.x = bb.x + bb.w / 2 - r.width / view.z / 2; view.y = bb.y + bb.h / 2 - r.height / view.z / 2; applyView(); render();
  };

  /* ---------- 選取後的小工具列：不必移到最上面 ---------- */
  var sb = document.createElement("div"); sb.id = "sb230"; sb.setAttribute("role", "toolbar"); sb.setAttribute("aria-label", "選取的東西"); box.appendChild(sb);
  var DIA = ["φ4", "φ6", "φ8", "φ10"], downAt = 0, sig = "";
  function picked() {
    if (sel && sel.t === "comp") return { c: [sel.id], w: [] }; if (sel && sel.t === "wire") return { c: [], w: [sel.id] };
    if (selMulti && (selMulti.comps || []).length + (selMulti.wires || []).length) return { c: selMulti.comps || [], w: selMulti.wires || [] }; return null;
  }
  function bar() {
    var p = picked(), lock = simOn() || downAt || uiMode === "wire" || wiring || document.body.classList.contains("placing170") || !document.body.classList.contains("tab-draw") && $("pg-draw").style.display === "none";
    if (!p || lock) { sb.classList.remove("on"); return; }
    var k = p.c.length ? (p.c.length + p.w.length > 1 ? "m" : "c") : p.w.length > 1 ? "ws" : "w", d = k === "w" ? (state.wires.filter(function (w) { return w.id === p.w[0]; })[0] || {}).dia || "" : "", s2 = k + "|" + d + "|" + (k === "m" ? p.c.length : "");
    var component=k==="c"&&findComp(p.c[0]);
    if(component)s2+="|"+component.id+"|"+component.type+"|"+(component.props.station||"")+"|"+state.docks.length;
    if (s2 !== sig) {
      sig = s2; var note = k === "c" && (findComp(p.c[0]) || {}).type === "note";
      sb.innerHTML = k === "w" ? "<span>管徑</span>" + DIA.map(function (x) { return '<button type="button" data-d="' + x + '"' + (x === d ? ' class="on"' : "") + ">" + x + "</button>"; }).join("") + '<i></i><button type="button" class="dg" data-b="b-del">刪除</button>' :
        (k === "m" ? "<span>" + p.c.length + " 個元件</span>" : "") + (k === "ws" ? "" : '<button type="button" data-b="b-rot" title="R">旋轉</button><button type="button" data-b="b-mir" title="M">鏡射</button><button type="button" data-x="dup" title="Ctrl+D">複製</button>') + (k === "c" && !note ? '<button type="button" data-x="model">填型號</button>' : "") + (k === "m" ? '<button type="button" data-b="b-group">群組框</button>' : "") + (k === "ws" ? "" : "<i></i>") + '<button type="button" class="dg" data-b="b-del" title="Delete">刪除</button>';
    }
    if(component&&choices(component).length&&!sb.querySelector("[data-x=swap]")){
      sb.querySelector("[data-x=model]").insertAdjacentHTML("beforebegin",'<button type="button" data-x="swap">替換</button>')
    }
    if(k==="w"&&!sb.querySelector("[data-x=route]"))sb.querySelector("i").insertAdjacentHTML("beforebegin",'<button type="button" data-x="route" title="清除這條管的折點並自動繞線，可復原">自動走線</button>');
    /* 位置：選取範圍的上方；放不下就放下方 */
    var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9, o = box.getBoundingClientRect();
    p.c.forEach(function (id) { var g = cvE.querySelector('[data-comp="' + CSS.escape(id) + '"]'), c = findComp(id); if (!g || !c) return; var z = sizeOf(c), m = cvE.getScreenCTM(), q = (c.rot || 0) % 180, w = q ? z.h : z.w, hh = q ? z.w : z.h, cx = c.x + z.w / 2, cy = c.y + z.h / 2; x1 = Math.min(x1, m.a * (cx - w / 2) + m.e); x2 = Math.max(x2, m.a * (cx + w / 2) + m.e); y1 = Math.min(y1, m.d * (cy - hh / 2 - 26) + m.f); y2 = Math.max(y2, m.d * (cy + hh / 2) + m.f); });
    if (!p.c.length) p.w.forEach(function (id) { var g = cvE.querySelector('[data-wire="' + CSS.escape(id) + '"]'); if (!g) return; var r = g.getBoundingClientRect(); x1 = Math.min(x1, r.left); x2 = Math.max(x2, r.right); y1 = Math.min(y1, r.top); y2 = Math.max(y2, r.bottom); });
    if (x1 > x2 || x2 < o.left || x1 > o.right || y2 < o.top || y1 > o.bottom) { sb.classList.remove("on"); return; }
    sb.classList.add("on"); var W = sb.offsetWidth, H = sb.offsetHeight, X1 = x1 - o.left, X2 = x2 - o.left, Y1 = y1 - o.top, Y2 = y2 - o.top, mx = (X1 + X2) / 2 - W / 2, my = (Y1 + Y2) / 2 - H / 2, L = 6, T = 6, best = 1e9;
    /* 上、下、右、左各試一次，挑蓋住圖面最少的 */
    var R = [].map.call(cvE.querySelectorAll("[data-comp]"), function (g) { var r = g.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; });
    [[mx, Y1 - H - 8], [X2 + 14, my], [X1 - W - 14, my], [mx, Y2 + 44], [mx, Y1 - H - 60], [mx, 6]].forEach(function (c, i) {
      var l = Math.max(6, Math.min(o.width - W - 6, c[0])), t = Math.max(6, Math.min(o.height - H - 6, c[1])), v = i * 40 + Math.abs(l - c[0]) + Math.abs(t - c[1]);
      R.concat([[X1, Y1, X2, Y2]]).forEach(function (q) { var w = Math.min(l + W, q[2]) - Math.max(l, q[0]), h = Math.min(t + H, q[3]) - Math.max(t, q[1]); if (w > 0 && h > 0) v += w * h; });
      if (v < best) { best = v; L = l; T = t; }
    });
    sb.style.left = L + "px"; sb.style.top = T + "px";
  }
  sb.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  sb.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var x = b.getAttribute("data-x"), d = b.getAttribute("data-d");
    if (b.getAttribute("data-b")) $(b.getAttribute("data-b")).click();
    else if (d) { var w = state.wires.filter(function (q) { return sel && q.id === sel.id; })[0]; if (w) { pushHist(); if(!setDiameter([w],w.dia === d ? "" : d))return;render(); autosave(); } }
    else if (x === "dup") { var keep = clipboard; copySel(); pasteClip(); clipboard = keep; }
    else if (x === "swap") {swapMenu(picked().c[0]);}
    else if (x === "route") {__reroute160(picked().w);}
    else if (x === "model") { if (document.body.classList.contains("nor")) $("b-tgl-r").click(); if (matchMedia("(max-width:1100px)").matches) document.body.classList.add("ropen"); setTimeout(function () { var m = $("pp-model"); if (m) { m.focus(); m.select(); } }, 60); }
    setTimeout(bar, 0);
  });
  cvE.addEventListener("pointerdown", function () { downAt = 1; sb.classList.remove("on"); }, true);
  ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function () { if (downAt) { downAt = 0; setTimeout(bar, 0); } }, true); });

  /* ---------- 屬性：名稱 → 品牌型號 → 規格 → 其他 ---------- */
  function wrapOf(id) { var e = $(id); if (!e) return null; while (e.parentNode && !e.parentNode.classList.contains("propbox")) e = e.parentNode; return e.parentNode ? e : null; }
  function tidy() {
    var pb = document.querySelector("#props .propbox"); if (!pb || pb.getAttribute("data-t230") || !$("pp-model")) return; pb.setAttribute("data-t230", "1");
    function put(id, o, txt, tip) { var e = wrapOf(id); if (!e) return; e.style.order = o; var l = e.previousElementSibling; if (l && l.tagName === "LABEL" && l.classList.contains("f")) { l.style.order = o; if (txt) { l.textContent = txt; l.style.color = ""; } if (tip) l.title = tip; } }
    [].forEach.call(pb.children, function (e) { if (!e.style.order) e.style.order = 60; }); var hd = pb.querySelector("h4"); if (hd) hd.style.order = 0;
    put("pp-tag", 10, "代號（藍字，動作順序也用它）"); put("pp-rlabel", 12, "說明文字（紅字，顯示在元件上方）"); put("pp-brand", 20); var pm = $("pm162"); if (pm) { pm.style.order = 21; }
    var tag = $("pp-tag"); if (tag && !tag.placeholder) tag.placeholder = "例：A、SV1";
    if ($("pp-cpm") || $("pp-bore")) { var s = document.createElement("div"); s.className = "sec230"; s.textContent = "規格"; s.style.order = 30; pb.appendChild(s); put("pp-bore", 31); put("pp-cpm", 32); }
    var ac = $("pp-accs"); if (ac) { ac.style.order = 51; if (ac.previousElementSibling) { ac.previousElementSibling.style.order = 50; ac.previousElementSibling.textContent = "配件（磁簧開關、接頭…）"; } var aw = wrapOf("pp-accadd"); if (aw) aw.style.order = 52; }
    [].forEach.call(pb.querySelectorAll(":scope>.note"), function (n) { if (/雙擊元件/.test(n.textContent)) n.style.display = "none"; });
  }
  var _r = window.render; window.render = function () { var r = _r.apply(this, arguments); try { tidy(); } catch (e) { console.warn(e); } try { bar(); } catch (e) { console.warn(e); } return r; };
  var _a = window.applyView; window.applyView = function () { var r = _a.apply(this, arguments); try { bar(); } catch (e) {} return r; };
  window.addEventListener("resize", function () { setTimeout(bar, 60); });
  new MutationObserver(function () { setTimeout(bar, 0); }).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  /* ---------- 模擬面板：先看到「動作順序＋執行」 ---------- */
  (function () {
    var p = $("simpanel"); if (!p) return; var K = [].slice.call(p.children), i = K.findIndex(function (e) { return e.tagName === "H4" && /^動作順序/.test(e.textContent); }), m = K.indexOf($("sim-msg")), v = K.findIndex(function (e) { return e.tagName === "H4" && /手動操作/.test(e.textContent); }), ph = $("phys180");
    if (i < 0 || m < i || v < 0 || v > i) return; var at = ph || K[v]; K.slice(i, m + 1).forEach(function (e) { p.insertBefore(e, at); }); K[i].classList.add("first230");
    var row = $("sim-run").parentNode; $("sim-seq").after(row);
    $("sim-msg").after($("timing250"));
    var gr = K.slice(i, m).filter(function (e) { return /^語法/.test(e.textContent.trim()); })[0]; if (gr) { var d = document.createElement("details"), s = document.createElement("summary"); s.textContent = "動作順序怎麼寫"; gr.parentNode.insertBefore(d, gr); d.appendChild(s); d.appendChild(gr); }
    if (ph) { var h = document.createElement("h4"); h.textContent = "模擬方式"; p.insertBefore(h, ph); }
  })();

  /* ---------- 明細表：還有幾個型號沒填 ---------- */
  var miss = false;
  function sum() {
    var w = $("bomwrap"), old = $("sum230"); if (!w) return; var A = [].slice.call(w.querySelectorAll('input[data-k="model"]')).filter(function (e) { return !e.disabled; });
    if (!A.length) { if (old) old.remove(); return; } var ok = A.filter(function (e) { return e.value.trim(); }).length, s = old || document.createElement("div");
    if (!old) { s.id = "sum230"; w.parentNode.insertBefore(s, w); s.addEventListener("click", function (e) { if (e.target.closest("button")) { miss = !miss; mark(); sum(); } }); }
    s.innerHTML = "<span>共 <b>" + A.length + "</b> 項</span><span>型號已填 <b>" + ok + "</b>／" + A.length + '</span><span class="p"><i style="width:' + Math.round(ok / A.length * 100) + '%"></i></span>' + (ok < A.length || miss ? '<button type="button" class="btn' + (miss ? " on" : "") + '" aria-pressed="' + miss + '">只看還沒填的</button>' : "");
    w.classList.toggle("miss230", miss);
  }
  function mark() { [].forEach.call(document.querySelectorAll('#bomwrap input[data-k="model"]'), function (e) { e.closest("tr").classList.toggle("ok230", e.disabled || !!e.value.trim()); }); }
  var _b = window.refreshBOM; window.refreshBOM = function () { var r = _b.apply(this, arguments); try { mark(); sum(); } catch (e) { console.warn(e); } return r; };
  $("bomwrap").addEventListener("input", function () { setTimeout(sum, 0); }); $("bomwrap").addEventListener("change", function () { setTimeout(sum, 0); });
  try { render(); refreshBOM(); } catch (e) {}
  window.__ui230 = { bar: bar };
})();
