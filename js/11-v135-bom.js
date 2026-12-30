
/* ===== v1.35：BOM 欄寬／欄位順序／拖曳複製到 Excel ＋ 真空模擬直覺化 ===== */
(function(){
"use strict";
var NS="http://www.w3.org/2000/svg";
function q5(id){return document.getElementById(id)}
function E5(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function tst(m){try{if(window.__toast)window.__toast(m)}catch(e){}}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function clr(el){while(el.firstChild)el.removeChild(el.firstChild)}

/* ---------- CSS ---------- */
var st=document.createElement("style");st.textContent=
"table.bt135{table-layout:fixed;max-width:none}"+
"table.bt135 th{position:relative;cursor:grab;user-select:none;-webkit-user-select:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
"table.bt135 th.drag135{opacity:.45;cursor:grabbing}"+
"table.bt135 td{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;user-select:none;-webkit-user-select:none;cursor:cell}"+
"table.bt135 td input{width:100%;box-sizing:border-box;user-select:text;-webkit-user-select:text;cursor:text}"+
".rz135{position:absolute;top:0;right:0;width:7px;height:100%;cursor:col-resize;z-index:3}"+
".rz135:hover,.rz135.on{background:rgba(31,95,168,.35)}"+
"table.bt135 .sel135{background:#DCEBFF!important;box-shadow:inset 0 0 0 1px #6A9BE0}"+
"table.bt135 .sel135 input{background:transparent}"+
"table.bt135 th.dl135{box-shadow:inset 3px 0 0 #1F5FA8}table.bt135 th.dr135{box-shadow:inset -3px 0 0 #1F5FA8}"+
".bomtip135{font-size:12px;color:#607D8B;margin:0 0 6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap}"+
".bomtip135 .btn{padding:2px 8px;font-size:12px}.bomtip135 .sp{flex:1;min-width:160px}"+
"#bomwrap,#bomagg{overflow-x:auto}"+
".vf135{stroke-dasharray:4 3;animation:vfd135 .45s linear infinite}@keyframes vfd135{to{stroke-dashoffset:-7}}"+
"path.vacw135{stroke-dasharray:7 5!important;animation:vwd135 .55s linear infinite}@keyframes vwd135{to{stroke-dashoffset:-12}}"+
"path.vacw135r{stroke-dasharray:7 5!important;animation:vwd135r .55s linear infinite}@keyframes vwd135r{to{stroke-dashoffset:12}}"+
"#vac135{margin-top:8px;border-top:1px solid #e0e0e0;padding-top:6px}#vac135 h4{margin:4px 0}"+
"#vac135 .vr{display:flex;align-items:center;gap:6px;margin:3px 0}#vac135 .vr b{min-width:70px;font-size:12px}"+
"#vac135 .bar{flex:1;height:10px;background:#ECEFF1;border-radius:5px;overflow:hidden;position:relative}"+
"#vac135 .bar i{position:absolute;left:0;top:0;bottom:0;background:#00ACC1;border-radius:5px;transition:width .15s}"+
"#vac135 .bar i.neg{background:#E53935}"+
"#vac135 .vv{min-width:104px;text-align:right;font-weight:700;font-size:12px}";
document.head.appendChild(st);

/* =====================================================================
   1. BOM 表：欄寬拖曳、欄位拖曳換位、拖曳選取儲存格 → 複製 TSV（Excel 直接貼上）
   ===================================================================== */
var BK="gpdo_bomcols135";
var DEFW={"列入":64,"編號":64,"元件":180,"品牌":130,"型號":220,"數量":64,"標籤/站位":120};
function cfgAll(){try{return JSON.parse(localStorage.getItem(BK)||"{}")||{}}catch(e){return{}}}
function cfgPut(tid,c){var a=cfgAll();if(c)a[tid]=c;else delete a[tid];try{localStorage.setItem(BK,JSON.stringify(a))}catch(e){}}
function hdrCells(t){return [].slice.call(t.rows[0].cells)}
function ckOf(x){return x.getAttribute("data-ck")}
function applyOrder(t,order){[].forEach.call(t.rows,function(r){var m={};[].forEach.call(r.cells,function(c){m[ckOf(c)]=c});order.forEach(function(k){if(m[k])r.appendChild(m[k])})})}
function fitW(t){var s=0;hdrCells(t).forEach(function(h){s+=(parseInt(h.style.width,10)||100)+17});t.style.width=s+"px"}
function saveTbl(t){var tid=t.getAttribute("data-tid");var c={order:[],w:{}};hdrCells(t).forEach(function(h){var k=ckOf(h);c.order.push(k);c.w[k]=parseInt(h.style.width,10)||100});cfgPut(tid,c);if(tid==="bom"&&window.refreshAgg)setTimeout(function(){window.refreshAgg()},0)}
var SEL={t:null,r0:0,c0:0,r1:0,c1:0,hdr:false};
function enhance(t,tid){
 if(!t||!t.rows||!t.rows.length||t.classList.contains("bt135"))return;
 var rows=[].slice.call(t.rows);
 var keys=[].map.call(rows[0].cells,function(c,i){return (c.textContent||"").trim()||("c"+i)});
 rows.forEach(function(r){[].forEach.call(r.cells,function(c,i){c.setAttribute("data-ck",keys[i]||("c"+i))})});
 var cfg=cfgAll()[tid]||{};var order=(tid==="agg"?[]:(cfg.order||[])).filter(function(k){return keys.indexOf(k)>=0});keys.forEach(function(k){if(order.indexOf(k)<0)order.push(k)});if(tid==="bom"&&order.indexOf("列入")>0){order.splice(order.indexOf("列入"),1);order.unshift("列入")}/* v1.38：彙總欄位跟明細走；「列入」固定最左 */
 applyOrder(t,order);
 var wd=cfg.w||{};
 t.classList.add("bt135");t.setAttribute("data-tid",tid);
 hdrCells(t).forEach(function(h){var k=ckOf(h);var w=wd[k]||DEFW[k]||parseInt(h.style.width,10)||120;h.style.width=w+"px";h.title="拖曳標題：調換欄位順序｜拖曳右緣：調整欄寬（雙擊還原）｜點一下：選取整欄並複製（Shift 可多欄）";var rz=document.createElement("span");rz.className="rz135";rz.title="拖曳調整欄寬，雙擊還原";h.appendChild(rz)});
 fitW(t);
 t.addEventListener("pointerdown",onDown);
 t.addEventListener("mousedown",function(ev){var tg=ev.target;if(!/^(INPUT|SELECT|TEXTAREA)$/.test(tg.tagName))ev.preventDefault()});
 t.addEventListener("dblclick",function(ev){if(ev.target.classList&&ev.target.classList.contains("rz135")){var h=ev.target.parentNode;var k=ckOf(h);h.style.width=(DEFW[k]||120)+"px";fitW(t);saveTbl(t)}});
}
function onDown(ev){if(ev.button!==0)return;var t=ev.currentTarget,tg=ev.target;
 if(tg.classList&&tg.classList.contains("rz135")){rzStart(ev,t,tg);return}
 var cell=tg.closest?tg.closest("td,th"):null;if(!cell||!t.contains(cell))return;
 if(cell.parentNode.rowIndex===0){hdStart(ev,t,cell);return}
 rgStart(ev,t,cell)}
function rzStart(ev,t,hd){ev.preventDefault();ev.stopPropagation();var th=hd.parentNode,x0=ev.clientX,w0=parseInt(th.style.width,10)||th.offsetWidth;hd.classList.add("on");
 function mv(e){th.style.width=Math.max(36,Math.round(w0+e.clientX-x0))+"px";fitW(t)}
 function up(){document.removeEventListener("pointermove",mv);document.removeEventListener("pointerup",up);hd.classList.remove("on");saveTbl(t)}
 document.addEventListener("pointermove",mv);document.addEventListener("pointerup",up)}
function hdStart(ev,t,th){ev.preventDefault();var x0=ev.clientX,moved=false,tgt=-1,ci=th.cellIndex,hs=hdrCells(t);
 function clrH(){hs.forEach(function(h){h.classList.remove("dl135","dr135")})}
 function mv(e){if(!moved&&Math.abs(e.clientX-x0)<6)return;moved=true;th.classList.add("drag135");clrH();tgt=-1;
  for(var i=0;i<hs.length;i++){var r=hs[i].getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<r.right){var lf=e.clientX<r.left+r.width/2;tgt=lf?i:i+1;hs[i].classList.add(lf?"dl135":"dr135");break}}
  if(tgt<0&&hs.length){var a=hs[0].getBoundingClientRect(),b=hs[hs.length-1].getBoundingClientRect();if(e.clientX<a.left){tgt=0;hs[0].classList.add("dl135")}else if(e.clientX>=b.right){tgt=hs.length;hs[hs.length-1].classList.add("dr135")}}}
 function up(e){document.removeEventListener("pointermove",mv);document.removeEventListener("pointerup",up);th.classList.remove("drag135");clrH();
  if(!moved){selCols(t,ci,e.shiftKey);return}
  if(tgt<0||tgt===ci||tgt===ci+1)return;
  var ks=hs.map(ckOf);var k=ks.splice(ci,1)[0];ks.splice(tgt>ci?tgt-1:tgt,0,k);applyOrder(t,ks);saveTbl(t);clearSel();tst("欄位順序："+ks.join(" → "))}
 document.addEventListener("pointermove",mv);document.addEventListener("pointerup",up)}
function rgStart(ev,t,cell){var inp=/^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName);var ar=cell.parentNode.rowIndex,ac=cell.cellIndex,started=false,multi=false;
 if(ev.shiftKey&&SEL.t===t){ar=SEL.r0;ac=SEL.c0;multi=true}
 function begin(){started=true;if(inp){try{document.activeElement.blur()}catch(x){}}try{window.getSelection().removeAllRanges()}catch(x){}}
 if(!inp){begin();setSel(t,ar,ac,cell.parentNode.rowIndex,cell.cellIndex,false)}
 function at(e){var el=document.elementFromPoint(e.clientX,e.clientY);var c=el&&el.closest?el.closest("td"):null;return(c&&t.contains(c)&&c.parentNode.rowIndex>0)?c:null}
 function mv(e){var c=at(e);if(!c)return;if(!started){if(c===cell)return;begin()}if(c!==cell)multi=true;setSel(t,ar,ac,c.parentNode.rowIndex,c.cellIndex,false)}
 function up(){document.removeEventListener("pointermove",mv);document.removeEventListener("pointerup",up);if(started&&multi)copyRange(false)}
 document.addEventListener("pointermove",mv);document.addEventListener("pointerup",up)}
function clearSel(){[].forEach.call(document.querySelectorAll(".sel135"),function(e){e.classList.remove("sel135")});SEL.t=null}
function setSel(t,r0,c0,r1,c1,hdr){clearSel();SEL={t:t,r0:r0,c0:c0,r1:r1,c1:c1,hdr:!!hdr};var ra=Math.min(r0,r1),rb=Math.max(r0,r1),ca=Math.min(c0,c1),cb=Math.max(c0,c1);for(var r=ra;r<=rb;r++){var row=t.rows[r];if(!row)continue;for(var c=ca;c<=cb;c++){var x=row.cells[c];if(x)x.classList.add("sel135")}}}
function selCols(t,ci,sh){var c0=(sh&&SEL.t===t&&SEL.hdr)?SEL.c0:ci;setSel(t,0,c0,t.rows.length-1,ci,true);copyRange(false)}
function cellVal(td){var i=td.querySelector("input,select,textarea");if(i&&i.type==="checkbox")return "";if(i)return i.value;var s="";[].forEach.call(td.childNodes,function(n){if(!(n.classList&&n.classList.contains("rz135")))s+=n.textContent});return s.trim()}
function selData(){var t=SEL.t;if(!t||!document.body.contains(t))return null;var ra=Math.min(SEL.r0,SEL.r1),rb=Math.max(SEL.r0,SEL.r1),ca=Math.min(SEL.c0,SEL.c1),cb=Math.max(SEL.c0,SEL.c1),out=[];for(var r=ra;r<=rb;r++){var row=t.rows[r];if(!row||row.classList.contains("ex138"))continue;var o=[];for(var c=ca;c<=cb;c++){var x=row.cells[c];if(x&&x.classList.contains("bx138")||x&&x.getAttribute("data-ck")==="列入")continue;o.push(x?cellVal(x):"")}out.push(o)}return out}
function tableData(t){return [].filter.call(t.rows,function(r){return !r.classList.contains("ex138")}).map(function(r){return [].filter.call(r.cells,function(c){return c.getAttribute("data-ck")!=="列入"}).map(cellVal)})}/* v1.38：排除的列與「列入 BOM」欄不複製 */
function copyRange(quiet){var d=selData();if(!d||!d.length)return null;return copyData(d,quiet)}
function copyData(d,quiet){var tsv=d.map(function(r){return r.map(function(v){return String(v==null?"":v).replace(/[\t\r\n]+/g," ")}).join("\t")}).join("\r\n");
 var html='<table border="1" style="border-collapse:collapse">'+d.map(function(r){return"<tr>"+r.map(function(v){return'<td style="mso-number-format:\'\\@\'">'+esc(v)+"</td>"}).join("")+"</tr>"}).join("")+"</table>";
 Promise.resolve(clip(tsv,html)).then(function(ok){
  if(!ok){openModal("無法自動複製，請選取內容按 Ctrl+C",tsv,"");return}
  window.__bomCopy135=tsv;
  if(window.__bomFlash136)window.__bomFlash136(d);
  else if(!quiet)tst("已複製 "+d.length+" 列 × "+((d[0]||[]).length)+" 欄 → 到 Excel 直接 Ctrl+V 貼上")
 });return tsv}
var pend=null;
document.addEventListener("copy",function(e){if(!pend||!e.clipboardData)return;try{e.clipboardData.setData("text/plain",pend.t);e.clipboardData.setData("text/html",pend.h);e.preventDefault();e.stopImmediatePropagation();pend.ok=1}catch(x){}},true);
function taCopy(s){var ta=document.createElement("textarea");ta.value=s;ta.setAttribute("readonly","");ta.style.cssText="position:fixed;left:-9999px;top:0;opacity:0";document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand("copy")}catch(e){}document.body.removeChild(ta);return ok}
function clip(tsv,html){pend={t:tsv,h:html};var ok=false;try{ok=document.execCommand("copy")}catch(e){}var done=pend&&pend.ok;pend=null;if(ok&&done)return true;
 try{if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(tsv).then(function(){return true},function(){return taCopy(tsv)})}catch(e){console.warn(e)}return taCopy(tsv)}
