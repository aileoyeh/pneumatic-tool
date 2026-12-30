
"use strict";
/* ================= state ================= */
var state={schemaVersion:2,meta:{name:"",dwg:"",ver:"",by:"",date:""},comps:[],wires:[],buses:[],groups:[],notes:[],docks:[]};
var sel=null, wiring=null, uiMode="", seq=1;
function __exposeState(){try{window.__sel=sel;window.__wiring=wiring;window.__uiMode=uiMode;window.__hoverPort=hoverPort;window.__selMulti=selMulti;window.__hoverIsl=hoverIsl;}catch(e){}}

var selMulti=null,clipboard=null,spaceDown=false,hoverPort=null,hoverIsl=null,exportMode=null,lastClick={x:0,y:0,t:0,idx:0,targets:[]};
function __segd(px,py,x1,y1,x2,y2){var dx=x2-x1,dy=y2-y1,L2=dx*dx+dy*dy;var t7=L2?Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/L2)):0;return Math.hypot(px-(x1+t7*dx),py-(y1+t7*dy))}
var __lsMem={};
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return Object.prototype.hasOwnProperty.call(__lsMem,k)?__lsMem[k]:null}}
var autoWarned=false;
function lsSet(k,v){
 try{localStorage.setItem(k,v);if(k==="gpdo_auto")autoWarned=false;return true}
 catch(e){
  if(k==="gpdo_saves")throw e;
  __lsMem[k]=String(v);
  if(k==="gpdo_auto"&&!autoWarned){autoWarned=true;uiAlert("無法寫入瀏覽器暫存，請立即另存 .json，避免關閉後遺失圖面。")}
  return false
 }
}
function lsDel(k){try{localStorage.removeItem(k)}catch(e){delete __lsMem[k]}}
/* 配件是不是感測器（線、固定件、支架不算），I/O 表和時序圖共用 */
function isSensorAcc(a){var n=String(a.nm||""),t=n+" "+(a.model||"");return (/磁簧|感測|sensor|^D-/i.test(t)||/^D-/i.test(a.model||""))&&!/線|固定|支架|底座|接頭|插座|轉換器|槽蓋/.test(n)}
var typeDefaults={};try{var _tdRaw=lsGet("gpdo_typedefaults");if(_tdRaw)typeDefaults=JSON.parse(_tdRaw)||{}}catch(e){}
function saveTypeDefaults(){try{lsSet("gpdo_typedefaults",JSON.stringify(typeDefaults))}catch(e){}}
var mqDiv=document.createElement("div");mqDiv.style.cssText="display:none;position:fixed;border:1px dashed #1D66AD;background:rgba(39,131,222,.08);z-index:60;pointer-events:none";document.body.appendChild(mqDiv);
var view={x:0,y:0,z:1};var gpdoDirty=false;
function uid(){return "c"+(seq++)+"_"+Math.random().toString(36).slice(2,6)}
function snap(v){return Math.round(v/10)*10}
/* ================= svg helpers (explicit attrs so exports never lose styling) ================= */
var NS="http://www.w3.org/2000/svg";
function el(t,a,p){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function L(g,x1,y1,x2,y2,w){return el("line",{x1:x1,y1:y1,x2:x2,y2:y2,stroke:"#111","stroke-width":w||1.5,"stroke-linecap":"round",fill:"none"},g)}
function R(g,x,y,w,h,dash){var a={x:x,y:y,width:w,height:h,stroke:"#111","stroke-width":1.5,fill:"none"};if(dash)a["stroke-dasharray"]="5 4";return el("rect",a,g)}
function C(g,cx,cy,r,fill){return el("circle",{cx:cx,cy:cy,r:r,stroke:"#111","stroke-width":1.5,fill:fill||"none"},g)}
function P(g,d,fill,dash){var a={d:d,stroke:"#111","stroke-width":1.5,fill:fill||"none","stroke-linejoin":"round","stroke-linecap":"round"};if(dash)a["stroke-dasharray"]="5 4";return el("path",a,g)}
function T(g,x,y,s,size,anchor){var e=el("text",{x:x,y:y,"font-size":(size||9)+5,"font-family":"Arial, 'Noto Sans TC', sans-serif",fill:"#111","text-anchor":anchor||"middle",stroke:"#fff","stroke-width":3,"paint-order":"stroke","stroke-linejoin":"round"},g);e.textContent=s;return e}
function AR(g,x1,y1,x2,y2){L(g,x1,y1,x2,y2);var a=Math.atan2(y2-y1,x2-x1),s=6;P(g,"M"+x2+","+y2+" L"+(x2-s*Math.cos(a-0.42))+","+(y2-s*Math.sin(a-0.42))+" L"+(x2-s*Math.cos(a+0.42))+","+(y2-s*Math.sin(a+0.42))+" Z","#111")}
function solen(g,x,y){R(g,x,y,16,12);L(g,x,y+12,x+16,y)}
function simP(c){return(c&&window.SIMP&&window.SIMP[c.id]!=null)?window.SIMP[c.id]:null}
function simO(c,k){var p=simP(c);return p==null?0:p*k}
function sprH(g,x,y,dir){P(g,"M"+x+","+y+" l"+4*dir+",-5 l"+4*dir+",10 l"+4*dir+",-10 l"+4*dir+",5")}
function blockT(g,x,y,into){L(g,x,y,x,y+7*into);L(g,x-4,y+7*into,x+4,y+7*into)}
/* ================= symbol library (ISO 1219-1) ================= */
function valvePorts(r0,H){return [{id:"4",x:r0+7,y:0},{id:"2",x:r0+23,y:0},{id:"5",x:r0-3,y:H},{id:"1",x:r0+15,y:H+12},{id:"3",x:r0+33,y:H}]}
function ISP(c){return(c&&c.props&&c.props.pitch)||30}
/* v1.6.1：閥島三條線的位置。lay=1（連座）：上 5 排氣、中 1 供氣、下 3 排氣 */
function ISLY(c){return(c&&c.props&&c.props.lay)?[33,60,6]:[6,33,60]}
/* v1.6.1：閥的口接到閥島哪一條線（0＝1 供氣、1＝3 排氣、2＝5 排氣）；只有一個排氣口（3/2 閥）時接 5 那條（連座的上排氣線） */
function ISLLN(v,pid){if(pid==="1")return 0;if(pid==="5")return 2;if(pid==="3"){try{return portsOf(v).some(function(q){return q.id==="5"})?1:2}catch(e){return 1}}return -1}
function drawCells(g,x0,n){for(var i=0;i<n;i++)R(g,x0+i*30,12,30,28)}
function stubs52(g,r0,H){var pp=valvePorts(r0,H);var bx={"4":r0+7,"2":r0+23,"5":r0+5,"1":r0+15,"3":r0+25};pp.forEach(function(p){var b=bx[p.id];if(p.y===0){L(g,b,0,b,12);T(g,b+5,8,p.id,7,"start")}else{if(b===p.x){L(g,b,40,b,p.y)}else{L(g,b,40,b,44);L(g,b,44,p.x,48);L(g,p.x,48,p.x,p.y)}T(g,p.x+5,(p.y>H?p.y-2:H-2),p.id,7,"start")}})}
function rest52(g,r0){AR(g,r0+15,40,r0+23,14);AR(g,r0+7,12,r0+5,38)}
function act52(g,l0){AR(g,l0+15,40,l0+7,14);AR(g,l0+23,12,l0+25,38)}
var SYM={
 air_source:{nm:"氣源",cat:"氣源與調理",w:44,h:24,no:1,draw:function(g){L(g,0,12,12,12);P(g,"M12,4 L26,12 L12,20 Z");L(g,26,12,44,12)},ports:function(){return[{id:"OUT",x:44,y:12}]}},
 frl:{nm:"FRL 三點組合",cat:"氣源與調理",w:124,h:56,no:1,draw:function(g){R(g,0,0,124,56,1);L(g,0,30,10,30);P(g,"M10,30 L22,14 L34,30 L22,46 Z");L(g,16,22,28,38,1);L(g,34,30,46,30);R(g,46,18,26,24);AR(g,48,40,64,22);sprH(g,52,50,1);L(g,59,42,59,46);C(g,59,10,7);L(g,59,17,59,18);L(g,72,30,84,30);P(g,"M84,30 L96,14 L108,30 L96,46 Z");C(g,96,24,3);L(g,96,27,96,34);L(g,108,30,124,30)},ports:function(){return[{id:"1",x:0,y:30},{id:"2",x:124,y:30}]}},  frl_e:{nm:"電控三點組合 緩啟",cat:"氣源與調理",w:172,h:72,no:1,draw:function(g,c){R(g,2,6,168,52,1);L(g,0,32,12,32);P(g,"M12,32 L24,18 L36,32 L24,46 Z");L(g,18,25,30,39,1);L(g,24,46,24,64);P(g,"M18,64 L30,64 L24,70 Z");L(g,36,32,48,32);R(g,48,20,26,24);AR(g,50,42,68,24);sprH(g,54,52,1);C(g,61,12,6);L(g,61,18,61,20);L(g,74,32,86,32);R(g,86,20,24,24);R(g,110,20,24,24);AR(g,92,42,98,24);blockT(g,122,32,1);solen(g,134,20);sprH(g,82,26,-1);R(g,140,18,20,20);L(g,144,34,156,22);el("circle",{cx:144,cy:34,r:1.6,fill:"#111"},g);el("circle",{cx:156,cy:22,r:1.6,fill:"#111"},g);T(g,150,48,"P",8);L(g,134,32,140,32);L(g,160,28,172,28);L(g,160,28,160,32);var tm=(c&&c.props&&c.props.term)||"X39";var tt=el("text",{x:110,y:14,"font-size":9,"font-family":"Arial","text-anchor":"middle",fill:"#E56458"},g);tt.textContent=tm},ports:function(){return[{id:"1",x:0,y:32},{id:"2",x:172,y:32}]}},
 fr2:{nm:"FR 二點組合",cat:"氣源與調理",w:88,h:56,no:1,draw:function(g){R(g,0,0,88,56,1);L(g,0,30,10,30);P(g,"M10,30 L22,14 L34,30 L22,46 Z");L(g,16,22,28,38,1);L(g,34,30,46,30);R(g,46,18,26,24);AR(g,48,40,64,22);sprH(g,52,50,1);L(g,59,42,59,46);C(g,59,10,7);L(g,59,17,59,18);L(g,72,30,88,30)},ports:function(){return[{id:"1",x:0,y:30},{id:"2",x:88,y:30}]}},
 energy:{nm:"能源模組",cat:"氣源與調理",w:84,h:52,ports:function(){return[{id:"1",x:0,y:26},{id:"2",x:84,y:26}]},draw:function(g,c){R(g,0,0,84,52,1);var t9=T(g,42,30,"能源模組",10.5);t9.setAttribute("pointer-events","none")}},
 blowoff:{nm:"氣吹裝置 吹氣噴嘴",cat:"致動器",w:58,h:40,no:1,ports:function(){return[{id:"1",x:0,y:20}]},draw:function(g){L(g,0,20,16,20);el("path",{d:"M16,11 L16,29 L38,22.5 L38,17.5 Z",fill:"#fff",stroke:"#2C2C2B","stroke-width":1.4,"stroke-linejoin":"round"},g);L(g,42,20,56,20,1.2);L(g,42,14,54,9,1.2);L(g,42,26,54,31,1.2);el("path",{d:"M56,20 L50.5,17.6 L50.5,22.4 Z",fill:"#2C2C2B"},g)}},
 blank:{nm:"自訂元件 空白",cat:"其他",w:90,h:56,no:1,size:function(c){var p0=(c&&c.props)||{};var fs=Math.max(8,Math.min(40,p0.size||10));var txt=p0.text||"自訂元件";var tw=0;for(var q9=0;q9<txt.length;q9++){tw+=txt.charCodeAt(q9)>255?fs*1.08:fs*0.62}return{w:Math.max(90,Math.round(tw+26)),h:Math.max(56,Math.round(fs+34))}},ports:function(c){var sz=SYM.blank.size(c||{props:{}});return[{id:"1",x:0,y:sz.h/2},{id:"2",x:sz.w,y:sz.h/2},{id:"3",x:sz.w/2,y:0},{id:"4",x:sz.w/2,y:sz.h}]},draw:function(g,c){var sz=SYM.blank.size(c||{props:{}});el("rect",{x:0,y:0,width:sz.w,height:sz.h,rx:4,fill:"#fff",stroke:"#2C2C2B","stroke-width":1.4,"stroke-dasharray":"6 4"},g);var p0=(c&&c.props)||{};var fs0=Math.max(8,Math.min(40,p0.size||10));var t0=el("text",{x:sz.w/2,y:sz.h/2+fs0*0.36,"font-size":fs0,"font-family":p0.font||"Arial, 'Noto Sans TC', sans-serif","text-anchor":"middle",fill:p0.color||(p0.text?"#2C2C2B":"#9B9891"),stroke:"#fff","stroke-width":3,"paint-order":"stroke","stroke-linejoin":"round","pointer-events":"none"},g);t0.textContent=p0.text||"自訂元件"}},
 regline:{nm:"調壓閥",cat:"氣源與調理",w:60,h:44,no:1,ports:function(){return[{id:"1",x:0,y:22},{id:"2",x:60,y:22}]},draw:function(g){L(g,0,22,14,22);R(g,14,6,32,32,1.4);L(g,17,30,43,14,1.2);el("path",{d:"M43,14 L35.8,15.2 L39.6,20.6 Z",fill:"#2C2C2B",stroke:"none"},g);el("path",{d:"M25,6 L27,1 L30,5 L33,0",fill:"none",stroke:"#2C2C2B","stroke-width":1.2},g);L(g,46,22,60,22)}},
 flowmid:{nm:"中間調速閥",cat:"閥類",w:56,h:40,no:1,ports:function(){return[{id:"1",x:0,y:20},{id:"2",x:56,y:20}]},draw:function(g){L(g,0,20,56,20,1.4);P(g,"M22,6 Q30,20 22,34");P(g,"M34,6 Q26,20 34,34");L(g,14,34,41,7,1.2);el("path",{d:"M44,4 L36.8,6 L41,10.4 Z",fill:"#2C2C2B",stroke:"none"},g)}},
 dispv:{nm:"點膠閥",cat:"點膠元件",w:56,h:72,no:1,ports:function(){return[{id:"1",x:28,y:0},{id:"2",x:0,y:34},{id:"3",x:28,y:72}]},draw:function(g){L(g,28,0,28,10);R(g,16,10,24,12);R(g,10,22,36,28);L(g,0,34,10,34);L(g,28,22,28,46,1.6);el("path",{d:"M17,50 L39,50 L28,64 Z",fill:"#fff",stroke:"#2C2C2B","stroke-width":1.4},g);L(g,28,64,28,72,1.4);var t1=T(g,45,17,"氣",8.5);t1.setAttribute("pointer-events","none");t1.setAttribute("fill","#9B9891");var t2=T(g,7,26,"膠",8.5);t2.setAttribute("pointer-events","none");t2.setAttribute("fill","#9B9891")}},
 ptank:{nm:"壓力桶",cat:"點膠元件",w:64,h:84,no:1,ports:function(){return[{id:"1",x:20,y:0},{id:"2",x:64,y:22},{id:"3",x:32,y:84}]},draw:function(g){el("rect",{x:8,y:8,width:48,height:68,rx:10,fill:"#fff",stroke:"#2C2C2B","stroke-width":1.5},g);L(g,20,0,20,8);L(g,56,22,64,22);L(g,32,76,32,84,1.4);L(g,12,36,52,36,1);el("path",{d:"M32,36 L32,72",stroke:"#2C2C2B","stroke-width":1.1,fill:"none","stroke-dasharray":"3 3"},g);var t3=T(g,32,56,"膠",9);t3.setAttribute("pointer-events","none");t3.setAttribute("fill","#9B9891")}},
 syr:{nm:"膠筒 針筒",cat:"點膠元件",w:36,h:76,no:1,ports:function(){return[{id:"1",x:18,y:0},{id:"2",x:18,y:76}]},draw:function(g){L(g,18,0,18,6,1.2);R(g,4,6,28,10);R(g,7,16,22,40);L(g,7,42,29,42,1);el("path",{d:"M7,56 L29,56 L21,66 L15,66 Z",fill:"#fff",stroke:"#2C2C2B","stroke-width":1.3},g);L(g,18,66,18,76,1.4)}},
 filter:{nm:"過濾器",cat:"氣源與調理",w:48,h:36,no:1,draw:function(g){L(g,0,18,12,18);P(g,"M12,18 L24,4 L36,18 L24,32 Z");L(g,18,11,30,25,1);L(g,36,18,48,18)},ports:function(){return[{id:"1",x:0,y:18},{id:"2",x:48,y:18}]}},
 regulator:{nm:"調壓閥 附錶",cat:"氣源與調理",w:60,h:52,no:1,draw:function(g){L(g,0,32,16,32);R(g,16,20,28,24);AR(g,18,42,40,24);sprH(g,22,52,1);C(g,30,10,7);L(g,30,17,30,20);L(g,44,32,60,32)},ports:function(){return[{id:"1",x:0,y:32},{id:"2",x:60,y:32}]}},
 lubricator:{nm:"潤滑器",cat:"氣源與調理",w:48,h:36,no:1,draw:function(g){L(g,0,18,12,18);P(g,"M12,18 L24,4 L36,18 L24,32 Z");C(g,24,12,3);L(g,24,15,24,22);L(g,36,18,48,18)},ports:function(){return[{id:"1",x:0,y:18},{id:"2",x:48,y:18}]}},
 gauge:{nm:"壓力錶",cat:"氣源與調理",w:32,h:34,no:1,draw:function(g){C(g,16,12,11);L(g,16,12,23,6);L(g,16,23,16,34)},ports:function(){return[{id:"P",x:16,y:34}]}},
 hand32:{nm:"手滑閥 3/2",cat:"氣源與調理",w:92,h:58,no:1,draw:function(g){drawCells(g,16,2);var r0=46;AR(g,r0+15,14,r0+15,38);L(g,r0+15,38,r0+22,40);blockT(g,r0+8,40,-1);blockT(g,16+15,12,1);AR(g,16+8,40,16+8,14);L(g,16+22,12,16+22,20);L(g,16+18,20,16+26,20);L(g,4,26,16,26);L(g,4,16,4,36);L(g,0,16,8,16);sprH(g,76,21,1);L(g,r0+15,12,r0+15,2);L(g,r0+8,40,r0+8,52);L(g,r0+22,40,r0+22,52);T(g,r0+20,8,"2",7);T(g,r0+3,50,"1",7);T(g,r0+27,50,"3",7)},ports:function(){return[{id:"2",x:61,y:2},{id:"1",x:54,y:52},{id:"3",x:68,y:52}]}},
 island:{nm:"電磁閥島",cat:"方向閥",cat2:1,no:1,size:function(c){var n=(c.props.stations||4);return{w:24+n*ISP(c),h:66}},draw:function(g,c){var n=(c.props.stations||4),W=24+n*ISP(c),Y=ISLY(c);L(g,0,Y[0],W,Y[0]);for(var si=0;si<n;si++){var sxx=12+si*ISP(c);el("line",{x1:sxx,y1:2,x2:sxx,y2:10,stroke:"#9aa","stroke-width":1},g)}L(g,0,Y[1],W,Y[1]);L(g,0,Y[2],W,Y[2]);T(g,-7,Y[0]+3,"1",7);T(g,-7,Y[1]+3,"3",7);T(g,-7,Y[2]+3,"5",7)},ports:function(c){var n=(c.props.stations||4),W=24+n*ISP(c),Y=ISLY(c),pp=[{id:"1L",x:0,y:Y[0]},{id:"1R",x:W,y:Y[0]},{id:"3L",x:0,y:Y[1]},{id:"3R",x:W,y:Y[1]},{id:"5L",x:0,y:Y[2]},{id:"5R",x:W,y:Y[2]}];(c.props.taps||[]).forEach(function(tp){pp.push({id:tp.id,x:tp.dx,y:Y[tp.line||0]})});return pp}},
 v52s:{nm:"5/2 單線圈",cat:"方向閥",no:1,w:92,h:52,draw:function(g){drawCells(g,16,2);act52(g,16);rest52(g,46);stubs52(g,46,52);solen(g,0,20);sprH(g,76,21,1)},ports:function(){return valvePorts(46,52)}},
 v52d:{nm:"5/2 雙線圈",cat:"方向閥",no:1,w:92,h:52,draw:function(g){drawCells(g,16,2);act52(g,16);rest52(g,46);stubs52(g,46,52);solen(g,0,20);solen(g,76,20)},ports:function(){return valvePorts(46,52)}},
 v53c:{nm:"5/3 中位閉止",cat:"方向閥",no:1,w:138,h:52,draw:function(g){drawCells(g,24,3);act52(g,24);rest52(g,84);var m=54;[7,23].forEach(function(o){blockT(g,m+o,12,1)});[5,15,25].forEach(function(o){blockT(g,m+o,40,-1)});stubs52(g,54,52);solen(g,0,20);sprH(g,16,21,1);solen(g,122,20);sprH(g,114,21,1)},ports:function(){return valvePorts(54,52)}},
 v53o:{nm:"5/3 中位加壓",cat:"方向閥",no:1,w:138,h:52,draw:function(g){drawCells(g,24,3);act52(g,24);rest52(g,84);var m=54;AR(g,m+15,40,m+7,14);AR(g,m+15,40,m+23,14);blockT(g,m+5,40,-1);blockT(g,m+25,40,-1);stubs52(g,54,52);solen(g,0,20);sprH(g,16,21,1);solen(g,122,20);sprH(g,114,21,1)},ports:function(){return valvePorts(54,52)}},
 v53e:{nm:"5/3 中位排氣",cat:"方向閥",no:1,w:138,h:52,draw:function(g){drawCells(g,24,3);act52(g,24);rest52(g,84);var m=54;AR(g,m+7,12,m+5,38);AR(g,m+23,12,m+25,38);blockT(g,m+15,40,-1);stubs52(g,54,52);solen(g,0,20);sprH(g,16,21,1);solen(g,122,20);sprH(g,114,21,1)},ports:function(){return valvePorts(54,52)}},
 v32s:{nm:"3/2 單線圈 NC",cat:"方向閥",no:1,w:92,h:52,draw:function(g){drawCells(g,16,2);AR(g,16+8,40,16+15,14);blockT(g,16+22,40,-1);AR(g,46+15,12,46+22,38);blockT(g,46+8,40,-1);L(g,46+15,12,46+15,2);L(g,46+8,40,46+8,52);L(g,46+22,40,46+22,52);T(g,46+20,8,"2",7);T(g,46+3,50,"1",7);T(g,46+27,50,"3",7);solen(g,0,20);sprH(g,76,21,1)},ports:function(){return[{id:"2",x:61,y:2},{id:"1",x:54,y:52},{id:"3",x:68,y:52}]}},
 v22:{nm:"2/2 切斷閥",cat:"方向閥",no:1,w:92,h:52,draw:function(g){drawCells(g,16,2);AR(g,16+15,40,16+15,14);blockT(g,46+15,12,1);blockT(g,46+15,40,-1);L(g,46+15,12,46+15,2);L(g,46+15,40,46+15,52);T(g,46+20,8,"2",7);T(g,46+20,50,"1",7);solen(g,0,20);sprH(g,76,21,1)},ports:function(){return[{id:"2",x:61,y:2},{id:"1",x:61,y:52}]}},
 check:{nm:"止回閥",cat:"閥類",no:1,w:52,h:22,draw:function(g){L(g,0,11,17,11);C(g,24,11,6);P(g,"M17,4 L11,11 L17,18");L(g,30,11,52,11)},ports:function(){return[{id:"1",x:0,y:11},{id:"2",x:52,y:11}]}},
 shuttle:{nm:"梭動閥 OR",cat:"閥類",no:1,w:60,h:30,draw:function(g){R(g,6,12,48,16);C(g,20,20,6);P(g,"M6,12 L6,28 M54,12 L54,28");L(g,0,20,6,20);L(g,54,20,60,20);L(g,30,12,30,0);T(g,35,8,"2",7)},ports:function(){return[{id:"1a",x:0,y:20},{id:"1b",x:60,y:20},{id:"2",x:30,y:0}]}},
 twop:{nm:"雙壓閥 AND",cat:"閥類",no:1,w:60,h:30,draw:function(g){R(g,6,12,48,16);R(g,25,15,10,10);L(g,0,20,6,20);L(g,54,20,60,20);L(g,30,12,30,0);T(g,35,8,"2",7)},ports:function(){return[{id:"1a",x:0,y:20},{id:"1b",x:60,y:20},{id:"2",x:30,y:0}]}},
 qexh:{nm:"快速排氣閥",cat:"閥類",no:1,w:56,h:44,draw:function(g){R(g,10,6,36,22);L(g,18,10,18,24);L(g,0,17,10,17);L(g,46,17,56,17);L(g,28,28,28,38);P(g,"M22,38 L34,38 L28,44 Z");T(g,6,13,"1",7);T(g,52,13,"2",7)},ports:function(){return[{id:"1",x:0,y:17},{id:"2",x:56,y:17},{id:"3",x:28,y:44}]}},
 flowin:{nm:"進氣調速",cat:"閥類",no:1,w:42,h:56,draw:function(g){var gg=el("g",{transform:"rotate(90) translate(0,-42)"},g);R(gg,4,4,48,34,1);P(gg,"M14,10 C20,16 36,16 42,10");P(gg,"M14,22 C20,16 36,16 42,22");AR(gg,16,26,40,6);L(gg,4,30,16,30);C(gg,26,30,5);P(gg,"M20,24 L15,30 L20,36");L(gg,36,30,52,30);L(gg,0,16,4,16);L(gg,0,16,0,30);L(gg,52,16,56,16);L(gg,56,16,56,30)},ports:function(){return[{id:"1",x:19,y:0},{id:"2",x:19,y:56}]}},
 flowout:{nm:"排氣調速",cat:"閥類",no:1,w:42,h:56,draw:function(g){var gg=el("g",{transform:"rotate(90) translate(0,-42)"},g);R(gg,4,4,48,34,1);P(gg,"M14,10 C20,16 36,16 42,10");P(gg,"M14,22 C20,16 36,16 42,22");AR(gg,16,26,40,6);L(gg,4,30,20,30);C(gg,30,30,5);P(gg,"M36,24 L41,30 L36,36");L(gg,40,30,52,30);L(gg,0,16,4,16);L(gg,0,16,0,30);L(gg,52,16,56,16);L(gg,56,16,56,30)},ports:function(){return[{id:"1",x:19,y:0},{id:"2",x:19,y:56}]}},
 silencer:{nm:"消音器",cat:"閥類",no:1,w:40,h:24,draw:function(g){L(g,0,12,8,12);R(g,8,4,20,16);L(g,12,4,12,15,1);L(g,16,20,16,9,1);L(g,20,4,20,15,1);L(g,24,20,24,9,1);el("path",{d:"M28,6 L39,12 L28,18 Z",fill:"#fff",stroke:"#111","stroke-width":1.5,"stroke-linejoin":"round"},g)},ports:function(){return[{id:"1",x:0,y:12}]}},
 silencer_v:{nm:"消音器 直立",cat:"閥類",no:1,w:24,h:40,draw:function(g){L(g,12,0,12,8);R(g,3,8,18,20);L(g,3,12,14,12,1);L(g,21,16,10,16,1);L(g,3,20,14,20,1);L(g,21,24,10,24,1);el("path",{d:"M5,28 L19,28 L12,39 Z",fill:"#fff",stroke:"#111","stroke-width":1.5,"stroke-linejoin":"round"},g)},ports:function(){return[{id:"1",x:12,y:0}]}},
 cyl_double:{nm:"雙動氣缸",cat:"致動器",no:1,w:104,h:46,draw:function(g,c){var o=simO(c,50);R(g,0,4,84,28);el("rect",{x:24+o,y:5,width:5,height:26,fill:"#111"},g);L(g,29+o,16,104+o,16);L(g,29+o,20,104+o,20);L(g,104+o,10,104+o,26);L(g,8,32,8,46);L(g,76,32,76,46)},ports:function(){return[{id:"A",x:8,y:46},{id:"B",x:76,y:46}]}},
 cyl_single:{nm:"單動氣缸",cat:"致動器",no:1,w:104,h:46,draw:function(g,c){var o=simO(c,40),sw=((42-o)/7).toFixed(2);R(g,0,4,84,28);el("rect",{x:18+o,y:5,width:5,height:26,fill:"#111"},g);L(g,23+o,16,104+o,16);L(g,23+o,20,104+o,20);L(g,104+o,10,104+o,26);P(g,"M"+(28+o)+",18 l"+sw+",-8 l"+sw+",16 l"+sw+",-16 l"+sw+",16 l"+sw+",-16 l"+sw+",16 l"+sw+",-8");L(g,8,32,8,46)},ports:function(){return[{id:"A",x:8,y:46}]}},
 gripper:{nm:"氣動夾爪",cat:"致動器",no:1,w:60,h:46,draw:function(g,c){var j=simO(c,6);R(g,12,10,36,22);L(g,22,10,22,0);L(g,38,10,38,0);P(g,"M"+(18+j)+",32 L"+(18+j)+",44 L"+(26+j)+",44");P(g,"M"+(42-j)+",32 L"+(42-j)+",44 L"+(34-j)+",44");AR(g,24,40,28,40);AR(g,36,40,32,40)},ports:function(){return[{id:"A",x:22,y:0},{id:"B",x:38,y:0}]}},
 rodless:{nm:"無桿缸",cat:"致動器",no:1,w:110,h:42,draw:function(g,c){var rp=simP(c),rx=rp==null?45:10+rp*70;R(g,0,12,110,18);R(g,rx,2,20,10);L(g,rx,12,rx+20,12);L(g,8,30,8,42);L(g,102,30,102,42)},ports:function(){return[{id:"A",x:8,y:42},{id:"B",x:102,y:42}]}},
 rotary:{nm:"旋轉缸",cat:"致動器",no:1,w:64,h:50,draw:function(g,c){R(g,2,10,60,28);C(g,32,24,5);var rq=simP(c);if(rq!=null){var an=(-150+rq*120)*Math.PI/180;L(g,32,24,32+Math.cos(an)*14,24+Math.sin(an)*14,2.4)}P(g,"M14,6 A22,14 0 0 1 50,6");P(g,"M50,6 L44,2 M50,6 L46,11");L(g,12,38,12,50);L(g,52,38,52,50)},ports:function(){return[{id:"A",x:12,y:50},{id:"B",x:52,y:50}]}},
 vac_gen:{nm:"真空產生器",cat:"真空",no:1,w:64,h:44,draw:function(g){R(g,0,2,64,28);P(g,"M8,10 L24,16 L8,22 Z");P(g,"M30,16 L46,10 L46,22 Z");L(g,46,16,64,16);L(g,32,30,32,44);T(g,38,42,"V",7)},ports:function(){return[{id:"1",x:0,y:16},{id:"3",x:64,y:16},{id:"V",x:32,y:44}]}},
 pad:{nm:"真空吸盤",cat:"真空",no:1,w:40,h:26,draw:function(g){L(g,20,0,20,10);P(g,"M6,24 Q20,2 34,24")},ports:function(){return[{id:"V",x:20,y:0}]}},
 vac_filter:{nm:"真空過濾器",cat:"真空",no:1,w:48,h:36,draw:function(g){L(g,0,18,12,18);P(g,"M12,18 L24,4 L36,18 L24,32 Z");L(g,18,11,30,25,1);L(g,17,25,31,11,1);L(g,36,18,48,18)},ports:function(){return[{id:"1",x:0,y:18},{id:"2",x:48,y:18}]}},
 vac_sw:{nm:"數位壓力開關",cat:"真空",no:1,w:38,h:46,draw:function(g){R(g,2,0,34,34);L(g,10,26,28,8);C(g,10,26,2,"#111");C(g,28,8,2,"#111");L(g,19,34,19,46)},ports:function(){return[{id:"P",x:19,y:46}]}},
 fitting:{nm:"接頭",cat:"其他",no:1,w:36,h:16,draw:function(g){L(g,0,8,12,8);R(g,12,3,12,10);L(g,24,8,36,8)},ports:function(){return[{id:"1",x:0,y:8},{id:"2",x:36,y:8}]}},
 reed:{nm:"磁簧開關",cat:"其他",no:1,w:36,h:22,draw:function(g){R(g,4,2,28,16);L(g,10,14,26,6);L(g,0,10,4,10)},ports:function(){return[{id:"S",x:0,y:10}]}},
 mech32:{nm:"滾輪機械閥 3/2",cat:"方向閥",no:1,w:60,h:46,draw:function(g,c){R(g,10,14,20,20);R(g,30,14,20,20);AR(g,14,32,26,18);L(g,34,18,46,30);L(g,40,30,40,34);C(g,6,8,3.5);L(g,9,10,14,14);sprH(g,54,24,1);L(g,16,34,16,42);L(g,24,34,24,42);T(g,16,46,"1",6);T(g,24,46,"2",6)},ports:function(){return[{id:"1",x:16,y:42},{id:"2",x:24,y:42}]}},
 foot32:{nm:"腳踏閥 3/2",cat:"方向閥",no:1,w:60,h:48,draw:function(g,c){R(g,10,16,20,20);R(g,30,16,20,20);AR(g,14,34,26,20);L(g,34,20,46,32);P(g,"M2,4 L14,10 L2,14 Z");L(g,8,10,12,16);sprH(g,54,26,1);L(g,16,36,16,44);L(g,24,36,24,44)},ports:function(){return[{id:"1",x:16,y:44},{id:"2",x:24,y:44}]}},
 tank:{nm:"儲氣罐",cat:"氣源與調理",no:1,w:64,h:36,draw:function(g,c){R(g,4,10,56,22);L(g,16,10,16,2);L(g,48,10,48,2);T(g,32,25,"TANK",7)},ports:function(){return[{id:"1",x:16,y:2},{id:"2",x:48,y:2}]}},
 dryer:{nm:"冷凍式乾燥機",cat:"氣源與調理",no:1,w:48,h:40,draw:function(g,c){R(g,4,8,40,28);L(g,0,22,4,22);L(g,44,22,48,22);T(g,24,20,"※",10);T(g,24,32,"DRY",6)},ports:function(){return[{id:"1",x:0,y:22},{id:"2",x:48,y:22}]}},
 aff:{nm:"主管路過濾器",cat:"氣源與調理",no:1,w:44,h:46,draw:function(g,c){P(g,"M22,4 L38,22 L22,40 L6,22 Z");L(g,0,22,6,22);L(g,38,22,44,22);L(g,10,14,34,30,1);L(g,22,40,22,46)},ports:function(){return[{id:"1",x:0,y:22},{id:"2",x:44,y:22}]}},
 afm:{nm:"微霧分離器",cat:"氣源與調理",no:1,w:44,h:44,draw:function(g,c){P(g,"M22,4 L38,22 L22,40 L6,22 Z");L(g,0,22,6,22);L(g,38,22,44,22);L(g,12,14,32,30,1);L(g,12,30,32,14,1)},ports:function(){return[{id:"1",x:0,y:22},{id:"2",x:44,y:22}]}},
 drain:{nm:"自動排水器",cat:"氣源與調理",no:1,w:30,h:40,draw:function(g,c){R(g,5,4,20,22);L(g,15,0,15,4);C(g,15,13,4);L(g,15,26,15,34);AR(g,15,34,15,40)},ports:function(){return[{id:"1",x:15,y:0}]}},
 itv:{nm:"電氣比例閥",cat:"氣源與調理",no:1,w:56,h:44,draw:function(g,c){R(g,8,16,40,24);AR(g,14,36,42,20);R(g,20,2,16,10);T(g,28,10,"E/P",6);L(g,28,12,28,16);L(g,0,28,8,28);L(g,48,28,56,28)},ports:function(){return[{id:"1",x:0,y:28},{id:"2",x:56,y:28}]}},
 booster:{nm:"增壓閥",cat:"氣源與調理",no:1,w:56,h:46,draw:function(g,c){R(g,4,8,48,28);L(g,0,22,4,22);L(g,52,22,56,22);AR(g,12,28,26,16);AR(g,30,28,44,16);T(g,28,44,"×2",8)},ports:function(){return[{id:"1",x:0,y:22},{id:"2",x:56,y:22}]}},
 shock:{nm:"油壓緩衝器",cat:"致動器",no:1,w:36,h:48,draw:function(g,c){R(g,6,12,24,32);L(g,18,4,18,12);R(g,13,0,10,4);L(g,10,24,26,24,1);L(g,10,32,26,38,1);L(g,10,38,26,32,1)},ports:function(){return[]}},
 psw_e:{nm:"數位壓力開關",cat:"感測與開關",no:1,w:44,h:36,draw:function(g,c){R(g,4,4,36,22);R(g,8,8,28,9,1);T(g,22,15,"0.40",7);L(g,22,26,22,36)},ports:function(){return[{id:"1",x:22,y:36}]}},
 flowsw:{nm:"數位流量開關",cat:"感測與開關",no:1,w:48,h:34,draw:function(g,c){R(g,6,4,36,20);T(g,24,14,"FLW",7);L(g,0,30,48,30);AR(g,18,30,32,30)},ports:function(){return[{id:"1",x:0,y:30},{id:"2",x:48,y:30}]}},
 tee:{nm:"T型三通接頭",cat:"配管接頭",no:1,w:36,h:28,draw:function(g,c){L(g,0,8,36,8);L(g,18,8,18,28);R(g,12,4,12,8)},ports:function(){return[{id:"1",x:0,y:8},{id:"2",x:36,y:8},{id:"3",x:18,y:28}]}},
 ytee:{nm:"Y型接頭",cat:"配管接頭",no:1,w:36,h:30,draw:function(g,c){L(g,18,30,18,18);L(g,18,18,4,4);L(g,18,18,32,4);R(g,14,14,8,8)},ports:function(){return[{id:"1",x:18,y:30},{id:"2",x:4,y:4},{id:"3",x:32,y:4}]}},
 cross:{nm:"十字四通接頭",cat:"配管接頭",no:1,w:36,h:36,draw:function(g,c){L(g,0,18,36,18);L(g,18,0,18,36);R(g,13,13,10,10)},ports:function(){return[{id:"1",x:0,y:18},{id:"2",x:36,y:18},{id:"3",x:18,y:0},{id:"4",x:18,y:36}]}},
 plug:{nm:"塞頭",cat:"塞頭與螺絲",no:1,w:28,h:20,draw:function(g,c){L(g,0,10,10,10);R(g,10,4,12,12);L(g,22,7,22,13)},ports:function(){return[{id:"1",x:0,y:10}]}},
 hexplug:{hidden:1,nm:"六角螺塞",cat:"塞頭與螺絲",no:1,w:26,h:22,draw:function(g,c){P(g,"M8,2 L18,2 L23,11 L18,20 L8,20 L3,11 Z");C(g,13,11,3.2)},ports:function(){return[]}},
 hexscrew:{hidden:1,nm:"內六角螺絲",cat:"塞頭與螺絲",no:1,w:26,h:28,draw:function(g,c){C(g,13,9,8);P(g,"M13,3.8 L17.5,6.4 L17.5,11.6 L13,14.2 L8.5,11.6 L8.5,6.4 Z");L(g,13,17,13,26);L(g,9,26,17,26)},ports:function(){return[]}},
 note:{nm:"文字註記",cat:"其他",no:0,size:function(c){var fs2=(c&&c.props&&c.props.size)||12;var txt=(c&&c.props&&c.props.text)||"註記文字";var tw9=0;for(var q9=0;q9<txt.length;q9++){tw9+=txt.charCodeAt(q9)>255?fs2*1.08:fs2*0.62}return{w:Math.max(60,tw9+18),h:fs2+16}},draw:function(g,c){var fs2=(c&&c.props&&c.props.size)||12;var col=(c&&c.props&&c.props.color)||"#2C2C2B";var txt=(c&&c.props&&c.props.text)||"註記文字";var sz2=SYM.note.size(c||{props:{}});R(g,0,0,sz2.w,sz2.h,1);var tn=el("text",{x:sz2.w/2,y:sz2.h/2+fs2*0.36,"font-size":fs2,"font-family":(c&&c.props&&c.props.font)||"Arial, 'Noto Sans TC', sans-serif","text-anchor":"middle",fill:col},g);tn.textContent=txt},ports:function(){return[]}}
};
var VALVE_TYPES=["v52s","v52d","v53c","v53o","v53e","v32s","v22","v32so","v52p","v32p","v22no","v52pd","v53pc","v22p"];
var DS={v22no:"2/2 常開 電磁閥 NO",v22p:"2/2 氣控 pilot",v52pd:"5/2 雙氣控 記憶型 pilot",v53pc:"5/3 中封 雙氣控",hand53:"手動 5/3 中封 手扳閥",push52:"按鈕閥 5/2 機械閥",vac_mod:"真空模組 真空產生器＋供給閥＋破壞閥",vac_pump:"真空泵 真空源",pad_bel:"風琴吸盤 多段吸盤",vac_gauge:"真空錶 壓力錶",cyl_thin:"薄型氣缸",cyl_pen:"筆型氣缸 迷你氣缸",cyl_cush:"可調緩衝氣缸",cyl_stop:"止動氣缸 阻擋氣缸",gripper_a:"角度夾爪 支點開閉",air_source:"壓縮空氣供給源",frl:"過濾+調壓+潤滑",frl_e:"緩啟動+洩壓+壓力開關",fr2:"過濾+調壓 二點組合",energy:"自訂能源模組",blowoff:"氣吹 吹氣 噴嘴 噴氣 air blow nozzle",blank:"空白自訂元件",regline:"管路用調壓閥",flowmid:"中間調速閥／節流閥",dispv:"點膠閥",ptank:"壓力桶／加壓膠桶",syr:"膠筒",filter:"空氣過濾器",regulator:"調壓閥附壓力錶",lubricator:"潤滑器",gauge:"壓力錶",hand32:"手動殘壓釋放 3/2",island:"1/3/5 三母線；端點與線上任意點可接",v52s:"5/2 單線圈電磁閥",v52d:"5/2 雙線圈電磁閥",v53c:"5/3 中位封閉",v53o:"5/3 中位供氣",v53e:"5/3 中位排氣",v32s:"3/2 單線圈電磁閥",v22:"2/2 開關閥",check:"止回閥",shuttle:"梭動閥 OR",twop:"雙壓閥 AND",qexh:"快速排氣閥",flowin:"進氣節流",flowout:"排氣節流",silencer:"消音器",cyl_double:"雙動氣缸",cyl_single:"單動氣缸",gripper:"平行開閉夾爪",rodless:"無桿氣缸",rotary:"旋轉氣缸",vac_gen:"真空產生器",pad:"真空吸盤",vac_filter:"真空過濾器",vac_sw:"真空壓力開關",fitting:"直通快插接頭",reed:"磁性開關",note:"任意拉動；字級/顏色可調",booster:"增壓閥 增壓比×2",shock:"油壓緩衝器",psw_e:"數位壓力開關",flowsw:"數位流量開關",tee:"T型三通接頭",ytee:"Y型接頭",cross:"十字四通接頭",plug:"塞頭",hexplug:"六角螺塞",hexscrew:"內六角螺絲 SUS304",mech32:"滾輪機械閥 3/2",foot32:"腳踏閥 3/2",tank:"儲氣罐",dryer:"冷凍式乾燥機",aff:"主管路過濾器",afm:"微霧分離器",drain:"自動排水器",itv:"電氣比例閥"};
Object.keys(DS).forEach(function(k){if(SYM[k])SYM[k].ds=DS[k]});
function sizeOf(c){var d=SYM[c.type];return d.size?d.size(c):{w:d.w,h:d.h}}
function portsOf(c){return SYM[c.type].ports(c)}
function portWorld(c,p){var d=sizeOf(c),px=p.x,py=p.y;if(c.mir)px=d.w-px;var cx=d.w/2,cy=d.h/2,a=(c.rot||0)*Math.PI/180,dx=px-cx,dy=py-cy;return{x:c.x+cx+dx*Math.cos(a)-dy*Math.sin(a),y:c.y+cy+dx*Math.sin(a)+dy*Math.cos(a)}}
function pil(g,x,y){el("path",{d:"M"+x+","+y+" L"+(x+8)+","+y,fill:"none",stroke:"#2C2C2B","stroke-width":1.4,"stroke-dasharray":"3 2"},g);P(g,"M"+(x+8)+","+(y-5)+" L"+(x+15)+","+y+" L"+(x+8)+","+(y+5)+" Z")}
function lever(g){L(g,4,26,16,26);L(g,4,16,4,36);L(g,0,16,8,16)}
function pushb(g){L(g,8,26,16,26);P(g,"M8,18 A8,8 0 0 0 8,34")}
function core32(g){drawCells(g,16,2);var r0=46;AR(g,r0+15,14,r0+15,38);L(g,r0+15,38,r0+22,40);blockT(g,r0+8,40,-1);blockT(g,16+15,12,1);AR(g,16+8,40,16+8,14);L(g,16+22,12,16+22,20);L(g,16+18,20,16+26,20);sprH(g,76,21,1);L(g,r0+15,12,r0+15,2);L(g,r0+8,40,r0+8,52);L(g,r0+22,40,r0+22,52);T(g,r0+20,8,"2",7);T(g,r0+3,50,"1",7);T(g,r0+27,50,"3",7)}
function p32(){return[{id:"2",x:61,y:2},{id:"1",x:54,y:52},{id:"3",x:68,y:52}]}
Object.assign(SYM,{
cyl_dblrod:{nm:"雙桿氣缸",cat:"致動器",no:1,w:124,h:46,ds:"雙出桿氣缸 double rod (SMC CM2W)",draw:function(g,c){var o=simO(c,40);R(g,20,4,84,28);el("rect",{x:40+o,y:5,width:5,height:26,fill:"#111"},g);L(g,45+o,16,124+o,16);L(g,45+o,20,124+o,20);L(g,124+o,10,124+o,26);L(g,0+o,16,40+o,16);L(g,0+o,20,40+o,20);L(g,0+o,10,0+o,26);L(g,28,32,28,46);L(g,96,32,96,46)},ports:function(){return[{id:"A",x:28,y:46},{id:"B",x:96,y:46}]}},
cyl_guide:{nm:"導桿氣缸",cat:"致動器",no:1,w:116,h:46,ds:"帶導桿氣缸 guided cylinder (SMC MGP)",draw:function(g,c){var o=simO(c,40);R(g,0,4,84,28);el("rect",{x:24+o,y:5,width:5,height:26,fill:"#111"},g);L(g,29+o,18,108+o,18);L(g,84,8,108+o,8,1);L(g,84,28,108+o,28,1);R(g,108+o,0,8,36);L(g,8,32,8,46);L(g,76,32,76,46)},ports:function(){return[{id:"A",x:8,y:46},{id:"B",x:76,y:46}]}},
cyl_slide:{nm:"滑台氣缸",cat:"致動器",no:1,w:100,h:46,ds:"精密滑台 slide table (SMC MXQ)",draw:function(g,c){var o=simO(c,40);R(g,0,20,100,14);R(g,8+o,6,50,14);L(g,8+o,13,58+o,13,1);L(g,12,34,12,46);L(g,88,34,88,46)},ports:function(){return[{id:"A",x:12,y:46},{id:"B",x:88,y:46}]}},
cyl_spe:{nm:"單動氣缸 彈簧伸出",cat:"致動器",no:1,w:104,h:46,ds:"單動 預伸型 spring extend (SMC CJ2-T)",draw:function(g,c){var o=simO(c,40),x0=23+o,sw=((80-x0)/6).toFixed(2);R(g,0,4,84,28);el("rect",{x:18+o,y:5,width:5,height:26,fill:"#111"},g);L(g,23+o,18,104+o,18);L(g,104+o,10,104+o,26);P(g,"M"+x0+",18 l"+sw+",-9 l"+sw+",18 l"+sw+",-18 l"+sw+",18 l"+sw+",-18 l"+sw+",9");L(g,76,32,76,46)},ports:function(){return[{id:"A",x:76,y:46}]}},
gripper3:{nm:"三爪夾爪",cat:"致動器",no:1,w:60,h:50,ds:"三爪氣動夾爪 3-finger gripper (SMC MHS3)",draw:function(g,c){var j=simO(c,6);R(g,8,10,44,22);L(g,22,10,22,0);L(g,38,10,38,0);P(g,"M"+(14+j)+",32 L"+(14+j)+",46 L"+(22+j)+",46");P(g,"M"+(46-j)+",32 L"+(46-j)+",46 L"+(38-j)+",46");L(g,30,32,30,40-j*0.6);T(g,26,27,"3",8)},ports:function(){return[{id:"A",x:22,y:0},{id:"B",x:38,y:0}]}},
bellows:{nm:"氣囊氣缸",cat:"致動器",no:1,w:60,h:56,ds:"氣囊 伸縮囊 bellows air spring",draw:function(g,c){var o=simO(c,12),t=14-o;R(g,8,t-6,44,6);R(g,8,40,44,6);var h=(40-t)/4;P(g,"M12,"+t+" L6,"+(t+h)+" L12,"+(t+2*h)+" L6,"+(t+3*h)+" L12,40 M48,"+t+" L54,"+(t+h)+" L48,"+(t+2*h)+" L54,"+(t+3*h)+" L48,40");L(g,30,46,30,56)},ports:function(){return[{id:"A",x:30,y:56}]}},
motor_air:{nm:"氣動馬達",cat:"致動器",no:1,w:60,h:52,ds:"氣壓馬達 air motor",draw:function(g){C(g,26,22,16);P(g,"M26,8 L20,18 L32,18 Z");L(g,42,22,58,22,2);L(g,18,36,18,52);L(g,34,36,34,52);T(g,10,50,"1",7);T(g,37,50,"2",7)},ports:function(){return[{id:"1",x:18,y:52},{id:"2",x:34,y:52}]}},
v32so:{nm:"3/2 單線圈 NO",cat:"方向閥",no:1,w:92,h:52,ds:"3/2 常開 normally open (SMC VT/SYJ)",draw:function(g){drawCells(g,16,2);AR(g,16+15,12,16+22,38);blockT(g,16+8,40,-1);AR(g,46+8,40,46+15,14);blockT(g,46+22,40,-1);L(g,46+15,12,46+15,2);L(g,46+8,40,46+8,52);L(g,46+22,40,46+22,52);T(g,46+20,8,"2",7);T(g,46+3,50,"1",7);T(g,46+27,50,"3",7);solen(g,0,20);sprH(g,76,21,1)},ports:p32},
v52p:{nm:"5/2 氣控閥",cat:"方向閥",no:1,w:92,h:52,ds:"氣導 氣控 pilot air operated (SMC VFA/SYJA)",draw:function(g){drawCells(g,16,2);act52(g,16);rest52(g,46);stubs52(g,46,52);pil(g,0,26);sprH(g,76,21,1);T(g,0,20,"14",7)},ports:function(){return valvePorts(46,52).concat([{id:"14",x:0,y:26}])}},
v32p:{nm:"3/2 氣控閥",cat:"方向閥",no:1,w:92,h:52,ds:"氣導 氣控 pilot 3/2 NC",draw:function(g){drawCells(g,16,2);AR(g,16+8,40,16+15,14);blockT(g,16+22,40,-1);AR(g,46+15,12,46+22,38);blockT(g,46+8,40,-1);L(g,46+15,12,46+15,2);L(g,46+8,40,46+8,52);L(g,46+22,40,46+22,52);T(g,46+20,8,"2",7);T(g,46+3,50,"1",7);T(g,46+27,50,"3",7);pil(g,0,26);sprH(g,76,21,1);T(g,0,20,"12",7)},ports:function(){return p32().concat([{id:"12",x:0,y:26}])}},
hand52:{nm:"手動 5/2 閥",cat:"方向閥",no:1,w:92,h:52,ds:"手扳閥 手動換向 manual lever 5/2 (SMC VH)",draw:function(g){drawCells(g,16,2);act52(g,16);rest52(g,46);stubs52(g,46,52);lever(g);sprH(g,76,21,1)},ports:function(){return valvePorts(46,52)}},
push32:{nm:"按鈕閥 3/2",cat:"方向閥",no:1,w:92,h:58,ds:"按鈕 機械閥 push button (SMC VM)",draw:function(g){core32(g);pushb(g)},ports:p32},
residual:{nm:"殘壓釋放閥",cat:"氣源與調理",no:1,w:92,h:58,ds:"殘壓排放 3通 手動 lockout (SMC VHS)",draw:function(g){core32(g);lever(g);el("text",{x:20,y:9,"font-size":8,fill:"#C62828"},g).textContent="VHS"},ports:p32},
ballv:{nm:"球閥",cat:"閥類",no:1,w:60,h:30,ds:"手動球閥 ball valve 開關",draw:function(g){L(g,0,18,16,18);P(g,"M16,8 L30,18 L16,28 Z");P(g,"M44,8 L30,18 L44,28 Z");L(g,44,18,60,18);L(g,30,18,30,4);L(g,22,4,38,4)},ports:function(){return[{id:"1",x:0,y:18},{id:"2",x:60,y:18}]}},
pcheck:{nm:"先導式單向閥",cat:"閥類",no:1,w:52,h:40,ds:"氣控單向閥 pilot check 保壓 (SMC XTO/ASP)",draw:function(g){L(g,0,11,17,11);C(g,24,11,6);P(g,"M17,4 L11,11 L17,18");L(g,30,11,52,11);el("path",{d:"M24,17 L24,40",fill:"none",stroke:"#2C2C2B","stroke-width":1.4,"stroke-dasharray":"3 2"},g);T(g,28,38,"X",7)},ports:function(){return[{id:"1",x:0,y:11},{id:"2",x:52,y:11},{id:"X",x:24,y:40}]}},
relief:{nm:"安全閥",cat:"閥類",no:1,w:44,h:44,ds:"洩壓閥 溢流 relief valve",draw:function(g){R(g,6,4,28,28);AR(g,14,28,26,8);el("path",{d:"M34,18 L40,18",fill:"none",stroke:"#2C2C2B","stroke-dasharray":"3 2"},g);P(g,"M14,4 l2,-3 l2,3 l2,-3 l2,3");L(g,20,32,20,44)},ports:function(){return[{id:"1",x:20,y:44}]}},
silencer_t:{nm:"節流消音器",cat:"閥類",no:1,w:44,h:24,ds:"附節流 消音器 exhaust throttle silencer (SMC ASN)",draw:function(g){L(g,0,12,12,12);P(g,"M12,4 L34,12 L12,20 Z");L(g,17,7,17,17,1);L(g,8,22,30,0,1.2);el("path",{d:"M32,-2 L25,0.5 L29.5,4.5 Z",fill:"#2C2C2B",stroke:"none"},g)},ports:function(){return[{id:"1",x:0,y:12}]}},
exh_clean:{nm:"排氣潔淨器",cat:"閥類",no:1,w:46,h:28,ds:"排氣淨化 exhaust cleaner (SMC AMC)",draw:function(g){L(g,0,14,10,14);R(g,10,4,20,20);L(g,10,4,30,24,1);P(g,"M30,6 L44,14 L30,22 Z")},ports:function(){return[{id:"1",x:0,y:14}]}},
qcoup:{nm:"快速接頭",cat:"閥類",no:1,w:44,h:20,ds:"快速接頭 快插 coupler (SMC KK)",draw:function(g){L(g,0,10,14,10);P(g,"M14,3 L20,10 L14,17");P(g,"M30,3 L24,10 L30,17");L(g,30,10,44,10)},ports:function(){return[{id:"1",x:0,y:10},{id:"2",x:44,y:10}]}}
});
function pilR(g,x,y){el("path",{d:"M"+x+","+y+" L"+(x-8)+","+y,fill:"none",stroke:"#2C2C2B","stroke-width":1.4,"stroke-dasharray":"3 2"},g);P(g,"M"+(x-8)+","+(y-5)+" L"+(x-15)+","+y+" L"+(x-8)+","+(y+5)+" Z")}
function core53(g){drawCells(g,24,3);act52(g,24);rest52(g,84);var m=54;[7,23].forEach(function(o){blockT(g,m+o,12,1)});[5,15,25].forEach(function(o){blockT(g,m+o,40,-1)});stubs52(g,54,52);sprH(g,16,21,1);sprH(g,114,21,1)}
Object.assign(SYM,{
v22no:{nm:"2/2 單線圈 NO",cat:"電磁閥",no:1,w:92,h:52,draw:function(g){drawCells(g,16,2);blockT(g,16+15,12,1);blockT(g,16+15,40,-1);AR(g,46+15,40,46+15,14);L(g,46+15,12,46+15,2);L(g,46+15,40,46+15,52);T(g,46+20,8,"2",7);T(g,46+20,50,"1",7);solen(g,0,20);sprH(g,76,21,1)},ports:function(){return[{id:"2",x:61,y:2},{id:"1",x:61,y:52}]}},
v22p:{nm:"2/2 氣控閥",cat:"氣控閥",no:1,w:92,h:52,draw:function(g){drawCells(g,16,2);AR(g,16+15,40,16+15,14);blockT(g,46+15,12,1);blockT(g,46+15,40,-1);L(g,46+15,12,46+15,2);L(g,46+15,40,46+15,52);T(g,46+20,8,"2",7);T(g,46+20,50,"1",7);pil(g,0,26);T(g,0,20,"12",7);sprH(g,76,21,1)},ports:function(){return[{id:"2",x:61,y:2},{id:"1",x:61,y:52},{id:"12",x:0,y:26}]}},
v52pd:{nm:"5/2 雙氣控閥",cat:"氣控閥",no:1,w:92,h:52,draw:function(g){drawCells(g,16,2);act52(g,16);rest52(g,46);stubs52(g,46,52);pil(g,0,26);pilR(g,92,26);T(g,0,20,"14",7);T(g,80,20,"12",7)},ports:function(){return valvePorts(46,52).concat([{id:"14",x:0,y:26},{id:"12",x:92,y:26}])}},
v53pc:{nm:"5/3 中封氣控閥",cat:"氣控閥",no:1,w:138,h:52,draw:function(g){core53(g);pil(g,0,26);pilR(g,138,26);T(g,0,20,"14",7);T(g,126,20,"12",7)},ports:function(){return valvePorts(54,52).concat([{id:"14",x:0,y:26},{id:"12",x:138,y:26}])}},
hand53:{nm:"手動 5/3 中封",cat:"手動閥",no:1,w:138,h:52,draw:function(g){core53(g);lever(g)},ports:function(){return valvePorts(54,52)}},
push52:{nm:"按鈕閥 5/2",cat:"手動閥",no:1,w:92,h:52,draw:function(g){drawCells(g,16,2);act52(g,16);rest52(g,46);stubs52(g,46,52);pushb(g);sprH(g,76,21,1)},ports:function(){return valvePorts(46,52)}},
vac_mod:{nm:"真空模組 吸/破壞",cat:"真空模組",no:1,w:80,h:56,draw:function(g){R(g,0,2,80,42);solen(g,0,20);solen(g,64,20);P(g,"M24,16 L36,22 L24,28 Z");P(g,"M44,22 L56,16 L56,28 Z");T(g,3,14,"吸",8);T(g,64,14,"破",8);L(g,40,44,40,56);T(g,44,54,"V",7)},ports:function(){return[{id:"1",x:0,y:36},{id:"V",x:40,y:56}]}},
vac_pump:{nm:"真空泵",cat:"真空模組",no:1,w:44,h:50,draw:function(g){C(g,22,20,16);P(g,"M22,6 L15,16 L29,16 Z");L(g,22,36,22,50);T(g,26,48,"V",7)},ports:function(){return[{id:"V",x:22,y:50}]}},
pad_bel:{nm:"風琴吸盤",cat:"真空模組",no:1,w:40,h:30,draw:function(g){L(g,20,0,20,6);L(g,12,6,28,6);L(g,10,10,30,10);L(g,12,14,28,14);P(g,"M6,28 Q20,12 34,28")},ports:function(){return[{id:"V",x:20,y:0}]}},
vac_gauge:{nm:"真空錶",cat:"真空模組",no:1,w:36,h:44,draw:function(g){C(g,18,16,14);L(g,18,16,10,8);T(g,20,28,"-",8);L(g,18,30,18,44)},ports:function(){return[{id:"V",x:18,y:44}]}},
cyl_thin:{nm:"薄型氣缸",cat:"氣缸",no:1,w:SYM.cyl_double.w,h:SYM.cyl_double.h,draw:function(g,c){SYM.cyl_double.draw(g,c);T(g,34,44,"CQ2",5)},ports:function(c){return SYM.cyl_double.ports(c)}},
cyl_pen:{nm:"筆型氣缸",cat:"氣缸",no:1,w:SYM.cyl_double.w,h:SYM.cyl_double.h,draw:function(g,c){SYM.cyl_double.draw(g,c);T(g,34,44,"CJ2",5)},ports:function(c){return SYM.cyl_double.ports(c)}},
cyl_cush:{nm:"可調緩衝氣缸",cat:"氣缸",no:1,w:SYM.cyl_double.w,h:SYM.cyl_double.h,draw:function(g,c){SYM.cyl_double.draw(g,c);R(g,2,10,6,16);R(g,76,10,6,16);L(g,0,30,10,6);L(g,74,30,84,6)},ports:function(c){return SYM.cyl_double.ports(c)}},
cyl_stop:{nm:"止動氣缸",cat:"氣缸",no:1,w:SYM.cyl_spe.w,h:SYM.cyl_spe.h,draw:function(g,c){SYM.cyl_spe.draw(g,c);T(g,30,44,"STOP",5)},ports:function(c){return SYM.cyl_spe.ports(c)}},
gripper_a:{nm:"角度夾爪",cat:"致動器",no:1,w:60,h:50,draw:function(g,c){var p=simP(c)||0;R(g,12,10,36,20);L(g,22,10,22,0);L(g,38,10,38,0);L(g,24,30,14+p*8,48);L(g,36,30,46-p*8,48);C(g,24,30,2,"#111");C(g,36,30,2,"#111")},ports:function(){return[{id:"A",x:22,y:0},{id:"B",x:38,y:0}]}}
});
(function(){var M={"電磁閥":["island","v52s","v52d","v53c","v53o","v53e","v32s","v32so","v22","v22no"],"氣控閥":["v52p","v52pd","v53pc","v32p","v22p"],"手動閥":["hand32","hand52","hand53","push32","push52","foot32","mech32","ballv","residual"],"真空模組":["vac_gen","vac_mod","vac_pump","pad","pad_bel","vac_filter","vac_sw","vac_gauge"],"氣缸":["cyl_double","cyl_single","cyl_spe","cyl_dblrod","cyl_guide","cyl_slide","cyl_thin","cyl_pen","cyl_cush","cyl_stop","rodless"],"致動器":["gripper","gripper3","gripper_a","rotary","motor_air","bellows","blowoff","shock"]};Object.keys(M).forEach(function(k){M[k].forEach(function(t){if(SYM[t])SYM[t].cat=k})})})();
var CAT_ORDER=["氣源與調理","電磁閥","氣控閥","手動閥","氣缸","致動器","真空模組","閥類","感測與開關","點膠元件","配管接頭","塞頭與螺絲","其他"];function catRank(a){var i=CAT_ORDER.indexOf(a);return i<0?50:i}
/* ================= palette ================= */
function palItem(k){var d=SYM[k],div=document.createElement("div");div.className="pi";div.draggable=false;div.dataset.type=k;var fake={type:k,props:{stations:3},mir:0,rot:0,x:0,y:0};var sz=sizeOf(fake);var mini=el("svg",{viewBox:(d.coil190?"-14 -4 "+(sz.w+28):"-4 -4 "+(sz.w+8))+" "+(sz.h+8),width:"100%",height:44,preserveAspectRatio:"xMidYMid meet"});var g=el("g",{},mini);d.draw(g,fake);div.appendChild(mini);var nm=document.createElement("div");nm.className="nm";nm.textContent=d.nm;div.appendChild(nm);if(d.ds){var ds2=document.createElement("div");ds2.className="pds";ds2.textContent=d.ds;div.appendChild(ds2)}div.addEventListener("contextmenu",function(ev){ev.preventDefault();showPalMenu(k,ev.clientX,ev.clientY)});return div}
function recentTypes(){try{return JSON.parse(lsGet("gpdo_recent")||"[]").filter(function(k){return SYM[k]&&!SYM[k].hidden})}catch(e){return[]}}
function buildRecent(){var g0=document.getElementById("pal-recent-grid");if(!g0)return;g0.innerHTML="";recentTypes().slice(0,8).forEach(function(k){g0.appendChild(palItem(k))});var h0=document.getElementById("pal-recent-h");var show=g0.children.length?"":"none";if(h0)h0.style.display=show;g0.style.display=show}
function buildPalette(){var pal=document.getElementById("palette"),cats=[];var byCat={};var pqEl=document.getElementById("pal-q");var pq=((pqEl&&pqEl.value)||"").trim().toLowerCase();Object.keys(SYM).forEach(function(k){if(SYM[k].hidden)return;var d=SYM[k];if(pq&&!window.__hit180(d.nm+" "+(d.ds||"")+" "+d.cat+" "+k,pq))return;var c=d.cat;if(!byCat[c]){byCat[c]=[];cats.push(c)}byCat[c].push(k)});pal.innerHTML="";if(window.__pal190){window.__pal190(pal,((pqEl&&pqEl.value)||"").trim());return}if(!pq){var rh=document.createElement("div");rh.className="pcat";rh.id="pal-recent-h";rh.textContent="常用零件（最近使用）";pal.appendChild(rh);var rg=document.createElement("div");rg.className="pal";rg.id="pal-recent-grid";pal.appendChild(rg);buildRecent()}if(pq&&!cats.length){var no=document.createElement("div");no.style.cssText="color:#999;font-size:12px;padding:8px 2px";no.textContent="找不到符合的零件";pal.appendChild(no)}cats.sort(function(a,b){return catRank(a)-catRank(b)});cats.forEach(function(cat){var h=document.createElement("div");h.className="pcat";h.textContent=cat;pal.appendChild(h);var grid=document.createElement("div");grid.className="pal";pal.appendChild(grid);byCat[cat].forEach(function(k){grid.appendChild(palItem(k))})})}
var _pq0=document.getElementById("pal-q");if(_pq0)_pq0.addEventListener("input",function(){buildPalette()});
/* ================= model ops ================= */
function addComp(type,x,y){var d=SYM[type];try{var rc9=JSON.parse(lsGet("gpdo_recent")||"[]");rc9=rc9.filter(function(x9){return x9!==type});rc9.unshift(type);lsSet("gpdo_recent",JSON.stringify(rc9.slice(0,8)));buildRecent()}catch(e9){}var c={id:uid(),type:type,x:snap(x==null?view.x+200+Math.random()*60:x),y:snap(y==null?view.y+160+Math.random()*60:y),rot:0,mir:0,props:{brand:"",model:"",tag:"",station:"",accessories:[]}};
 var td=(typeDefaults&&typeDefaults[type])||null;
 if(td){if(td.brand)c.props.brand=td.brand;if(td.model)c.props.model=td.model;if(ACT[type]&&(td.bore||td.stroke||td.cpm)){c.props.calc={bore:td.bore||20,rod:8,stroke:td.stroke||100,cpm:td.cpm||10}}}
 if(type==="island")c.props.stations=4;if(type==="note")c.props.text="註記文字";if(type==="frl_e")c.props.term="X39";state.comps.push(c);renumber();sel={t:"comp",id:c.id};render();autosave();return c}
function renumber(){var n=1;state.comps.forEach(function(c){c.no=SYM[c.type]&&SYM[c.type].no&&!(c.props&&c.props.bomEx)?n++:null})}/* v1.38：排除在 BOM 外的元件不編號，後面的編號往前補 */
/* v1.6.3：用元素的 transform 屬性直接算座標轉換，不讀瀏覽器排版（getCTM 會強迫整張圖重新排版） */
function __relM(node,stop){var m=[1,0,0,1,0,0],n=node;while(n&&n!==stop){if(n.nodeType!==1)return null;var tg=n.localName;if(tg==="svg"||tg==="use"||tg==="foreignObject"||tg==="symbol")return null;var tl=n.transform&&n.transform.baseVal;if(tl&&tl.numberOfItems){var t=tl.consolidate();if(t){var a=t.matrix;m=[a.a*m[0]+a.c*m[1],a.b*m[0]+a.d*m[1],a.a*m[2]+a.c*m[3],a.b*m[2]+a.d*m[3],a.a*m[4]+a.c*m[5]+a.e,a.b*m[4]+a.d*m[5]+a.f]}}n=n.parentNode}return n===stop?m:null}
function findComp(id){var cs=state.comps;for(var i=0;i<cs.length;i++){if(cs[i].id===id)return cs[i]}return undefined}
function copySel(){var ids=selMulti?selMulti.comps.slice():(sel&&sel.t==="comp"?[sel.id]:[]);if(!ids.length)return;var comps=state.comps.filter(function(c){return ids.indexOf(c.id)>=0}).map(function(c){return JSON.parse(JSON.stringify(c))});var wires=state.wires.filter(function(w){return ids.indexOf(w.from.split(".")[0])>=0&&ids.indexOf(w.to.split(".")[0])>=0}).map(function(w){return JSON.parse(JSON.stringify(w))});clipboard={comps:comps,wires:wires,docks:(state.docks||[]).filter(function(d){return ids.indexOf(d.a.split(".")[0])>=0&&ids.indexOf(d.b.split(".")[0])>=0}).map(function(d){return{a:d.a,b:d.b}})}}
/* 貼上：at＝游標位置（貼在那裡）；沒有給就放在原件旁邊的空位 */
var lastPaste=null;
function clipOffset(at){var x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;clipboard.comps.forEach(function(c){var s=sizeOf(c),r=c.rot===90||c.rot===270,w=r?s.h:s.w,h=r?s.w:s.h,x=c.x+s.w/2,y=c.y+s.h/2;x1=Math.min(x1,x-w/2);x2=Math.max(x2,x+w/2);y1=Math.min(y1,y-h/2);y2=Math.max(y2,y+h/2)});
 if(at){var dx=snap(at.x-(x1+x2)/2),dy=snap(at.y-(y1+y2)/2),k=dx+","+dy;if(lastPaste&&lastPaste.k===k)lastPaste.n++;else lastPaste={k:k,n:0};return[dx+30*lastPaste.n,dy+30*lastPaste.n]}
 var W=x2-x1+40,H=y2-y1+50,vw=cv.getBoundingClientRect();function hit(dx,dy){return state.comps.some(function(o){var b=v127Box(o);return b.x<x2+dx+10&&b.x+b.w>x1+dx-10&&b.y<y2+dy+20&&b.y+b.h>y1+dy-20})}function seen(dx,dy){return x1+dx>=view.x&&x2+dx<=view.x+vw.width/view.z&&y1+dy>=view.y&&y2+dy<=view.y+vw.height/view.z}
 var best=null;for(var n=1;n<=8;n++)[[W*n,0],[0,H*n],[-W*n,0],[0,-H*n]].forEach(function(d){d=[snap(d[0]),snap(d[1])];if(hit(d[0],d[1]))return;if(!best||(!best.v&&seen(d[0],d[1])))best={d:d,v:seen(d[0],d[1])}});return best?best.d:[30,30]}
function pasteClip(at){if(!clipboard||!clipboard.comps.length)return;var of=clipOffset(at),map={},nc=[],nw=[];var rf=function(r){var a=r.split(".");return map[a[0]]+"."+a.slice(1).join(".")};clipboard.comps.forEach(function(c){var c2=JSON.parse(JSON.stringify(c));var nid=uid();map[c.id]=nid;c2.id=nid;c2.x+=of[0];c2.y+=of[1];c2.props.station="";state.comps.push(c2);nc.push(nid)});clipboard.wires.forEach(function(w){var w2=JSON.parse(JSON.stringify(w));w2.id=uid();delete w2._pts;w2.from=rf(w.from);w2.to=rf(w.to);if(w2.route)w2.route.forEach(function(r){r.x+=of[0];r.y+=of[1]});state.wires.push(w2);nw.push(w2.id)});(clipboard.docks||[]).forEach(function(d){state.docks=state.docks||[];state.docks.push({a:rf(d.a),b:rf(d.b)})});sel=null;selMulti={comps:nc,wires:nw};renumber();render();refreshBOM();refreshAir();autosave()}
/* 刪除串在管線中間的元件時，把兩端管線接回來 */
function healAround(id){var c=findComp(id);if(!c||!window.__v160||!window.__v160.inline(c.type))return;var ps=portsOf(c);if((state.docks||[]).some(function(d){return d.a.split(".")[0]===id||d.b.split(".")[0]===id}))return;if(ps.length>2){if(ps.some(function(p){return !/^[12]$/.test(p.id)&&portUsed(id+"."+p.id)}))return;ps=ps.filter(function(p){return /^[12]$/.test(p.id)})}if(ps.length!==2)return;var e=ps.map(function(p){var r=id+"."+p.id;return state.wires.filter(function(w){return w.from===r||w.to===r})});if(e[0].length!==1||e[1].length!==1||e[0][0]===e[1][0])return;var a=e[0][0],b=e[1][0],fa=a.from===id+"."+ps[0].id?a.to:a.from,fb=b.from===id+"."+ps[1].id?b.to:b.from;if(fa===fb)return;var n={id:uid(),from:fa,to:fb,dia:a.dia||b.dia||"",rt2:1};if(a.color||b.color)n.color=a.color||b.color;if(a.hose&&b.hose)n.hose=a.hose;if(a.pilot&&b.pilot)n.pilot=1;if(a.to===id+"."+ps[0].id){}else{n.from=fb;n.to=fa}state.wires.push(n);if(window.__toast)window.__toast("已刪除，兩端的管線已接回")}
function delSel(){if(selMulti&&selMulti.comps.length===1&&!selMulti.wires.length){sel={t:"comp",id:selMulti.comps[0]};selMulti=null}if(selMulti){var ids=selMulti.comps;state.wires=state.wires.filter(function(w){return selMulti.wires.indexOf(w.id)<0&&ids.indexOf(w.from.split(".")[0])<0&&ids.indexOf(w.to.split(".")[0])<0});state.comps=state.comps.filter(function(c){return ids.indexOf(c.id)<0});selMulti=null;sel=null;renumber();render();refreshBOM();refreshAir();autosave();return}
if(!sel)return;if(sel.t==="comp"){var id=sel.id;healAround(id);state.wires=state.wires.filter(function(w){return w.from.split(".")[0]!==id&&w.to.split(".")[0]!==id});state.comps=state.comps.filter(function(c){return c.id!==id})}else if(sel.t==="wire")state.wires=state.wires.filter(function(w){return w.id!==sel.id});else if(sel.t==="bus")state.buses=state.buses.filter(function(b){return b.id!==sel.id});else if(sel.t==="grp")state.groups=state.groups.filter(function(b){return b.id!==sel.id});sel=null;renumber();render();autosave()}
/* ================= wiring ================= */
function portPos(ref){var a=ref.split("."),c=findComp(a[0]);if(!c)return null;if(a[1]&&a[1].slice(0,2)==="e:"&&c.type==="note"){var pe9=a[1].split(":");var sd9=pe9[1],fr9=Math.max(0,Math.min(1000,parseInt(pe9[2])||0))/1000;var se9=sizeOf(c);var px9=sd9==="l"?0:(sd9==="r"?se9.w:fr9*se9.w);var py9=sd9==="t"?0:(sd9==="b"?se9.h:fr9*se9.h);return portWorld(c,{x:px9,y:py9})}var p=portsOf(c).filter(function(q){return q.id===a[1]})[0];if(!p)return null;return portWorld(c,p)}
/* 正在拖、可以插進管線的元件：走線時當作不存在，管線才不會自己閃開 */
function ghostComp(){if(!drag||drag.kind!=="comp"||drag.free||!window.__v160)return "";var c=findComp(drag.id);return c&&window.__v160.loose(c)?c.id:""}
function textObstacles(skipW){var rs=[],gh=ghostComp();state.comps.forEach(function(c){if(c.id===gh)return;var sz=sizeOf(c);var below=(c.props.brand?1:0)+(c.props.model?1:0)+(c.props.station?1:0)+((c.props.accessories||[]).length);if(ACT[c.type]&&c.props.calc)below++;if(below){var pb8=0;try{(SYM[c.type].ports(c)||[]).forEach(function(pp8){if(pp8.y>sz.h)pb8=Math.max(pb8,pp8.y-sz.h)})}catch(e8){}rs.push({x:c.x+sz.w/2-42+(c.props.lblDx||0),y:c.y+sz.h+4+(c.props.lblDy||0),w:84,h:8+pb8+below*16})}if(c.no)rs.push({x:c.x-14,y:c.y-26,w:28,h:22});if(c.props.rlabel)rs.push({x:c.x+sz.w/2-32,y:c.y-38,w:64,h:24});if(c.props.tag)rs.push({x:c.x+sz.w+2,y:c.y-20,w:10+String(c.props.tag).length*9,h:22})});state.wires.forEach(function(ow){if(ow===skipW||!ow.dia||!ow._pts||ow._pts.length<2)return;var im=Math.max(1,Math.floor(ow._pts.length/2));var pa=ow._pts[im-1],pb=ow._pts[im];rs.push({x:(pa[0]+pb[0])/2-22,y:(pa[1]+pb[1])/2-17,w:44,h:19})});return rs}
function pickMidX(w,p1,p2){var base=snap((p1.x+p2.x)/2);var y1=Math.min(p1.y,p2.y),y2=Math.max(p1.y,p2.y);var offs=[0,10,-10,20,-20,30,-30,40,-40,50,-50,60,-60,70,-70,80,-80];var tobs=textObstacles(w);
 for(var i=0;i<offs.length;i++){var mx=base+offs[i];var bad=false;
  for(var j=0;j<state.wires.length&&!bad;j++){var ow=state.wires[j];if(ow===w||!ow._pts)continue;for(var k2=0;k2<ow._pts.length-1;k2++){var a=ow._pts[k2],b=ow._pts[k2+1];if(Math.abs(a[0]-b[0])<.5&&Math.abs(a[0]-mx)<3){var oy1=Math.min(a[1],b[1]),oy2=Math.max(a[1],b[1]);if(Math.min(y2,oy2)-Math.max(y1,oy1)>6){bad=true;break}}}}
  for(var q8=0;q8<tobs.length&&!bad;q8++){var tr8=tobs[q8];if(mx>=tr8.x-2&&mx<=tr8.x+tr8.w+2&&Math.min(y2,tr8.y+tr8.h)-Math.max(y1,tr8.y)>0)bad=true}
  if(!bad)return mx}
 return base}
function wirePts(w){var p1=portPos(w.from),p2=portPos(w.to);if(!p1||!p2)return null;var pts=[[p1.x,p1.y]];if(w.route&&w.route.length){w.route.forEach(function(r){var pp=pts[pts.length-1];var dx=Math.abs(r.x-pp[0]),dy=Math.abs(r.y-pp[1]);if(dx>2&&dy>2){if(dx<=dy){r.x=pp[0]}else{r.y=pp[1]}}pts.push([r.x,r.y])});var lp=pts[pts.length-1];var ldx=Math.abs(p2.x-lp[0]),ldy=Math.abs(p2.y-lp[1]);if(ldx>2&&ldy>2){if(ldx<=ldy){pts.push([p2.x,lp[1]])}else{pts.push([lp[0],p2.y])}}}else{var mx=pickMidX(w,p1,p2);pts.push([mx,p1.y]);pts.push([mx,p2.y])}pts.push([p2.x,p2.y]);return pts} function segInt(a,b,c,d){var rx=b[0]-a[0],ry=b[1]-a[1],sx=d[0]-c[0],sy=d[1]-c[1];var den=rx*sy-ry*sx;if(Math.abs(den)<1e-6)return null;var t=((c[0]-a[0])*sy-(c[1]-a[1])*sx)/den;var u=((c[0]-a[0])*ry-(c[1]-a[1])*rx)/den;if(t>0.03&&t<0.97&&u>0.03&&u<0.97)return{x:a[0]+t*rx,y:a[1]+t*ry,t:t};return null} function distToSeg(p,a,b){var vx=b[0]-a[0],vy=b[1]-a[1],wx=p.x-a[0],wy=p.y-a[1];var c1=vx*wx+vy*wy,c2=vx*vx+vy*vy;var tt=c2?Math.max(0,Math.min(1,c1/c2)):0;var dx=a[0]+tt*vx-p.x,dy=a[1]+tt*vy-p.y;return Math.sqrt(dx*dx+dy*dy)} function insertWaypoint(w,pt){var pts=wirePts(w);var best=1e9,bi=0;for(var i=0;i<pts.length-1;i++){var dd=distToSeg(pt,pts[i],pts[i+1]);if(dd<best){best=dd;bi=i}}if(!w.route)w.route=[];var _a=pts[bi],_b=pts[bi+1],_wx=snap(pt.x),_wy=snap(pt.y);if(_a[0]===_b[0]){_wx=_a[0]}else if(_a[1]===_b[1]){_wy=_a[1]}w.route.splice(bi,0,{x:_wx,y:_wy});return bi} function simplifyWire(w){var pts=wirePts(w);if(!pts||pts.length<3)return;var dd=[pts[0]];for(var i=1;i<pts.length;i++){var q=dd[dd.length-1];if(Math.abs(pts[i][0]-q[0])<0.5&&Math.abs(pts[i][1]-q[1])<0.5)continue;dd.push(pts[i])}var ort=[dd[0]];for(var i=1;i<dd.length;i++){var a=ort[ort.length-1],b=dd[i];var dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1]);if(dx>0.5&&dy>0.5){if(dx<=dy)ort.push([a[0],b[1]]);else ort.push([b[0],a[1]])}ort.push(b)}var fin=[ort[0]];for(var i=1;i<ort.length-1;i++){var a2=fin[fin.length-1],b2=ort[i],c2=ort[i+1];if((Math.abs(a2[0]-b2[0])<0.5&&Math.abs(b2[0]-c2[0])<0.5)||(Math.abs(a2[1]-b2[1])<0.5&&Math.abs(b2[1]-c2[1])<0.5))continue;fin.push(b2)}fin.push(ort[ort.length-1]);if(fin.length<=2){w.route=null}else{w.route=fin.slice(1,fin.length-1).map(function(p){return{x:p[0],y:p[1]}})}} function wireColor(w){if(w.color)return w.color;var m={"φ12":"#1565C0","φ10":"#2E7D32","φ8":"#E65100","φ6":"#8E24AA","φ4":"#C62828","真空φ6":"#4FC3F7","真空φ4":"#90CAF9"};return m[w.dia]||"#111111"}
function wirePath(w,priorPts){var pts=w._pts,r=5,d="";for(var i=0;i<pts.length-1;i++){var a=pts[i],b=pts[i+1];var cr=[];priorPts.forEach(function(op){for(var j=0;j<op.length-1;j++){var ip=segInt(a,b,op[j],op[j+1]);if(ip)cr.push(ip)}});cr.sort(function(m,n){return m.t-n.t});var ang=Math.atan2(b[1]-a[1],b[0]-a[0]),ux=Math.cos(ang),uy=Math.sin(ang);if(i===0)d+="M"+a[0]+","+a[1];for(var k=0;k<cr.length;k++){var ip=cr[k];d+=" L"+(ip.x-ux*r)+","+(ip.y-uy*r)+" A"+r+" "+r+" 0 0 1 "+(ip.x+ux*r)+","+(ip.y+uy*r)}d+=" L"+b[0]+","+b[1]}return d}
/* ================= render ================= */
var cv=document.getElementById("cv");
function applyView(){var r=cv.getBoundingClientRect();cv.setAttribute("viewBox",view.x+" "+view.y+" "+(r.width/view.z)+" "+(r.height/view.z));document.getElementById("zl").textContent=Math.round(view.z*100)+"%"}
function gcIslandTaps(){var used={};state.wires.forEach(function(w){used[w.from]=1;used[w.to]=1});(state.docks||[]).forEach(function(d){used[d.a]=1;used[d.b]=1});if(wiring)used[wiring]=1;if(drag&&drag.kind==="wend"&&drag.id){var wD=state.wires.filter(function(x){return x.id===drag.id})[0];if(wD){used[wD.from]=1;used[wD.to]=1}}state.comps.forEach(function(c){if(c.type!=="island"||!c.props||!c.props.taps||!c.props.taps.length)return;c.props.taps=c.props.taps.filter(function(tp){return used[c.id+"."+tp.id]})})}
function updateHint(){var hE=document.getElementById("hint");if(!hE)return;var ht;
if(typeof exportMode!=="undefined"&&exportMode)ht="拖曳框選要輸出的範圍（Esc 取消）";
else if(wiring)ht="連線中：點另一個接點或元件完成，點空白處或按 Esc 取消";
else if(uiMode==="wire")ht="連線：從接點拖到接點，或依序點兩個接點；按 Esc 結束";
else if(drag&&drag.kind==="wireDrag")ht="拖到目標接點或元件上放開";
else if(selMulti&&(selMulti.comps.length||selMulti.wires.length))ht="已多選 "+(selMulti.comps.length+selMulti.wires.length)+" 項：拖曳整組移動，右鍵批次修改";
else if(sel&&sel.t==="wire")ht="管線：拖任一段調整位置，拖端點改接";
else if(sel&&sel.t==="comp")ht=drag&&drag.kind==="comp"&&dockHint?(dockHint.ins?"放開：接進這條管線（按住 Ctrl 不接）":dockHint.slot?"放開：裝到閥島第 "+(dockHint.slot.i+1)+" 站":"放開：接點直接對接"):"拖曳移動，按住 Ctrl 不吸附；雙擊填資料";
else ht="從接點拖出管線；拖元件移動；右鍵或中鍵拖曳移動圖面，滾輪縮放";
if(hE.textContent!==ht)hE.textContent=ht}
function render(){while(cv.firstChild)cv.removeChild(cv.firstChild);applyView();gcIslandTaps();updateHint();
 var defs=el("defs",{},cv);var pat=el("pattern",{id:"grid",width:20,height:20,patternUnits:"userSpaceOnUse"},defs);el("path",{d:"M20,0 L0,0 0,20",fill:"none",stroke:"#EEEDEB","stroke-width":1},pat);
 el("rect",{x:view.x-2000,y:view.y-2000,width:8000,height:8000,fill:"url(#grid)"},cv);
 var lay=el("g",{id:"drawing"},cv);
 state.buses.forEach(function(b){var g=el("g",{"data-bus":b.id,cursor:"move"},lay);var hl=sel&&sel.t==="bus"&&sel.id===b.id;L(g,b.x,b.y,b.x+b.len,b.y,2.6);if(hl)el("line",{x1:b.x,y1:b.y,x2:b.x+b.len,y2:b.y,stroke:"#1D66AD","stroke-width":8,"stroke-opacity":.25},g);T(g,b.x+4,b.y-6,b.label||"U-1/8",10,"start")});
 state.groups.forEach(function(b){var g=el("g",{"data-grp":b.id,"data-gb":[b.x,b.y,b.w,b.h].join(),cursor:"move"},lay);R(g,b.x,b.y,b.w,b.h,1);if(b.label){var gl9=T(g,b.x+2,b.y-10,b.label,25,"start");if(gl9&&gl9.setAttribute)gl9.setAttribute("font-weight","700")}/* v1.5.0：群組框文字放大一倍、粗體 */if(sel&&sel.t==="grp"&&sel.id===b.id){el("rect",{x:b.x-3,y:b.y-3,width:b.w+6,height:b.h+6,fill:"none",stroke:"#1D66AD","stroke-width":1.5},g);[[b.x+b.w,b.y+b.h/2,"e"],[b.x+b.w/2,b.y+b.h,"s"],[b.x+b.w,b.y+b.h,"se"],[b.x,b.y+b.h,"sw"],[b.x+b.w,b.y,"ne"],[b.x+b.w/2,b.y,"n"],[b.x,b.y+b.h/2,"w"],[b.x,b.y,"nw"]].forEach(function(hd){var curs={e:"ew-resize",w:"ew-resize",n:"ns-resize",s:"ns-resize",se:"nwse-resize",nw:"nwse-resize",ne:"nesw-resize",sw:"nesw-resize"};var hg=el("g",{"data-grh":b.id+":"+hd[2],cursor:curs[hd[2]]||"pointer",style:"pointer-events:all"},g);el("circle",{cx:hd[0],cy:hd[1],r:10,fill:"transparent",stroke:"none"},hg);el("rect",{x:hd[0]-5,y:hd[1]-5,width:10,height:10,rx:2,fill:"#fff",stroke:"#1D66AD","stroke-width":1.5},hg);el("rect",{x:hd[0]-3,y:hd[1]-3,width:6,height:6,rx:1,fill:"#1D66AD"},hg);});}});
 routeAll();var priorPts=[];state.wires.forEach(function(w){if(!w._pts)return;drawWire(w,priorPts,lay);priorPts.push(w._pts)});
 var pulling=uiMode==="wire"||!!wiring||!!(drag&&(drag.kind==="wireDrag"||drag.kind==="wend"));
 state.comps.forEach(function(c){var d=SYM[c.type],sz=sizeOf(c);var tr="translate("+c.x+","+c.y+")";if(c.rot)tr+=" rotate("+c.rot+" "+(sz.w/2)+" "+(sz.h/2)+")";if(c.mir)tr+=" translate("+sz.w+",0) scale(-1,1)";
  var g=el("g",{transform:tr,"data-comp":c.id,cursor:"move"},lay);
  el("rect",{x:-6,y:-6,width:sz.w+12,height:sz.h+12,fill:"transparent",stroke:"none"},g);
  d.draw(g,c);
  var selc=(sel&&sel.t==="comp"&&sel.id===c.id)||(selMulti&&selMulti.comps.indexOf(c.id)>=0);
  if(selc)el("rect",{x:-6,y:-6,width:sz.w+12,height:sz.h+12,fill:"none",stroke:"#1D66AD","stroke-width":1.4,"stroke-dasharray":"4 3"},g);
  if(sel&&sel.t==="comp"&&sel.id===c.id&&c.type==="island")el("rect",{x:sz.w+14,y:sz.h/2-9,width:11,height:18,fill:"#1D66AD",stroke:"#fff","stroke-width":1,"data-islres":c.id,cursor:"ew-resize"},g);
  portsOf(c).forEach(function(p){var pg=el("g",{"data-port":c.id+"."+p.id,cursor:"crosshair"},g);el("circle",{cx:p.x,cy:p.y,r:10,fill:"transparent",stroke:"none"},pg);var act=wiring&&wiring===c.id+"."+p.id;if(act)portTag(pg,p.x,p.y,c,p);el("circle",{cx:p.x,cy:p.y,r:act?pxW(4.5,4,15):(pulling?pxW(3.5,3,11):3),fill:act||pulling?"#1D66AD":"#fff",stroke:"#111","stroke-width":1.2,"fill-opacity":pulling||act?1:.9},pg)});
  var lg=el("g",{transform:"translate("+c.x+","+c.y+")","data-lg":c.id},lay);
  if(c.no)T(lg,-2,-10,String(c.no),11,"start").setAttribute("font-weight","bold");
  if(c.props.rlabel){var rl=T(lg,sz.w/2,-22,c.props.rlabel,11);rl.setAttribute("font-weight","bold");rl.setAttribute("fill","#E4002B")}
  if(c.props.tag){var tg7=T(lg,sz.w+4,-4,c.props.tag,12,"start");tg7.setAttribute("fill","#1B64F0");tg7.setAttribute("font-weight","600")}
  var pb9=0;try{(SYM[c.type].ports(c)||[]).forEach(function(pp9){if(pp9.y>sz.h)pb9=Math.max(pb9,pp9.y-sz.h)})}catch(e9){}
  var ldx=c.props.lblDx||0,ldy=c.props.lblDy||0;var lo9=c.props.lblOfs||{};var yy9=sz.h+16+pb9;
  var mk9=function(key,txt,fs,fill,fw){var o9=lo9[key]||[0,0];var e9b=T(lg,sz.w/2+ldx+o9[0],yy9+ldy+o9[1],txt,fs);e9b.setAttribute("fill",fill);if(fw)e9b.setAttribute("font-weight",fw);e9b.setAttribute("data-lbl",c.id);e9b.setAttribute("data-lblk",key);e9b.setAttribute("cursor","move");e9b.setAttribute("pointer-events","bounding-box");yy9+=fs+5;return e9b};
  if(c.props.brand)mk9("b",c.props.brand,10.5,"#1B64F0","700");
  if(c.props.station)mk9("s",String(c.props.station),13,"#111111","800");
  if(c.props.model)mk9("m",c.props.model,10.5,"#E4002B","700");(c.props.accessories||[]).forEach(function(a9,ai9){if(!a9||(!a9.nm&&!a9.model))return;mk9("a"+ai9,(a9.nm?a9.nm+" ":"")+(a9.model||"")+((a9.qty||1)>1?" ×"+a9.qty:""),8,"#6B6B6B","300")});
  if(ACT[c.type]&&c.props.calc&&!c.props.calc._d&&c.props.calc.cpm>0)mk9("c",(c.props.calc.cpm||0)+" 次/分",8.5,"#2C2C2B","")
 });
 /* v1.38：空白畫布改由起手卡片引導 */
 state.docks=(state.docks||[]).filter(function(d){return portPos(d.a)&&portPos(d.b)});
 state.docks.forEach(function(d,di){var p7=portPos(d.a);if(!p7)return;var g6=el("g",{"data-dock":di,cursor:"pointer"},lay);el("circle",{cx:p7.x,cy:p7.y,r:6.5,fill:"#FFD54F",stroke:"#8a6d1a","stroke-width":1},g6);el("rect",{x:p7.x-2.6,y:p7.y-.8,width:5.2,height:4,rx:.8,fill:"#6b5410"},g6);el("path",{d:"M "+(p7.x-1.7)+" "+(p7.y-.8)+" v -1.6 a 1.7 1.7 0 0 1 3.4 0 v 1.6",fill:"none",stroke:"#6b5410","stroke-width":1.1},g6)});
 drawOv();renderProps()}
