
/* ===== v1.29：拉線自動分開・虛擬氣源・閥島 3 倍站距・端件跟隨・附件細字・自動往復 ===== */
(function(){
var NS="http://www.w3.org/2000/svg";
function E(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function toast9(m){try{if(window.__toast)window.__toast(m);else if(typeof toast==="function")toast(m)}catch(e){}}
/* --- 閥島站距：舊圖保持 30，新閥島預設 75（2.5 倍） --- */
function markLegacy(o){try{((o&&o.comps)||[]).forEach(function(c){if(c.type==="island"){c.props=c.props||{};if(!c.props.pitch)c.props.pitch=30}})}catch(e){}}
var _mig=window.migrate;if(typeof _mig==="function"){window.migrate=function(o){var r=_mig.apply(this,arguments);markLegacy(r||o);return r}}
markLegacy(state);
var _add=window.addComp;if(typeof _add==="function"){window.addComp=function(type){var n0=state.comps.length;var r=_add.apply(this,arguments);if(type==="island"){for(var i=n0;i<state.comps.length;i++){var c=state.comps[i];if(c.type==="island"&&!c.props.pitch)c.props.pitch=225}try{render()}catch(e){}}return r}}
/* --- 拉線自動分開 --- */
var _wp=window.wirePts,SIG="",CACHE={},PORTS=null,BOXES=null;
function sig(){var s=[];state.comps.forEach(function(c){s.push(c.id,c.type,c.x,c.y,c.rot||0,c.mir||0,c.props.stations||"",c.props.pitch||"",c.props.lblOfs?JSON.stringify(c.props.lblOfs):"")});state.wires.forEach(function(w){s.push(w.id,w.from,w.to,w.route?JSON.stringify(w.route):"")});return s.join("|")}
var SNAP=[];/* v1.6.3：逐值比對上次的快照，不再每條管線都把整張圖組成字串 */
function sigWalk(f){f(ghostComp());state.comps.forEach(function(c){var pr=c.props||{};f(c.id);f(c.type);f(c.x);f(c.y);f(c.rot||0);f(c.mir||0);f(pr.stations||"");f(pr.pitch||"");var lo=pr.lblOfs;if(lo){f("L");for(var k in lo){f(k);var v=lo[k];if(v&&typeof v==="object"){f("[");for(var j in v){f(j);f(v[j])}f("]")}else f(v)}}f("|")});state.wires.forEach(function(w){f(w.id);f(w.from);f(w.to);var r=w.route;if(r){f("R");for(var i=0;i<r.length;i++){var q=r[i];if(q&&typeof q==="object"){f("{");for(var k in q){f(k);f(q[k])}f("}")}else f(q)}}f("|")})}
function prep(){var i=0,ok=true;sigWalk(function(v){if(ok){var o=SNAP[i];if(!(o===v||(o!==o&&v!==v)))ok=false}i++});if(ok&&i===SNAP.length)return;var ns=[];sigWalk(function(v){ns.push(v)});SNAP=ns;SIG="";CACHE={};PORTS=null;BOXES=null}
function ports(){if(PORTS)return PORTS;PORTS=[];var gh=ghostComp();state.comps.forEach(function(c){if(c.id===gh)return;try{portsOf(c).forEach(function(p){var q=portPos(c.id+"."+p.id);if(q)PORTS.push({x:q.x,y:q.y})})}catch(e){}});return PORTS}
function boxes(){if(BOXES)return BOXES;BOXES=[];var gh=ghostComp();state.comps.forEach(function(c){if(c.id===gh||c.type==="island"||c.type==="note")return;try{var sz=sizeOf(c),r=(((c.rot||0)%360)+360)%360,w=sz.w,h=sz.h;BOXES.push((r===90||r===270)?{x:c.x+w/2-h/2,y:c.y+h/2-w/2,w:h,h:w}:{x:c.x,y:c.y,w:w,h:h})}catch(e){}});return BOXES}
function segs(p){var s=[];for(var i=0;i<p.length-1;i++){var a=p[i],b=p[i+1];if(Math.abs(a[0]-b[0])<.5&&Math.abs(a[1]-b[1])<.5)continue;s.push([a[0],a[1],b[0],b[1]])}return s}
function ov(s,t){var sh=Math.abs(s[1]-s[3])<.5,th=Math.abs(t[1]-t[3])<.5,sv=Math.abs(s[0]-s[2])<.5,tv=Math.abs(t[0]-t[2])<.5,a,b;
 if(sh&&th&&Math.abs(s[1]-t[1])<5){a=Math.max(Math.min(s[0],s[2]),Math.min(t[0],t[2]));b=Math.min(Math.max(s[0],s[2]),Math.max(t[0],t[2]));return b-a>4?b-a:0}
 if(sv&&tv&&Math.abs(s[0]-t[0])<5){a=Math.max(Math.min(s[1],s[3]),Math.min(t[1],t[3]));b=Math.min(Math.max(s[1],s[3]),Math.max(t[1],t[3]));return b-a>4?b-a:0}return 0}
function onSeg(p,s){if(Math.abs(s[1]-s[3])<.5)return Math.abs(p.y-s[1])<3&&p.x>Math.min(s[0],s[2])+3&&p.x<Math.max(s[0],s[2])-3;return Math.abs(p.x-s[0])<3&&p.y>Math.min(s[1],s[3])+3&&p.y<Math.max(s[1],s[3])-3}
function crossBox(s,b){var x1=Math.min(s[0],s[2]),x2=Math.max(s[0],s[2]),y1=Math.min(s[1],s[3]),y2=Math.max(s[1],s[3]);return x2>b.x+3&&x1<b.x+b.w-3&&y2>b.y+3&&y1<b.y+b.h-3}
function evalP(pts,prev,P1,P2){var ss=segs(pts),o=0,pp=0,bx=0,len=0,PS=ports(),BX=boxes();ss.forEach(function(s){len+=Math.abs(s[2]-s[0])+Math.abs(s[3]-s[1]);prev.forEach(function(t){o+=ov(s,t)});PS.forEach(function(p){if(Math.abs(p.x-P1[0])+Math.abs(p.y-P1[1])<3||Math.abs(p.x-P2[0])+Math.abs(p.y-P2[1])<3)return;if(onSeg(p,s))pp++});BX.forEach(function(b){if(crossBox(s,b))bx++})});return{o:o,p:pp,c:o*10+pp*150+bx*60+len*0.05+ss.length*4}}
function sep(w,base){if(!base||(w.route&&w.route.length)||base.length!==4||w.hose)return base;var idx=state.wires.indexOf(w);if(idx<0)return base;var prev=[];for(var j=0;j<idx;j++){var q=state.wires[j]._pts;if(q)segs(q).forEach(function(s){prev.push(s)})}
 var P1=base[0],P2=base[3],mx=base[1][0];var b0=evalP(base,prev,P1,P2);if(!b0.o&&!b0.p)return base;
 var best=base,bc=b0.c;function tr(p){var e=evalP(p,prev,P1,P2);if(e.c<bc-0.01){bc=e.c;best=p}}
 var DX=[0,10,-10,20,-20,30,-30,45,-45,60,-60],DY=[-14,14,-24,24,-36,36,-50,50];
 DX.forEach(function(dx){var m=mx+dx;tr([P1,[m,P1[1]],[m,P2[1]],P2]);DY.forEach(function(d){tr([P1,[m,P1[1]],[m,P2[1]+d],[P2[0],P2[1]+d],P2]);tr([P1,[P1[0],P1[1]+d],[m,P1[1]+d],[m,P2[1]],P2])})});
 if(evalP(best,prev,P1,P2).o>0){[-14,14,-24,24].forEach(function(d1){[-14,14,-24,24,-36,36].forEach(function(d2){[0,10,-10,20,-20].forEach(function(dx){var m=mx+dx;tr([P1,[P1[0],P1[1]+d1],[m,P1[1]+d1],[m,P2[1]+d2],[P2[0],P2[1]+d2],P2])})})})}
 return best.map(function(a){return[a[0],a[1]]})}
window.wirePts=function(w){prep();var k=w.id;if(k&&CACHE[k])return CACHE[k].map(function(a){return a.slice()});var b=_wp(w),r;try{r=sep(w,b)}catch(e){r=b}if(r&&k)CACHE[k]=r.map(function(a){return a.slice()});return r};
/* --- 閥島端件跟隨（站數/站距改變時） --- */
function dockFollow(){(state.docks||[]).forEach(function(d){var A=String(d.a).split("."),B=String(d.b).split(".");var ca=findComp(A[0]),cb=findComp(B[0]);if(!ca||!cb)return;var isl,op,oth;if(cb.type==="island"&&ca.type!=="island"){isl=d.b;op=d.a;oth=ca}else if(ca.type==="island"&&cb.type!=="island"){isl=d.a;op=d.b;oth=cb}else return;var p=portPos(isl),q=portPos(op);if(!p||!q)return;var dx=p.x-q.x,dy=p.y-q.y;if((Math.abs(dx)>0.5||Math.abs(dy)>0.5)&&Math.abs(dx)<2000&&Math.abs(dy)<200){oth.x+=dx;oth.y+=dy}})}
/* --- 自動往復（未輸入動作順序時） --- */
window.__autoSeq129=function(){var S=window.__sim;if(!S)return"";var lb=S.labels();var conn={};state.wires.forEach(function(w){conn[String(w.from).split(".")[0]]=1;conn[String(w.to).split(".")[0]]=1});(state.docks||[]).forEach(function(d){conn[String(d.a).split(".")[0]]=1;conn[String(d.b).split(".")[0]]=1});
 var acts=state.comps.filter(function(c){return lb[c.id]&&conn[c.id]});if(!acts.length)return"";acts.sort(function(a,b){return(a.x-b.x)||(a.y-b.y)});var tg=[];acts.forEach(function(c){if(tg.indexOf(lb[c.id])<0)tg.push(lb[c.id])});
 return tg.map(function(t){return t+"+"}).concat(tg.slice().reverse().map(function(t){return t+"-"})).join(" ")};
function addAutoBtn(){var sq=document.getElementById("sim-seq");if(!sq||document.getElementById("b-auto129"))return;var b=document.createElement("button");b.id="b-auto129";b.type="button";b.textContent="自動往復";b.title="依迴路中的致動器自動產生往復順序並連續循環（單線圈/雙線圈皆可）";b.style.cssText="margin:4px 0;padding:4px 10px;border:1px solid #1D66AD;background:#EAF3FC;color:#1F5FA8;border-radius:6px;cursor:pointer;font-size:12px;font-weight:600";
 b.addEventListener("click",function(){var S=window.__sim;if(!S)return;var au=window.__autoSeq129();if(!au){toast9("找不到已接管路的致動器");return}sq.value=au;try{state.meta=state.meta||{};state.meta.simSeq=au}catch(e){}if(!S.S.on)S.start();try{S.run("loop")}catch(e){}toast9("自動往復："+au)});sq.parentNode.insertBefore(b,sq.nextSibling)}
/* --- 渲染後處理 --- */
var vShown=false;
var FONT='"Microsoft JhengHei Light","Microsoft JhengHei UI Light","Microsoft JhengHei","Noto Sans TC","PingFang TC",sans-serif';
function post129(){var cvE=document.getElementById("cv");if(!cvE)return;var S=window.__sim,simOn=!!(S&&S.S.on);
 [].forEach.call(cvE.querySelectorAll("[data-lblk]"),function(e){if(!/^a\d+$/.test(e.getAttribute("data-lblk")||""))return;var ts=e.tagName.toLowerCase()==="text"?[e]:[].slice.call(e.querySelectorAll("text"));ts.forEach(function(t){t.setAttribute("font-weight","300");t.setAttribute("fill","#6B6B6B");t.setAttribute("font-family",FONT);t.setAttribute("letter-spacing","0.2")})});
 document.body.classList.toggle("sim129",simOn);
 if(simOn&&S.S.virt&&!vShown){vShown=true;toast9("未接氣源：已自動以虛擬氣源（各閥 1 口）模擬")}if(!simOn)vShown=false;addAutoBtn()}
var st=document.createElement("style");st.textContent="body.sim129 [data-ann]{pointer-events:none!important}";document.head.appendChild(st);
var _r=window.render;window.render=function(){try{prep();dockFollow()}catch(e){}var r=_r.apply(this,arguments);try{post129()}catch(e){console.warn("v129 post",e)}return r};
window.__v129={sep:sep,autoSeq:window.__autoSeq129,dockFollow:dockFollow,evalP:evalP};
try{render()}catch(e){}
})();