function bomVisible(){var p=q5("pg-bom");return !!(p&&p.style.display!=="none")}
window.addEventListener("keydown",function(ev){if(!bomVisible()||!SEL.t)return;var k=(ev.key||"").toLowerCase();var ae=document.activeElement;var inInp=ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
 if((ev.ctrlKey||ev.metaKey)&&k==="c"&&!inInp){copyRange(false);ev.preventDefault();ev.stopImmediatePropagation();return}
 if(k==="escape")clearSel()},true);
document.addEventListener("pointerdown",function(ev){if(!SEL.t)return;var t=ev.target;if(t&&t.closest&&(t.closest("table.bt135")||t.closest(".bomtip135")))return;clearSel()},true);
function addTip(wrapId,tid,txt){var w=q5(wrapId);if(!w||q5("tip135-"+tid))return;var d=document.createElement("div");d.className="bomtip135";d.id="tip135-"+tid;d.innerHTML='<span class="sp">'+txt+'</span><button type="button" class="btn" data-a="all">複製整張表</button><button type="button" class="btn" data-a="rs">還原欄位</button>';w.parentNode.insertBefore(d,w);
 d.addEventListener("click",function(ev){var b=ev.target.closest?ev.target.closest("button"):null;if(!b)return;var t=w.querySelector("table.bt135");if(b.getAttribute("data-a")==="all"){if(!t){tst("表格內沒有資料");return}copyData(tableData(t),false)}else{cfgPut(tid,null);if(tid==="bom")window.refreshBOM();else window.refreshAgg();tst("欄寬與欄位順序已還原")}})}