/* 一條管線的圖形；整張重畫與拖曳中的局部重畫共用 */
function drawWire(w,priorPts,lay){var d=wirePath(w,priorPts);var g=el("g",{"data-wire":w.id,cursor:"pointer"},lay);el("path",{d:d,fill:"none",stroke:"transparent","stroke-width":pxW(16,12,60)},g);var hl=(sel&&sel.t==="wire"&&sel.id===w.id)||(selMulti&&selMulti.wires.indexOf(w.id)>=0);var wc=w.hose?(w.color||"#C77800"):wireColor(w);var pa9={d:d,fill:"none",stroke:hl?"#1D66AD":wc,"stroke-width":w.hose?(hl?4:3.2):(hl?2.4:1.7),"stroke-opacity":(w.dia||"").indexOf("真空")===0?0.55:1};if(w.hose)pa9["stroke-dasharray"]="10 6";el("path",pa9,g);var mlab=w.hose?(w.label||("膠管"+(w.dia?" "+w.dia:""))):(w.label?w.label+(w.dia?" "+w.dia:""):w.dia);if(mlab){var im=Math.max(1,Math.floor(w._pts.length/2));var pa=w._pts[im-1],pb=w._pts[im];var mx=(pa[0]+pb[0])/2,my=(pa[1]+pb[1])/2;var vtc=Math.abs(pa[0]-pb[0])<1;var dt=el("text",{x:vtc?mx+5:mx,y:vtc?my+5:my-5,"font-size":14,"font-family":"Arial","text-anchor":vtc?"start":"middle",fill:wc,stroke:"#fff","stroke-width":3,"paint-order":"stroke","data-wlab":"1"},g);dt.textContent=mlab}if(hl&&w.route){w.route.forEach(function(rp,vi){el("rect",{x:rp.x-7,y:rp.y-7,width:14,height:14,fill:"transparent",stroke:"none","data-wv":w.id+":"+vi,cursor:"move"},g);el("rect",{x:rp.x-5,y:rp.y-5,width:10,height:10,fill:"#1D66AD",stroke:"#fff","stroke-width":1,"data-wv":w.id+":"+vi,cursor:"move"},g)})}if(hl&&uiMode!=="wire"&&w._pts.length){[["from",w._pts[0]],["to",w._pts[w._pts.length-1]]].forEach(function(en){el("circle",{cx:en[1][0],cy:en[1][1],r:16,fill:"transparent",stroke:"none","data-wend":w.id+":"+en[0],cursor:"grab"},g);el("circle",{cx:en[1][0],cy:en[1][1],r:8,fill:"#fff",stroke:"#1D66AD","stroke-width":2.4,"data-wend":w.id+":"+en[0],cursor:"grab"},g)})}return g}
/* 拉線預覽、吸附提示、對齊線與接點提示獨立一層：滑鼠移動時只重畫這一層，不必重畫整張圖；輸出圖檔也不會帶到 */
function drawOv(){var lay=document.getElementById("ov170");if(!lay){lay=el("g",{id:"ov170","pointer-events":"none"},cv)}while(lay.firstChild)lay.removeChild(lay.firstChild);
 var pvF=wiring||(drag&&drag.kind==="wireDrag"?drag.from:null);if(pvF&&mouseW&&portPos(pvF)){var p=portPos(pvF);var tpv=hoverPort&&hoverPort!==pvF?portPos(hoverPort):(hoverIsl?{x:hoverIsl.x,y:hoverIsl.y}:null);var tx0=tpv?tpv.x:mouseW.x,ty0=tpv?tpv.y:mouseW.y;var V6=window.__v160,pd6=V6?V6.pdir(pvF):null,pv6=null;if(V6&&hoverPort&&hoverPort!==pvF){try{pv6=V6.smart({from:pvF,to:hoverPort,rt2:1})}catch(e6){}}var dp6=pv6?"M"+pv6.map(function(q6){return q6[0]+","+q6[1]}).join(" L"):(pd6&&pd6[0]===0?"M"+p.x+","+p.y+" L"+p.x+","+ty0+" L"+tx0+","+ty0:"M"+p.x+","+p.y+" L"+tx0+","+p.y+" L"+tx0+","+ty0);if(p)el("path",{d:dp6,fill:"none",stroke:tpv?"#00B860":"#1D66AD","stroke-width":pxW(tpv?2.2:1.6,1.4,7),"stroke-dasharray":tpv?"none":"5 4","pointer-events":"none"},lay)}
 if(drag&&drag.kind==="wend"&&mouseW){var w5=state.wires.filter(function(x){return x.id===drag.id})[0];if(w5){var oth=portPos(drag.end==="from"?w5.to:w5.from);var tp5=hoverPort?portPos(hoverPort):null;if(oth)el("line",{x1:oth.x,y1:oth.y,x2:tp5?tp5.x:mouseW.x,y2:tp5?tp5.y:mouseW.y,stroke:"#00B860","stroke-width":1.6,"stroke-dasharray":"5 4","pointer-events":"none"},lay)}}
 if((uiMode==="wire"||wiring||(drag&&drag.kind==="wireDrag"))&&hoverIsl&&!hoverPort){el("circle",{cx:hoverIsl.x,cy:hoverIsl.y,r:13,fill:"none",stroke:"#00B860","stroke-width":2,"pointer-events":"none"},lay);el("circle",{cx:hoverIsl.x,cy:hoverIsl.y,r:4,fill:"#00B860","pointer-events":"none"},lay)}
 if(dockHint&&drag&&drag.kind==="comp"){if(dockHint.ins){var wi0=state.wires.filter(function(x){return x.id===dockHint.ins})[0];if(wi0&&wi0._pts)el("path",{d:wirePath(wi0,[]),fill:"none",stroke:"#00B860","stroke-width":pxW(4,2.5,12),"stroke-opacity":.55},lay)}else if(dockHint.slot){var hs0=dockHint.slot,hw0=ISP(hs0.is);el("rect",{x:hs0.sx-hw0/2,y:hs0.topY-3,width:hw0,height:6,fill:"#00B860","pointer-events":"none"},lay)}else el("circle",{cx:dockHint.x,cy:dockHint.y,r:pxW(9,7,34),fill:"none",stroke:"#00B860","stroke-width":pxW(2,1.4,7),"pointer-events":"none"},lay)}
 if(alignGuide&&drag&&drag.kind==="comp"){if(alignGuide.gy)el("line",{x1:alignGuide.gy.x1,y1:alignGuide.gy.y,x2:alignGuide.gy.x2,y2:alignGuide.gy.y,stroke:"#E91E63","stroke-width":1.2,"stroke-dasharray":"5 4","pointer-events":"none"},lay);if(alignGuide.gx)el("line",{x1:alignGuide.gx.x,y1:alignGuide.gx.y1,x2:alignGuide.gx.x,y2:alignGuide.gx.y2,stroke:"#E91E63","stroke-width":1.2,"stroke-dasharray":"5 4","pointer-events":"none"},lay)}
 if(hoverPort){var hc=findComp(hoverPort.split(".")[0]),hp=hc&&portPos(hoverPort);if(hp){el("circle",{cx:hp.x,cy:hp.y,r:pxW(9,7,34),fill:"none",stroke:"#00B860","stroke-width":pxW(2,1.4,7)},lay);el("circle",{cx:hp.x,cy:hp.y,r:pxW(4.5,4,15),fill:"#1D66AD",stroke:"#111","stroke-width":1.2},lay);var hd=portsOf(hc).filter(function(p){return p.id===hoverPort.split(".")[1]})[0];if(hd)portTag(lay,hp.x,hp.y,hc,hd)}}}
