
/* ===== v1.30: hop marks / tap line by valve port / toolbar / no brackets / air cut ===== */
(function(){
var NS="http://www.w3.org/2000/svg";
function E(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function toast9(m){try{if(window.__toast)window.__toast(m)}catch(e){}}
var LN={"1":1,"3":0,"5":2};
function isV(c){try{if(!c||c.type==="island")return false;var ids=portsOf(c).map(function(p){return p.id});return ids.indexOf("1")>=0&&(ids.indexOf("3")>=0||ids.indexOf("5")>=0)&&(ids.indexOf("2")>=0||ids.indexOf("4")>=0)}catch(e){return false}}
window.__tapLine130=function(ref,def){try{if(!ref)return def;var a=String(ref).split(".");var c=findComp(a[0]);if(!isV(c)||!(a[1] in LN))return def;var l=ISLLN(c,a[1]);if(l<0)return def;if(a[1]!=="1"&&def>0)return def;if(l!==def)toast9("\u95a5 "+a[1]+" \u53e3\u5df2\u81ea\u52d5\u63a5\u5230\u95a5\u5cf6 "+["1","3","5"][l]+" \u7dda");return l}catch(e){return def}};
var fixedOnce=false;
function fixTaps(){var n=0;state.wires.forEach(function(w){[[w.from,w.to],[w.to,w.from]].forEach(function(pr){var a=String(pr[0]).split("."),b=String(pr[1]).split(".");var v=findComp(a[0]),is=findComp(b[0]);if(!isV(v)||!is||is.type!=="island"||!(a[1] in LN))return;var tp=(is.props.taps||[]).filter(function(t){return t.id===b[1]})[0];var want=ISLLN(v,a[1]);if(tp&&want>=0&&(a[1]==="1"?tp.line!==0:tp.line===0)){tp.line=want;n++}})});if(n&&!fixedOnce){fixedOnce=true;setTimeout(function(){toast9("\u5df2\u6821\u6b63 "+n+" \u689d\u63a5\u932f\u95a5\u5cf6\u7dda\u7684\u7ba1\u8def 3/5 \u53e3\u2192\u6392\u6c23\u7dda")},50)}}
function hops(){var lay=document.getElementById("drawing");if(!lay)return;var old=lay.querySelector("[data-hop130]");if(old)old.remove();var isl=state.comps.filter(function(c){return c.type==="island"&&!((c.rot||0)%360)&&!c.mir});if(!isl.length)return;var g=E("g",{"data-hop130":"1","pointer-events":"none"},lay);
 state.wires.forEach(function(w){var p=w._pts;if(!p)return;var we=lay.querySelector('[data-wire="'+w.id+'"] path');var col=we?(we.getAttribute("stroke")||"#111"):"#111",sw=we?(parseFloat(we.getAttribute("stroke-width"))||1.6):1.6;var da=we?we.getAttribute("stroke-dasharray"):null;
  for(var i=0;i<p.length-1;i++){var x=p[i][0];if(Math.abs(p[i+1][0]-x)>.5)continue;var y1=Math.min(p[i][1],p[i+1][1]),y2=Math.max(p[i][1],p[i+1][1]);isl.forEach(function(c){var W=24+(c.props.stations||4)*ISP(c);if(x<=c.x+1||x>=c.x+W-1)return;ISLY(c).forEach(function(ly){var y=c.y+ly;if(y<=y1+5||y>=y2-5)return;E("line",{x1:x,y1:y-6,x2:x,y2:y+6,stroke:"#fff","stroke-width":sw+3},g);E("line",{x1:x-5,y1:y,x2:x+5,y2:y,stroke:"#111","stroke-width":1.4},g);var a={d:"M"+x+","+(y-6)+" A6,6 0 0 1 "+x+","+(y+6),fill:"none",stroke:col,"stroke-width":sw};if(da)a["stroke-dasharray"]=da;E("path",a,g)})})}})}
var css=".toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;background:linear-gradient(180deg,#FFFFFF,#F6F8FB);border:1px solid #E3E8EF;border-radius:12px;padding:8px 10px;box-shadow:0 1px 3px rgba(16,24,40,.06)}"+
".toolbar .btn{display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 12px;border:1px solid #E1E6ED;background:#fff;border-radius:8px;font-size:13px;color:#2C3440;box-shadow:0 1px 0 rgba(16,24,40,.03);transition:background .12s,border-color .12s,color .12s;cursor:pointer}"+
".toolbar .btn:hover{background:#EEF5FD;border-color:#9CC3EE;color:#1F5FA8}.toolbar .btn:active{transform:translateY(1px)}"+
".toolbar .btn.on,.toolbar .btn.active{background:#1D66AD;border-color:#1D66AD;color:#fff}"+
".toolbar .btn .ic130{font-size:14px;line-height:1;opacity:.85}"+
".toolbar .sp,.toolbar .sep130{display:inline-block;width:1px;height:22px;background:#DDE3EA;margin:0 4px;flex:none}"+
".toolbar .grp130{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:10px;background:#F1F4F8;border:1px solid #E6EAF0}"+
".toolbar .grp130 .btn{border-color:transparent;background:transparent;box-shadow:none}.toolbar .grp130 .btn:hover{background:#fff;border-color:#D5E3F3}"+
".toolbar .grp130 .btn.on,.toolbar .grp130 .btn.active{background:#1D66AD;color:#fff}"+
".toolbar [id^=b-sim]{background:linear-gradient(180deg,#F05A5F,#D93F44)!important;border-color:#D93F44!important;color:#fff!important;font-weight:700;box-shadow:0 2px 6px rgba(217,63,68,.3)!important}"+
".toolbar #b-ovl{background:#FFF7EB;border-color:#F5C27A;color:#A15C00}"+
".toolbar #zl{font-weight:600;color:#4A5563;min-width:42px;text-align:center}";
var st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
var IC={};
function tb(){var t=document.querySelector(".toolbar");if(!t||t.getAttribute("data-v130"))return;t.setAttribute("data-v130","1");Object.keys(IC).forEach(function(id){var b=document.getElementById(id);if(b&&!b.querySelector(".ic130")){var s=document.createElement("span");s.className="ic130";s.textContent=IC[id];b.insertBefore(s,b.firstChild)}});
 function grp(ids){var bs=ids.map(function(i){return document.getElementById(i)}).filter(Boolean);if(bs.length<2)return;var g=document.createElement("span");g.className="grp130";bs[0].parentNode.insertBefore(g,bs[0]);bs.forEach(function(b){g.appendChild(b)})}
 grp(["b-sel170","b-pan170","b-wire"]);grp(["b-rot","b-mir","b-del"]);grp(["b-undo","b-redo"]);grp(["b-group","b-ann-rect","b-ann-line","b-ann-call","b-ann-note"]);grp(["b-png","b-svg","b-print"]);grp(["b-zo","zl","b-zi","b-fit"]);
 ["b-ann-rect","b-ovl"].forEach(function(id){var b=document.getElementById(id);var tg=b&&(b.parentNode.className==="grp130"?b.parentNode:b);if(tg&&!(tg.previousElementSibling&&/sp|sep130/.test(tg.previousElementSibling.className))){var s=document.createElement("span");s.className="sep130";tg.parentNode.insertBefore(s,tg)}})}
var RX=/\s*[(\uff08][^()\uff08\uff09]*[)\uff09]/g;
function strip(){var p=document.getElementById("palette");if(!p)return;var w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT,null);var n;while(n=w.nextNode()){var v=n.nodeValue.replace(RX,"");if(v!==n.nodeValue)n.nodeValue=v}}
function cutBtn(){var S=window.__sim;var sq=document.getElementById("sim-seq");if(!S||!sq)return;var b=document.getElementById("b-cut130");if(!b){b=document.createElement("button");b.id="b-cut130";b.type="button";b.style.cssText="margin:4px 0 4px 6px;padding:4px 10px;border-radius:6px;cursor:pointer;font-size:12px;font-weight:600;border:1px solid #E5484D";b.title="\u6a21\u64ec\u95dc\u9589\u4e3b\u6c23\u6e90";b.addEventListener("click",function(){if(!S.S.on)S.start();S.S.cut=!S.S.cut;try{render()}catch(e){}toast9(S.S.cut?"\u5df2\u65b7\u6c23":"\u5df2\u6062\u5fa9\u4f9b\u6c23")});var a=document.getElementById("b-auto129")||sq;a.parentNode.insertBefore(b,a.nextSibling)}if(!S.S.on)S.S.cut=false;b.textContent=S.S.cut?"\u6062\u5fa9\u4f9b\u6c23":"\u65b7\u6c23";b.style.background=S.S.cut?"#E5484D":"#FFF0F0";b.style.color=S.S.cut?"#fff":"#C62828"}
var _r=window.render;window.render=function(){try{fixTaps()}catch(e){}var r=_r.apply(this,arguments);try{tb();strip();cutBtn()}catch(e){}return r};
try{var pal=document.getElementById("palette");if(pal)new MutationObserver(function(){strip()}).observe(pal,{childList:true,subtree:true,characterData:true})}catch(e){}
window.__v130={fixTaps:fixTaps,hops:hops};
try{render()}catch(e){}
})();