addTip("bomwrap","bom","拖曳標題＝調換欄位順序｜拖曳標題右緣＝調整欄寬｜拖曳選取儲存格或點標題選整欄＝自動複製，到 Excel 直接 Ctrl+V");
addTip("bomagg","agg","一樣可拖曳調整欄寬、調換順序、拖曳選取複製到 Excel");
var _rb=window.refreshBOM,_ra=window.refreshAgg;
if(typeof _ra==="function")window.refreshAgg=function(){var r=_ra.apply(this,arguments);try{enhance(q5("bomagg").querySelector("table"),"agg")}catch(e){console.warn(e)}return r};
if(typeof _rb==="function")window.refreshBOM=function(){SEL.t=null;var r=_rb.apply(this,arguments);try{enhance(q5("bomwrap").querySelector("table"),"bom")}catch(e){console.warn(e)}return r};
window.__bom135={sel:function(){return SEL},enhance:enhance,cfg:cfgAll,sel:function(){return SEL},data:selData,copyAll:function(id){var t=q5(id||"bomwrap").querySelector("table");return t?copyData(tableData(t),true):null}};

/* =====================================================================
   2. 真空模擬直覺化：真空度爬升、工件吸住／掉落、吸氣箭頭、真空錶指針、真空開關燈、流向動畫
   ===================================================================== */