function portTag(g,x,y,c,p){
 if(g.hasAttribute("data-port")){
  var local=T(g,x+17,y-11,window.__plab131(c,p),10);local.setAttribute("fill","#00875A");local.setAttribute("pointer-events","none");return
 }
 var start=wiring||(drag&&drag.kind==="wireDrag"?drag.from:null);
 if(drag&&drag.kind==="wend"){
  var line=state.wires.find(function(w){return w.id===drag.id});
  if(line)start=drag.end==="from"?line.to:line.from
 }
 var warning=start&&wireAdvice(start,c.id+"."+p.id),color=warning?"#B45309":"#00875A";
 var text=window.__plab131?window.__plab131(c,p):String(p.id);
 if(start)text=warning||"接到 "+(c.props.tag||SYM[c.type].nm)+" · "+text;
 var label=T(g,x,y+(y-view.y<45/view.z?33:-19)/view.z,text,13/view.z,"middle");
 label.setAttribute("font-size",13/view.z);
 label.setAttribute("fill",color);label.setAttribute("stroke","white");label.setAttribute("stroke-width",4/view.z);
 label.setAttribute("paint-order","stroke");label.setAttribute("font-weight","700");label.setAttribute("data-snap250","1");
 var half=label.getComputedTextLength()/2+6/view.z;
 label.setAttribute("x",Math.max(view.x+half,Math.min(x,view.x+cv.clientWidth/view.z-half)));
 if(warning)el("circle",{cx:x,cy:y,r:10/view.z,fill:"none",stroke:color,"stroke-width":3/view.z},g)
}
function renderOv(){updateHint();drawOv()}
/* ================= props panel ================= */
function renderProps(){var box=document.getElementById("props");box.innerHTML="";if(!sel)return;var h="";
 if(sel.t==="comp"){var c=findComp(sel.id);if(!c)return;var d=SYM[c.type];h+='<div class="propbox"><h4>已選：'+(c.no?c.no+". ":"")+d.nm+'</h4>';
  if(c.type==="island")h+='<label class="f">站數（可拖曳藍色手把無限延伸）</label><input type="number" id="pp-st" min="1" max="999" value="'+(c.props.stations||4)+'">'+'<label class="f">站距（閥寬）</label><select id="pp-pitch">'+[[30,"窄 30"],[60,"寬 60"],[75,"75"],[150,"150"],[225,"225 預設"],[100,"閥寬 100"]].map(function(o){return'<option value="'+o[0]+'"'+((c.props.pitch||30)===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select><div class="note">選取閥島後可按 ＋／－ 或鍵盤 [ ] 增減站數</div>';
  if(c.type==="note")h+='<label class="f">註記內容</label><input type="text" id="pp-txt" value="'+(c.props.text||"").replace(/"/g,"&quot;")+'"><div class="row2"><div><label class="f">字級 px</label><input type="number" id="pp-fs" min="8" max="48" value="'+(c.props.size||12)+'"></div><div><label class="f">顏色</label><input type="color" id="pp-fc" value="'+(c.props.color||"#2C2C2B")+'"></div></div>';if(c.type==="frl_e")h+='<label class="f">電氣端子</label><input type="text" id="pp-term" value="'+(c.props.term||"X39").replace(/"/g,"&quot;")+'">';if(ACT[c.type]){var _cc=c.props.calc||(c.props.calc={bore:20,rod:8,stroke:100,cpm:10,_d:1});h+='<label class="f">動作次數（次/分）</label><input type="number" id="pp-cpm" min="0" value="'+_cc.cpm+'"><div class="row2"><div><label class="f">缸徑 mm</label><input type="number" id="pp-bore" value="'+_cc.bore+'"></div><div><label class="f">行程 mm</label><input type="number" id="pp-stroke" value="'+_cc.stroke+'"></div></div>';}
  if(ACT[c.type])h+='<label class="f" style="color:#E4002B">名稱 / 標籤 / 站位（紅色粗體，顯示於元件上方）</label><input type="text" id="pp-rlabel" placeholder="例：夾料缸 A1" value="'+(c.props.rlabel||"").replace(/"/g,"&quot;")+'">';
  h+='<label class="f">標籤（如 Y1、X2）</label><input type="text" id="pp-tag" value="'+(c.props.tag||"").replace(/"/g,"&quot;")+'">';
  h+='<label class="f">配件（型號於 BOM 顯示為 編號.1、編號.2…）</label><div id="pp-accs"></div><div class="btnrow"><button class="btn" id="pp-accadd">＋ 加入配件</button></div>';
  h+='<div class="row2"><div><label class="f">品牌</label><input type="text" id="pp-brand" list="dl-brand" value="'+(c.props.brand||"").replace(/"/g,"&quot;")+'"></div><div><label class="f">型號</label><input type="text" id="pp-model" value="'+(c.props.model||"").replace(/"/g,"&quot;")+'"></div></div><div class="note">雙擊元件可開完整資料視窗（品牌／型號／配件清單）。</div></div>'}
 else if(sel.t==="wire"){var w=state.wires.filter(function(x){return x.id===sel.id})[0];if(!w)return;h+='<div class="propbox"><h4>已選：管線</h4><label class="f">管徑</label><select id="pp-dia"><option value="">（不標註）</option>'+["φ12","φ10","φ8","φ6","φ4","真空φ6","真空φ4"].map(function(o){return '<option'+(w.dia===o?" selected":"")+'>'+o+'</option>'}).join("")+'</select></div>'}
 else if(sel.t==="bus"){var b=state.buses.filter(function(x){return x.id===sel.id})[0];if(!b)return;h+='<div class="propbox"><h4>已選：氣源母線</h4><label class="f">標示</label><input type="text" id="pp-bl" value="'+(b.label||"U-1/8")+'"><label class="f">長度</label><input type="number" id="pp-blen" value="'+b.len+'" step="20"></div>'}
 else if(sel.t==="grp"){var b2=state.groups.filter(function(x){return x.id===sel.id})[0];if(!b2)return;h+='<div class="propbox"><h4>已選：群組框</h4><label class="f">標示（模組名）</label><input type="text" id="pp-gl" value="'+(b2.label||"").replace(/"/g,"&quot;")+'"><div class="row2"><div><label class="f">寬</label><input type="number" id="pp-gw" value="'+b2.w+'" step="20"></div><div><label class="f">高</label><input type="number" id="pp-gh" value="'+b2.h+'" step="20"></div></div></div>'}
 box.innerHTML=h;
 var bind=function(id,fn){var e=document.getElementById(id);if(e)e.addEventListener("input",fn)};
 if(sel.t==="comp"){var c2=findComp(sel.id);bind("pp-st",function(e){c2.props.stations=Math.max(1,Math.min(999,parseInt(e.target.value)||4));render();autosave()});(function(){var pe=document.getElementById("pp-pitch");if(pe)pe.addEventListener("change",function(e){window.__isl.setPitch(c2,parseInt(e.target.value)||30);render();autosave()})})();var _bb=document.getElementById("pp-brand");if(_bb){_bb.addEventListener("input",function(e){c2.props.brand=e.target.value;render();autosave()});document.getElementById("pp-model").addEventListener("input",function(e){c2.props.model=e.target.value;render();autosave()})}bind("pp-txt",function(e){c2.props.text=e.target.value;render();autosave()});bind("pp-fs",function(e){c2.props.size=parseInt(e.target.value)||12;render();autosave()});bind("pp-fc",function(e){c2.props.color=e.target.value;render();autosave()});bind("pp-rlabel",function(e){c2.props.rlabel=e.target.value;render();autosave()});bind("pp-tag",function(e){c2.props.tag=e.target.value;render();autosave()});bind("pp-term",function(e){c2.props.term=e.target.value;render();autosave()});
  if(ACT[c2.type])["bore","stroke","cpm"].forEach(function(key){
   var inp=q("pp-"+key);
   inp.addEventListener("change",function(){
    var next=Object.assign({},c2.props.calc);next[key]=inp.valueAsNumber;
    var msg=calcError(next);
    if(msg){inp.value=c2.props.calc[key];uiAlert(msg);return}
    delete next._d;c2.props.calc=next;render();autosave()
   })
  });
  var accBox=document.getElementById("pp-accs");if(accBox){var redraw=function(){accBox.innerHTML="";c2.props.accessories.forEach(function(a,i){var row=document.createElement("div");row.className="acc-it";var qa=function(t){return String(t||"").replace(/"/g,"&quot;")};row.innerHTML='<input type="text" placeholder="名稱" value="'+qa(a.nm)+'" class="a-nm"><input type="text" placeholder="廠商／品牌" value="'+qa(a.brand)+'" class="a-br" list="dl-brand"><input type="text" placeholder="型號" value="'+qa(a.model)+'" class="a-md"><input type="number" value="'+(a.qty||1)+'" min="1" class="a-q" title="數量"><button class="btn a-x" title="刪除這個配件">×</button>';var ins=row.querySelectorAll("input");ins[0].addEventListener("input",function(e){a.nm=e.target.value;autosave()});ins[1].addEventListener("input",function(e){a.brand=e.target.value;autosave()});ins[2].addEventListener("input",function(e){a.model=e.target.value;autosave()});
  ins[3].addEventListener("input",function(){if(validQty(this.valueAsNumber)){a.qty=this.valueAsNumber;autosave()}else this.reportValidity()});
  ins[3].addEventListener("change",function(){if(!validQty(this.valueAsNumber)){this.value=a.qty||1;uiAlert("配件數量須為正整數，已保留原值")}});
  row.querySelector("button").addEventListener("click",function(){c2.props.accessories.splice(i,1);redraw();autosave()});accBox.appendChild(row)})};redraw();document.getElementById("pp-accadd").addEventListener("click",function(){c2.props.accessories.push({nm:"",brand:"",model:"",qty:1});redraw();autosave()})}}
 if(sel.t==="wire"){bind("pp-dia",function(e){var line=state.wires.find(function(x){return x.id===sel.id});if(!setDiameter([line],e.target.value)){e.target.value=line.dia||"";return}render();autosave()})}
 if(sel.t==="bus"){bind("pp-bl",function(e){state.buses.filter(function(x){return x.id===sel.id})[0].label=e.target.value;render();autosave()});bind("pp-blen",function(e){state.buses.filter(function(x){return x.id===sel.id})[0].len=Math.max(60,parseInt(e.target.value)||300);render();autosave()})}
 if(sel.t==="grp"){bind("pp-gl",function(e){state.groups.filter(function(x){return x.id===sel.id})[0].label=e.target.value;render();autosave()});bind("pp-gw",function(e){state.groups.filter(function(x){return x.id===sel.id})[0].w=Math.max(60,parseInt(e.target.value)||200);render();autosave()});bind("pp-gh",function(e){state.groups.filter(function(x){return x.id===sel.id})[0].h=Math.max(60,parseInt(e.target.value)||160);render();autosave()})}}
/* ================= pointer interactions ================= */
var drag=null,mouseW=null,alignGuide=null,dockHint=null,downX=0,downY=0;
/* v1.7：點選與吸附範圍以「螢幕像素」計算，縮小看整張圖時一樣好點 */
function pxW(px,lo,hi){return Math.max(lo,Math.min(hi,px/view.z))}
function bodyAt(w){for(var i=state.comps.length-1;i>=0;i--){var c=state.comps[i];if(c.type==="island"||c.type==="note")continue;var b=v127Box(c);if(w.x>=b.x&&w.x<=b.x+b.w&&w.y>=b.y&&w.y<=b.y+b.h)return c}return null}
function portUsed(ref){return state.wires.some(function(x){return x.from===ref||x.to===ref})||(state.docks||[]).some(function(d){return d.a===ref||d.b===ref})}
/* 從哪個接點開始拉線：元件本體內的範圍收小，讓本體留給「拖曳移動」 */
function startPort(w){return nearestPort(w,null,bodyAt(w)?pxW(11,0,11):pxW(13,10,36))}
function routeAll(){
 state.wires.forEach(function(w){w._pts=null});
 state.wires.forEach(function(w){w._pts=wirePts(w)})
}
function portRole(ref){
 var parts=ref.split("."),c=findComp(parts[0]),p=parts[1],s=window.__sim;
 if(!c||!s)return "";
 var t=s.bt(c.type);
 if(t==="air_source"||t==="compressor"||isRegulator(c)&&p==="2")return "source";
 if(isRegulator(c)&&p==="1")return "inlet";
 if(t==="flowout"||t==="flowin")return p==="1"?"toCylinder":p==="2"?"toValve":"";
 if(/^silencer|^exh_clean$/.test(t))return "vent";
 if(s.ACTS[c.type]&&/^[AB]$/.test(p))return "cylinder";
 if(__v160.isValveC(c))return {"1":"feed","2":"work","4":"work","3":"exhaust","5":"exhaust"}[p]||"";
 return ""
}
function wireAdvice(a,b){
 var roles=[portRole(a),portRole(b)];
 if(roles[0]==="source"&&roles[1]==="source")return "注意：兩側都是供氣出口，請確認接法";
 if(roles.includes("source")&&roles.includes("exhaust"))return "注意：氣源接排氣口，請確認是否雙壓供氣";
 if(roles.includes("source")&&roles.includes("work"))return "注意：一般供氣請接 1 口";
 if(roles.includes("source")&&roles.includes("vent"))return "注意：氣源直通消音器會持續漏氣";
 if(roles.includes("cylinder")&&(roles.includes("feed")||roles.includes("exhaust")))return "注意：氣缸通常接 2 或 4 工作口";
 if(roles.includes("vent")&&(roles.includes("work")||roles.includes("feed")))return "注意：消音器通常接排氣口";
 if(roles.includes("toValve")&&roles.includes("cylinder")||roles.includes("toCylinder")&&roles.includes("work"))return "注意：調速閥 1 接氣缸，2 接方向閥";
 return ""
}
function aimPort(w,excl){
 var np=nearestPort(w,excl,pxW(26,16,90));
 if(np&&np.d<=pxW(9,5,30))return np;
 var b=bodyAt(w);if(!b||b.id===String(excl).split(".")[0])return np;
 var src=excl&&portPos(excl),role=excl&&portRole(excl),best=null;
 var match={source:["feed","inlet"],feed:["source"],inlet:["source"],cylinder:["work","toCylinder"],
  work:["cylinder","toValve"],toCylinder:["cylinder"],toValve:["work"],exhaust:["vent"],vent:["exhaust"]};
 portsOf(b).forEach(function(p){
  var ref=b.id+"."+p.id,q=portWorld(b,p);
  if(src&&Math.hypot(q.x-src.x,q.y-src.y)<16)return;
  var d=Math.hypot(q.x-w.x,q.y-w.y),score=d+(portUsed(ref)?200:0);
  if(role&&match[role].includes(portRole(ref)))score-=500;
  if(src&&wireAdvice(excl,ref))score+=1000;
  if(!best||score<best.score)best={ref:ref,x:q.x,y:q.y,d:d,score:score}
 });
 return best||np
}
function hasWire(a,b,skip){
 return state.wires.some(function(w){return w!==skip&&((w.from===a&&w.to===b)||(w.from===b&&w.to===a))})
}
function canWire(a,b,skip){
 if(a.split(".")[0]===b.split(".")[0]){uiAlert("同一元件的接點不能互連");return false}
 if(hasWire(a,b,skip)||(state.docks||[]).some(function(d){return d.a===a&&d.b===b||d.a===b&&d.b===a})){uiAlert("這兩個接點已經連過了");return false}
 var warning=wireAdvice(a,b);if(warning)uiAlert(warning+"（可按 Ctrl+Z 復原）");
 return true
}
function addWire(a,b){if(!canWire(a,b))return false;state.wires.push({id:uid(),from:a,to:b,dia:newDia(),rt2:1});return true}
/* 新管線的管徑：工具列「管徑」選的值 */
function newDia(){return lsGet("pt170_dia")||""}
function nearestWire(w,tol){var best=null;state.wires.forEach(function(x){var P=x._pts;if(!P)return;for(var i=0;i<P.length-1;i++){var d=distToSeg(w,P[i],P[i+1]);if(d<=tol&&(!best||d<best.d))best={id:x.id,seg:i,d:d}}});return best}
/* 拖曳管線的一段：兩端接在接點上的那一段會自動留一小截再轉彎 */
function beginSeg(id,seg){var w=state.wires.filter(function(x){return x.id===id})[0];if(!w||!w._pts||!w._pts[seg+1])return null;var P=w._pts.map(function(p){return[p[0],p[1]]}),a=P[seg],b=P[seg+1];var len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<1)return null;var or=Math.abs(a[0]-b[0])<.5?"v":(Math.abs(a[1]-b[1])<.5?"h":null);if(!or)return null;var k=Math.min(16,len/3)/len,last=seg===P.length-2;
 if(last){var t=[b[0]-(b[0]-a[0])*k,b[1]-(b[1]-a[1])*k];P.splice(seg+1,0,t,t.slice())}
 if(seg===0){var u=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];P.splice(1,0,u,u.slice());seg=2}
 w.route=P.slice(1,-1).map(function(p){return{x:p[0],y:p[1]}});return{kind:"wseg",id:id,i:seg,orient:or,mv:1}}
function evtW(ev){var r=cv.getBoundingClientRect();return{x:view.x+(ev.clientX-r.left)/view.z,y:view.y+(ev.clientY-r.top)/view.z}}
cv.addEventListener("pointerdown",function(ev){var t=ev.target,w=evtW(ev);if(ev.button===2)return;downX=ev.clientX;downY=ev.clientY;
 if(exportMode){drag={kind:"exprect",x0:w.x,y0:w.y,cx0:ev.clientX,cy0:ev.clientY};mqDiv.style.display="block";mqDiv.style.left=ev.clientX+"px";mqDiv.style.top=ev.clientY+"px";mqDiv.style.width="0px";mqDiv.style.height="0px";cv.setPointerCapture(ev.pointerId);return}
 var dk=t.closest?t.closest("[data-dock]"):null;
 if(dk&&ev.button===0){var dii=parseInt(dk.getAttribute("data-dock")),dcl={};dockCluster(state.docks[dii].a.split(".")[0]).forEach(function(i3){var c3=findComp(i3);if(c3)dcl[i3]={x:c3.x,y:c3.y}});drag={kind:"dockmove",x0:w.x,y0:w.y,co:dcl,undock:dii};cv.setPointerCapture(ev.pointerId);return}
 if(ev.shiftKey&&uiMode!=="wire"){var ssw=t.closest?t.closest("[data-wire]"):null;var ssc=t.closest?t.closest("[data-comp]"):null;
  var swid7=ssw?ssw.getAttribute("data-wire"):null;
  if(!swid7){var bwd7=12,bw7=null;state.wires.forEach(function(ww){var pts=ww._pts;if(!pts)return;for(var si=0;si+1<pts.length;si++){var d7=__segd(w.x,w.y,pts[si][0],pts[si][1],pts[si+1][0],pts[si+1][1]);if(d7<bwd7){bwd7=d7;bw7=ww.id}}});swid7=bw7}
  if(swid7){if(!selMulti)selMulti={comps:sel&&sel.t==="comp"?[sel.id]:[],wires:sel&&sel.t==="wire"?[sel.id]:[]};
   var swi=selMulti.wires.indexOf(swid7);if(swi>=0)selMulti.wires.splice(swi,1);else selMulti.wires.push(swid7);
   sel=null;render();return}
  if(ssc){var sc7=findComp(ssc.getAttribute("data-comp"));
   if(sc7){if(selMulti&&selMulti.comps.indexOf(sc7.id)>=0){var mo7={};selMulti.comps.forEach(function(id2){var cc=findComp(id2);if(cc)mo7[id2]={x:cc.x,y:cc.y}});var mw7={};state.wires.forEach(function(ww){var inSel7=selMulti.wires.indexOf(ww.id)>=0||(selMulti.comps.indexOf(ww.from.split(".")[0])>=0&&selMulti.comps.indexOf(ww.to.split(".")[0])>=0);if(inSel7&&ww.route)mw7[ww.id]=ww.route.map(function(r){return{x:r.x,y:r.y}})});drag={kind:"multi",x0:w.x,y0:w.y,mo:mo7,mw:mw7,tapToggle:sc7.id,sx:w.x,sy:w.y}}
    else{var clIds7=dockCluster(sc7.id);
     if(clIds7.length>1){var cco7={};clIds7.forEach(function(id3){var cc3=findComp(id3);if(cc3)cco7[id3]={x:cc3.x,y:cc3.y}});drag={kind:"dockmove",x0:w.x,y0:w.y,co:cco7,tapToggle:sc7.id,sx:w.x,sy:w.y}}
     else drag={kind:"comp",id:sc7.id,dx:w.x-sc7.x,dy:w.y-sc7.y,ox:sc7.x,oy:sc7.y,tapToggle:sc7.id,sx:w.x,sy:w.y}}
    cv.setPointerCapture(ev.pointerId);render();return}}}
 var wend=t.closest?t.closest("[data-wend]"):null;
 if(wend){var wep=wend.getAttribute("data-wend").split(":");drag={kind:"wend",id:wep[0],end:wep[1]};cv.setPointerCapture(ev.pointerId);return}
 var ir=t.closest?t.closest("[data-islres]"):null;
 if(ir){drag={kind:"islres",id:ir.getAttribute("data-islres")};cv.setPointerCapture(ev.pointerId);return}
 var pg=t.closest?t.closest("[data-port]"):null;
 if(uiMode==="wire"||wiring){var np3=aimPort(w,wiring);var isl3=wiring&&window.__hitIsl132?window.__hitIsl132(w,wiring):null;if(np3&&window.__islPref131&&window.__islPref131(w,np3))np3=null;var ref=np3?np3.ref:(pg&&!isl3?pg.getAttribute("data-port"):null);
  if(ref){if(!wiring){drag={kind:"wireDrag",from:ref,sx:w.x,sy:w.y};cv.setPointerCapture(ev.pointerId)}else if(wiring!==ref){var ok3=addWire(wiring,ref);wiring=null;hoverPort=null;render();if(ok3)autosave();return}else wiring=null;hoverPort=null;render();return}}
 var lbg=t.closest?t.closest("[data-lbl]"):null;if(lbg&&uiMode!=="wire"&&!wiring&&!ev.shiftKey&&ev.button===0){var lc0=findComp(lbg.getAttribute("data-lbl"));if(lc0){var lk0=lbg.getAttribute("data-lblk")||"";var lo0=(lc0.props.lblOfs||{})[lk0]||[0,0];drag=lk0?{kind:"lbl",id:lc0.id,key:lk0,sx:w.x,sy:w.y,ox:lo0[0],oy:lo0[1]}:{kind:"lbl",id:lc0.id,sx:w.x,sy:w.y,ox:lc0.props.lblDx||0,oy:lc0.props.lblDy||0};cv.setPointerCapture(ev.pointerId);return}}var wv=t.closest?t.closest("[data-wv]"):null;if(wv){var wp=wv.getAttribute("data-wv").split(":");var wr0=state.wires.filter(function(x){return x.id===wp[0]})[0];sel={t:"wire",id:wr0.id};drag={kind:"wvertex",id:wr0.id,vi:parseInt(wp[1])};cv.setPointerCapture(ev.pointerId);render();return}var cg=t.closest?t.closest("[data-comp]"):null;
// FIX: if wire selected, check wend grips by proximity before allowing comp drag
if(sel&&sel.t==="wire"&&uiMode!=="wire"&&!wend){var sw9=state.wires.filter(function(x){return x.id===sel.id})[0];if(sw9&&sw9._pts&&sw9._pts.length){var fp=sw9._pts[0],lp=sw9._pts[sw9._pts.length-1];var d2f=Math.hypot(w.x-fp[0],w.y-fp[1]),d2l=Math.hypot(w.x-lp[0],w.y-lp[1]);var rg9=pxW(10,7,30);if(d2f<=rg9||d2l<=rg9){var wend9=d2f<d2l?"from":"to";drag={kind:"wend",id:sw9.id,end:wend9};cv.setPointerCapture(ev.pointerId);return;}}}
if(uiMode!=="wire"&&!wiring&&!ev.shiftKey&&ev.button===0&&ev.pointerType!=="touch"){var npd0=startPort(w);if(npd0){drag={kind:"wireDrag",from:npd0.ref,sx:w.x,sy:w.y};cv.setPointerCapture(ev.pointerId);hoverPort=null;render();return}}
 var hi132=(uiMode==="wire"||wiring)&&window.__hitIsl132?window.__hitIsl132(w,wiring):null;if((cg||hi132)&&(uiMode==="wire"||wiring)){var ic=hi132?hi132.c:findComp(cg.getAttribute("data-comp"));if(ic&&ic.type==="island"&&!ic.rot&&!ic.mir){var lx=hi132?hi132.lx:w.x-ic.x,ly=hi132?hi132.ly:w.y-ic.y,lns=ISLY(ic),bestL=-1,bestD=999;for(var li=0;li<3;li++){var dd2=Math.abs(ly-lns[li]);if(dd2<bestD){bestD=dd2;bestL=li}}if(window.__tapLine130)bestL=window.__tapLine130(wiring,bestL);var Wd2=24+(ic.props.stations||4)*ISP(ic);if(bestL>=0&&lx>3&&lx<Wd2-3){if(!ic.props.taps)ic.props.taps=[];var tp2={id:"t"+uid(),dx:(hi132?lx:snap(lx)),line:bestL};ic.props.taps.push(tp2);var ref2=ic.id+"."+tp2.id;if(!wiring){wiring=ref2}else if(wiring!==ref2){addWire(wiring,ref2);wiring=null}render();autosave();return}}}
 if(cg&&(uiMode==="wire"||wiring)){var nc9=findComp(cg.getAttribute("data-comp"));if(nc9&&nc9.type==="note"&&!nc9.rot&&!nc9.mir){var ns9=sizeOf(nc9);var lx9=Math.max(0,Math.min(ns9.w,w.x-nc9.x)),ly9=Math.max(0,Math.min(ns9.h,w.y-nc9.y));var dT9=ly9,dB9=ns9.h-ly9,dL9=lx9,dR9=ns9.w-lx9;var mn9=Math.min(dT9,dB9,dL9,dR9);var sdX,pmX;if(mn9===dT9){sdX="t";pmX=Math.round(lx9/ns9.w*1000)}else if(mn9===dB9){sdX="b";pmX=Math.round(lx9/ns9.w*1000)}else if(mn9===dL9){sdX="l";pmX=Math.round(ly9/ns9.h*1000)}else{sdX="r";pmX=Math.round(ly9/ns9.h*1000)}var refN=nc9.id+".e:"+sdX+":"+pmX;if(!wiring){wiring=refN}else if(wiring!==refN){addWire(wiring,refN);wiring=null}render();autosave();return}}
if(wiring&&uiMode!=="wire"){wiring=null;hoverPort=null;hoverIsl=null;render();return}
 if(cg){var c=findComp(cg.getAttribute("data-comp"));
 /* v1.38：直接拖曳就能移動元件（不必按 Shift）；在多選範圍內拖曳＝整組移動 */
 if(selMulti&&selMulti.comps.indexOf(c.id)>=0){var mo8={};selMulti.comps.forEach(function(id2){var cc=findComp(id2);if(cc)mo8[id2]={x:cc.x,y:cc.y}});var mw8={};state.wires.forEach(function(ww){var in8=selMulti.wires.indexOf(ww.id)>=0||(selMulti.comps.indexOf(ww.from.split(".")[0])>=0&&selMulti.comps.indexOf(ww.to.split(".")[0])>=0);if(in8&&ww.route)mw8[ww.id]=ww.route.map(function(r){return{x:r.x,y:r.y}})});drag={kind:"multi",x0:w.x,y0:w.y,mo:mo8,mw:mw8}}
 else{var again8=!!(sel&&sel.t==="comp"&&sel.id===c.id)&&Date.now()-lastClick.t>450;selMulti=null;sel={t:"comp",id:c.id};var cl8=dockCluster(c.id);if(cl8.length>1){var co8={};cl8.forEach(function(id3){var cc3=findComp(id3);if(cc3)co8[id3]={x:cc3.x,y:cc3.y}});drag={kind:"dockmove",x0:w.x,y0:w.y,co:co8}}else drag={kind:"comp",id:c.id,dx:w.x-c.x,dy:w.y-c.y,ox:c.x,oy:c.y};drag.again=again8}lastClick={t:Date.now()};
 cv.setPointerCapture(ev.pointerId);render();return}
 var bg=t.closest?t.closest("[data-bus]"):null;
 if(bg){var b=state.buses.filter(function(x){return x.id===bg.getAttribute("data-bus")})[0];sel={t:"bus",id:b.id};drag={kind:"bus",id:b.id,dx:w.x-b.x,dy:w.y-b.y};cv.setPointerCapture(ev.pointerId);render();return}
 var gh=t.closest?t.closest("[data-grh]"):null;
 if(gh){var rv=gh.getAttribute("data-grh").split(":");var r_id=rv[0],r_dir=rv[1];var rg=state.groups.filter(function(x){return x.id===r_id})[0];if(rg){sel={t:"grp",id:r_id};drag={kind:"grh",id:r_id,dir:r_dir,ox:rg.x,oy:rg.y,ow:rg.w,oh:rg.h,wx:w.x,wy:w.y};cv.setPointerCapture(ev.pointerId);render();return}}
 var gg=t.closest?t.closest("[data-grp]"):null;
 if(gg){var g2=state.groups.filter(function(x){return x.id===gg.getAttribute("data-grp")})[0];sel={t:"grp",id:g2.id};drag={kind:"grp",id:g2.id,dx:w.x-g2.x,dy:w.y-g2.y};cv.setPointerCapture(ev.pointerId);render();return}
 var wn=nearestWire(w,pxW(9,7,40)),wg=t.closest?t.closest("[data-wire]"):null;
 if(wn||wg){var wid=wn?wn.id:wg.getAttribute("data-wire");selMulti=null;sel={t:"wire",id:wid};if(wn&&ev.button===0)drag={kind:"wseg",id:wid,seg:wn.seg};cv.setPointerCapture(ev.pointerId);render();return}
 sel=null;
 if(ev.pointerType==="touch"||ev.button===1||spaceDown||uiMode==="wire"){selMulti=null;drag={kind:"pan",sx:ev.clientX,sy:ev.clientY,vx:view.x,vy:view.y}}
 else{selMulti=null;drag={kind:"marquee",x0:w.x,y0:w.y,cx0:ev.clientX,cy0:ev.clientY};mqDiv.style.display="block";mqDiv.style.left=ev.clientX+"px";mqDiv.style.top=ev.clientY+"px";mqDiv.style.width="0px";mqDiv.style.height="0px"}
 cv.setPointerCapture(ev.pointerId);render()});
cv.addEventListener("pointermove",function(ev){var w=evtW(ev);mouseW=w;
 /* 按下後移動不到 4px 都算點選，手抖不會把元件移走 */
 if(drag&&!drag.mv&&/^(comp|multi|dockmove|bus|grp|grh|wseg|wvertex|lbl|wend|islres)$/.test(drag.kind)){if(Math.hypot(ev.clientX-downX,ev.clientY-downY)<4)return;if(drag.kind==="wseg"){drag=beginSeg(drag.id,drag.seg);if(!drag)return}drag.mv=1}
 if((uiMode==="wire"||wiring||(drag&&drag.kind==="wireDrag"))&&(!drag||drag.kind==="wireDrag")){var nph=aimPort(w,wiring||(drag&&drag.kind==="wireDrag"?drag.from:null));if(nph&&window.__islPref131&&window.__islPref131(w,nph))nph=null;var nhr=nph?nph.ref:null;var hi7=null;if(!nhr){state.comps.forEach(function(ic7){if(ic7.rot||ic7.mir)return;var lx7=w.x-ic7.x,ly7=w.y-ic7.y;if(ic7.type==="island"){var W7=24+(ic7.props.stations||4)*ISP(ic7);if(lx7>3&&lx7<W7-3&&ly7>-14&&ly7<80){var lns7=ISLY(ic7),bl7=0;for(var li7=1;li7<3;li7++)if(Math.abs(ly7-lns7[li7])<Math.abs(ly7-lns7[bl7]))bl7=li7;hi7={x:ic7.x+snap(lx7),y:ic7.y+lns7[bl7]};if(window.__hiAdj132)hi7=window.__hiAdj132(ic7,hi7,wiring||(drag&&drag.kind==="wireDrag"?drag.from:null))}}else if(ic7.type==="note"){var ns7=sizeOf(ic7);if(lx7>-8&&lx7<ns7.w+8&&ly7>-8&&ly7<ns7.h+8){var cx7=Math.max(0,Math.min(ns7.w,lx7)),cy7=Math.max(0,Math.min(ns7.h,ly7));var dT7=cy7,dB7=ns7.h-cy7,dL7=cx7,dR7=ns7.w-cx7;var mn7=Math.min(dT7,dB7,dL7,dR7);if(mn7===dT7)cy7=0;else if(mn7===dB7)cy7=ns7.h;else if(mn7===dL7)cx7=0;else cx7=ns7.w;hi7={x:ic7.x+cx7,y:ic7.y+cy7}}}})}var hiChg=JSON.stringify(hi7)!==JSON.stringify(hoverIsl);hoverIsl=hi7;if(nhr!==hoverPort||wiring||drag||hiChg){hoverPort=nhr;renderOv()}return}
 if(drag&&drag.kind==="wend"){var w4=state.wires.filter(function(x){return x.id===drag.id})[0];var nph2=w4?aimPort(w,drag.end==="from"?w4.to:w4.from):null;hoverPort=nph2?nph2.ref:null;if(!drag.r0){drag.r0=1;render()}else renderOv();return}
 if(drag&&drag.kind==="wseg"){var w8=state.wires.filter(function(x){return x.id===drag.id})[0];if(w8&&w8.route){var r18=w8.route[drag.i-1],r28=w8.route[drag.i];if(r18&&r28){if(drag.orient==="v"){r18.x=snap(w.x);r28.x=snap(w.x)}else{r18.y=snap(w.y);r28.y=snap(w.y)}render()}}return}
 if(drag&&drag.kind==="dockmove"){var ddx4=snap(w.x-drag.x0),ddy4=snap(w.y-drag.y0);Object.keys(drag.co).forEach(function(id4){var c4=findComp(id4);if(c4){c4.x=drag.co[id4].x+ddx4;c4.y=drag.co[id4].y+ddy4}});render();return}
 if(!drag){var nhp0=uiMode==="pan"||spaceDown?null:startPort(w);var nr0=nhp0?nhp0.ref:null;if(nr0!==hoverPort){hoverPort=nr0;renderOv()}return}
 if(drag.kind==="lbl"){var lc1=findComp(drag.id);if(lc1){if(drag.key){lc1.props.lblOfs=lc1.props.lblOfs||{};lc1.props.lblOfs[drag.key]=[Math.round(Math.max(-260,Math.min(260,drag.ox+(w.x-drag.sx)))),Math.round(Math.max(-260,Math.min(260,drag.oy+(w.y-drag.sy))))]}else{lc1.props.lblDx=Math.round(Math.max(-90,Math.min(90,drag.ox+(w.x-drag.sx))));lc1.props.lblDy=Math.round(Math.max(-70,Math.min(70,drag.oy+(w.y-drag.sy))))}render()}return}
 if(drag.kind==="comp"){var c=findComp(drag.id);if(!c)return;c.x=snap(w.x-drag.dx);c.y=snap(w.y-drag.dy);alignGuide=null;dockHint=null;drag.free=ev.ctrlKey||ev.metaKey;if(drag.free){c.x=Math.round(w.x-drag.dx);c.y=Math.round(w.y-drag.dy);render();return}if(VALVE_TYPES.indexOf(c.type)>=0){var is0=findIslandSlot(c);if(is0){dockHint={slot:is0};render();return}}else if(c.type!=="island"&&c.type!=="note"){var x00=c.x,y00=c.y;c.x=w.x-drag.dx;c.y=w.y-drag.dy;var dk0=findDock(c,pxW(12,8,30));if(dk0){c.x+=dk0.dx;c.y+=dk0.dy;dockHint=dk0;render();return}c.x=x00;c.y=y00;var in0=window.__v160&&window.__v160.canInsert(c);if(in0){dockHint={ins:in0};render();return}}var myP0=portsOf(c).map(function(pp){return portWorld(c,pp)});var bgx0=null,bgy0=null,bdx0=7,bdy0=7;state.comps.forEach(function(o0){if(o0.id===c.id)return;if(Math.abs(o0.x-c.x)>700||Math.abs(o0.y-c.y)>700)return;portsOf(o0).forEach(function(p20){var pw20=portWorld(o0,p20);myP0.forEach(function(mp0){var ddy0=pw20.y-mp0.y;if(Math.abs(ddy0)<bdy0){bdy0=Math.abs(ddy0);bgy0={off:ddy0,y:pw20.y,x1:Math.min(pw20.x,mp0.x)-30,x2:Math.max(pw20.x,mp0.x)+30}}var ddx0=pw20.x-mp0.x;if(Math.abs(ddx0)<bdx0){bdx0=Math.abs(ddx0);bgx0={off:ddx0,x:pw20.x,y1:Math.min(pw20.y,mp0.y)-30,y2:Math.max(pw20.y,mp0.y)+30}}})})});if(bgy0)c.y+=bgy0.off;if(bgx0)c.x+=bgx0.off;alignGuide=(bgx0||bgy0)?{gx:bgx0,gy:bgy0}:null;render()}
 else if(drag.kind==="bus"){var b=state.buses.filter(function(x){return x.id===drag.id})[0];b.x=snap(w.x-drag.dx);b.y=snap(w.y-drag.dy);render()}
 else if(drag.kind==="grp"){var g=state.groups.filter(function(x){return x.id===drag.id})[0];g.x=snap(w.x-drag.dx);g.y=snap(w.y-drag.dy);render()} else if(drag.kind==="grh"){var rg2=state.groups.filter(function(x){return x.id===drag.id})[0];if(rg2){var ddx=w.x-drag.wx,ddy=w.y-drag.wy;var nx=drag.ox,ny=drag.oy,nw=drag.ow,nh=drag.oh;if(drag.dir.indexOf("e")>=0)nw=Math.max(60,drag.ow+ddx);if(drag.dir.indexOf("s")>=0)nh=Math.max(40,drag.oh+ddy);if(drag.dir.indexOf("w")>=0){nx=drag.ox+ddx;nw=Math.max(60,drag.ow-ddx);}if(drag.dir.indexOf("n")>=0){ny=drag.oy+ddy;nh=Math.max(40,drag.oh-ddy);}rg2.x=snap(nx);rg2.y=snap(ny);rg2.w=snap(nw);rg2.h=snap(nh);render();}}
 else if(drag.kind==="wvertex"){var wr2=state.wires.filter(function(x){return x.id===drag.id})[0];if(wr2&&wr2.route&&wr2.route[drag.vi]){var _rp=wr2.route[drag.vi];var _pp=wirePts(wr2)[drag.vi];var _np=wirePts(wr2)[drag.vi+2];var _dx=Math.abs(snap(w.x)-_pp[0]),_dy=Math.abs(snap(w.y)-_pp[1]);var _dx2=Math.abs(snap(w.x)-_np[0]),_dy2=Math.abs(snap(w.y)-_np[1]);if(_dx+_dy2<_dy+_dx2){_rp.x=snap(w.x);_rp.y=_pp[1]}else{_rp.x=_pp[0];_rp.y=snap(w.y)}render()}} else if(drag.kind==="islres"){var ci=findComp(drag.id);if(ci){ci.props.stations=Math.max(1,Math.round((w.x-ci.x-24)/ISP(ci)));render();if(window.__toast)window.__toast("閥島："+ci.props.stations+" 站")}}
 else if(drag.kind==="marquee"||drag.kind==="exprect"){drag.x1=w.x;drag.y1=w.y;var l2=Math.min(ev.clientX,drag.cx0),t3=Math.min(ev.clientY,drag.cy0);mqDiv.style.left=l2+"px";mqDiv.style.top=t3+"px";mqDiv.style.width=Math.abs(ev.clientX-drag.cx0)+"px";mqDiv.style.height=Math.abs(ev.clientY-drag.cy0)+"px";var lr9=drag.kind==="exprect"||ev.clientX>=drag.cx0;mqDiv.style.border=lr9?"1px solid #1D66AD":"1px dashed #00A550";mqDiv.style.background=lr9?"rgba(39,131,222,.08)":"rgba(0,165,80,.10)"}
 else if(drag.kind==="multi"){var ddx=snap(w.x-drag.x0),ddy=snap(w.y-drag.y0);Object.keys(drag.mo).forEach(function(id2){var cc=findComp(id2);if(cc){cc.x=drag.mo[id2].x+ddx;cc.y=drag.mo[id2].y+ddy}});Object.keys(drag.mw).forEach(function(wid2){var ww=state.wires.filter(function(x){return x.id===wid2})[0];if(ww&&ww.route)ww.route.forEach(function(r,ri){r.x=drag.mw[wid2][ri].x+ddx;r.y=drag.mw[wid2][ri].y+ddy})});render()}
 else if(drag.kind==="pan"){view.x=drag.vx-(ev.clientX-drag.sx)/view.z;view.y=drag.vy-(ev.clientY-drag.sy)/view.z;applyView()}});
cv.addEventListener("pointerup",function(ev){
 if(drag&&drag.kind==="wireDrag"){var wu0=evtW(ev);var fr0=drag.from;if(Math.hypot(ev.clientX-downX,ev.clientY-downY)<6){wiring=fr0;drag=null;render();return}var tref0=resolveWireTarget(wu0,fr0),ok0=!!(tref0&&tref0!==fr0&&addWire(fr0,tref0));drag=null;hoverPort=null;hoverIsl=null;/* 放在空白處不會白拉：線還接在游標上，點目標接點就完成 */var bo0=bodyAt(wu0);wiring=!tref0&&!(bo0&&bo0.id===fr0.split(".")[0])?fr0:null;render();if(ok0)autosave();return}
 if(drag&&drag.tapToggle){var wu7=evtW(ev);if(Math.hypot(wu7.x-drag.sx,wu7.y-drag.sy)<5){
  if(drag.kind==="comp"){var ct7=findComp(drag.id);if(ct7){ct7.x=drag.ox;ct7.y=drag.oy}}
  else if(drag.kind==="multi"){Object.keys(drag.mo).forEach(function(id2){var cc=findComp(id2);if(cc){cc.x=drag.mo[id2].x;cc.y=drag.mo[id2].y}});Object.keys(drag.mw).forEach(function(wid2){var ww=state.wires.filter(function(x){return x.id===wid2})[0];if(ww&&ww.route)ww.route.forEach(function(r,ri){r.x=drag.mw[wid2][ri].x;r.y=drag.mw[wid2][ri].y})})}
  else if(drag.kind==="dockmove"){Object.keys(drag.co).forEach(function(id3){var cc3=findComp(id3);if(cc3){cc3.x=drag.co[id3].x;cc3.y=drag.co[id3].y}})}
  if(!selMulti)selMulti={comps:sel&&sel.t==="comp"&&sel.id!==drag.tapToggle?[sel.id]:[],wires:sel&&sel.t==="wire"?[sel.id]:[]};
  var txi7=selMulti.comps.indexOf(drag.tapToggle);if(txi7>=0)selMulti.comps.splice(txi7,1);else selMulti.comps.push(drag.tapToggle);
  sel=null;drag=null;render();autosave();return}
 }
 if(drag&&!drag.mv&&/^(comp|multi|dockmove|bus|grp|grh|wseg|wvertex|lbl|wend|islres)$/.test(drag.kind)){var d0=drag;drag=null;alignGuide=null;dockHint=null;
  if(d0.undock!=null){state.docks.splice(d0.undock,1);render();autosave();if(window.__toast)window.__toast("已解除對接（Ctrl+Z 復原）");return}
  if(d0.again){/* 元件已選取時再點一下：改選壓在下面的管線或元件 */var wu1=evtW(ev),un1=nearestWire(wu1,pxW(5,4,16));if(un1)sel={t:"wire",id:un1.id};else{var st1=state.comps.filter(function(o){var b=v127Box(o);return wu1.x>=b.x&&wu1.x<=b.x+b.w&&wu1.y>=b.y&&wu1.y<=b.y+b.h});if(st1.length>1){var i1=st1.map(function(o){return o.id}).indexOf(d0.id);sel={t:"comp",id:st1[(i1+1)%st1.length].id}}}}
  render();return}
 if(drag&&drag.kind==="comp"&&drag.free){alignGuide=null;dockHint=null;drag=null;render();autosave();return}
 dockHint=null;
 if(drag&&drag.kind==="comp"){var c=findComp(drag.id);if(c)settleComp(c);autosave()}
 if(drag&&drag.kind==="wend"){var w6=state.wires.filter(function(x){return x.id===drag.id})[0];var np6=w6?aimPort(evtW(ev),drag.end==="from"?w6.to:w6.from):null;if(np6&&window.__islPref131&&window.__islPref131(evtW(ev),np6))np6=null;
  if(w6&&np6){var otherRef=drag.end==="from"?w6.to:w6.from;if(w6[drag.end]!==np6.ref&&canWire(otherRef,np6.ref,w6)){w6[drag.end]=np6.ref;w6.route=null;w6.rt2=1}}
  if(w6&&!np6){var wp6=evtW(ev);for(var qi6=0;qi6<state.comps.length;qi6++){var nq6=state.comps[qi6];if(nq6.rot||nq6.mir)continue;
   if(nq6.type==="island"){var Wi6=24+(nq6.props.stations||4)*ISP(nq6);var ix6=wp6.x-nq6.x,iy6=wp6.y-nq6.y;if(ix6>3&&ix6<Wi6-3&&iy6>-14&&iy6<80){var lns6b=ISLY(nq6),bl6=0;for(var li6=1;li6<3;li6++)if(Math.abs(iy6-lns6b[li6])<Math.abs(iy6-lns6b[bl6]))bl6=li6;if(window.__tapLine130)bl6=window.__tapLine130(drag.end==="from"?w6.to:w6.from,bl6);if(!nq6.props.taps)nq6.props.taps=[];var tp6={id:"t"+uid(),dx:(window.__alignTap132?window.__alignTap132(nq6,drag.end==="from"?w6.to:w6.from,ix6):snap(ix6)),line:bl6};nq6.props.taps.push(tp6);var refI6=nq6.id+"."+tp6.id;var othI6=drag.end==="from"?w6.to:w6.from;if(refI6!==othI6){w6[drag.end]=refI6;w6.route=null}break}continue}
   if(nq6.type!=="note")continue;var nsz6=sizeOf(nq6);var lx6=wp6.x-nq6.x,ly6=wp6.y-nq6.y;if(lx6<-8||lx6>nsz6.w+8||ly6<-8||ly6>nsz6.h+8)continue;lx6=Math.max(0,Math.min(nsz6.w,lx6));ly6=Math.max(0,Math.min(nsz6.h,ly6));var dT6=ly6,dB6=nsz6.h-ly6,dL6=lx6,dR6=nsz6.w-lx6;var mn6=Math.min(dT6,dB6,dL6,dR6);var sd6,pm6;if(mn6===dT6){sd6="t";pm6=Math.round(lx6/nsz6.w*1000)}else if(mn6===dB6){sd6="b";pm6=Math.round(lx6/nsz6.w*1000)}else if(mn6===dL6){sd6="l";pm6=Math.round(ly6/nsz6.h*1000)}else{sd6="r";pm6=Math.round(ly6/nsz6.h*1000)}var refW6=nq6.id+".e:"+sd6+":"+pm6;var othW6=drag.end==="from"?w6.to:w6.from;if(refW6!==othW6){w6[drag.end]=refW6;w6.route=null}break}}
  if(w6)simplifyWire(w6);hoverPort=null;drag=null;autosave();render();return}
 if(drag&&drag.kind==="marquee"){mqDiv.style.display="none";var mx1=Math.min(drag.x0,drag.x1==null?drag.x0:drag.x1),mx2=Math.max(drag.x0,drag.x1==null?drag.x0:drag.x1),my1=Math.min(drag.y0,drag.y1==null?drag.y0:drag.y1),my2=Math.max(drag.y0,drag.y1==null?drag.y0:drag.y1);
  if(mx2-mx1>6||my2-my1>6){var winSel=(drag.x1==null?drag.x0:drag.x1)>=drag.x0;var mc=[],mw2=[];state.comps.forEach(function(cc){var sz2=sizeOf(cc);var hit9=winSel?(cc.x>=mx1&&cc.x+sz2.w<=mx2&&cc.y>=my1&&cc.y+sz2.h<=my2):(cc.x<mx2&&cc.x+sz2.w>mx1&&cc.y<my2&&cc.y+sz2.h>my1);if(hit9)mc.push(cc.id)});state.wires.forEach(function(ww){var pts=ww._pts||wirePts(ww);if(!pts)return;var hit8;if(winSel){hit8=pts.every(function(p){return p[0]>=mx1&&p[0]<=mx2&&p[1]>=my1&&p[1]<=my2})}else{hit8=pts.some(function(p){return p[0]>=mx1&&p[0]<=mx2&&p[1]>=my1&&p[1]<=my2});if(!hit8){for(var si9=0;si9<pts.length-1&&!hit8;si9++){var a9=pts[si9],b9=pts[si9+1];var sx1=Math.min(a9[0],b9[0]),sx2=Math.max(a9[0],b9[0]),sy1=Math.min(a9[1],b9[1]),sy2=Math.max(a9[1],b9[1]);if(sx1<mx2&&sx2>mx1&&sy1<my2&&sy2>my1)hit8=true}}}if(hit8)mw2.push(ww.id)});selMulti=(mc.length||mw2.length)?{comps:mc,wires:mw2}:null}
  drag=null;render();return}
 if(drag&&drag.kind==="exprect"){mqDiv.style.display="none";var ex1=Math.min(drag.x0,drag.x1==null?drag.x0:drag.x1),ey1=Math.min(drag.y0,drag.y1==null?drag.y0:drag.y1),ex2=Math.max(drag.x0,drag.x1==null?drag.x0:drag.x1),ey2=Math.max(drag.y0,drag.y1==null?drag.y0:drag.y1);var em=exportMode;drag=null;doRegionExport(em,{x:ex1,y:ey1,w:ex2-ex1,h:ey2-ey1});render();return}
 if(drag&&(drag.kind==="wseg"||drag.kind==="wvertex")){var wS0=state.wires.filter(function(x){return x.id===drag.id})[0];if(wS0)simplifyWire(wS0)}
 if(drag&&drag.kind!=="pan")autosave();alignGuide=null;drag=null;render()});
/* 元件放下時：插入管線、裝上閥島、接點對接，都沒有就避開重疊 */
function settleComp(c){if(VALVE_TYPES.indexOf(c.type)>=0)trySnapToIsland(c);else if(c.type!=="island"&&c.type!=="note"){if(!tryDock(c)&&window.__v160&&window.__v160.tryInsert(c))return}if(!(c.props.station&&VALVE_TYPES.indexOf(c.type)>=0)&&window.deOverlap&&window.deOverlap(c)&&window.__toast)window.__toast("已自動移開，避免與其他元件重疊")}
function insertOnWire(c){var ps=portsOf(c);if(ps.length!==2)return false;var pw=ps.map(function(p){return portWorld(c,p)});var mid={x:(pw[0].x+pw[1].x)/2,y:(pw[0].y+pw[1].y)/2};var best=null;state.wires.forEach(function(wr){if(wr.from.split(".")[0]===c.id||wr.to.split(".")[0]===c.id)return;var pts=wirePts(wr);if(!pts)return;for(var i=0;i<pts.length-1;i++){var d=distToSeg(mid,pts[i],pts[i+1]);if(d<=18&&(!best||d<best.d)){var vx=pts[i+1][0]-pts[i][0],vy=pts[i+1][1]-pts[i][1];var cc=vx*vx+vy*vy;var tt=cc?Math.max(0,Math.min(1,(vx*(mid.x-pts[i][0])+vy*(mid.y-pts[i][1]))/cc)):0;best={w:wr,d:d,x:pts[i][0]+tt*vx,y:pts[i][1]+tt*vy}}}});if(!best)return false;c.x=snap(c.x+best.x-mid.x);c.y=snap(c.y+best.y-mid.y);var pw2=ps.map(function(p){return portWorld(c,p)});var pf=portPos(best.w.from),pt2=portPos(best.w.to);if(!pf||!pt2)return false;function dd2(u,v){return Math.abs(u.x-v.x)+Math.abs(u.y-v.y)}var i0=dd2(pf,pw2[0])+dd2(pt2,pw2[1])<=dd2(pf,pw2[1])+dd2(pt2,pw2[0])?0:1;state.wires=state.wires.filter(function(x){return x.id!==best.w.id});state.wires.push({id:uid(),from:best.w.from,to:c.id+"."+ps[i0].id,dia:best.w.dia,color:best.w.color||null});state.wires.push({id:uid(),from:c.id+"."+ps[1-i0].id,to:best.w.to,dia:best.w.dia,color:best.w.color||null});return true}
cv.addEventListener("dragover",function(ev){ev.preventDefault()});cv.addEventListener("drop",function(ev){ev.preventDefault()});
function resolveWireTarget(wp,excl){var np=aimPort(wp,excl);if(np&&window.__islPref131&&window.__islPref131(wp,np))np=null;if(np)return np.ref;var hz=window.__hitIsl132?window.__hitIsl132(wp,excl):null;if(hz){if(!hz.c.props.taps)hz.c.props.taps=[];var tz={id:"t"+uid(),dx:hz.lx,line:hz.line};hz.c.props.taps.push(tz);return hz.c.id+"."+tz.id}for(var i=0;i<state.comps.length;i++){var c=state.comps[i];if(c.rot||c.mir)continue;if(c.type==="island"){var W=24+(c.props.stations||4)*ISP(c);var lx=wp.x-c.x,ly=wp.y-c.y;if(lx>3&&lx<W-3&&ly>-8&&ly<74){var lns=ISLY(c),bl=0;for(var li=1;li<3;li++)if(Math.abs(ly-lns[li])<Math.abs(ly-lns[bl]))bl=li;if(!c.props.taps)c.props.taps=[];var tp={id:"t"+uid(),dx:snap(lx),line:bl};c.props.taps.push(tp);return c.id+"."+tp.id}continue}if(c.type!=="note")continue;var ns=sizeOf(c);var nx=wp.x-c.x,ny=wp.y-c.y;if(nx<-8||nx>ns.w+8||ny<-8||ny>ns.h+8)continue;nx=Math.max(0,Math.min(ns.w,nx));ny=Math.max(0,Math.min(ns.h,ny));var dT=ny,dB=ns.h-ny,dL=nx,dR=ns.w-nx;var mn=Math.min(dT,dB,dL,dR);var sd,pm;if(mn===dT){sd="t";pm=Math.round(nx/ns.w*1000)}else if(mn===dB){sd="b";pm=Math.round(nx/ns.w*1000)}else if(mn===dL){sd="l";pm=Math.round(ny/ns.h*1000)}else{sd="r";pm=Math.round(ny/ns.h*1000)}return c.id+".e:"+sd+":"+pm}return null}
function nearestPort(pt,excl,maxD){var best=null;state.comps.forEach(function(c){portsOf(c).forEach(function(p){var ref=c.id+"."+p.id;if(excl&&ref===excl)return;var pw=portWorld(c,p);var dx=pw.x-pt.x,dy=pw.y-pt.y,d=Math.sqrt(dx*dx+dy*dy);if(d<=(maxD||20)&&(!best||d<best.d))best={ref:ref,x:pw.x,y:pw.y,d:d}})});return best}
function dockCluster(id){var seen={},st=[id];while(st.length){var cur=st.pop();if(seen[cur])continue;seen[cur]=1;(state.docks||[]).forEach(function(d){var a=d.a.split(".")[0],b=d.b.split(".")[0];if(a===cur&&!seen[b])st.push(b);if(b===cur&&!seen[a])st.push(a)})}return Object.keys(seen)}
function findDock(c,tol){var best=null,lo=!!(window.__v160&&window.__v160.loose(c));state.comps.forEach(function(oc){if(oc.id===c.id)return;if(oc.type==="note")return;portsOf(c).forEach(function(p){var pw=portWorld(c,p);portsOf(oc).forEach(function(q){if(lo&&portUsed(oc.id+"."+q.id))return;/* 已有管線的接點：改成插進那條管線 */var qw=portWorld(oc,q);var dx=qw.x-pw.x,dy=qw.y-pw.y,d2=Math.sqrt(dx*dx+dy*dy);if(d2<=tol&&(!best||d2<best.d))best={d:d2,dx:dx,dy:dy,a:c.id+"."+p.id,b:oc.id+"."+q.id,x:qw.x,y:qw.y}})})});return best&&lo&&window.__v160.onWire(c)?null:best}
function tryDock(c){var best=findDock(c,pxW(12,8,30));if(!best||hasWire(best.a,best.b))return false;c.x+=best.dx;c.y+=best.dy;var ex=(state.docks||[]).some(function(d){return(d.a===best.a&&d.b===best.b)||(d.a===best.b&&d.b===best.a)});if(!ex){if(!state.docks)state.docks=[];state.docks.push({a:best.a,b:best.b})}return true}
function findIslandSlot(c){var sz=sizeOf(c);var cx=c.x+sz.w/2,cb=c.y+sz.h;var best=null;state.comps.forEach(function(is){if(is.type!=="island")return;var n=is.props.stations||4;for(var i=0;i<n;i++){var sx=is.x+12+i*ISP(is)+ISP(is)/2,topY=is.y+6;if(Math.abs(cb-topY)<40&&Math.abs(cx-sx)<20){best={is:is,i:i,sx:sx,topY:topY}}}});return best}
function trySnapToIsland(c){var sz=sizeOf(c),best=findIslandSlot(c);if(best){c.x=snap(best.sx-sz.w/2);c.y=best.topY-sz.h;c.props.station=best.i+1;c.rot=0;c.mir=0}else if(c.props.station)c.props.station=""}
document.addEventListener("keydown",function(ev){if(ev.target.tagName==="INPUT"||ev.target.tagName==="TEXTAREA"||ev.target.tagName==="SELECT")return;if(ev.key&&ev.key.slice(0,5)==="Arrow"){var ids0=(selMulti&&selMulti.comps&&selMulti.comps.length)?selMulti.comps.slice():(sel&&sel.t==="comp"?[sel.id]:[]);if(ids0.length){var st0=ev.shiftKey?20:2;var dx0=(ev.key==="ArrowRight"?1:ev.key==="ArrowLeft"?-1:0)*st0,dy0=(ev.key==="ArrowDown"?1:ev.key==="ArrowUp"?-1:0)*st0;ids0.forEach(function(id0){var c0=findComp(id0);if(c0){c0.x+=dx0;c0.y+=dy0}});render();nudgeSave();ev.preventDefault();return}}if((ev.ctrlKey||ev.metaKey)&&(ev.key==="d"||ev.key==="D")){if((selMulti&&selMulti.comps&&selMulti.comps.length)||(sel&&sel.t==="comp")){copySel();pasteClip()}ev.preventDefault();return}if(ev.key==="Delete"){delSel();ev.preventDefault()}/* v1.5.0：只有 Delete 會刪除，Backspace 不刪（避免在輸入框外誤刪） */
if(ev.key===" ")spaceDown=true;
if((ev.ctrlKey||ev.metaKey)&&(ev.key==="c"||ev.key==="C")){copySel();ev.preventDefault()}
if((ev.ctrlKey||ev.metaKey)&&(ev.key==="v"||ev.key==="V")){pasteClip(cv.matches(":hover")?mouseW:null);ev.preventDefault()}
if(ev.key==="Escape"){
 if(exportMode){endExportSelect();mqDiv.style.display="none"}
 if(drag&&(drag.kind==="wireDrag"||drag.kind==="wend"))drag=null;
 hoverPort=hoverIsl=wiring=null;uiMode="";selMulti=null;hideCtx();document.getElementById("b-wire").classList.remove("on");render()
}
if((ev.ctrlKey||ev.metaKey)&&!ev.shiftKey&&(ev.key==="z"||ev.key==="Z")){ev.preventDefault();undo()}
else if(((ev.ctrlKey||ev.metaKey)&&(ev.key==="y"||ev.key==="Y"))||((ev.ctrlKey||ev.metaKey)&&ev.shiftKey&&(ev.key==="z"||ev.key==="Z"))){ev.preventDefault();redo()}});
addEventListener("keyup",function(ev){if(ev.key===" ")spaceDown=false});
cv.addEventListener("dblclick",function(ev){var t=ev.target;var wv=t.closest?t.closest("[data-wv]"):null;if(wv){var wp=wv.getAttribute("data-wv").split(":");var wr=state.wires.filter(function(x){return x.id===wp[0]})[0];if(wr&&wr.route){wr.route.splice(parseInt(wp[1]),1);render();autosave()}return}
var cg7=t.closest?t.closest("[data-comp]"):null;if(cg7){var cid7=cg7.getAttribute("data-comp");sel={t:"comp",id:cid7};render();palMenu._noHide=true;showCompMenu(cid7,ev.clientX,ev.clientY);setTimeout(function(){palMenu._noHide=false;},400);}}); var palMenu=document.createElement("div");palMenu.id="palmenu";palMenu.style.cssText="display:none;position:fixed;z-index:100;background:#fff;border:1px solid #d5d3d0;border-radius:4px;box-shadow:0 6px 20px rgba(0,0,0,.15);padding:12px;width:240px;font-size:12px";document.body.appendChild(palMenu);palMenu.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target&&e.target.tagName==="INPUT"){e.preventDefault();var ok9=palMenu.querySelector("#cm-ok")||palMenu.querySelector("#mm-ok");if(ok9)ok9.click()}});
function hidePalMenu(){if(palMenu._noHide)return;palMenu.style.display="none"}
document.addEventListener("pointerdown",function(e){if(e.button===2)return;if(e.target.closest&&e.target.closest("#b-undo,#b-redo"))return;if(!palMenu.contains(e.target))hidePalMenu()});
function showPalMenu(type,cx,cy){var d=SYM[type];if(!d)return;var td=typeDefaults[type]||(typeDefaults[type]={});var isAct=!!ACT[type];
 var h='<div style="font-weight:600;margin-bottom:2px">'+d.nm+' — 預設 BOM</div><div style="color:#7D7A75;margin-bottom:8px">設定後，之後拖放此元件會自動帶入（複製既有元件則沿用其值）。</div>';
 h+='<label class="f">品牌</label><input type="text" id="pm-brand" value="'+(td.brand||"").replace(/"/g,"&quot;")+'" placeholder="SMC / FESTO" style="width:100%;margin-bottom:6px">';
 h+='<label class="f">型號</label><input type="text" id="pm-model" value="'+(td.model||"").replace(/"/g,"&quot;")+'" placeholder="例：CDQ2B32-100DZ" style="width:100%;margin-bottom:6px">';
 if(isAct){h+='<div style="display:flex;gap:6px"><div><label class="f">缸徑</label><input type="number" id="pm-bore" value="'+(td.bore||"")+'" placeholder="32" style="width:100%"></div><div><label class="f">行程</label><input type="number" id="pm-stroke" value="'+(td.stroke||"")+'" placeholder="100" style="width:100%"></div><div><label class="f">次/分</label><input type="number" id="pm-cpm" value="'+(td.cpm||"")+'" placeholder="12" style="width:100%"></div></div>';}
 h+='<div class="btnrow" style="margin-top:10px;display:flex;gap:6px"><button class="btn pri" id="pm-add">套用並加入</button><button class="btn" id="pm-clear">清除預設</button></div>';
 palMenu.innerHTML=h;palMenu.style.left=Math.min(cx,innerWidth-256)+"px";palMenu.style.top=Math.min(cy,innerHeight-260)+"px";palMenu.style.display="block";
 function collect(){td.brand=palMenu.querySelector("#pm-brand").value.trim();td.model=palMenu.querySelector("#pm-model").value.trim();if(isAct){td.bore=parseFloat(palMenu.querySelector("#pm-bore").value)||0;td.stroke=parseFloat(palMenu.querySelector("#pm-stroke").value)||0;td.cpm=parseFloat(palMenu.querySelector("#pm-cpm").value)||0}saveTypeDefaults()}
 palMenu.querySelectorAll("input").forEach(function(inp){inp.addEventListener("change",collect)});
 palMenu.querySelector("#pm-add").addEventListener("click",function(){collect();hidePalMenu();window.__place170.start(type)});
 palMenu.querySelector("#pm-clear").addEventListener("click",function(){delete typeDefaults[type];saveTypeDefaults();hidePalMenu()})}
function escq(v){return String(v==null?"":v).replace(/"/g,"&quot;")}
function escH(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}/* v1.6.3：放進 innerHTML 前一律轉義 */
function showCompMenu(cid,cx,cy){var c=findComp(cid);if(!c)return;palMenu._lastCM={cid:cid,cx:cx,cy:cy};var d=SYM[c.type];var isAct=!!ACT[c.type];var cal=c.props.calc||{bore:20,rod:8,stroke:100,cpm:10};
 var h='<div style="font-weight:600;margin-bottom:6px">'+(c.no?c.no+". ":"")+d.nm+' — 資料輸入</div>';
 if(c.type==="note"){
  h+='<label class="f">註記內容</label><input type="text" id="cm-ntxt" value="'+escq(c.props.text)+'" style="width:100%;margin-bottom:6px">';
  h+='<div style="display:flex;gap:6px;margin-bottom:6px"><div><label class="f">字級 px</label><input type="number" id="cm-nfs" min="8" max="72" value="'+(c.props.size||12)+'" style="width:100%"></div><div><label class="f">顏色</label><input type="color" id="cm-nfc" value="'+(c.props.color||"#2C2C2B")+'" style="width:100%"></div></div>';
  var fx9=c.props.font||"";var fops=[["","預設（Arial / Noto Sans TC）"],["Microsoft JhengHei","微軟正黑體"],["DFKai-SB","標楷體"],["Courier New","Courier 等寬"],["Times New Roman","Times"]];
  h+='<label class="f">字體</label><select id="cm-nff" style="width:100%;margin-bottom:6px">'+fops.map(function(o9){return '<option value="'+o9[0]+'"'+(fx9===o9[0]?" selected":"")+'>'+o9[1]+'</option>'}).join("")+'</select>';
 }else{
 h+='<label class="f">品牌</label><input type="text" id="cm-brand" value="'+escq(c.props.brand)+'" style="width:100%;margin-bottom:6px">';
 h+='<label class="f">型號</label><input type="text" id="cm-model" value="'+escq(c.props.model)+'" style="width:100%;margin-bottom:6px">';
 h+='<div style="display:flex;gap:6px;margin-bottom:6px"><div><label class="f">標籤</label><input type="text" id="cm-tag" value="'+escq(c.props.tag)+'" style="width:100%"></div><div><label class="f">站位</label><input type="text" id="cm-station" value="'+escq(c.props.station)+'" style="width:100%"></div></div>';
   if(c.type==="blank"){h+='<label class="f">中間文字</label><input type="text" id="cm-btxt" value="'+escq(c.props.text)+'" placeholder="顯示於方框中央" style="width:100%;margin-bottom:6px">';h+='<div style="display:flex;gap:6px;margin-bottom:6px"><div><label class="f">字級 px</label><input type="number" id="cm-bfs" min="8" max="40" value="'+(c.props.size||10)+'" style="width:100%"></div><div><label class="f">顏色</label><input type="color" id="cm-bfc" value="'+(c.props.color||"#2C2C2B")+'" style="width:100%"></div></div>';var fb9=c.props.font||"";var fops2=[["","預設（Arial / Noto Sans TC）"],["Microsoft JhengHei","微軟正黑體"],["DFKai-SB","標楷體"],["Courier New","Courier 等寬"],["Times New Roman","Times"]];h+='<label class="f">字體</label><select id="cm-bff" style="width:100%;margin-bottom:6px">'+fops2.map(function(o9){return '<option value="'+o9[0]+'"'+(fb9===o9[0]?" selected":"")+'>'+o9[1]+'</option>'}).join("")+'</select>'}
 }
 if(isAct)h+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">'+[["bore","缸徑"],["rod","桿徑"],["stroke","行程"],["cpm","次/分"]].map(function(pair){
  return '<label class="f">'+pair[1]+'<input type="number" step="any" id="cm-'+pair[0]+'" value="'+escq(cal[pair[0]])+'" style="width:100%"></label>'
 }).join("")+'</div>';
 h+='<div class="btnrow" style="margin-top:8px;display:flex;gap:6px"><button class="btn pri" id="cm-ok">套用</button><button class="btn" id="cm-x">取消</button></div>';
 var reg=isRegulator(c);
 if(reg)h=h.replace('<div class="btnrow"','<label class="f">出口設定 bar（留白跟隨氣源）</label><input type="number" id="cm-pset" min="0.1" max="10" step="0.1" value="'+escq(c.props.pset180)+'"><div class="btnrow"');
 palMenu.innerHTML=h;palMenu.style.left=Math.min(cx,innerWidth-256)+"px";palMenu.style.top=Math.min(cy,innerHeight-340)+"px";palMenu.style.display="block";
 palMenu.style.maxHeight="85vh";palMenu.style.overflowY="auto";
 var nextCalc;
 palMenu.querySelector("#cm-ok").addEventListener("click",function(ev){
  var message="";
  if(isAct){
   nextCalc=Object.assign({},cal);
   ["bore","rod","stroke","cpm"].forEach(function(k){nextCalc[k]=q("cm-"+k).valueAsNumber});
   message=calcError(nextCalc)
  }
  if(reg){
   var inp=q("cm-pset");
   if(inp.validity.badInput||inp.value&&!validBar(inp.valueAsNumber))message="調壓設定須大於 0 且不超過 10 bar";
   else if(inp.value)c.props.pset180=inp.valueAsNumber;else delete c.props.pset180
  }
  if(message){ev.stopImmediatePropagation();uiAlert(message)}
 },true);
 palMenu.querySelector("#cm-ok").addEventListener("click",function(){if(c.type==="note"){c.props.text=palMenu.querySelector("#cm-ntxt").value;c.props.size=Math.max(8,Math.min(72,parseFloat(palMenu.querySelector("#cm-nfs").value)||12));c.props.color=palMenu.querySelector("#cm-nfc").value;c.props.font=palMenu.querySelector("#cm-nff").value;hidePalMenu();render();autosave();return}c.props.brand=palMenu.querySelector("#cm-brand").value.trim();c.props.model=palMenu.querySelector("#cm-model").value.trim();c.props.tag=palMenu.querySelector("#cm-tag").value.trim();c.props.station=palMenu.querySelector("#cm-station").value.trim();if(c.type==="blank"){c.props.text=palMenu.querySelector("#cm-btxt").value;c.props.size=Math.max(8,Math.min(40,parseFloat(palMenu.querySelector("#cm-bfs").value)||10));c.props.color=palMenu.querySelector("#cm-bfc").value;c.props.font=palMenu.querySelector("#cm-bff").value}
  if(isAct){if(["bore","rod","stroke","cpm"].some(function(k){return cal[k]!==nextCalc[k]}))delete nextCalc._d;c.props.calc=nextCalc}
  hidePalMenu();render();autosave()});
 palMenu.querySelector("#cm-x").addEventListener("click",hidePalMenu)}
function alignMulti(mode){if(!selMulti||!selMulti.comps||selMulti.comps.length<2)return;var cs=selMulti.comps.map(findComp).filter(Boolean);if(cs.length<2)return;if(mode==="h"){var cy0=cs[0].y+sizeOf(cs[0]).h/2;cs.forEach(function(c){c.y=snap(cy0-sizeOf(c).h/2)})}else if(mode==="v"){var cx0=cs[0].x+sizeOf(cs[0]).w/2;cs.forEach(function(c){c.x=snap(cx0-sizeOf(c).w/2)})}else if(mode==="dh"){if(cs.length<3)return;cs.sort(function(a,b){return(a.x+sizeOf(a).w/2)-(b.x+sizeOf(b).w/2)});var a0=cs[0].x+sizeOf(cs[0]).w/2,b0=cs[cs.length-1].x+sizeOf(cs[cs.length-1]).w/2;for(var i=1;i<cs.length-1;i++){cs[i].x=snap(a0+(b0-a0)*i/(cs.length-1)-sizeOf(cs[i]).w/2)}}else if(mode==="dv"){if(cs.length<3)return;cs.sort(function(a,b){return(a.y+sizeOf(a).h/2)-(b.y+sizeOf(b).h/2)});var a1=cs[0].y+sizeOf(cs[0]).h/2,b1=cs[cs.length-1].y+sizeOf(cs[cs.length-1]).h/2;for(var i=1;i<cs.length-1;i++){cs[i].y=snap(a1+(b1-a1)*i/(cs.length-1)-sizeOf(cs[i]).h/2)}}render();autosave();pushHist()}
window.__align=function(m){alignMulti(m)};
function showMultiMenu(cx,cy){if(!selMulti)return;palMenu._lastCM=null;var nc=selMulti.comps.length,nw=selMulti.wires.length;var anyAct=selMulti.comps.some(function(id){var c=findComp(id);return c&&ACT[c.type]});
 var h='<div style="font-weight:600;margin-bottom:2px">批次修改（'+nc+' 個元件'+(nw?'、'+nw+' 條管線':'')+'）</div><div style="color:#7D7A75;margin-bottom:8px">留空的欄位不會變更。</div>';
 h+='<label class="f">品牌</label><input type="text" id="mm-brand" style="width:100%;margin-bottom:6px">';
 h+='<label class="f">型號</label><input type="text" id="mm-model" style="width:100%;margin-bottom:6px">';
 h+='<div style="display:flex;gap:6px;margin-bottom:6px"><div><label class="f">標籤</label><input type="text" id="mm-tag" style="width:100%"></div><div><label class="f">站位</label><input type="text" id="mm-station" style="width:100%"></div></div>';
 if(anyAct){h+='<div style="display:flex;gap:6px;margin-bottom:6px"><div><label class="f">缸徑</label><input type="number" id="mm-bore" style="width:100%"></div><div><label class="f">桿徑</label><input type="number" id="mm-rod" style="width:100%"></div></div><div style="display:flex;gap:6px;margin-bottom:6px"><div><label class="f">行程</label><input type="number" id="mm-stroke" style="width:100%"></div><div><label class="f">次/分</label><input type="number" id="mm-cpm" style="width:100%"></div></div>'}
 if(nw){h+='<label class="f">管徑（管線）</label><select id="mm-dia" style="width:100%;margin-bottom:6px"><option value="">（不變更）</option>'+["φ12","φ10","φ8","φ6","φ4","真空φ6","真空φ4"].map(function(o){return '<option>'+o+'</option>'}).join("")+'</select>'}
 if(nc>=2){h+='<label class="f">排版（立即生效）</label><div style="display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap"><button class="btn" type="button" data-m="h" onclick="__align(this.dataset.m)">水平對齊</button><button class="btn" type="button" data-m="v" onclick="__align(this.dataset.m)">垂直對齊</button><button class="btn" type="button" data-m="dh" onclick="__align(this.dataset.m)">水平等距</button><button class="btn" type="button" data-m="dv" onclick="__align(this.dataset.m)">垂直等距</button></div>'}h+='<div class="btnrow" style="margin-top:8px;display:flex;gap:6px"><button class="btn pri" id="mm-ok">套用到所選</button><button class="btn" id="mm-x">取消</button></div>';
 palMenu.innerHTML=h;palMenu.style.left=Math.min(cx,innerWidth-256)+"px";palMenu.style.top=Math.min(cy,innerHeight-360)+"px";palMenu.style.display="block";
 palMenu.querySelector("#mm-ok").addEventListener("click",function(){var gv=function(id){var e2=palMenu.querySelector(id);return e2?e2.value.trim():""};var vb=gv("#mm-brand"),vm=gv("#mm-model"),vt=gv("#mm-tag"),vs=gv("#mm-station");
  var edits={},pending=new Map();
  ["bore","rod","stroke","cpm"].forEach(function(k){var v=gv("#mm-"+k);if(v!=="")edits[k]=Number(v)});
  if(Object.keys(edits).length)for(var id of selMulti.comps){
   var item=findComp(id);if(!item||!ACT[item.type])continue;
   var next=Object.assign({bore:20,rod:8,stroke:100,cpm:10},item.props.calc,edits),msg=calcError(next);
   if(msg){uiAlert("未套用："+msg);return}delete next._d;pending.set(item,next)
  }
  var dve=palMenu.querySelector("#mm-dia");
  if(dve&&dve.value&&!setDiameter(state.wires.filter(function(w){return selMulti.wires.includes(w.id)}),dve.value))return;
  selMulti.comps.forEach(function(id){var c=findComp(id);if(!c)return;if(vb)c.props.brand=vb;if(vm)c.props.model=vm;if(vt)c.props.tag=vt;if(vs)c.props.station=vs;if(pending.has(c))c.props.calc=pending.get(c)});
  hidePalMenu();render();autosave()});
 palMenu.querySelector("#mm-x").addEventListener("click",hidePalMenu)}
var ctxDiv=document.createElement("div");ctxDiv.id="ctxmenu";ctxDiv.style.cssText="display:none;position:fixed;z-index:100;background:#fff;border:1px solid #d5d3d0;border-radius:4px;box-shadow:0 6px 20px rgba(0,0,0,.15);padding:10px;width:216px;font-size:12px";document.body.appendChild(ctxDiv);
function hideCtx(){ctxDiv.style.display="none"}
document.addEventListener("pointerdown",function(e){if(e.target.closest&&e.target.closest("#b-undo,#b-redo"))return;if(!ctxDiv.contains(e.target))hideCtx()});
function setDiameter(lines,dia){
 if(lines.some(function(w){return pipeError(Object.assign({},w,{dia:dia}))})){uiAlert("管徑與設定內徑衝突，未套用");return false}
 lines.forEach(function(w){w.dia=dia});return true
}
function pipeDimensions(w){
 var label=String(w.dia==null?"":w.dia).trim();
 var m=/^(?:真空\s*)?[φΦØø⌀]?\s*(\d+(?:\.\d+)?)\s*(?:[xX×*]\s*(\d+(?:\.\d+)?))?\s*(?:mm)?$/i.exec(label);
 return {od:m?+m[1]:6,id:w.innerMm!=null?w.innerMm:m&&m[2]?+m[2]:null,invalid:!!label&&!m&&!w.hose||!!(m&&m[2]&&!(+m[2]>0&&+m[2]<+m[1]))}
}
function pipeError(w){
 var d=pipeDimensions(w);
 if(d.invalid)return "管徑格式錯誤，請輸入 φ6 或 φ9×6.5（外徑×內徑）";
 if(w.lengthM!=null&&(!Number.isFinite(w.lengthM)||w.lengthM<=0))return "實際管長須大於 0";
 if(!Number.isFinite(d.od)||d.od<=0||d.id!=null&&(!Number.isFinite(d.id)||d.id<=0||d.id>=d.od))return "管徑須大於 0，內徑須小於外徑";
 return ""
}
function pipeSpec(w){
 var d=pipeDimensions(w),z=window.__sel180,L=w.lengthM||z.opt().lb/2,t=z.tube(d.od,L,d.id);
 return {L:L,t:t,ml:Math.PI*t.id*t.id*L/4}
}
function showWireMenu(wid,cx,cy){var w=state.wires.filter(function(x){return x.id===wid})[0];if(!w)return;ctxDiv._lastWM={wid:wid,cx:cx,cy:cy};
 var cols=[["","依管徑自動"],["#1565C0","藍"],["#2E7D32","綠"],["#E65100","橘"],["#8E24AA","紫"],["#C62828","紅"],["#00838F","青"],["#6D4C41","棕"],["#111111","黑"]];
 var h='<div style="font-weight:600;margin-bottom:6px">管線設定</div><div style="margin-bottom:4px;color:#7D7A75">類型</div><select id="cx-hose" style="width:100%;margin-bottom:8px"><option value=""'+(w.hose?"":" selected")+'>氣管（實線）</option><option value="1"'+(w.hose?" selected":"")+'>膠管（粗虛線）</option></select><div style="margin-bottom:4px;color:#7D7A75">顏色</div><div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;align-items:center">';
 cols.forEach(function(cp){h+='<div data-col="'+cp[0]+'" title="'+cp[1]+'" style="width:20px;height:20px;border-radius:3px;cursor:pointer;border:2px solid '+((w.color||"")===cp[0]?"#1D66AD":"#e6e5e3")+';background:'+(cp[0]||"linear-gradient(135deg,#607D8B 50%,#fff 50%)")+'"></div>'});
 h+='<input type="color" id="cx-col" value="'+(w.color||"#111111")+'" style="width:26px;height:24px;padding:0;border:none;cursor:pointer" title="自選顏色"></div>';
 h+='<div style="margin-bottom:4px;color:#7D7A75">管徑標註（顯示於線旁）</div><select id="cx-dia" style="width:100%"><option value="">（不標註）</option>'+["φ12","φ10","φ8","φ6","φ4","真空φ6","真空φ4"].map(function(o){return '<option'+(w.dia===o?" selected":"")+'>'+o+'</option>'}).join("")+'</select>';
 h+='<input type="text" id="cx-dia2" placeholder="自填，例：9 或 φ9×6.5" style="width:100%;margin-top:4px">';h+='<div style="margin:8px 0 4px;color:#7D7A75">線上文字（顯示於線旁）</div><input type="text" id="cx-txt" value="'+escq(w.label)+'" placeholder="例：主膠路 / PU 膠管" style="width:100%">';
 h+='<div id="pipe240"><label>實際管長 m<input id="pipe-l" type="number" step="any" placeholder="預設" style="width:100%"></label><label>內徑 mm<input id="pipe-i" type="number" step="any" placeholder="依管徑估算" style="width:100%"></label><small id="pipe-info"></small></div>';
 ctxDiv.innerHTML=h;ctxDiv.style.left=Math.min(cx,innerWidth-232)+"px";ctxDiv.style.top=Math.max(4,Math.min(cy,innerHeight-520))+"px";ctxDiv.style.display="block";
 ctxDiv.style.maxHeight="85vh";ctxDiv.style.overflowY="auto";
 function syncPipe(){
  q("pipe240").hidden=!!w.hose;
  q("pipe-l").value=w.lengthM||"";q("pipe-i").value=w.innerMm||"";
  q("cx-dia").value=w.dia||"";q("cx-dia2").value=q("cx-dia").selectedIndex<0?w.dia:"";
  var s=pipeSpec(w);q("pipe-info").textContent=s.L+" m · 內徑 "+s.t.id+" mm · "+s.ml.toFixed(1)+" mL"
 }
 function setPipe(key,value){
  var next=Object.assign({},w);next[key]=value;
  var msg=pipeError(next);
  if(msg)uiAlert(msg);else{if(value==null)delete w[key];else w[key]=value;render();autosave()}
  syncPipe()
 }
 syncPipe();
 [["pipe-l","lengthM"],["pipe-i","innerMm"]].forEach(function(pair){
  q(pair[0]).onchange=function(){setPipe(pair[1],this.value===""&&!this.validity.badInput?null:this.valueAsNumber)}
 });
 ctxDiv.querySelectorAll("[data-col]").forEach(function(d){d.addEventListener("click",function(){var v=d.getAttribute("data-col");if(v)w.color=v;else delete w.color;render();autosave();showWireMenu(wid,cx,cy)})});
 ctxDiv.querySelector("#cx-col").addEventListener("input",function(e){w.color=e.target.value;render();autosave()});
 q("cx-dia").onchange=function(){setPipe("dia",this.value)};
 q("cx-dia2").onchange=function(){var v=this.value.trim();if(/^[0-9.]/.test(v))v="φ"+v;setPipe("dia",v)};
 q("cx-hose").onchange=function(){if(this.value){w.hose=true;if(!w.color)w.color="#C77800"}else{delete w.hose;if(w.dia==="膠管")w.dia=""}syncPipe();render();autosave()};
 ctxDiv.querySelector("#cx-txt").addEventListener("change",function(e){var v=e.target.value.trim();if(v)w.label=v;else delete w.label;render();autosave()});
 if(!ctxDiv._kd){ctxDiv._kd=1;ctxDiv.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target&&e.target.tagName==="INPUT"){e.preventDefault();e.target.dispatchEvent(new Event("change"))}})}}
cv.addEventListener("contextmenu",function(ev){if(selMulti&&(selMulti.comps.length||selMulti.wires.length)){ev.preventDefault();showMultiMenu(ev.clientX,ev.clientY);return}
var cg9=ev.target.closest?ev.target.closest("[data-comp]"):null;
if(cg9){ev.preventDefault();var cid9=cg9.getAttribute("data-comp");sel={t:"comp",id:cid9};selMulti=null;render();palMenu._noHide=true;showCompMenu(cid9,ev.clientX,ev.clientY);setTimeout(function(){palMenu._noHide=false;},400);return}
var wg2=ev.target.closest?ev.target.closest("[data-wire]"):null;if(wg2){ev.preventDefault();var wid=wg2.getAttribute("data-wire");sel={t:"wire",id:wid};selMulti=null;render();showWireMenu(wid,ev.clientX,ev.clientY);return}
// empty space right-click -> quick menu
ev.preventDefault();showCanvasMenu(ev.clientX,ev.clientY)});

function showCanvasMenu(cx,cy){
 var hasSel=sel&&(sel.t==="comp"||sel.t==="wire");
 var h="<div style='font-weight:600;margin-bottom:8px;color:#2C2A28'>快捷操作</div>";
 h+="<div id='cm-wire-toggle' style='padding:6px 8px;cursor:pointer;border-radius:3px;background:"+(uiMode==='wire'?"#e8f4ff":"#f7f6f5")+";margin-bottom:4px'>" + (uiMode==='wire'?"✓ ":"") + "連線模式 " + (uiMode==='wire'?"(已啟動，點擊關閉)":"(點擊啟動)") + "</div>";
 if(hasSel){
  if(sel.t==="comp"){h+="<div id='cm-rot' style='padding:6px 8px;cursor:pointer;border-radius:3px;background:#f7f6f5;margin-bottom:4px'>旋轉 90°</div>";}
  h+="<div id='cm-del' style='padding:6px 8px;cursor:pointer;border-radius:3px;background:#fff5f5;color:#c0392b;margin-bottom:4px'>刪除已選</div>";
 }
 h+="<div style='margin-top:4px;padding-top:6px;border-top:1px solid #eee;font-size:11px;color:#aaa'>Ctrl+Z 復原 / Ctrl+Y 重做</div>";
 palMenu.innerHTML=h;
 palMenu.style.left=Math.min(cx,window.innerWidth-220)+"px";
 palMenu.style.top=Math.min(cy,window.innerHeight-240)+"px";
 palMenu.style.display="block";palMenu._noHide=true;setTimeout(function(){palMenu._noHide=false;},300);
 document.getElementById("cm-wire-toggle").onclick=function(){uiMode=uiMode==="wire"?"":"wire";wiring=null;document.getElementById("b-wire").classList.toggle("on",uiMode==="wire");render();palMenu.style.display="none";};
 var cr=document.getElementById("cm-rot");if(cr)cr.onclick=function(){if(sel&&sel.t==="comp"){var rc=findComp(sel.id);if(rc){rc.rot=(rc.rot+90)%360;render();autosave();}}palMenu.style.display="none";};
 var cd=document.getElementById("cm-del");if(cd)cd.onclick=function(){delSel();palMenu.style.display="none";};
}
/* ================= toolbar ================= */
function q(id){return document.getElementById(id)}
q("b-wire").addEventListener("click",function(){uiMode=uiMode==="wire"?"":"wire";wiring=null;this.classList.toggle("on",uiMode==="wire");render()});
function showTour(){var old=document.getElementById("tourov");if(old)old.parentNode.removeChild(old);var ov=document.createElement("div");ov.id="tourov";ov.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10000;display:flex;align-items:center;justify-content:center";
var rows=[["挑模組","左側「模組庫」有上百個常用迴路：點一下看說明，按「插入」或直接拖到畫布"],["放元件","從左側「元件」按住拖到畫布，或點一下再到畫布上點位置；放在管線上會自動插入，按住 Shift 可連續放同一種"],["拉線","從接點按住拖到另一個接點或元件上放開；也可以依序點兩個接點。管徑先在工具列選好，新管線就會標上；放在空白處時線不會消失，再點目標就完成"],["移動","直接拖曳元件，靠近接點會自動對齊，出現綠圈時放開就直接對接；按住 Ctrl 不吸附。空白處拖曳是框選，選好可整組拖曳"],["看畫面","滾輪縮放；右鍵、中鍵或空白鍵＋左鍵拖曳平移；F 整張放進畫面"],["改資料","點選元件，在右側面板改標籤、品牌、型號；雙擊可填完整資料"],["改線","拖管線任一段調整位置；選取後拖端點改接；右鍵改管徑"],["右鍵","元件：旋轉、鏡射、複製、刪除；多選：批次修改"]];
var h='<div style="background:#fff;border-radius:10px;padding:24px 28px;width:min(560px,94vw);box-shadow:0 16px 50px rgba(0,0,0,.35)"><h4 style="margin:0 0 4px;font-size:19px">基本操作</h4><table style="width:100%;border-collapse:collapse;font-size:14px;line-height:1.55">';
rows.forEach(function(r){h+='<tr><td style="padding:6px 10px 6px 0;white-space:nowrap;font-weight:700;vertical-align:top">'+r[0]+'</td><td style="padding:6px 0;color:#333">'+r[1]+'</td></tr>'});
h+='</table><div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><label style="font-size:13px;color:#777;cursor:pointer"><input type="checkbox" id="tour-hide" checked hidden></label><button class="btn pri" id="tour-ok">關閉</button></div></div>';
ov.innerHTML=h;document.body.appendChild(ov);
ov.querySelector("#tour-ok").addEventListener("click",function(){if(ov.querySelector("#tour-hide").checked)lsSet("gpdo_tour","1");document.body.removeChild(ov)});
ov.addEventListener("click",function(e){if(e.target===ov)document.body.removeChild(ov)});var kd=function(e){if(e.key==="Escape"&&ov.parentNode){ov.parentNode.removeChild(ov);document.removeEventListener("keydown",kd,true)}};document.addEventListener("keydown",kd,true);}
q("b-tour").addEventListener("click",showTour);
/* 多選時整組一起旋轉（mir=0）或左右鏡射（mir=1），相對位置與中間管線不變 */
function turnMulti(mir){if(!selMulti||!selMulti.comps.length)return false;var cs=selMulti.comps.map(findComp).filter(Boolean),x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;var ct=cs.map(function(c){var s=sizeOf(c),r=c.rot===90||c.rot===270,w=r?s.h:s.w,h=r?s.w:s.h,x=c.x+s.w/2,y=c.y+s.h/2;x1=Math.min(x1,x-w/2);x2=Math.max(x2,x+w/2);y1=Math.min(y1,y-h/2);y2=Math.max(y2,y+h/2);return{c:c,s:s,x:x,y:y}});var ox=snap((x1+x2)/2),oy=snap((y1+y2)/2);var f=mir?function(x,y){return[2*ox-x,y]}:function(x,y){return[ox-(y-oy),oy+(x-ox)]};ct.forEach(function(o){var q=f(o.x,o.y);o.c.x=q[0]-o.s.w/2;o.c.y=q[1]-o.s.h/2;if(mir){o.c.mir=o.c.mir?0:1;o.c.rot=(360-(o.c.rot||0))%360}else o.c.rot=((o.c.rot||0)+90)%360});var ids=cs.map(function(c){return c.id});state.wires.forEach(function(w){if(!w.route||ids.indexOf(w.from.split(".")[0])<0||ids.indexOf(w.to.split(".")[0])<0)return;w.route.forEach(function(p){var q=f(p.x,p.y);p.x=q[0];p.y=q[1]})});render();autosave();return true}
q("b-group").addEventListener("click",function(){if(selMulti&&selMulti.comps.length>1&&window.__grp150){window.__grp150.create(selMulti.comps.slice());return}var r=cv.getBoundingClientRect(),g={id:uid(),x:snap(view.x+r.width/view.z/2-150),y:snap(view.y+r.height/view.z/2-110),w:300,h:220,label:"模組"};state.groups.push(g);selMulti=null;sel={t:"grp",id:g.id};render();autosave()});
q("b-rot").addEventListener("click",function(){if(turnMulti(0))return;if(sel&&sel.t==="comp"){var c=findComp(sel.id);c.rot=((c.rot||0)+90)%360;render();autosave()}});
q("b-mir").addEventListener("click",function(){if(turnMulti(1))return;if(sel&&sel.t==="comp"){var c=findComp(sel.id);c.mir=c.mir?0:1;render();autosave()}});
q("b-del").addEventListener("click",delSel);q("b-undo").addEventListener("click",undo);q("b-redo").addEventListener("click",redo);
q("b-zi").addEventListener("click",function(){view.z=Math.min(3,view.z*1.2);applyView();render()});
cv.addEventListener("wheel",function(ev){ev.preventDefault();/* v1.38：滑鼠滾輪＝縮放（CAD 習慣）；觸控板兩指＝平移、捏合＝縮放；Shift+滾輪＝左右平移 *//* v1.7：Windows 顯示比例 125%／150% 時 deltaY 會有小數，改看 wheelDelta（滑鼠一格＝120） */var now7=Date.now(),mouse=ev.deltaMode===1||(ev.deltaX===0&&((!!ev.wheelDeltaY&&Math.abs(ev.wheelDeltaY)%120===0)||(Math.abs(ev.deltaY)>=40&&Math.abs(ev.deltaY)%1===0)));if(cv._wh&&now7-cv._wh.t<180)mouse=cv._wh.m;cv._wh={t:now7,m:mouse};if(!ev.ctrlKey&&(ev.shiftKey||!mouse)){var k=ev.deltaMode===1?16:1;view.x+=(ev.shiftKey&&!ev.deltaX?ev.deltaY:ev.deltaX)*k/view.z;if(!ev.shiftKey)view.y+=ev.deltaY*k/view.z;applyView();return}var r=cv.getBoundingClientRect();var wx=view.x+(ev.clientX-r.left)/view.z,wy=view.y+(ev.clientY-r.top)/view.z;var f=ev.ctrlKey&&!mouse?Math.exp(-ev.deltaY*0.01):(ev.deltaY<0?1.15:1/1.15);var nz=Math.min(3,Math.max(.2,view.z*f));view.x=wx-(ev.clientX-r.left)/nz;view.y=wy-(ev.clientY-r.top)/nz;view.z=nz;applyView();render()},{passive:false});
q("b-zo").addEventListener("click",function(){view.z=Math.max(.3,view.z/1.2);applyView();render()});
q("b-fit").addEventListener("click",fitView);
q("b-print").addEventListener("click",function(){startExportSelect("print")});
function contentBBox(){if(!state.comps.length&&!state.buses.length)return null;var x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;state.comps.forEach(function(c){var s=sizeOf(c);x1=Math.min(x1,c.x-20);y1=Math.min(y1,c.y-24);x2=Math.max(x2,c.x+Math.max(s.w,s.h)+20);y2=Math.max(y2,c.y+Math.max(s.w,s.h)+34)});state.buses.forEach(function(b){x1=Math.min(x1,b.x-10);y1=Math.min(y1,b.y-20);x2=Math.max(x2,b.x+b.len+10);y2=Math.max(y2,b.y+10)});state.groups.forEach(function(b){x1=Math.min(x1,b.x-10);y1=Math.min(y1,b.y-(b.label?44:10));x2=Math.max(x2,b.x+b.w+10);y2=Math.max(y2,b.y+b.h+10)});return{x:x1,y:y1,w:x2-x1,h:y2-y1}}
function fitView(){var bb=contentBBox();if(!bb)return;var r=cv.getBoundingClientRect();view.z=Math.min(2.5,Math.max(.3,Math.min(r.width/(bb.w+60),r.height/(bb.h+60))));view.x=bb.x-30;view.y=bb.y-30;applyView();render()}
/* ================= export (standalone SVG — fixes black PNG) ================= */
function buildExportSVG(region){try{if(window.__upr133)window.__upr133()}catch(e){}var bb=region||contentBBox()||{x:0,y:0,w:800,h:500};var tk=window.__tbK||1;var tb=70*tk;var W=bb.w+40,H=bb.h+40+tb;
 var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.ceil(W)+'" height="'+Math.ceil(H)+'" viewBox="0 0 '+Math.ceil(W)+' '+Math.ceil(H)+'">';
 s+='<rect x="0" y="0" width="'+Math.ceil(W)+'" height="'+Math.ceil(H)+'" fill="#ffffff"/>';
 s+='<g font-family="Arial, Noto Sans TC, sans-serif" fill="#111">';
 s+='<rect x="'+(8*tk)+'" y="'+(8*tk)+'" width="'+(330*tk)+'" height="'+(50*tk)+'" fill="none" stroke="#111" stroke-width="'+(1.5*tk)+'"/>';
 var m=state.meta;var esc=function(t){return String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;")};
 var vd=[m.ver?'版本：'+esc(m.ver):'',m.date?'日期：'+esc(m.date):''].filter(Boolean).join('　');
 s+='<text x="'+(18*tk)+'" y="'+((vd?31:40)*tk)+'" font-size="'+(18*tk)+'" font-weight="bold">'+esc(m.name||"未命名迴路")+'</text>';
 if(vd)s+='<text x="'+(18*tk)+'" y="'+(50*tk)+'" font-size="'+(11*tk)+'">'+vd+'</text>';
 
 s+='</g>';
 var tmp=el("g",{});var lay=document.getElementById("drawing");if(lay){var clone=lay.cloneNode(true);var junk=clone.querySelectorAll('[fill="transparent"]');for(var i=0;i<junk.length;i++)junk[i].parentNode.removeChild(junk[i]);var ports=clone.querySelectorAll("[data-port]");for(var i=0;i<ports.length;i++)ports[i].parentNode.removeChild(ports[i]);var ser=new XMLSerializer();s+='<g transform="translate('+(20-bb.x)+','+(tb+20-bb.y)+')">'+ser.serializeToString(clone)+'</g>'}
 s+='</svg>';return{svg:s,w:Math.ceil(W),h:Math.ceil(H)}}
function expName(){return (state.meta.name?state.meta.name+"_":"")+"氣壓迴路圖"}
function exportSVG(){var e=buildExportSVG();deliverFile(expName()+".svg",e.svg,"image/svg+xml")}
function exportPNG(){renderPNG(function(url){if(!url){uiAlert("PNG 產生失敗");return}var a=document.createElement("a");a.href=url;a.download=expName()+".png";document.body.appendChild(a);a.click();a.remove()})}
function renderPNG(cb,region){var e=buildExportSVG(region);var img=new Image();var svg64="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(e.svg);img.onload=function(){try{var cnv=document.createElement("canvas");cnv.width=e.w*2;cnv.height=e.h*2;var ctx=cnv.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,cnv.width,cnv.height);ctx.scale(2,2);ctx.drawImage(img,0,0);cb(cnv.toDataURL("image/png"),cnv)}catch(err){cb(null)}};img.onerror=function(){cb(null)};img.src=svg64}
function showTab(t){var bs=document.querySelectorAll(".tab");for(var i3=0;i3<bs.length;i3++){if(bs[i3].getAttribute("data-tab")===t)bs[i3].click()}}
function startExportSelect(kind){showTab("draw");exportMode=kind;cv.style.cursor="crosshair";var h=document.getElementById("exphint");if(!h){h=document.createElement("div");h.id="exphint";h.style.cssText="position:fixed;top:14px;left:50%;transform:translateX(-50%);background:#1B4FA0;color:#fff;padding:9px 20px;border-radius:8px;font-size:15px;z-index:9999;box-shadow:0 4px 14px rgba(0,0,0,.3)";document.body.appendChild(h)}h.textContent=(kind==="print"?"列印":"匯出")+"：請在繪圖區拖曳框選要輸出的範圍（Esc 取消）";h.style.display="block"}
function endExportSelect(){exportMode=null;cv.style.cursor="";var h=document.getElementById("exphint");if(h)h.style.display="none"}
function doRegionExport(kind,bb){if(bb.w<10||bb.h<10){endExportSelect();return}
 if(kind==="svg"){var e1=buildExportSVG(bb);deliverFile(expName()+".svg",e1.svg,"image/svg+xml");endExportSelect();return}
 if(kind==="png"){renderPNG(function(url){if(url){var a=document.createElement("a");a.href=url;a.download=expName()+".png";document.body.appendChild(a);a.click();a.remove()}else uiAlert("PNG 產生失敗");endExportSelect()},bb);return}
 var e2=buildExportSVG(bb);var pb=document.getElementById("printbox");if(!pb){pb=document.createElement("div");pb.id="printbox";document.body.appendChild(pb)}pb.innerHTML=e2.svg;endExportSelect();setTimeout(function(){document.body.classList.add("rp");window.print();document.body.classList.remove("rp");pb.innerHTML=""},60)}
q("b-png").addEventListener("click",function(){startExportSelect("png")});
q("b-svg").addEventListener("click",function(){startExportSelect("svg")});
/* ================= save / load ================= */
function serialize(){syncMetaFromUI();return JSON.stringify(state)}
function migrate(o){if(!o.schemaVersion)o.schemaVersion=1;if(o.schemaVersion<2){o.comps=(o.components||o.comps||[]).map(function(c){c.props=c.props||{};c.props.accessories=c.props.accessories||[];return c});o.wires=o.wires||[];o.buses=o.buses||[];o.groups=o.groups||[];o.schemaVersion=2}["comps","wires","buses","groups","notes","docks"].forEach(function(k){if(!Array.isArray(o[k]))o[k]=[]});o.meta=o.meta||{};o.comps.forEach(function(c){c.props=c.props||{};c.props.accessories=c.props.accessories||[]});return o}
/* v1.6.3：代號含 < > " ' & ` 的圖面不開啟（可能是惡意分享連結） */
function unsafeIds(o){var bad=/[<>"'&`]/,f=false;if(!o||typeof o!=="object")return false;["comps","wires","buses","groups","notes","docks"].forEach(function(k){var a=o[k];if(!Array.isArray(a))return;a.forEach(function(x){if(!x||typeof x!=="object")return;["id","from","to","a","b","type"].forEach(function(q){if(x[q]!=null&&bad.test(String(x[q])))f=true})})});return f}
function loadState(o,keepView){if(unsafeIds(o)){try{uiAlert("這份圖面的元件代號含有不允許的字元（< > \" ' & `），為了安全沒有開啟。")}catch(e){}return}state=migrate(o);if(window.__mig190)window.__mig190(state);sel=null;selMulti=null;wiring=null;drag=null;hoverPort=null;hoverIsl=null;dockHint=null;alignGuide=null;renumber();syncUIFromMeta();render();refreshBOM();refreshAir();if(!keepView)fitView();pushHist()}
function syncMetaFromUI(){state.meta.name=q("m-name").value;state.meta.ver=q("m-ver").value;state.meta.date=q("m-date").value}
function syncUIFromMeta(){q("m-name").value=state.meta.name||"";q("m-ver").value=state.meta.ver||"";q("m-date").value=state.meta.date||"";q("air-p").value=workingBar()}
function workingBar(){return state.meta.airBar==null?5:state.meta.airBar}
function validBar(p){return Number.isFinite(p)&&p>0&&p<=10}
function validQty(n){return Number.isSafeInteger(n)&&n>0}
function isRegulator(c){return /^(frl|frl_e|fr2|regulator|regline|itv|energy)$/.test(window.__sim.bt(c.type))}
function calcError(k){
 if([k.twin,k.thru].some(function(x){return x!=null&&![0,1,true,false].includes(x)}))return "雙軸或雙出桿設定錯誤";
 if(!Number.isFinite(k.bore)||k.bore<=0)return "缸徑必須大於 0";
 if(!Number.isFinite(k.rod)||k.rod<0||k.rod>=k.bore)return "桿徑須 ≥ 0 且小於缸徑";
 if(!Number.isFinite(k.stroke)||k.stroke<=0)return "行程必須大於 0";
 if(!Number.isFinite(k.cpm)||k.cpm<0)return "每分鐘次數須 ≥ 0";
 return ""
}
function engineeringError(c){
 var p=c.props,kg=p.load&&p.load.kg;
 if(["calc","load","io","ioMemo"].some(function(k){return p[k]!=null&&(typeof p[k]!=="object"||Array.isArray(p[k]))}))return "工程欄位格式不正確";
 if(p.load&&p.load.mt!=null&&!["h","vu","vd"].includes(p.load.mt))return "安裝方向不正確";
 if(p.open180!=null&&(!Number.isFinite(p.open180)||p.open180<0||p.open180>100))return "調速閥開度須為 0～100%";
 if(!Array.isArray(p.accessories)||p.accessories.some(function(a){return !a||typeof a!=="object"||Array.isArray(a)||a.qty!=null&&!validQty(a.qty)}))return "配件格式或數量不正確";
 if(kg!=null&&(!Number.isFinite(kg)||kg<0))return "負載須 ≥ 0";
 if(p.simT!=null&&(!Number.isFinite(p.simT)||p.simT<=0))return "行程時間必須大於 0";
 if(p.pset180!=null&&!validBar(p.pset180))return "出口壓力超出範圍";
 if(p.qn180!=null&&(!Number.isFinite(p.qn180)||p.qn180<=0))return "閥流量須大於 0";
 return ACT[c.type]&&p.calc?calcError(p.calc):""
}
function loadLimit(c){
 var k=c.props.calc,mt=(c.props.load||{}).mt;
 return k&&k.stroke/window.__sim.actT(c)>500?40:window.__loadLim(mt)
}
function setWorkingBar(inp){
 var p=inp.valueAsNumber;
 if(!validBar(p)){
  inp.value=workingBar();uiAlert("工作壓力須大於 0 且不超過 10 bar，已保留原設定。");return
 }
 if(inp!==q("air-p"))q("air-p").value=p;
 var simBar=document.querySelector('#phys180-b [data-p="bar"]');
 if(simBar&&simBar!==inp)simBar.value=p;
 if(p!==workingBar()){state.meta.airBar=p;autosave()}
 calcAir()
}
["m-name","m-ver","m-date"].forEach(function(id){q(id).addEventListener("input",function(){syncMetaFromUI();autosave()})});
var asTimer=null;var hist=[],histK=[],hptr=-1,histLock=false;
function pushHist(){if(histLock)return;var hk=JSON.stringify(state,function(k,v){return k==="_pts"?undefined:v});if(histK[hptr]===hk)return;hist=hist.slice(0,hptr+1);histK=histK.slice(0,hptr+1);hist.push(JSON.stringify(state));histK.push(hk);if(hist.length>100){hist.shift();histK.shift()}hptr=hist.length-1}
/* 連續按方向鍵微調，合併成一個復原步驟 */
var nudgeT=0,nudgeP=-1;function nudgeSave(){if(Date.now()-nudgeT<800&&nudgeP===hptr&&hptr>0){hist.length=hptr;histK.length=hptr;hptr--}var p0=hptr;autosave();nudgeT=Date.now();nudgeP=hptr>p0?hptr:-1}
/* 復原後，還在圖上的選取保留 */
function keepSel(f){var s=sel,m=selMulti;f();var hasW=function(id){return state.wires.some(function(w){return w.id===id})};if(m){var cs=m.comps.filter(findComp),ws=m.wires.filter(hasW);if(cs.length+ws.length)selMulti={comps:cs,wires:ws}}else if(s&&((s.t==="comp"&&findComp(s.id))||(s.t==="wire"&&hasW(s.id))))sel=s;if(sel||selMulti)render()}
function undo(){if(hptr>0){hptr--;histLock=true;keepSel(function(){loadState(JSON.parse(hist[hptr]),true)});histLock=false;try{lsSet("gpdo_auto",serialize())}catch(e){}keepDlg()}}
function redo(){if(hptr<hist.length-1){hptr++;histLock=true;keepSel(function(){loadState(JSON.parse(hist[hptr]),true)});histLock=false;try{lsSet("gpdo_auto",serialize())}catch(e){}keepDlg()}}
function keepDlg(){try{if(palMenu.style.display==="block"&&palMenu._lastCM){if(findComp(palMenu._lastCM.cid)){palMenu._noHide=true;showCompMenu(palMenu._lastCM.cid,palMenu._lastCM.cx,palMenu._lastCM.cy);setTimeout(function(){palMenu._noHide=false},300)}else palMenu.style.display="none"}if(ctxDiv.style.display==="block"&&ctxDiv._lastWM){var w9=state.wires.filter(function(x){return x.id===ctxDiv._lastWM.wid})[0];if(w9)showWireMenu(ctxDiv._lastWM.wid,ctxDiv._lastWM.cx,ctxDiv._lastWM.cy);else ctxDiv.style.display="none"}}catch(e){}}
function flushAuto(){clearTimeout(asTimer);asTimer=null;lsSet("gpdo_auto",serialize())}
function autosave(){gpdoDirty=true;pushHist();clearTimeout(asTimer);asTimer=setTimeout(flushAuto,400)}
window.addEventListener("pagehide",function(){if(asTimer)flushAuto()});
function lsMap(){try{return JSON.parse(lsGet("gpdo_saves")||"{}")}catch(e){return{}}}
function refreshSaves(){
 var m=lsMap(),box=q("savelist"),ks=Object.keys(m);box.innerHTML="";
 if(!ks.length){box.innerHTML='<div class="it" style="color:#999">（尚無存檔）</div>';return}
 ks.forEach(function(k){
  var it=document.createElement("div");it.className="it";
  it.innerHTML='<span>'+escH(k)+' <span style="color:#999">'+new Date(m[k].ts).toLocaleString()+'</span></span><span><button class="btn" style="padding:2px 8px">讀取</button> <button class="btn" style="padding:2px 8px">刪除</button></span>';
  var bs=it.querySelectorAll("button");
  bs[0].onclick=function(){openDrawing(m[k].data)};
  bs[1].onclick=function(){uiConfirm("確定刪除本機存檔「"+k+"」？此操作無法復原。",function(){
   var mm=lsMap();delete mm[k];
   try{lsSet("gpdo_saves",JSON.stringify(mm));refreshSaves()}catch(e){uiAlert("刪除失敗："+e.message)}
  },"刪除",true)};
  box.appendChild(it)
 })
}
q("b-save-local").addEventListener("click",function(){syncMetaFromUI();var nm=state.meta.name||"未命名";var mm=lsMap();mm[nm]={ts:Date.now(),data:serialize()};try{lsSet("gpdo_saves",JSON.stringify(mm));gpdoDirty=false;refreshSaves();uiAlert("已儲存："+nm)}catch(e){openModal("瀏覽器儲存失敗，請複製內容或另存 .json",serialize(),"")}});
function deliverFile(name,content,mime){
 var a=document.createElement("a");
 try{
  a.href=URL.createObjectURL(new Blob([content],{type:mime}));a.download=name;document.body.appendChild(a);a.click();
  if(window.self!==window.top)setTimeout(function(){openModal("若下載未開始，可複製以下內容自行存成「"+name+"」",content,"")},600);
  else if(window.__toast)window.__toast("已送出下載要求，請確認檔案："+name);
  return true
 }catch(e){openModal("無法啟動下載，請複製以下內容自行存成「"+name+"」",content,"");return false}
 finally{a.remove();if(a.href)setTimeout(function(){URL.revokeObjectURL(a.href)},5000)}
}
q("b-save-json").addEventListener("click",function(){syncMetaFromUI();var d=(state.meta.date||new Date().toISOString().slice(0,10)).replace(/-/g,"");if(deliverFile((state.meta.name||"迴路")+"_"+(state.meta.ver||"01")+"_"+d+".json",serialize(),"application/json"))gpdoDirty=false});
q("b-open-json").addEventListener("click",function(){q("fileopen").click()});
function parseDrawing(text){
 var o=JSON.parse(text.replace(/^\uFEFF/,""));
 if(!o||!Array.isArray(o.schemaVersion>=2?o.comps:o.components||o.comps))throw Error("找不到圖面元件清單");
 if(o.schemaVersion>2)throw Error("圖檔版本較新，請使用新版工具");
 if(o.meta!=null&&(typeof o.meta!=="object"||Array.isArray(o.meta)))throw Error("圖面資訊格式不正確");
 ["wires","docks","groups","buses","notes","anns"].forEach(function(k){
  if(o[k]!=null&&!Array.isArray(o[k]))throw Error(k+" 必須是清單")
 });
 o=migrate(o);
 if(unsafeIds(o))throw Error("元件或管線代號含不允許的字元");
 var p=o.meta.airBar;
 if(p!=null&&!validBar(p))throw Error("工作壓力不在有效範圍內");
 var opt=o.meta.sel180||{};
 if(o.meta.simSeq!=null&&typeof o.meta.simSeq!=="string")throw Error("動作順序必須是文字");
 ["lb","lm","qn"].forEach(function(k){if(opt[k]!=null&&(!Number.isFinite(opt[k])||opt[k]<=0))throw Error("管長或流量設定錯誤："+k)});
 var ids=new Set(),ports=new Set(),notes=new Set(),wireIds=new Set(),pairs=new Set();
 o.comps.forEach(function(c){
  if(!c.id||typeof c.id!=="string"||ids.has(c.id))throw Error("元件代號缺漏或重複："+c.id);
  if(!Object.prototype.hasOwnProperty.call(SYM,c.type))throw Error("不支援的元件："+c.type);
  if(!Number.isFinite(c.x)||!Number.isFinite(c.y)||typeof c.props!=="object"||Array.isArray(c.props))throw Error("元件資料不完整："+c.id);
  var problem=engineeringError(c);if(problem)throw Error(c.id+"："+problem);
  ids.add(c.id);if(c.type==="note")notes.add(c.id);
  portsOf(c).forEach(function(pt){ports.add(c.id+"."+pt.id)})
 });
 function checkPort(ref){
  if(typeof ref!=="string"||!(ports.has(ref)||notes.has(ref.split(".")[0])&&/\.e:[lrtb]:\d+$/.test(ref)))throw Error("找不到接點："+ref)
 }
 function connection(a,b){
  checkPort(a);checkPort(b);
  if(a.split(".")[0]===b.split(".")[0])throw Error("同一元件不可自接："+a+"、"+b);
  var key=JSON.stringify([a,b].sort());
  if(pairs.has(key))throw Error("重複連接："+a+"、"+b);
  pairs.add(key)
 }
 o.wires.forEach(function(w){
  if(!w||typeof w.id!=="string"||!w.id.trim()||wireIds.has(w.id))throw Error("管線代號缺漏或重複："+(w&&w.id));
  wireIds.add(w.id);connection(w.from,w.to);
  if(w.route!=null&&(!Array.isArray(w.route)||w.route.some(function(p){return !p||!Number.isFinite(p.x)||!Number.isFinite(p.y)})))throw Error(w.id+"：管線折點座標不正確");
  if(w.dia==="膠管")w.hose=true;
  var problem=pipeError(w);if(problem)throw Error(w.id+"："+problem)
 });
 o.docks.forEach(function(d){if(!d)throw Error("對接資料不完整");connection(d.a,d.b)});
 return o
}
function openDrawing(text,done){
 var o;
 try{o=parseDrawing(text)}catch(e){uiAlert("無法開啟圖面："+e.message);return}
 function go(){
  if(window.__sim&&__sim.S.on)__sim.stop();
  var previous=state;
  try{loadState(o)}catch(e){loadState(previous,true);uiAlert("無法載入圖面："+e.message);return}
  flushAuto();gpdoDirty=false;if(done)done()
 }
 if(gpdoDirty)uiConfirm("目前有未存檔的變更。開啟新圖會取代目前圖面及暫存，仍要繼續嗎？",go,"開啟",true);
 else go()
}
q("fileopen").addEventListener("change",function(ev){var f=ev.target.files[0];if(!f)return;f.text().then(function(text){openDrawing(text)},function(e){uiAlert("讀檔失敗："+e.message)});ev.target.value=""});
q("b-paste").addEventListener("click",function(){openModal("貼上 .json 專案內容後按「匯入」","","import")});
q("b-share").addEventListener("click",function(){syncMetaFromUI();var b64=btoa(unescape(encodeURIComponent(serialize())));var url=location.href.split("#")[0]+"#d="+b64;openModal(location.protocol==="file:"||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?"本機連結（需相同路徑或服務，跨電腦請另存 .json）":"圖面連結（需有網站存取權）",url,"");q("mo-note").textContent="連結內含圖面資料，不含筆記附件；請勿公開。"});
/* modal */
function openModal(title,text,mode){q("mo-title").textContent=title;q("mo-text").value=text;q("mo-import").style.display=mode==="import"?"":"none";q("mo-note").textContent=mode==="import"?"支援 .json 專案內容。":"";q("modal").classList.add("on")}
q("mo-close").addEventListener("click",function(){q("modal").classList.remove("on")});
q("mo-copy").addEventListener("click",async function(){
 var text=q("mo-text"),ok=false;text.select();
 try{ok=document.execCommand("copy")}catch(e){console.warn(e)}
 if(!ok&&navigator.clipboard)try{await navigator.clipboard.writeText(text.value);ok=true}catch(e){console.warn(e)}
 q("mo-note").textContent=ok?"已複製":"無法自動複製，請在文字框按 Ctrl+C"
});
q("mo-import").addEventListener("click",function(){openDrawing(q("mo-text").value,function(){q("modal").classList.remove("on")})});
/* ================= BOM ================= */
function bomRows(withEx){var rows=[];state.comps.forEach(function(c){var ex=!!(c.props&&c.props.bomEx)&&!!(SYM[c.type]&&SYM[c.type].no);if(!c.no&&!(withEx&&ex))return;var d=SYM[c.type];rows.push({ex:ex,no:ex?"":String(c.no),id:c.id,nm:d.nm+(c.type==="island"?"（"+(c.props.stations||4)+" 站）":""),brand:c.props.brand||"",model:c.props.model||"",qty:1,tag:c.props.tag||"",station:c.props.station?("S"+c.props.station):"",acc:false});(c.props.accessories||[]).forEach(function(a,i){rows.push({ex:ex,no:ex?"":c.no+"."+(i+1),id:c.id,ai:i,nm:a.nm||"配件",brand:a.brand||"",model:a.model||"",qty:a.qty||1,tag:"",station:"",acc:true})})});return rows}
window.__exposeState=function(){window.__sel=sel;window.__wiring=wiring;window.__uiMode=uiMode;window.__hoverPort=hoverPort;window.__selMulti=selMulti;window.__hoverIsl=hoverIsl;window.__alignGuide=alignGuide;};window.__exposeState();/* v1.38：第一次開啟改由畫布上的「從哪裡開始」卡片引導，不再自動跳出快速上手 */
function refreshBOM(){var w=q("bomwrap");var rows=bomRows(true);if(!rows.length){w.innerHTML='<div class="note">圖面尚無元件，請先於「繪圖」頁籤加入。</div>';q("bomagg").innerHTML="";return}
var h='<table class="t"><tr><th style="width:64px">列入</th><th style="width:56px">編號</th><th style="width:150px">元件</th><th style="width:110px">品牌</th><th style="width:190px">型號</th><th style="width:56px">數量</th><th style="width:100px">標籤/站位</th></tr>';
rows.forEach(function(r,idx){var dis=r.ex?' disabled':'';var bx='<td class="bx138">'+(r.acc?'':'<label class="sw138" title="'+(r.ex?'目前排除：點一下列回 BOM':'點一下從 BOM 排除')+'"><input type="checkbox" data-bx="'+escH(r.id)+'"'+(r.ex?'':' checked')+'><i></i></label>')+'</td>';h+='<tr'+(r.ex?' class="ex138" title="已排除在 BOM 外：不編號、不計數量、不匯出"':'')+'>'+bx+'<td>'+escH(r.no)+'</td><td>'+escH(r.nm)+(!r.acc&&window.__nbBtn150?window.__nbBtn150(r.id):'')+'</td><td>'+('<input class="bdd138" readonly data-bi="'+idx+'" data-k="brand" value="'+escH(r.brand)+'" placeholder="'+(r.ex?'':(r.acc?'配件廠商':'選擇品牌'))+'"'+dis+'>')+'</td><td><input data-bi="'+idx+'" data-k="model" value="'+escH(r.model)+'" placeholder="'+(r.ex?'':'輸入型號，同步到圖面')+'"'+dis+'></td><td>'+(r.ex?'':escH(r.qty))+'</td><td>'+escH([r.tag,r.station].filter(Boolean).join(" "))+'</td></tr>'});
h+='</table>';w.innerHTML=h;
w.querySelectorAll("input[data-bx]").forEach(function(cb){cb.addEventListener("pointerdown",function(e){e.stopPropagation()});cb.addEventListener("change",function(){var c=findComp(cb.getAttribute("data-bx"));if(!c)return;if(cb.checked)delete c.props.bomEx;else c.props.bomEx=true;renumber();render();autosave();refreshBOM();try{refreshAir()}catch(e){}})});
w.querySelectorAll("input[data-bi]").forEach(function(inp){inp.addEventListener("input",function(){var r=rows[parseInt(inp.dataset.bi)];var c=findComp(r.id);if(!c)return;if(r.acc){c.props.accessories[r.ai][inp.dataset.k==="brand"?"brand":"model"]=inp.value}else{c.props[inp.dataset.k]=inp.value}render();autosave();refreshAgg()})});
refreshAgg()}
function aggData(){var rows=bomRows();var m={},order=[];rows.forEach(function(r){var key=(r.brand?r.brand+" ":"")+(r.model||"（未填）"+r.nm);if(!m[key]){m[key]={nm:r.nm,brand:r.brand,model:r.model,qty:0,nos:[],mem:[]};order.push(key)}m[key].qty+=r.qty;m[key].nos.push(r.no);m[key].mem.push({id:r.id,ai:r.acc?r.ai:-1})});return order.map(function(k){return m[k]})}
/* v1.38：彙總的列與欄位順序跟元件明細一致（依編號先後；欄位照明細表的排列） */
function aggCols(){var def=["編號","元件","品牌","型號","數量"];var o=[];try{var c=JSON.parse(localStorage.getItem("gpdo_bomcols135")||"{}");o=((c.bom||{}).order||[]).filter(function(k){return def.indexOf(k)>=0})}catch(e){}def.forEach(function(k){if(o.indexOf(k)<0)o.push(k)});return o}
function aggVal(r,k){return k==="編號"?r.nos.join(", "):k==="元件"?r.nm:k==="品牌"?(r.brand||"—"):k==="型號"?(r.model||"（未填）"):r.qty}
function refreshAgg(){var cols=aggCols();var AD=aggData();var ea=function(t){return String(t||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")};var h='<table class="t"><tr>'+cols.map(function(k){return '<th>'+k+'</th>'}).join("")+'</tr>';AD.forEach(function(r,ri){h+='<tr>'+cols.map(function(k){if(k==="品牌")return '<td><input class="bdd138 ag160" readonly data-ag="'+ri+'" data-k="brand" value="'+ea(r.brand)+'" placeholder="選擇品牌" title="改這裡＝同一列的 '+r.mem.length+' 個元件一起改"></td>';if(k==="型號")return '<td><input class="ag160" data-ag="'+ri+'" data-k="model" value="'+ea(r.model)+'" placeholder="（未填）" title="改完按 Enter：同一列的 '+r.mem.length+' 個元件一起改"></td>';return '<td>'+aggVal(r,k)+'</td>'}).join("")+'</tr>'});h+='</table>';var box=q("bomagg");box.innerHTML=h;
 /* v1.6：彙總表直接改品牌、型號，同一列的元件（含配件）一起更新 */
 box.querySelectorAll("input[data-ag]").forEach(function(inp){var fire=function(){var r=AD[parseInt(inp.getAttribute("data-ag"))];if(!r)return;var k=inp.getAttribute("data-k"),v=inp.value.trim();if(v===String((k==="brand"?r.brand:r.model)||""))return;r.mem.forEach(function(m){var c=findComp(m.id);if(!c)return;if(m.ai>=0){var a=(c.props.accessories||[])[m.ai];if(a)a[k]=v}else c.props[k]=v});render();autosave();refreshBOM();try{uiAlert("已更新 "+r.mem.length+" 個元件的"+(k==="brand"?"品牌":"型號"))}catch(e){}};inp.addEventListener("change",fire);inp.addEventListener("input",function(){if(inp.readOnly)fire()});inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();inp.blur()}})})}
q("b-csv").addEventListener("click",function(){var rows=bomRows();var lines=["編號,元件,品牌,型號,數量,標籤,站位"];rows.forEach(function(r){lines.push([r.no,r.nm,r.brand,r.model,r.qty,r.tag,r.station].map(function(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"'}).join(","))});deliverFile((state.meta.name||"BOM")+"_BOM.csv","\uFEFF"+lines.join("\r\n"),"text/csv")});
q("b-csv-agg").addEventListener("click",function(){var cols=aggCols();var lines=[cols.join(",")];aggData().forEach(function(r){lines.push(cols.map(function(k){return aggVal(r,k)}).map(function(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"'}).join(","))});deliverFile((state.meta.name||"BOM")+"_彙總.csv","\uFEFF"+lines.join("\r\n"),"text/csv")});
/* ================= air ================= */
var ACT={cyl_thin:"薄型氣缸",cyl_pen:"筆型氣缸",cyl_cush:"可調緩衝氣缸",cyl_stop:"止動氣缸",gripper_a:"角度夾爪",cyl_double:"雙動氣缸",cyl_single:"單動氣缸",rodless:"無桿缸",gripper:"氣動夾爪",rotary:"旋轉缸",cyl_dblrod:"雙桿氣缸",cyl_guide:"導桿氣缸",cyl_slide:"滑台氣缸",cyl_spe:"單動氣缸（彈簧伸出）",gripper3:"三爪夾爪",bellows:"氣囊氣缸"};
function refreshAir(){var w=q("airwrap");var acts=state.comps.filter(function(c){return ACT[c.type]});if(!acts.length){w.innerHTML='<div class="note">圖面尚無氣缸／夾爪，請先於「繪圖」加入致動器。</div>';q("airsum").innerHTML="";return}
var h='<table class="t"><tr><th>編號</th><th>元件</th><th>缸徑 mm</th><th>桿徑 mm</th><th>行程 mm</th><th>次/分</th><th>Nl/min</th></tr>';
acts.forEach(function(c){var cc=c.props.calc||(c.props.calc={bore:20,rod:8,stroke:100,cpm:10,_d:1});h+='<tr data-air="'+c.id+'"><td>'+(c.no||'—')+'</td><td>'+ACT[c.type]+(c.props.model?"｜"+escH(c.props.model):"")+'</td>'+["bore","rod","stroke","cpm"].map(function(k){return '<td><input type="number" data-k="'+k+'" value="'+cc[k]+'" min="0" style="width:80px"></td>'}).join("")+'<td class="qv">—</td></tr>'});
h+='</table>';w.innerHTML=h;
w.querySelectorAll("input").forEach(function(inp){
 var key=inp.dataset.k,id=inp.closest("tr").getAttribute("data-air");
 inp.step="any";inp.required=true;
 function update(commit){
  var c=findComp(id);if(!c)return;
  var k=c.props.calc,next=Object.assign({},k);next[key]=inp.valueAsNumber;
  var msg=calcError(next);inp.setCustomValidity(msg);
  if(msg){
   if(commit){inp.value=k[key];inp.setCustomValidity("");uiAlert(msg+"，已保留有效值")}
   else inp.reportValidity();
   return
  }
  if(k[key]===next[key])return;
  delete next._d;c.props.calc=next;calcAir();render();autosave()
 }
 inp.addEventListener("input",function(){update(false)});
 inp.addEventListener("change",function(){update(true)});
 inp.addEventListener("blur",function(){if(!inp.validity.valid)update(true)})
});
calcAir()}
function poweredAreas(c){
 var k=c.props.calc,kind=window.__sim.ACTS[c.type],n=k.twin||c.type==="cyl_tandem"?2:1;
 var full=n*Math.PI/4*k.bore*k.bore,ring=c.type==="rodless"?full:Math.max(0,full-n*Math.PI/4*Math.pow(k.rod||0,2));
 return {push:kind===3?0:(k.thru||window.__sim.bt(c.type)==="cyl_dblrod"?ring:full),pull:kind===1?0:ring}
}
function cylinderEstimate(c){
 return /^(cyl_|rodless$)/.test(c.type)&&!/^cyl_(hyd2?|clamp|brk|lock|tandem|sc2?)$/.test(c.type)
}
function directionValve(c){
 return !!c&&__sim.valveConn(c.type,"*").some(function(p){return p.includes("3")||p.includes("5")})
}
function switchAccessories(c){
 return (c.props.accessories||[]).filter(isSensorAcc)
}
function actVerb(c,t){
 if(/^gripper/.test(c.type))return t?"夾持":"放開";
 if(/^rotary/.test(c.type))return t?"旋轉":"回轉";
 if(/^pad/.test(c.type))return t?"吸真空":"破真空";
 return t?"伸出":"縮回"
}
function theoreticalForce(c,bar){
 var a=poweredAreas(c),p=designPressure(c,bar);
 return {push:a.push*p.push/10,pull:a.pull*p.pull/10}
}
function designPressure(c,bar){
 var p={push:bar,pull:bar};
 if(findComp(c.id)!==c)return p;
 var at=window.pressurePaths(bar);
 var a=at(c.id+".A"),b=at(c.id+".B");
 p.push=a||0;p.pull=window.__sim.ACTS[c.type]===3?p.push:b||0;
 p.missing=!a||window.__sim.ACTS[c.type]===2&&!b;
 return p
}
function loadForce(c,f){
 var mt=(c.props.load||{}).mt||"h";
 return mt==="vd"||mt==="h"&&window.__sim.ACTS[c.type]===3?f.pull:f.push
}
function calcAir(){var P=workingBar(),tot=0,skip=0;
var trs=document.querySelectorAll("#airwrap tr[data-air]");for(var i=0;i<trs.length;i++){var tr=trs[i];var c=findComp(tr.getAttribute("data-air"));if(!c)continue;var cc=c.props.calc,a=poweredAreas(c);
var p=designPressure(c,P),perCycle=(a.push*(p.push+1.013)+a.pull*(p.pull+1.013))*cc.stroke/1.013;
if(p.missing||!cylinderEstimate(c)){tr.querySelector(".qv").textContent=p.missing?"供氣未確認":"依型錄";skip++;continue}
var qn=perCycle*(cc.cpm||0)/1e6;tot+=qn;tr.querySelector(".qv").textContent=qn.toFixed(1)}
/* v1.8.0：管徑、FRL 用動作當下的瞬間流量選，不用每分鐘平均（平均值會把大缸、低頻的管選得太小） */
var M=window.__sel180?window.__sel180.mainText(P,tot):null;
q("airsum").innerHTML='<span class="metric"><div class="v">'+(skip===trs.length?"—":tot.toFixed(1))+'</div><div class="k">氣缸平均耗氣小計 Nl/min</div></span>'+(M?'<span class="metric"><div class="v">'+(skip===trs.length?"—":M.peak.toFixed(0))+'</div><div class="k">行程平均流量最大估值 Nl/min</div></span><span class="metric"><div class="v" style="font-size:15px">'+M.txt+'</div><div class="k">'+escH(M.how)+'</div></span>':"")+'<div class="note">僅計可供氣的一般氣缸，按 1.013 bar 絕壓等溫換算；不含配管充填、洩漏、吹氣、真空及特殊致動器。不是實測尖峰或整機用氣量。</div>'}
q("air-p").addEventListener("input",function(){if(this.valueAsNumber>0&&this.valueAsNumber<=10)setWorkingBar(this)});
q("air-p").addEventListener("change",function(){setWorkingBar(this)});
/* ================= tabs ================= */
var tabBtns=document.querySelectorAll(".tab");for(var ti=0;ti<tabBtns.length;ti++){(function(b){b.addEventListener("click",function(){for(var j=0;j<tabBtns.length;j++)tabBtns[j].classList.remove("on");b.classList.add("on");["draw","bom","air","io"].forEach(function(t){var pg=q("pg-"+t);if(pg)pg.style.display=b.getAttribute("data-tab")===t?"":"none"});var tb=b.getAttribute("data-tab");if(tb==="bom")refreshBOM();if(tb==="air")refreshAir();if(tb==="io"&&window.__io160)window.__io160();if(tb==="draw"){applyView();render()}})})(tabBtns[ti])}
/* ================= init ================= */
buildPalette();refreshSaves();
(function init(){var loaded=false;
 if(location.hash.indexOf("#d=")===0){try{window.__resume170=decodeURIComponent(escape(atob(location.hash.slice(3))));loaded=true;syncUIFromMeta();render()}catch(e){uiAlert("分享連結格式錯誤："+e.message)}}
 if(!loaded){var a=null;try{a=lsGet("gpdo_auto")}catch(e){}
   if(a){syncUIFromMeta();render();window.__resume170=a;loaded=true}}
 if(!loaded){syncUIFromMeta();render()}gpdoDirty=false})();
window.addEventListener("resize",function(){applyView();render()});
window.addEventListener("beforeunload",function(ev){if(gpdoDirty&&(state.comps.length||state.buses.length||state.groups.length)){ev.preventDefault();ev.returnValue="尚有未存檔的變更，確定要離開嗎？";return ev.returnValue}});
/* ================= test hooks ================= */
pushHist();window.__t={state:function(){return state},syms:function(){return Object.keys(SYM)},ports:portsOf,portPos:portPos,view:function(){return view},add:addComp,wire:function(a,b){var w={id:uid(),from:a,to:b,dia:"φ6"};state.wires.push(w);render();return w},sel:function(s){sel=s;render()},del:delSel,serialize:serialize,load:function(s){loadState(typeof s==="string"?JSON.parse(s):s)},render:render,fit:fitView,snapIsl:trySnapToIsland,find:findComp,bom:bomRows,wirePts:wirePts,insWire:insertOnWire,align:alignMulti,addWp:insertWaypoint,wirePath:wirePath,undo:undo,redo:redo,wireColor:wireColor,multi:function(){return selMulti},setMulti:function(m){selMulti=m},copy:copySel,paste:pasteClip,docks:function(){return state.docks},tryDock:tryDock,cluster:dockCluster,nearPort:nearestPort,compMenu:showCompMenu,multiMenu:showMultiMenu,pickMid:pickMidX,png:function(){return new Promise(function(res){renderPNG(function(url,cnv){if(!url)return res(null);var ctx=cnv.getContext("2d");var d=ctx.getImageData(0,0,cnv.width,cnv.height).data;var black=0,white=0,other=0;for(var i=0;i<d.length;i+=4*97){var v=(d[i]+d[i+1]+d[i+2])/3;if(v<40)black++;else if(v>215)white++;else other++}res({black:black,white:white,other:other,w:cnv.width,h:cnv.height})})})}};
