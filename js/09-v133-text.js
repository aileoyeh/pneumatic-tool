
/* ===== v1.33: upright text on rotated / mirrored parts, module thumbnails ===== */
(function(){
/* 1. keep every text inside a rotated or mirrored part readable */
function upr(){var cvE=document.getElementById("cv");if(!cvE||!cvE.getScreenCTM)return;var Ri0=null;var RiG=function(){if(!Ri0){var R=cvE.getScreenCTM();if(!R)throw new Error("noctm");Ri0=new DOMMatrix([R.a,R.b,R.c,R.d,R.e,R.f]).inverse()}return Ri0};
 state.comps.forEach(function(c){if(!c.rot&&!c.mir)return;var g=cvE.querySelector('g[data-comp="'+c.id+'"]');if(!g)return;
  [].forEach.call(g.querySelectorAll("text"),function(t){try{var rm=__relM(t,cvE),M;if(rm)M=new DOMMatrix(rm);else{var S=t.getScreenCTM();if(!S)return;M=RiG().multiply(new DOMMatrix([S.a,S.b,S.c,S.d,S.e,S.f]))}var k=Math.hypot(M.a,M.b)||1;
   if(M.a/k>0.999&&Math.abs(M.b/k)<1e-3&&Math.abs(M.c/k)<1e-3&&M.d/k>0.999)return;
   var rp=__relM(t.parentNode,cvE),P;if(rp)P=new DOMMatrix(rp);else{var Ps=t.parentNode.getScreenCTM();P=RiG().multiply(new DOMMatrix([Ps.a,Ps.b,Ps.c,Ps.d,Ps.e,Ps.f]))}var cm=t.transform.baseVal.consolidate();var O=cm?new DOMMatrix([cm.matrix.a,cm.matrix.b,cm.matrix.c,cm.matrix.d,cm.matrix.e,cm.matrix.f]):new DOMMatrix();
   var bb=t.getBBox();var q=O.transformPoint(new DOMPoint(bb.x+bb.width/2,bb.y+bb.height/2));
   var PL=new DOMMatrix([P.a,P.b,P.c,P.d,0,0]),OL=new DOMMatrix([O.a,O.b,O.c,O.d,0,0]);var Lf=PL.inverse().multiply(OL.inverse());var kk=Math.hypot(Lf.a,Lf.b)||1;Lf=new DOMMatrix([Lf.a*k*k/kk/k,Lf.b*k*k/kk/k,Lf.c*k*k/kk/k,Lf.d*k*k/kk/k,0,0]);
   var F=new DOMMatrix().translate(q.x,q.y).multiply(Lf).translate(-q.x,-q.y);var N=F.multiply(O);
   t.setAttribute("transform","matrix("+[N.a,N.b,N.c,N.d,N.e,N.f].map(function(v){return Math.round(v*1e4)/1e4}).join(",")+")");t.setAttribute("data-upr133","1")}catch(e){}})})}
window.__upr133=upr;
var pend=false;function sch(ms){if(pend||window.__fast170||(ms&&ms.every(function(m){return m.target.id==="ov170"})))return;pend=true;Promise.resolve().then(function(){pend=false;upr()})}
try{new MutationObserver(sch).observe(document.getElementById("cv"),{childList:true,subtree:true})}catch(e){}
var _r=window.render;window.render=function(){var r=_r.apply(this,arguments);try{upr()}catch(e){}return r};
/* 2. thumbnail of a saved module */
var NS="http://www.w3.org/2000/svg";function E(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function ppos(c,id){var sz=sizeOf(c);var p=portsOf(c).filter(function(q){return q.id===id})[0];if(!p)return{x:c.x+sz.w/2,y:c.y+sz.h/2};var x=p.x,y=p.y;if(c.mir)x=sz.w-x;if(c.rot){var a=c.rot*Math.PI/180,cx=sz.w/2,cy=sz.h/2,dx=x-cx,dy=y-cy;x=cx+dx*Math.cos(a)-dy*Math.sin(a);y=cy+dx*Math.sin(a)+dy*Math.cos(a)}return{x:c.x+x,y:c.y+y}}
function tapPos(c,tid){var t=(c.props.taps||[]).filter(function(q){return q.id===tid})[0];if(!t)return null;return{x:c.x+t.dx,y:c.y+ISLY(c)[t.line||0]}}
window.__umThumb133=function(m){var d=m&&m.data||{comps:[]};var x1=1e9,y1=1e9,x2=-1e9,y2=-1e9,by={};
 var svg=E("svg",{"class":"umthumb",width:"100%",height:58,preserveAspectRatio:"xMidYMid meet"});
 d.comps.forEach(function(c){by[c.id]=c;try{var sz=sizeOf(c);var r=c.rot===90||c.rot===270;var w=r?sz.h:sz.w,h=r?sz.w:sz.h,cx=c.x+sz.w/2,cy=c.y+sz.h/2;x1=Math.min(x1,cx-w/2);y1=Math.min(y1,cy-h/2);x2=Math.max(x2,cx+w/2);y2=Math.max(y2,cy+h/2)}catch(e){}});
 if(x1>x2){x1=0;y1=0;x2=100;y2=50}svg.setAttribute("viewBox",(x1-8)+" "+(y1-8)+" "+(x2-x1+16)+" "+(y2-y1+16));
 var pr=function(r){var a=String(r).split("."),c=by[a[0]];if(!c)return null;if(c.type==="island"&&/^t/.test(a[1])){var tp=tapPos(c,a[1]);if(tp)return tp}try{return ppos(c,a[1])}catch(e){return null}};
 (d.wires||[]).forEach(function(w){var a=pr(w.from),b=pr(w.to);if(!a||!b)return;var my=(a.y+b.y)/2;E("path",{d:"M"+a.x+","+a.y+" V"+my+" H"+b.x+" V"+b.y,fill:"none",stroke:"#1E88E5","stroke-width":2},svg)});
 d.comps.forEach(function(c){try{var sz=sizeOf(c);var tr="translate("+c.x+","+c.y+")";if(c.rot)tr+=" rotate("+c.rot+" "+(sz.w/2)+" "+(sz.h/2)+")";if(c.mir)tr+=" translate("+sz.w+",0) scale(-1,1)";var g=E("g",{transform:tr},svg);SYM[c.type].draw(g,JSON.parse(JSON.stringify(c)))}catch(e){}});
 [].forEach.call(svg.querySelectorAll("text"),function(t){t.remove()});return svg};
var st=document.createElement("style");st.textContent="#pal-um-grid .um svg.umthumb{display:block;background:#fff;border:1px solid #E3E7EC;border-radius:4px;margin-bottom:4px;pointer-events:none}";document.head.appendChild(st);
try{window.__um131.rebuild()}catch(e){}
})();
/* 3. island exhaust lines follow what the valves are connected to (valve 3/5 => exhaust line) */
(function(){function isV(c){try{if(!c||c.type==="island")return false;var ids=portsOf(c).map(function(p){return p.id});return ids.indexOf("1")>=0&&(ids.indexOf("3")>=0||ids.indexOf("5")>=0)&&(ids.indexOf("2")>=0||ids.indexOf("4")>=0)}catch(e){return false}}
window.__islVent133=function(c,Ls){var info=Ls.map(function(){return{e:0,s:0}});var tl={};(c.props.taps||[]).forEach(function(t){tl[t.id]=t.line||0});
 function mark(li,port){if(port==="3"||port==="5")info[li].e=1;else if(port==="1")info[li].s=1}
 Ls.forEach(function(L,li){L.forEach(function(r){var a=String(r).split(".");if(a[0]!==c.id&&isV(findComp(a[0])))mark(li,a[1])})});
 state.wires.forEach(function(w){[[w.from,w.to],[w.to,w.from]].forEach(function(pr){var a=String(pr[0]).split("."),b=String(pr[1]).split(".");if(a[0]!==c.id||!(a[1] in tl))return;if(isV(findComp(b[0])))mark(tl[a[1]],b[1])})});
 var hasS=info.some(function(x){return x.s});var out=[];Ls.forEach(function(L,li){var v=info[li].e?1:(info[li].s?0:(hasS?1:(li>0?1:0)));if(v)out.push(L[0])});window.__lastVent133=out;return out};
})();

