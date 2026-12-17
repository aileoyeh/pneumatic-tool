
/* ===== v1.32: valve -> island wiring lands on the correct line, straight drop ===== */
(function(){
var LN={"1":1,"3":0,"5":2},LY=[6,33,60];
function isV(c){try{if(!c||c.type==="island")return false;var ids=portsOf(c).map(function(p){return p.id});return ids.indexOf("1")>=0&&(ids.indexOf("3")>=0||ids.indexOf("5")>=0)&&(ids.indexOf("2")>=0||ids.indexOf("4")>=0)}catch(e){return false}}
function vport(ref){if(!ref)return null;var a=String(ref).split(".");var c=findComp(a[0]);if(!isV(c)||!(a[1] in LN))return null;var p=portPos(ref);return p?{line:ISLLN(c,a[1]),x:p.x,y:p.y}:null}
function W(c){return 24+(c.props.stations||4)*ISP(c)}
/* aligned local x: drop straight under the valve port when close */
window.__alignTap132=function(c,ref,lx){var v=vport(ref);if(!v)return snap(lx);var px=v.x-c.x;if(px>3&&px<W(c)-3&&Math.abs(px-lx)<90)return Math.round(px);return snap(lx)};
window.__hitIsl132=function(w,ref){var r=null;state.comps.forEach(function(c){if(r||c.type!=="island"||c.rot||c.mir)return;var lx=w.x-c.x,ly=w.y-c.y;if(lx>3&&lx<W(c)-3&&ly>-14&&ly<80){var LY=ISLY(c);var v=vport(ref);var bl=0;for(var i=1;i<3;i++)if(Math.abs(ly-LY[i])<Math.abs(ly-LY[bl]))bl=i;if(v)bl=v.line;r={c:c,lx:window.__alignTap132(c,ref,lx),ly:LY[bl],line:bl}}});return r};
window.__hiAdj132=function(c,hi,ref){var v=vport(ref);if(!v)return hi;var lx=window.__alignTap132(c,ref,hi.x-c.x);return{x:c.x+lx,y:c.y+ISLY(c)[v.line]}};
/* line has priority over a nearby port unless the pointer is right on the port */
window.__islPref131=function(w,nph){try{var pp=portPos(nph.ref);var dp=pp?Math.hypot(pp.x-w.x,pp.y-w.y):99;if(dp<7)return false;var hit=false;state.comps.forEach(function(c){if(c.type!=="island"||c.rot||c.mir)return;var lx=w.x-c.x,ly=w.y-c.y;if(lx>3&&lx<W(c)-3)ISLY(c).forEach(function(l){if(Math.abs(ly-l)<10)hit=true})});return hit}catch(e){return false}};
})();