var VT={pad:"V",pad_bel:"V",vac_gauge:"V",vac_sw:"P",vac_gen:"V",vac_mod:"V",vac_pump:"V"};
var VL={},raf=0,lastT=0,FR=0,lastPanel=0;
function SIMO(){var s=window.__sim;return s&&s.S?s.S:null}
function pst5(net,ref){try{var r=net.n(ref);return net.P[r]?"P":(net.Q[r]?"Q":(net.V[r]?"V":"-"))}catch(e){return"-"}}
function vstate5(c){try{return window.__sim.vstate(c)}catch(e){return""}}
function compG(id){var cv=q5("cv");return cv?cv.querySelector('g[data-comp="'+id+'"]'):null}
function layer(g){for(var i=0;i<g.childNodes.length;i++){var n=g.childNodes[i];if(n.getAttribute&&n.getAttribute("data-vac135"))return n}return E5("g",{"data-vac135":"1","pointer-events":"none"},g)}
function pp(c,id){var r=null;try{portsOf(c).forEach(function(p){if(p.id===id)r=p})}catch(e){}return r}
function wired(c,pid){var ref=c.id+"."+pid;return state.wires.some(function(w){return w.from===ref||w.to===ref})}
function nmOf(c){var d=(typeof SYM!=="undefined"&&SYM[c.type])||{};return (c.props&&c.props.tag)||((d.nm||c.type)+(c.no?" #"+c.no:""))}
var HIDE={"-80kPa":1,"吸附":1,"真空 ON":1,"破壞":1};
function hideStatic(g,t){[].forEach.call(g.querySelectorAll("[data-simov]"),function(e){if(e.tagName==="text"&&HIDE[(e.textContent||"").trim()]){if(e.style.display!=="none")e.style.display="none"}else if(t==="vac_sw"&&e.tagName==="circle"){if(e.style.display!=="none")e.style.display="none"}})}
function vacDir(net){var src=[],dist={},adj={};
 state.comps.forEach(function(c){if(c.type==="vac_gen"&&pst5(net,c.id+".1")==="P")src.push(c.id);else if(c.type==="vac_pump")src.push(c.id);else if(c.type==="vac_mod"&&vstate5(c)==="a"&&pst5(net,c.id+".1")==="P")src.push(c.id)});
 state.wires.forEach(function(w){if(pst5(net,w.from)!=="Q")return;var a=String(w.from).split(".")[0],b=String(w.to).split(".")[0];(adj[a]=adj[a]||[]).push(b);(adj[b]=adj[b]||[]).push(a)});
 var qu=src.slice();src.forEach(function(s){dist[s]=0});while(qu.length){var x=qu.shift();(adj[x]||[]).forEach(function(y){if(dist[y]==null){dist[y]=dist[x]+1;qu.push(y)}})}
 return dist}
