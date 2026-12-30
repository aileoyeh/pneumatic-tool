
/* ===== v1.31: sim text halo / island wiring / tap label / user modules ===== */
(function(){
var NS="http://www.w3.org/2000/svg";
function E(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function toast9(m){try{if(window.__toast)window.__toast(m);else if(typeof toast==="function")toast(m)}catch(e){}}
var LNM=["1 \u4f9b\u6c23\u7dda","3 \u6392\u6c23\u7dda","5 \u6392\u6c23\u7dda"];
/* 3. port hover label: island taps show line name instead of internal id */
window.__plab131=function(c,p){try{if(c&&c.type==="island"){var tp=(c.props.taps||[]).filter(function(t){return t.id===p.id})[0];if(tp)return LNM[tp.line]||"";if(/^t/.test(String(p.id))&&String(p.id).length>4)return""}}catch(e){}return String(p.id)};
/* 2. prefer island line when pointer is on a line */
window.__islPref131=function(w,nph){try{var pp=portPos(nph.ref);var dp=pp?Math.hypot(pp.x-w.x,pp.y-w.y):99;if(dp<9)return false;var hit=false;state.comps.forEach(function(c){if(c.type!=="island"||c.rot||c.mir)return;var W=24+(c.props.stations||4)*ISP(c),lx=w.x-c.x,ly=w.y-c.y;if(lx>3&&lx<W-3)ISLY(c).forEach(function(l){if(Math.abs(ly-l)<7)hit=true})});return hit}catch(e){return false}};
/* hops from rendered path d */
function ptsOf(d){var a=[],re=/[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)/g,m;while(m=re.exec(d))a.push([+m[1],+m[2]]);return a}
function hops(){var lay=document.getElementById("drawing");if(!lay)return;[].slice.call(lay.querySelectorAll("[data-hop130],[data-hop131]")).forEach(function(e){e.remove()});var isl=state.comps.filter(function(c){return c.type==="island"&&!((c.rot||0)%360)&&!c.mir});if(!isl.length)return;var g=E("g",{"data-hop131":"1","pointer-events":"none"},lay);var n=0;
 [].slice.call(lay.querySelectorAll("[data-wire]")).forEach(function(we){var pe=we.querySelector("path");if(!pe)return;var p=ptsOf(pe.getAttribute("d")||"");if(p.length<2)return;var col=pe.getAttribute("stroke")||"#111";if(col==="transparent"||col==="none"){var ps=we.querySelectorAll("path");for(var k=0;k<ps.length;k++){var s=ps[k].getAttribute("stroke");if(s&&s!=="transparent"&&s!=="none"){col=s;break}}}var sw=Math.max(1.6,parseFloat(pe.getAttribute("stroke-width"))||1.6);if(sw>4)sw=1.8;
  for(var i=0;i<p.length-1;i++){var x=p[i][0];if(Math.abs(p[i+1][0]-x)>.5)continue;var y1=Math.min(p[i][1],p[i+1][1]),y2=Math.max(p[i][1],p[i+1][1]);isl.forEach(function(c){var W=24+(c.props.stations||4)*ISP(c);if(x<=c.x+1||x>=c.x+W-1)return;ISLY(c).forEach(function(ly){var y=c.y+ly;if(y<=y1+4||y>=y2-4)return;E("line",{x1:x,y1:y-7,x2:x,y2:y+7,stroke:"#fff","stroke-width":sw+3,"data-hopcover":"1"},g);E("line",{x1:x-4,y1:y,x2:x+4,y2:y,stroke:"#111","stroke-width":1.4,"data-hopisl":"1"},g);E("path",{d:"M"+x+","+(y-7)+" A7,7 0 0 1 "+x+","+(y+7),fill:"none",stroke:col,"stroke-width":sw,"data-hoparc":"1"},g);n++})})}});window.__hopN131=n}
/* 1. sim text: hide cycle-rate label during sim, halo on texts */
var st=document.createElement("style");st.textContent="body.sim129 #cv text{paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}body.sim129 #cv text[data-cpm131]{display:none}"+
"#pal-um-h{cursor:pointer;color:#7A3EB0}#pal-um-bar{display:flex;gap:4px;flex-wrap:wrap;margin:2px 0 6px}#pal-um-bar .btn{height:26px;padding:0 8px;font-size:12px;border-radius:6px;border:1px solid #CDB6E6;background:#F8F3FD;color:#5B2B8C;cursor:pointer}#pal-um-bar .btn:hover{background:#EFE3FA}"+
"#pal-um-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}#pal-um-grid .um{position:relative;border:1px solid #CDB6E6;background:#FBF8FE;border-radius:8px;padding:6px;cursor:pointer;font-size:12px}#pal-um-grid .um:hover{border-color:#7A3EB0}#pal-um-grid .um .n{font-weight:600;color:#3D1D63}#pal-um-grid .um .d{color:#777;font-size:10.5px}#pal-um-grid .um .x{position:absolute;right:3px;top:1px;color:#B33;font-size:12px;padding:0 3px}#pal-um-grid .um .x:hover{background:#FDE7E7;border-radius:4px}#pal-um-empty{font-size:11.5px;color:#888;margin:0 0 8px}";document.head.appendChild(st);
function markCpm(){[].slice.call(document.querySelectorAll("#cv text")).forEach(function(t){if(/\u6b21\/\u5206$/.test(t.textContent))t.setAttribute("data-cpm131","1")})}
/* 5. user modules */
var KEY="gpdo_user_mods";
function lget(){try{var v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v:[]}catch(e){return window.__umMem||[]}}
function lset(a){window.__umMem=a;try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}}
function selIds(){var s=window.__selMulti,ids=[];try{if(typeof selMulti!=="undefined")s=selMulti}catch(e){}
 if(s){var arr=Array.isArray(s)?s:(s.comps||s.ids||[]);arr.forEach(function(x){var id=typeof x==="string"?x:(x&&(x.id||(x.t==="comp"&&x.id)));if(id&&findComp(id))ids.push(id)})}
 if(!ids.length){var s1=null;try{s1=sel}catch(e){}if(s1&&s1.t==="comp"&&findComp(s1.id))ids.push(s1.id)}return ids}
function capture(ids){var set={};ids.forEach(function(i){set[i]=1});var cs=state.comps.filter(function(c){return set[c.id]});if(!cs.length)return null;var x0=Math.min.apply(null,cs.map(function(c){return c.x})),y0=Math.min.apply(null,cs.map(function(c){return c.y}));
 var comps=cs.map(function(c){var d=JSON.parse(JSON.stringify(c));d.x-=x0;d.y-=y0;delete d._pts;return d});var hd=function(r){return set[String(r).split(".")[0]]};
 var wires=state.wires.filter(function(w){return hd(w.from)&&hd(w.to)}).map(function(w){var d=JSON.parse(JSON.stringify(w));delete d._pts;if(d.route)d.route.forEach(function(p){p.x-=x0;p.y-=y0});return d});
 var docks=(state.docks||[]).filter(function(d){return hd(d.a)&&hd(d.b)}).map(function(d){return{a:d.a,b:d.b}});return{comps:comps,wires:wires,docks:docks}}
function saveMod(){var ids=selIds();var all=!ids.length;if(all)ids=state.comps.map(function(c){return c.id});var data=capture(ids);if(!data){toast9("\u756b\u5e03\u4e0a\u6c92\u6709\u5143\u4ef6\u53ef\u5132\u5b58");return null}
 uiPrompt((all?"\u672a\u9078\u53d6\u5143\u4ef6\uff0c\u5c07\u5132\u5b58\u6574\u5f35\u5716\u3002\n":"\u5df2\u9078 "+ids.length+" \u500b\u5143\u4ef6\u3002\n")+"\u8acb\u8f38\u5165\u6a21\u7d44\u540d\u7a31\uff1a","\u6211\u7684\u6a21\u7d44 "+(lget().length+1),function(nm){nm=String(nm).trim()||("\u6211\u7684\u6a21\u7d44 "+(lget().length+1));
 var m={nm:nm,ds:data.comps.length+" \u500b\u5143\u4ef6\u30fb"+data.wires.length+" \u689d\u7ba1\u8def",t:Date.now(),data:data};var a=lget();a.push(m);lset(a);rebuild();toast9("\u5df2\u5132\u5b58\u5e38\u7528\u6a21\u7d44\u300c"+nm+"\u300d");})}
function insertUser(i){var m=lget()[i];if(!m)return null;try{if(window.__sim&&window.__sim.S.on)window.__sim.stop()}catch(e){}try{pushHist()}catch(e){}
 var bb=null;try{bb=contentBBox()}catch(e){}var bx,by;if(bb){bx=bb.x+bb.w+140;by=bb.y+40}else{bx=view.x+160;by=view.y+80}bx=snap(bx);by=snap(by);var map={},ids=[];
 m.data.comps.forEach(function(d){var c=JSON.parse(JSON.stringify(d));var nid=uid();map[d.id]=nid;c.id=nid;c.x=bx+d.x;c.y=by+d.y;state.comps.push(c);ids.push(nid)});
 var rf=function(r){var a=String(r).split(".");return(map[a[0]]||a[0])+"."+a.slice(1).join(".")};
 m.data.wires.forEach(function(w){var d=JSON.parse(JSON.stringify(w));d.id=uid();d.from=rf(w.from);d.to=rf(w.to);if(d.route)d.route.forEach(function(p){p.x+=bx;p.y+=by});state.wires.push(d)});
 state.docks=state.docks||[];(m.data.docks||[]).forEach(function(d){state.docks.push({a:rf(d.a),b:rf(d.b)})});
 try{renumber()}catch(e){}try{sel=null;selMulti=null}catch(e){}try{fitView()}catch(e){}try{render()}catch(e){}try{autosave()}catch(e){}toast9("\u5df2\u63d2\u5165\u300c"+m.nm+"\u300d");return ids}
function mergeMods(list){if(!Array.isArray(list))return 0;var a=lget(),n=0;list.forEach(function(m){if(!m||!m.data||!m.data.comps)return;if(a.some(function(x){return x.nm===m.nm&&x.t===m.t}))return;a.push(m);n++});if(n){lset(a);rebuild()}return n}
function exportMods(){var a=lget();if(!a.length){toast9("\u5c1a\u672a\u5132\u5b58\u4efb\u4f55\u5e38\u7528\u6a21\u7d44");return}var txt=JSON.stringify({gpdoMods:1,ver:"1.31",mods:a},null,1);var fn="GPDO_mods_"+new Date().toISOString().slice(0,10).replace(/-/g,"")+".json";try{deliverFile(fn,txt,"application/json")}catch(e){var bl=new Blob([txt],{type:"application/json"});var u=URL.createObjectURL(bl);var l=document.createElement("a");l.href=u;l.download=fn;document.body.appendChild(l);l.click();l.remove()}window.__lastModExport131=txt}
function importText(t){try{var o=JSON.parse(t);var list=o&&o.gpdoMods?o.mods:(Array.isArray(o)?o:(o&&o.userMods)||null);if(!list)return -1;var n=mergeMods(list);toast9("\u5df2\u532f\u5165 "+n+" \u500b\u5e38\u7528\u6a21\u7d44");return n}catch(e){toast9("\u532f\u5165\u5931\u6557\uff1a\u6a94\u6848\u683c\u5f0f\u4e0d\u7b26");return -1}}
var fi=document.createElement("input");fi.type="file";fi.accept=".json,application/json";fi.style.display="none";document.body.appendChild(fi);fi.multiple=true;fi.addEventListener("change",function(){var fs=[].slice.call(fi.files||[]);if(!fs.length)return;var left=fs.length;fs.forEach(function(f){var r=new FileReader();r.onload=function(){importText(r.result);if(--left===0)fi.value=""};r.readAsText(f)})});
/* drag a module .json onto the window */
document.addEventListener("dragover",function(ev){if(ev.dataTransfer&&ev.dataTransfer.types.includes("Files"))ev.preventDefault()});
document.addEventListener("drop",async function(ev){
 var files=Array.from(ev.dataTransfer.files);if(!files.length)return;
 ev.preventDefault();
 var json=files.filter(function(f){return /\.json$/i.test(f.name)});
 if(!json.length){uiAlert("請拖入 .json 圖檔或模組檔");return}
 try{
  var texts=await Promise.all(json.map(function(f){return f.text()}));
  if(texts.length===1&&!JSON.parse(texts[0]).gpdoMods){openDrawing(texts[0]);return}
  if(!texts.every(function(t){return JSON.parse(t).gpdoMods})){uiAlert("一次只能開啟一份圖面；模組檔可一次匯入多份。");return}
  texts.forEach(function(t){importText(t)})
 }catch(e){uiAlert("拖入檔案失敗："+e.message)}
});
function section(){var pal=document.getElementById("palette");if(!pal)return;["pal-um-h","pal-um-bar","pal-um-grid","pal-um-empty"].forEach(function(id){var e=document.getElementById(id);if(e)e.remove()});
 var col=false;try{col=localStorage.getItem("gpdo_um_col")==="1"}catch(e){}var a=lget();var h=document.createElement("div");h.className="pcat";h.id="pal-um-h";var lab=function(c){return(c?"▶︎ ":"▼ ")+"\u6211\u7684\u5e38\u7528\u6a21\u7d44 "+a.length};h.textContent=lab(col);
 var bar=document.createElement("div");bar.id="pal-um-bar";[["um-save","\u5132\u5b58\u9078\u53d6",saveMod,"\u628a\u9078\u53d6\u7684\u5143\u4ef6\u8207\u7ba1\u8def\u5b58\u6210\u5e38\u7528\u6a21\u7d44"],["um-exp","\u532f\u51fa",exportMods,"\u532f\u51fa\u6a21\u7d44\u5eab .json"],["um-imp","\u532f\u5165",function(){fi.click()},"\u532f\u5165\u6a21\u7d44\u5eab .json"]].forEach(function(d){var b=document.createElement("button");b.className="btn";b.id=d[0];b.type="button";b.textContent=d[1];b.title=d[3];b.addEventListener("click",function(ev){ev.stopPropagation();d[2]()});bar.appendChild(b)});
 var g=document.createElement("div");g.id="pal-um-grid";a.forEach(function(m,i){var it=document.createElement("div");it.className="um";it.setAttribute("data-um",i);it.title="\u9ede\u4e00\u4e0b\u63d2\u5165";it.innerHTML='<div class="n"></div><div class="d"></div><span class="x" title="\u522a\u9664">×</span>';it.querySelector(".n").textContent=m.nm;it.querySelector(".d").textContent=m.ds||"";try{if(window.__umThumb133)it.insertBefore(window.__umThumb133(m),it.firstChild)}catch(e){}it.addEventListener("click",function(ev){if(ev.target.classList.contains("x")){uiConfirm("\u522a\u9664\u6a21\u7d44\u300c"+m.nm+"\u300d\uff1f",function(){var b2=lget();b2.splice(i,1);lset(b2);rebuild()},"\u522a\u9664");return}insertUser(i)});g.appendChild(it)});
 var em=null;if(!a.length){em=document.createElement("div");em.id="pal-um-empty";em.textContent="\u6846\u9078\u5143\u4ef6\u5f8c\u6309\u300c\u5132\u5b58\u9078\u53d6\u300d\uff0c\u5c31\u80fd\u5efa\u7acb\u81ea\u5df1\u7684\u5e38\u7528\u6a21\u7d44\uff1b\u6703\u81ea\u52d5\u5b58\u5728\u672c\u6a5f\uff0c\u4e0b\u6b21\u958b\u555f\u81ea\u52d5\u8f09\u5165"}
 var show=function(c){[bar,g,em].forEach(function(e){if(e)e.style.display=c?"none":""})};show(col);h.addEventListener("click",function(){col=!col;try{localStorage.setItem("gpdo_um_col",col?"1":"0")}catch(e){}h.textContent=lab(col);show(col)});
 var first=pal.firstChild;pal.insertBefore(h,first);pal.insertBefore(bar,first);if(em)pal.insertBefore(em,first);pal.insertBefore(g,first)}
function rebuild(){try{section()}catch(e){console.warn("um",e)}}
var _bp=window.buildPalette;if(typeof _bp==="function"){window.buildPalette=function(){var r=_bp.apply(this,arguments);rebuild();return r}}
/* project file carries the module library; opening it imports automatically */
if(typeof window.serialize==="function"){var _se=window.serialize;window.serialize=function(){var s=_se.apply(this,arguments);try{var o=JSON.parse(s);var a=lget();if(a.length)o.userMods=a;return JSON.stringify(o)}catch(e){return s}}}
if(typeof window.loadState==="function"){var _ls=window.loadState;window.loadState=function(o){try{if(o&&o.userMods){var n=mergeMods(o.userMods);if(n)setTimeout(function(){toast9("\u5df2\u81ea\u52d5\u532f\u5165\u6a94\u6848\u5167\u7684 "+n+" \u500b\u5e38\u7528\u6a21\u7d44")},400)}}catch(e){}return _ls.apply(this,arguments)}}
window.__um131={save:saveMod,insert:insertUser,list:lget,set:lset,exp:exportMods,imp:importText,capture:capture,rebuild:rebuild};
var _r=window.render;window.render=function(){var r=_r.apply(this,arguments);try{hops()}catch(e){console.warn("v131 hop",e)}try{markCpm()}catch(e){}return r};
rebuild();try{render()}catch(e){}
})();