function wiresFx(net){var cv=q5("cv");if(!cv)return;var d=vacDir(net);var wm={};state.wires.forEach(function(w){wm[w.id]=w});
 [].forEach.call(cv.querySelectorAll("g[data-wire]"),function(g){var w=wm[g.getAttribute("data-wire")];if(!w)return;var p=g.querySelectorAll("path")[1];if(!p)return;var s=pst5(net,w.from),cls="";
  if(s==="Q"){var a=String(w.from).split(".")[0],b=String(w.to).split(".")[0];cls=(d[a]!=null&&d[b]!=null&&d[a]<d[b])?"vacw135r":"vacw135"}
  var cur=p.getAttribute("class")||"";if(cls){if(cur!==cls)p.setAttribute("class",cls)}else if(/vacw135/.test(cur))p.removeAttribute("class")})}
function wbox(c){var sz=sizeOf(c),isP=(c.type==="pad"||c.type==="pad_bel");var pts=[[0,0],[sz.w,0],[0,sz.h],[sz.w,sz.h]];if(isP)pts.push([-8,sz.h+14],[sz.w+8,sz.h+14]);var xs=[],ys=[];pts.forEach(function(p){var r;try{r=portWorld(c,{x:p[0],y:p[1]})}catch(e){r={x:c.x+p[0],y:c.y+p[1]}}xs.push(r.x);ys.push(r.y)});var y1=Math.min.apply(0,ys),y2=Math.max.apply(0,ys);return{x1:Math.min.apply(0,xs),x2:Math.max.apply(0,xs),y1:y1,y2:y2,cy:(y1+y2)/2}}
function drawPad(c,ly,L,tgt){var sz=sizeOf(c),w=sz.w,h=sz.h,key="p"+Math.round(L*40)+"|"+tgt;if(ly.getAttribute("data-k")===key)return;ly.setAttribute("data-k",key);clr(ly);
 var gap=L>=0.5?0:(L>=0?(0.5-L)/0.5*14:14+(-L)*10),held=L>=0.5,wy=h+1+gap,op=(0.15+0.5*Math.max(0,L)).toFixed(2);
 if(L>0.05){if(c.type==="pad")E5("path",{d:"M6,24 Q20,2 34,24 Z",fill:"#00ACC1","fill-opacity":op,stroke:"none"},ly);else E5("ellipse",{cx:w/2,cy:h-3,rx:Math.max(4,w/2-5),ry:3.5,fill:"#00ACC1","fill-opacity":op},ly)}
 if(tgt===1)[0.32,0.68].forEach(function(f){var x=w*f;E5("line",{x1:x,y1:wy.toFixed(1),x2:x,y2:h-9,stroke:"#00ACC1","stroke-width":1.6,"class":"vf135"},ly);E5("path",{d:"M"+(x-3)+","+(h-6)+" L"+x+","+(h-10)+" L"+(x+3)+","+(h-6),fill:"none",stroke:"#00ACC1","stroke-width":1.6},ly)});
 if(L<-0.05||tgt===-1){[0.32,0.68].forEach(function(f){var x=w*f;E5("line",{x1:x,y1:h-9,x2:x,y2:(wy-1).toFixed(1),stroke:"#E53935","stroke-width":1.6,"class":"vf135"},ly)});E5("path",{d:"M-4,"+(h+1)+" L-14,"+(h+8)+" M"+(w+4)+","+(h+1)+" L"+(w+14)+","+(h+8),stroke:"#E53935","stroke-width":1.5,fill:"none","class":"vf135"},ly)}
 E5("rect",{x:-8,y:wy.toFixed(1),width:w+16,height:10,rx:1.5,fill:held?"#B2EBF2":"#CFD8DC",stroke:held?"#00838F":"#78909C","stroke-width":1.2,"data-wp135":"1"},ly);
 for(var i=1;i<5;i++){var hx=-8+i*(w+16)/5;E5("line",{x1:hx,y1:(wy+2).toFixed(1),x2:hx-4,y2:(wy+8).toFixed(1),stroke:held?"#4DD0E1":"#B0BEC5","stroke-width":1},ly)}}
function drawSrc(c,ly,mode){var sz=sizeOf(c),w=sz.w,h=sz.h,t=c.type,key="g"+mode;if(ly.getAttribute("data-k")===key)return;ly.setAttribute("data-k",key);clr(ly);if(mode==="off")return;
 var P1=pp(c,"1"),PV=pp(c,"V"),P3=pp(c,"3");
 if(P1&&t!=="vac_pump")E5("line",{x1:P1.x+2,y1:P1.y,x2:w/2,y2:P1.y,stroke:"#1E88E5","stroke-width":1.8,"class":"vf135"},ly);
 if(mode==="suck"&&PV){var my=PV.y>h/2?h/2+4:h/2-4;E5("line",{x1:PV.x,y1:PV.y,x2:PV.x,y2:my,stroke:"#00ACC1","stroke-width":2,"class":"vf135"},ly)}
 if(mode==="blow"&&PV)E5("line",{x1:PV.x,y1:h/2,x2:PV.x,y2:PV.y,stroke:"#E53935","stroke-width":2,"class":"vf135"},ly);
 if(mode==="suck"&&t!=="vac_pump"){var ex=(P3&&!wired(c,"3"))?P3:(t==="vac_mod"?{x:w,y:10}:null);if(ex)[-5,0,5].forEach(function(d){E5("line",{x1:ex.x+1,y1:ex.y,x2:ex.x+16,y2:ex.y+d*1.4,stroke:"#FB8C00","stroke-width":1.5,"class":"vf135"},ly)})}
 if(t==="vac_pump")E5("circle",{cx:w/2,cy:20,r:19,fill:"none",stroke:"#00ACC1","stroke-width":1.6,"class":"vf135"},ly)}
function drawSw(c,ly,on){var w=sizeOf(c).w,key="s"+(on?1:0);if(ly.getAttribute("data-k")===key)return;ly.setAttribute("data-k",key);clr(ly);E5("circle",{cx:w-4,cy:4,r:5.5,fill:on?"#00E676":"#B0BEC5",stroke:on?"#1B5E20":"#546E7A","stroke-width":1.2,"data-led135":on?"on":"off"},ly);if(on)E5("circle",{cx:w-4,cy:4,r:9,fill:"none",stroke:"#00E676","stroke-width":1.5,"stroke-opacity":0.6},ly)}
function label(wl,c,info){var bb=wbox(c);var key=info.txt+"|"+(info.dial?info.kpa:"")+"|"+Math.round(info.lv*40)+"|"+Math.round(bb.x2)+","+Math.round(bb.cy);var lg=null;for(var i=0;i<wl.childNodes.length;i++){if(wl.childNodes[i].getAttribute("data-vid")===c.id){lg=wl.childNodes[i];break}}
 if(!lg)lg=E5("g",{"data-vid":c.id},wl);lg.setAttribute("data-seen",FR);
 if(lg.getAttribute("data-k")===key)return;lg.setAttribute("data-k",key);clr(lg);
 var x=bb.x2+8,y=bb.cy;
 if(info.dial){var cx=x+14,cy=y;E5("circle",{cx:cx,cy:cy,r:13,fill:"#fff",stroke:"#455A64","stroke-width":1.3},lg);for(var k=0;k<=4;k++){var a=Math.PI*(1-k/4);E5("line",{x1:(cx+Math.cos(a)*9.5).toFixed(1),y1:(cy-Math.sin(a)*9.5).toFixed(1),x2:(cx+Math.cos(a)*13).toFixed(1),y2:(cy-Math.sin(a)*13).toFixed(1),stroke:"#90A4AE","stroke-width":1},lg)}
  var a2=Math.PI*(1-Math.min(100,info.kpa)/100);E5("line",{x1:cx,y1:cy,x2:(cx+Math.cos(a2)*10.5).toFixed(1),y2:(cy-Math.sin(a2)*10.5).toFixed(1),stroke:"#C62828","stroke-width":1.8,"stroke-linecap":"round","data-needle135":String(info.kpa)},lg);E5("circle",{cx:cx,cy:cy,r:1.8,fill:"#37474F"},lg);x=cx+18}
 var tx=E5("text",{x:x,y:y+4,"font-size":11.5,"font-weight":700,"font-family":"Arial, 'Noto Sans TC', sans-serif",fill:info.col,stroke:"#fff","stroke-width":3,"paint-order":"stroke","stroke-linejoin":"round","data-vt135":"1"},lg);tx.textContent=info.txt;
 if(info.bar){var bw=64;E5("rect",{x:x,y:y+8,width:bw,height:5,rx:2.5,fill:"#ECEFF1",stroke:"#CFD8DC","stroke-width":0.6},lg);E5("rect",{x:x,y:y+8,width:(bw*Math.max(0,Math.min(1,Math.abs(info.lv)))).toFixed(1),height:5,rx:2.5,fill:info.lv<0?"#E53935":"#00ACC1"},lg)}}
function update(net,dt){var cv=q5("cv");if(!cv)return;FR++;wiresFx(net);
 var vcs=state.comps.filter(function(c){return VT[c.type]});
 var wl=null;for(var i=cv.childNodes.length-1;i>=0;i--){var n=cv.childNodes[i];if(n.getAttribute&&n.getAttribute("data-vac135w")){wl=n;break}}
 if(!vcs.length){if(wl)wl.parentNode.removeChild(wl);panelUpd(vcs);return}
 if(!wl)wl=E5("g",{"data-vac135w":"1","pointer-events":"none"},cv);else if(wl!==cv.lastElementChild)cv.appendChild(wl);
 vcs.forEach(function(c){var g=compG(c.id);if(!g)return;var t=c.type,s=pst5(net,c.id+"."+VT[t]),isP=(t==="pad"||t==="pad_bel");
  var tgt=s==="Q"?1:((s==="P"&&isP)?-1:0);
  var L=VL[c.id]||0;if(dt>0){var tau=Math.abs(tgt)>Math.abs(L)?0.35:0.22;L+=(tgt-L)*(1-Math.exp(-dt/tau))}if(Math.abs(L-tgt)<0.02)L=tgt;VL[c.id]=L;
  hideStatic(g,t);var ly=layer(g),kp=Math.round(80*Math.max(0,L)),info;
  if(isP){drawPad(c,ly,L,tgt);
   if(tgt===-1||L<-0.05)info={txt:"破壞噴氣・工件推離",col:"#C62828"};
   else if(tgt===1&&L>=0.85)info={txt:"吸住工件 -"+kp+" kPa",col:"#00838F"};
   else if(tgt===1)info={txt:"吸附中… -"+kp+" kPa",col:"#00838F"};
   else if(L>0.05)info={txt:"釋放中 -"+kp+" kPa",col:"#607D8B"};
   else info={txt:"未吸附（工件放開）",col:"#90A4AE"};info.bar=1}
  else if(t==="vac_sw"){var on=kp>=50;drawSw(c,ly,on);info={txt:(on?"● ON ":"○ OFF ")+"-"+kp+" kPa（設定 -50）",col:on?"#2E7D32":"#78909C",bar:1}}
  else if(t==="vac_gauge"){if(ly.getAttribute("data-k")!=="gg"){ly.setAttribute("data-k","gg");clr(ly)}info={txt:"-"+kp+" kPa",col:kp>0?"#00838F":"#78909C",dial:1}}
  else{var sup=t==="vac_pump"?"P":pst5(net,c.id+".1"),vs=t==="vac_mod"?vstate5(c):"";
   var mode=t==="vac_pump"?"suck":(sup!=="P"?"off":(t==="vac_mod"?(vs==="a"?"suck":(vs==="b"?"blow":"off")):"suck"));
   drawSrc(c,ly,mode);
   info=mode==="suck"?{txt:t==="vac_pump"?"真空泵運轉中":"真空產生中（吸氣）",col:"#00838F"}:(mode==="blow"?{txt:"破壞（噴氣）",col:"#C62828"}:{txt:t==="vac_mod"?"待機（未吸）":"停止（無供氣）",col:"#90A4AE"})}
  info.lv=L;info.kpa=kp;label(wl,c,info)});
 [].slice.call(wl.childNodes).forEach(function(n){if(n.getAttribute("data-seen")!==String(FR))wl.removeChild(n)});
 panelUpd(vcs)}
function panelUpd(vcs){var now=Date.now();if(now-lastPanel<150)return;lastPanel=now;var pnl=q5("simpanel");if(!pnl)return;var list=vcs.filter(function(c){return c.type==="pad"||c.type==="pad_bel"||c.type==="vac_gauge"||c.type==="vac_sw"});var box=q5("vac135");
 if(!list.length){if(box)box.parentNode.removeChild(box);return}
 if(!box){box=document.createElement("div");box.id="vac135";pnl.appendChild(box)}
 var h='<h4>真空監視（真空度／吸附狀態）</h4>';list.forEach(function(c){var L=VL[c.id]||0,kp=Math.round(80*Math.max(0,L)),s;
  if(c.type==="vac_sw")s=kp>=50?'<span style="color:#2E7D32">ON</span>':"OFF";else if(c.type==="vac_gauge")s="";else s=L<-0.05?'<span style="color:#C62828">破壞</span>':(L>=0.85?'<span style="color:#00838F">吸住</span>':(L>0.05?"建立中":"未吸"));
  h+='<div class="vr" data-vr="'+c.id+'"><b>'+esc(nmOf(c))+'</b><div class="bar"><i class="'+(L<0?"neg":"")+'" style="width:'+Math.round(Math.min(1,Math.abs(L))*100)+'%"></i></div><span class="vv">-'+kp+' kPa '+s+'</span></div>'});
 if(box.__h!==h){box.innerHTML=h;box.__h=h}}
function cleanup(){lastT=0;VL={};var cv=q5("cv");if(cv)[].forEach.call(cv.querySelectorAll("[data-vac135],[data-vac135w]"),function(e){e.parentNode&&e.parentNode.removeChild(e)});[].forEach.call(document.querySelectorAll("path.vacw135,path.vacw135r"),function(p){p.removeAttribute("class")});var vp=q5("vac135");if(vp)vp.parentNode.removeChild(vp)}
function frame(ts){raf=0;var S=SIMO();if(!S||!S.on){cleanup();return}
 var dt=lastT?Math.min(0.1,(ts-lastT)/1000):0;lastT=ts;
 if(S.net){try{update(S.net,dt*(S.speed||1))}catch(e){if(!frame.err){frame.err=1;console.warn("vac135",e)}}}
 raf=requestAnimationFrame(frame)}
function ensure(){var S=SIMO();if(S&&S.on&&!raf){lastT=0;raf=requestAnimationFrame(frame)}}
setInterval(ensure,200);
window.__vac135={level:function(id){return VL[id]},levels:function(){return VL},step:function(dt){var S=SIMO();if(S&&S.on&&S.net)update(S.net,dt)}};
})();

