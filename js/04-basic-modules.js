
/* ===== v1.23 初階氣動模組（一鍵插入、可直接模擬） ===== */
(function(){
var HEAD=[["s","air_source",0,300],["f","frl",90,282]],HW=[["s.OUT","f.1"]];
function T(nm,ds,comps,wires,seq,tip){return{nm:nm,ds:ds,comps:HEAD.concat(comps),wires:HW.concat(wires),seq:seq||"",tip:tip||""}}
var TPLS=[
T("單動缸＋手動3/2","按鈕閥推出、放開彈簧回",[["v","hand32",300,280],["A","cyl_single",300,140]],[["f.2","v.1"],["v.2","A.A"]],"A+ A-","點手動閥切換"),
T("單動缸＋腳踏閥","腳踏 3/2 控制單動缸",[["v","foot32",300,300],["A","cyl_single",300,140]],[["f.2","v.1"],["v.2","A.A"]],"A+ A-","點腳踏閥切換"),
T("雙動缸＋5/2單電控","最常用：通電推出、斷電回",[["v","v52s",300,260],["A","cyl_double",290,120],["m1","silencer",230,340],["m2","silencer",420,340]],[["f.2","v.1"],["v.4","A.A"],["v.2","A.B"],["v.5","m1.1"],["v.3","m2.1"]],"A+ A-","點閥切換線圈 14"),
T("雙動缸＋5/2雙電控","斷電可能維持閥位，不代表氣缸停止",[["v","v52d",300,260],["A","cyl_double",290,120]],[["f.2","v.1"],["v.4","A.A"],["v.2","A.B"]],"A+ A-","點閥左側＝推出、右側＝退回"),
T("雙動缸＋5/3中封","中位封閉，負載與洩漏仍可能造成位移",[["v","v53c",300,260],["A","cyl_double",300,120]],[["f.2","v.1"],["v.4","A.A"],["v.2","A.B"]],"A+ A-","左＝推出、右＝退回、中間＝封閉（非機械鎖定）"),
T("速度控制（排氣節流）","5/2＋雙側排氣調速閥",[["v","v52s",300,280],["A","cyl_double",290,100],["q1","flowout",200,200],["q2","flowout",420,200]],[["f.2","v.1"],["v.4","q1.2"],["q1.1","A.A"],["v.2","q2.2"],["q2.1","A.B"]],"A+ A-","點閥切換"),
T("快速排氣回路","快排閥加快退回",[["v","v52s",300,280],["A","cyl_double",290,100],["q","qexh",200,190]],[["f.2","v.1"],["v.4","q.1"],["q.2","A.A"],["v.2","A.B"]],"A+ A-","點閥切換"),
T("OR 邏輯（梭動閥）","任一按鈕即推出",[["v1","hand32",240,300],["v2","hand32",440,300],["o","shuttle",330,200],["A","cyl_single",320,60]],[["f.2","v1.1"],["f.2","v2.1"],["v1.2","o.1a"],["v2.2","o.1b"],["o.2","A.A"]],"","點任一手動閥"),
T("AND 邏輯（雙壓閥）","兩按鈕同時才推出",[["v1","hand32",240,300],["v2","hand32",440,300],["o","twop",330,200],["A","cyl_single",320,60]],[["f.2","v1.1"],["f.2","v2.1"],["v1.2","o.1a"],["v2.2","o.1b"],["o.2","A.A"]],"","兩顆手動閥都要點"),
T("雙缸順序 A+B+B-A-","兩組 5/2 單電控＋雙動缸",[["v","v52s",300,260],["A","cyl_double",290,120],["w","v52s",520,260],["B","cyl_double",510,120]],[["f.2","v.1"],["f.2","w.1"],["v.4","A.A"],["v.2","A.B"],["w.4","B.A"],["w.2","B.B"]],"A+ B+ B- A-","按「執行一次」看順序動作"),
T("真空吸附","3/2 電磁閥＋真空產生器＋吸盤",[["v","v32s",300,280],["g","vac_gen",420,170],["p","pad",432,250]],[["f.2","v.1"],["v.2","g.1"],["g.V","p.V"]],"","點閥切換，吸盤顯示吸附"),
T("真空模組（吸附＋破壞）","電磁真空模組＋風琴吸盤",[["m","vac_mod",300,250],["p","pad_bel",320,360]],[["f.2","m.1"],["m.V","p.V"]],"","點模組左側＝吸、右側＝破壞"),
T("純氣動控制（氣控閥）","按鈕閥推動 5/2 氣控閥",[["b","push32",160,300],["v","v52p",340,280],["A","cyl_double",330,130]],[["f.2","b.1"],["f.2","v.1"],["b.2","v.14"],["v.4","A.A"],["v.2","A.B"]],"A+ A-","點按鈕閥，氣控閥跟著切換")
];
window.GPDO_TPLS=TPLS;
function mk(type,x,y){return{id:uid(),type:type,x:snap(x),y:snap(y),rot:0,mir:0,props:{brand:"",model:"",tag:"",station:"",accessories:[]}}}
function insertTpl(i,andSim){var t=TPLS[i];if(!t)return null;var simOn=window.__sim&&window.__sim.S.on;if(simOn)window.__sim.stop();
 try{pushHist()}catch(e){}var bb=contentBBox(),bx,by;if(bb){bx=bb.x+bb.w+100;by=bb.y}else{bx=view.x+60;by=view.y+40}
 var map={},ids=[];t.comps.forEach(function(d){var c=mk(d[1],bx+d[2],by+d[3]-40);if(/^[A-Z]$/.test(d[0])&&ACT[d[1]]){c.props.tag=d[0];c.props.simT=1}state.comps.push(c);map[d[0]]=c.id;ids.push(c.id)});
 t.wires.forEach(function(w){var a=w[0].split("."),b=w[1].split(".");state.wires.push({id:uid(),from:map[a[0]]+"."+a[1],to:map[b[0]]+"."+b[1],dia:"φ6"})});
 if(t.seq){state.meta=state.meta||{};state.meta.simSeq=t.seq;var sq=document.getElementById("sim-seq");if(sq)sq.value=t.seq}
 renumber();sel=null;fitView();try{autosave()}catch(e){}
 if(andSim&&window.__sim){window.__sim.start();var m=document.getElementById("sim-msg");if(m)m.textContent=""+t.nm+"："+t.tip}
 return ids}
window.insertTpl=insertTpl;
function thumb(t){var pts={},x1=1e9,y1=1e9,x2=-1e9,y2=-1e9,fakes={};t.comps.forEach(function(d){var f={type:d[1],props:{stations:3},mir:0,rot:0,x:d[2],y:d[3]};fakes[d[0]]=f;var sz=sizeOf(f);x1=Math.min(x1,f.x);y1=Math.min(y1,f.y);x2=Math.max(x2,f.x+sz.w);y2=Math.max(y2,f.y+sz.h)});
 var svg=el("svg",{viewBox:(x1-6)+" "+(y1-6)+" "+(x2-x1+12)+" "+(y2-y1+12),width:"100%",height:64,preserveAspectRatio:"xMidYMid meet"});
 function pp(s){var a=s.split("."),f=fakes[a[0]];var p=portsOf(f).filter(function(q){return q.id===a[1]})[0];return p?{x:f.x+p.x,y:f.y+p.y}:{x:f.x,y:f.y}}
 t.wires.forEach(function(w){var a=pp(w[0]),b=pp(w[1]);var my=(a.y+b.y)/2;el("path",{d:"M"+a.x+","+a.y+" V"+my+" H"+b.x+" V"+b.y,fill:"none",stroke:"#1E88E5","stroke-width":2},svg)});
 t.comps.forEach(function(d){var f=fakes[d[0]];var g=el("g",{transform:"translate("+f.x+","+f.y+")"},svg);try{SYM[f.type].draw(g,f)}catch(e){}});return svg}
function tplItem(i){var t=TPLS[i],div=document.createElement("div");div.className="pi tpl";div.dataset.tpl=i;div.title=t.ds+"（點一下插入，點藍色圓鈕插入並模擬）";div.appendChild(thumb(t));var nm=document.createElement("div");nm.className="nm";nm.textContent=t.nm;div.appendChild(nm);var ds=document.createElement("div");ds.className="pds";ds.textContent=t.ds;div.appendChild(ds);
 var b=document.createElement("button");b.className="tplsim";b.textContent="";b.title="插入並立即模擬";b.addEventListener("click",function(ev){ev.stopPropagation();insertTpl(i,true)});div.appendChild(b);div.addEventListener("click",function(){insertTpl(i,false)});return div}
var st=document.createElement("style");st.textContent=".pi.tpl{position:relative}.pi.tpl .tplsim{position:absolute;top:3px;right:3px;width:22px;height:22px;border:none;border-radius:11px;background:#1E88E5;color:#fff;font-size:11px;cursor:pointer;line-height:22px;padding:0}.pi.tpl .tplsim:hover{background:#1565C0}.pcat.tplh{cursor:pointer;color:#1565C0}";document.head.appendChild(st);
var _bp=buildPalette;buildPalette=function(){_bp.apply(this,arguments);var pal=document.getElementById("palette");if(!pal)return;var pqEl=document.getElementById("pal-q"),pq=((pqEl&&pqEl.value)||"").trim().toLowerCase();var list=[];TPLS.forEach(function(t,i){if(!pq||("初階模組 回路 範本 "+t.nm+" "+t.ds).toLowerCase().indexOf(pq)>=0)list.push(i)});if(!list.length)return;
 if(pq){var no=[].slice.call(pal.children).filter(function(x){return x.textContent==="找不到符合的零件"})[0];if(no)no.remove()}
 var col=lsGet("gpdo_tpl_col")==="1";var h=document.createElement("div");h.className="pcat tplh";h.id="pal-tpl-h";h.textContent=(col?"▶︎ ":"▼ ")+"初階模組（點藍色圓鈕直接模擬）";var g=document.createElement("div");g.className="pal";g.id="pal-tpl-grid";if(col&&!pq)g.style.display="none";list.forEach(function(i){g.appendChild(tplItem(i))});h.addEventListener("click",function(){var c2=g.style.display!=="none";g.style.display=c2?"none":"";lsSet("gpdo_tpl_col",c2?"1":"0");h.textContent=(c2?"▶︎ ":"▼ ")+"初階模組（點藍色圓鈕直接模擬）"});pal.insertBefore(g,pal.firstChild);pal.insertBefore(h,g)};
buildPalette();
if(window.__t)window.__t.tpl={list:TPLS,insert:insertTpl};
})();

/* ================= v1.27 常用模組／閥島延伸／防重疊／附件 ================= */
function v127Box(c){var sz=sizeOf(c),w=sz.w,h=sz.h;var r=((c.rot||0)%180+180)%180;if(r===90){return{x:c.x+w/2-h/2,y:c.y+h/2-w/2,w:h,h:w}}return{x:c.x,y:c.y,w:w,h:h}}
function v127Docked(a,b){return(state.docks||[]).some(function(d){var x=String(d.a).split(".")[0],y=String(d.b).split(".")[0];return(x===a.id&&y===b.id)||(x===b.id&&y===a.id)})}
function v127Skip(a,b){if(a.id===b.id)return true;if(a.type==="note"||b.type==="note")return true;if(a.props.station&&VALVE_TYPES.indexOf(a.type)>=0&&(b.type==="island"||b.props.station))return true;if(b.props.station&&VALVE_TYPES.indexOf(b.type)>=0&&(a.type==="island"||a.props.station))return true;if(v127Docked(a,b))return true;return false}
function v127Hit(c,bx,M,notes){
 M=M==null?6:M;var A=bx||v127Box(c);
 for(var o of state.comps){
  if(v127Skip(c,o)&&!(notes&&o.type==="note"&&o!==c))continue;
  var B=v127Box(o);
  if(A.x<B.x+B.w+M-1&&A.x+A.w>B.x-M+1&&A.y<B.y+B.h+M-1&&A.y+A.h>B.y-M+1)return o
 }
 return null
}
function deOverlap(c,notes){
 function hit(rect){return v127Hit(c,rect,null,notes)}
 if(!c||c.type==="note"||!hit())return false;
 var A=v127Box(c),ox=c.x,oy=c.y;
 for(var r=10;r<=800;r+=10){
  var best=null,bd=1e9;
  for(var k=-r;k<=r;k+=10){
   [[k,-r],[k,r],[-r,k],[r,k]].forEach(function(d){
    var dd=d[0]*d[0]+d[1]*d[1];
    if(dd<bd&&!hit({x:A.x+d[0],y:A.y+d[1],w:A.w,h:A.h})){bd=dd;best=d}
   })
  }
  if(best){
   c.x=snap(ox+best[0]);c.y=snap(oy+best[1]);
   if(hit()){c.x=ox+best[0];c.y=oy+best[1]}
   return true
  }
 }
 return false
}
function v127Overlaps(){var ids={};state.comps.forEach(function(c){if(c.type!=="note"&&v127Hit(c,null,0))ids[c.id]=1});return ids}
window.deOverlap=deOverlap;
(function(){
var NS="http://www.w3.org/2000/svg";
function ISP_(c){return(c&&c.props&&c.props.pitch)||30}
/* ---------- CSS ---------- */
var st=document.createElement("style");st.textContent=
"#pal-tpl-grid{display:grid!important;grid-template-columns:repeat(3,1fr);gap:4px}#pal-tpl-grid .pi.tpl{padding:3px 3px 4px;min-height:0}#pal-tpl-grid .pi.tpl svg{height:30px!important}#pal-tpl-grid .pi.tpl .pds{display:none}#pal-tpl-grid .pi.tpl .nm{font-size:10.5px;line-height:1.2;white-space:normal}#pal-tpl-grid .pi.tpl .tplsim{width:16px;height:16px;line-height:16px;font-size:8px;top:1px;right:1px}"+
".pcat.modh{cursor:pointer;color:#0B7A3E}#pal-mod-grid{display:grid!important;grid-template-columns:1fr 1fr;gap:6px}.pi.mod{position:relative;border:1px solid #9ED5B5;background:#F3FBF6;cursor:pointer}.pi.mod:hover{border-color:#0B7A3E;background:#E3F5EA}.pi.mod svg{height:58px}.pi.mod .nm{font-weight:600}"+
"#palmenu{max-height:92vh;overflow:auto}#cm-accw{border-top:1px solid #e3e2e0;margin-top:6px;padding-top:6px}#cm-acclist{width:100%;font-family:Consolas,monospace;font-size:12px;margin-bottom:4px}#cm-accw .r{display:flex;gap:4px;margin-bottom:4px}#cm-accw .r input,#cm-accw .r select{min-width:0;flex:1}#cm-accw .r .btn{padding:3px 8px}"+
".pcat.modh,.pcat.tplh{background:#EEF4FB;border:1px solid #D6E4F5;border-radius:6px;padding:6px 8px!important;margin:6px 0 4px;user-select:none;font-weight:700}.pcat.modh{background:#EAF7EF;border-color:#BFE3CC}.pcat.modh:hover,.pcat.tplh:hover{filter:brightness(.96)}.pcat.modh::after,.pcat.tplh::after{content:' 點此收折／展開';float:right;font-weight:400;font-size:10.5px;color:#888}"+
"#v127toast{position:fixed;left:50%;top:64px;transform:translateX(-50%);background:#2C2C2B;color:#fff;padding:7px 14px;border-radius:8px;font-size:13px;z-index:200;display:none;box-shadow:0 4px 14px rgba(0,0,0,.25)}";document.head.appendChild(st);
var toastEl=document.createElement("div");toastEl.id="v127toast";document.body.appendChild(toastEl);var tT=null;function toast(t){toastEl.textContent=t;toastEl.style.display="block";clearTimeout(tT);tT=setTimeout(function(){toastEl.style.display="none"},1800)}window.__toast=toast;
var dl=document.createElement("datalist");dl.id="dl-brand";["SMC","FESTO","AirTAC 亞德客","CKD","KOGANEI","MINDMAN 金器","Parker","Norgren","PISCO","Chelic 氣立","STNC","自製"].forEach(function(b){var o=document.createElement("option");o.value=b;dl.appendChild(o)});document.body.appendChild(dl);
/* ---------- 常用模組 ---------- */
var CAL2={bore:20,rod:8,stroke:100,cpm:2};
function cylMod(nm,vt,ds){return{nm:nm,ds:ds,comps:[["A","cyl_double",0,0,{tag:"A",calc:CAL2}],["k1","flowout",-11,110],["k2","flowout",57,110],["v",vt,-10,250]],wires:[["A.A","k1.1","φ4"],["A.B","k2.1","φ4"],["k1.2","v.4","φ4"],["k2.2","v.2","φ4"]],seq:"A+ A-"}}
var MODS=[
{nm:"氣源模組",ds:"氣源→能源模組→FR→數位壓力錶",comps:[["s","air_source",0,14],["e","energy",90,0,{station:""}],["f","fr2",220,-4],["p","psw_e",350,-10]],wires:[["s.OUT","e.1","φ8"],["e.2","f.1","φ8"],["f.2","p.1","φ8"]]},
{nm:"閥島模組",ds:"3 站閥島＋閥＋消音器（寬站距）",comps:[["fi","fitting",-80,118],["I","island",0,120,{stations:3,pitch:225}],["v1","v52d",0,0],["v2","v52s",0,0],["v3","v52s",0,0],["m3","silencer",360,141],["m5","silencer",360,168],["pl","plug",360,116]],wires:[["fi.2","I.1L","φ8"],["I.1R","pl.1",""]].slice(0,1),isl:[["v1","I",0],["v2","I",1],["v3","I",2]],dock:[["m3.1","I.3R"],["m5.1","I.5R"],["pl.1","I.1R"]]},
{nm:"閥島標準模組",ds:"3 站閥島（3 倍站距）＋端件：1L 接頭、1R/3L/5L 塞頭、3R/5R 消音器",comps:[["fi","fitting",0,0],["I","island",0,120,{stations:3,pitch:225}],["v1","v52d",0,0],["v2","v52s",0,0],["v3","v52s",0,0],["p1","plug",0,0],["p3","plug",0,0],["p5","plug",0,0],["m3","silencer",0,0],["m5","silencer",0,0]],wires:[],isl:[["v1","I",0],["v2","I",1],["v3","I",2]],dock:[["fi.2","I.1L"],["p1.1","I.1R"],["p3.1","I.3L",1],["p5.1","I.5L",1],["m3.1","I.3R"],["m5.1","I.5R"]]},
cylMod("5/2雙線圈＋氣缸","v52d","雙線圈記憶型＋排氣調速×2"),
cylMod("5/2單線圈＋氣缸","v52s","單線圈彈簧復歸＋排氣調速×2")];
window.GPDO_MODS=MODS;
function mk(d){var c={id:uid(),type:d[1],x:d[2],y:d[3],rot:0,mir:0,props:{brand:"",model:"",tag:"",station:"",accessories:[]}};var td=(typeof typeDefaults!=="undefined"&&typeDefaults&&typeDefaults[d[1]])||null;if(td){if(td.brand)c.props.brand=td.brand;if(td.model)c.props.model=td.model}if(d[4])Object.keys(d[4]).forEach(function(k){c.props[k]=JSON.parse(JSON.stringify(d[4][k]))});if(d[1]==="island"&&!c.props.stations)c.props.stations=4;if(d[1]==="island"&&!c.props.pitch)c.props.pitch=225;return c}
function insertMod(i){var t=MODS[i];if(!t)return null;if(window.__sim&&window.__sim.S.on)window.__sim.stop();try{pushHist()}catch(e){}
 var bb=contentBBox(),bx,by;if(bb){bx=bb.x+bb.w+140;by=bb.y+40}else{bx=view.x+160;by=view.y+80}bx=snap(bx);by=snap(by);
 var map={},ids=[];t.comps.forEach(function(d){var c=mk(d);c.x=bx+d[2];c.y=by+d[3];state.comps.push(c);map[d[0]]=c;ids.push(c.id)});
 (t.isl||[]).forEach(function(s){var v=map[s[0]],is=map[s[1]],p=ISP_(is),sz=sizeOf(v);v.x=is.x+12+s[2]*p+p/2-sz.w/2;v.y=is.y+6-sz.h;v.props.station=s[2]+1});
 t.wires.forEach(function(w){var a=w[0].split("."),b=w[1].split(".");state.wires.push({id:uid(),from:map[a[0]].id+"."+a[1],to:map[b[0]].id+"."+b[1],dia:w[2]||""})});
 if(t.seq){state.meta=state.meta||{};state.meta.simSeq=t.seq;var sq=document.getElementById("sim-seq");if(sq)sq.value=t.seq}
 (t.dock||[]).forEach(function(d){var a=d[0].split("."),b=d[1].split("."),c=map[a[0]],is=map[b[0]];if(!c||!is)return;if(d[2])c.mir=1;var tp=portPos(is.id+"."+b[1]),cp=portPos(c.id+"."+a[1]);if(tp&&cp){c.x+=tp.x-cp.x;c.y+=tp.y-cp.y}state.docks=state.docks||[];state.docks.push({a:c.id+"."+a[1],b:is.id+"."+b[1]})});
 renumber();sel=null;selMulti=null;fitView();try{autosave()}catch(e){}toast("已插入「"+t.nm+"」");return ids}
window.insertMod=insertMod;
function thumb(t){var fk={},x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;t.comps.forEach(function(d){var f=mk(d);fk[d[0]]=f});(t.isl||[]).forEach(function(s){var v=fk[s[0]],is=fk[s[1]],p=ISP_(is),sz=sizeOf(v);v.x=is.x+12+s[2]*p+p/2-sz.w/2;v.y=is.y+6-sz.h});
 (t.dock||[]).forEach(function(d){var a=d[0].split("."),b=d[1].split("."),f=fk[a[0]],is=fk[b[0]];if(!f||!is)return;if(d[2])f.mir=1;function lp(o,id){var q=portsOf(o).filter(function(z){return z.id===id})[0];if(!q)return null;var s=sizeOf(o);return{x:o.x+(o.mir?s.w-q.x:q.x),y:o.y+q.y}}var tp=lp(is,b[1]),cp=lp(f,a[1]);if(tp&&cp){f.x+=tp.x-cp.x;f.y+=tp.y-cp.y}});
 Object.keys(fk).forEach(function(k){var f=fk[k],sz=sizeOf(f);x1=Math.min(x1,f.x);y1=Math.min(y1,f.y);x2=Math.max(x2,f.x+sz.w);y2=Math.max(y2,f.y+sz.h)});
 var svg=document.createElementNS(NS,"svg");svg.setAttribute("viewBox",(x1-8)+" "+(y1-8)+" "+(x2-x1+16)+" "+(y2-y1+16));svg.setAttribute("width","100%");svg.setAttribute("preserveAspectRatio","xMidYMid meet");
 function pp(s){var a=s.split("."),f=fk[a[0]];var p=portsOf(f).filter(function(q){return q.id===a[1]})[0];return p?{x:f.x+p.x,y:f.y+p.y}:{x:f.x,y:f.y}}
 t.wires.forEach(function(w){var a=pp(w[0]),b=pp(w[1]);var my=(a.y+b.y)/2;el("path",{d:"M"+a.x+","+a.y+" V"+my+" H"+b.x+" V"+b.y,fill:"none",stroke:"#0B7A3E","stroke-width":2},svg)});
 Object.keys(fk).forEach(function(k){var f=fk[k];var g=el("g",{transform:"translate("+f.x+","+f.y+")"},svg);try{SYM[f.type].draw(g,f)}catch(e){}});return svg}
function modItem(i){var t=MODS[i],d=document.createElement("div");d.className="pi mod";d.dataset.mod=i;d.title=t.ds+"（點一下插入畫布）";d.appendChild(thumb(t));var n=document.createElement("div");n.className="nm";n.textContent=t.nm;d.appendChild(n);var s=document.createElement("div");s.className="pds";s.textContent=t.ds;d.appendChild(s);d.addEventListener("click",function(){insertMod(i)});return d}
var _bp=buildPalette;buildPalette=function(){_bp.apply(this,arguments);var pal=document.getElementById("palette");if(!pal)return;var pqEl=document.getElementById("pal-q"),pq=((pqEl&&pqEl.value)||"").trim().toLowerCase();
 var th=document.getElementById("pal-tpl-h");if(th){var fix=function(){th.textContent=th.textContent.replace("初階模組（點藍色圓鈕直接模擬）","初階教學範例（小卡・點藍色圓鈕直接模擬）")};fix();th.addEventListener("click",fix)}
 var list=[];MODS.forEach(function(t,i){if(/閥島/.test(t.nm))return;if(!pq||("常用模組 模組 "+t.nm+" "+t.ds).toLowerCase().indexOf(pq)>=0)list.push(i)});if(!list.length)return;
 if(pq){var no=[].slice.call(pal.children).filter(function(x){return x.textContent==="找不到符合的零件"})[0];if(no)no.remove()}
 var col=lsGet("gpdo_mod_col")==="1";var h=document.createElement("div");h.className="pcat modh";h.id="pal-mod-h";var lab=function(c){return(c?"▶︎ ":"▼ ")+"常用模組（點一下整組插入）"};h.textContent=lab(col);var g=document.createElement("div");g.className="pal";g.id="pal-mod-grid";if(col&&!pq)g.style.display="none";list.forEach(function(i){g.appendChild(modItem(i))});h.addEventListener("click",function(){var c2=g.style.display!=="none";g.style.display=c2?"none":"";lsSet("gpdo_mod_col",c2?"1":"0");h.textContent=lab(c2)});pal.insertBefore(g,pal.firstChild);pal.insertBefore(h,g)};
buildPalette();
/* ---------- 閥島：＋／－站、手把放大、站距 ---------- */
function islValves(is){var p=ISP_(is),W=24+(is.props.stations||4)*p;return state.comps.filter(function(c){if(!c.props.station||VALVE_TYPES.indexOf(c.type)<0)return false;var sz=sizeOf(c),cx=c.x+sz.w/2;return Math.abs(c.y+sz.h-(is.y+6))<4&&cx>is.x-2&&cx<is.x+W+2})}
function setPitch(is,p){var vs=islValves(is);is.props.pitch=p;vs.forEach(function(v){var s=parseInt(v.props.station)||1;if(s>(is.props.stations||4))is.props.stations=s;var sz=sizeOf(v);v.x=is.x+12+(s-1)*p+p/2-sz.w/2})}
function setStations(is,n){n=Math.max(1,Math.min(999,n));var used=islValves(is).reduce(function(m,v){return Math.max(m,parseInt(v.props.station)||0)},0);if(n<used){toast("第 "+used+" 站已有閥，無法再縮短");n=used}is.props.stations=n;render();autosave();toast("閥島："+n+" 站")}
window.__isl={setPitch:setPitch,setStations:setStations,valves:islValves};
var _r=window.render;window.render=function(){var r=_r.apply(this,arguments);try{post()}catch(e){console.warn(e)}return r};
function mkE(tag,a,p){var e=document.createElementNS(NS,tag);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function post(){var cvE=document.getElementById("cv");if(!cvE)return;var simOn=window.__sim&&window.__sim.S.on;
 if(!simOn&&sel&&sel.t==="comp"){var c=findComp(sel.id);if(c&&c.type==="island"){var g=cvE.querySelector('[data-comp="'+c.id+'"]');if(g){var sz=sizeOf(c);var hr=g.querySelector("[data-islres]");var nl9=1+(c.props.brand?1:0)+(c.props.model?1:0)+((c.props.accessories||[]).length);var y9=sz.h+14+nl9*14,hx9=sz.w-14;if(hr){hr.setAttribute("x",hx9);hr.setAttribute("y",y9);hr.setAttribute("height",22);hr.setAttribute("width",22);hr.setAttribute("rx",5);var ht9=mkE("text",{x:hx9+11,y:y9+16,"text-anchor":"middle","font-size":13,"font-weight":700,fill:"#fff","pointer-events":"none"},g);ht9.textContent="⇔";var tt9=mkE("title",{},hr);tt9.textContent="左右拖曳調整站數"}
  mkE("rect",{x:hx9-92,y:y9-3,width:120,height:28,rx:14,fill:"#fff",stroke:"#CFE0F3","stroke-width":1,"pointer-events":"none"},g);[["-",hx9-88],["+",hx9-30]].forEach(function(b){var bg=mkE("g",{"data-isladd":b[0],cursor:"pointer"},g);mkE("rect",{x:b[1],y:y9,width:22,height:22,rx:11,fill:b[0]==="+"?"#0B7A3E":"#E56458",stroke:"#fff","stroke-width":1.5},bg);var tx=mkE("text",{x:b[1]+11,y:y9+16,"text-anchor":"middle","font-size":16,"font-weight":700,fill:"#fff","pointer-events":"none"},bg);tx.textContent=b[0]==="+"?"＋":"－";var ti=mkE("title",{},bg);ti.textContent=b[0]==="+"?"增加一站（快速鍵 ]）":"減少一站（快速鍵 [）"});
  var lb=mkE("text",{x:hx9-47,y:y9+15,"text-anchor":"middle","font-size":12,fill:"#1D66AD","font-weight":700,"pointer-events":"none"},g);lb.textContent=(c.props.stations||4)+" 站"}}}
 if(!simOn){var ov=v127Overlaps();Object.keys(ov).forEach(function(id){var g2=cvE.querySelector('[data-comp="'+id+'"]');var c3=findComp(id);if(!g2||!c3)return;var s3=sizeOf(c3);var rr=mkE("rect",{x:-4,y:-4,width:s3.w+8,height:s3.h+8,fill:"rgba(229,100,88,.06)",stroke:"#E56458","stroke-width":1.6,"stroke-dasharray":"3 3","data-ovl":"1","pointer-events":"none"},g2.firstChild?null:g2);if(g2.firstChild)g2.insertBefore(rr,g2.firstChild)});var bo=document.getElementById("b-ovl");if(bo){var n=Object.keys(ov).length;var bl=bo.querySelector(".lb138")||bo,bt="排開重疊"+(n?"（"+n+"）":"");if(bl.textContent!==bt)bl.textContent=bt;bo.classList.toggle("warn",n>0)}}}
document.getElementById("cv").addEventListener("pointerdown",function(ev){var t=ev.target.closest&&ev.target.closest("[data-isladd]");if(!t)return;ev.stopImmediatePropagation();ev.preventDefault();var c=sel&&sel.t==="comp"?findComp(sel.id):null;if(!c||c.type!=="island")return;setStations(c,(c.props.stations||4)+(t.getAttribute("data-isladd")==="+"?1:-1))},true);
document.addEventListener("keydown",function(ev){var tg=ev.target&&ev.target.tagName;if(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT")return;if(window.__sim&&window.__sim.S.on)return;if(ev.key!=="]"&&ev.key!=="[")return;var c=sel&&sel.t==="comp"?findComp(sel.id):null;if(!c||c.type!=="island")return;ev.preventDefault();setStations(c,(c.props.stations||4)+(ev.key==="]"?1:-1))});
/* ---------- 排開重疊 按鈕 ---------- */
var bs=document.getElementById("b-sim");if(bs&&bs.parentNode){var b=document.createElement("button");b.id="b-ovl";b.className=bs.className.replace(/\bon\b/,"");b.textContent="排開重疊";b.title="自動把重疊的元件移開，方便拉線";bs.parentNode.insertBefore(b,bs);var s2=document.createElement("style");s2.textContent="#b-ovl.warn{color:#C0392B;border-color:#E56458;background:#FFF1EF}";document.head.appendChild(s2);
 b.addEventListener("click",function(){var n=0;for(var pass=0;pass<3;pass++){var ov=v127Overlaps();var ks=Object.keys(ov);if(!ks.length)break;ks.forEach(function(id){var c=findComp(id);if(c&&!(c.props.station&&VALVE_TYPES.indexOf(c.type)>=0)&&v127Hit(c,null,0)){if(deOverlap(c))n++}})}render();autosave();toast(n?("已排開 "+n+" 個重疊元件"):"沒有重疊的元件")})}
window.__ovl={hit:v127Hit,list:v127Overlaps,fix:deOverlap};
/* ---------- 元件資料視窗：附件 ---------- */
var PRE=[["PISCO 直通內六角","POC4-M5"],["PISCO 直通內六角","POC4-01"],["PISCO 直通內六角","POC6-M5"],["PISCO 直通內六角","POC6-01"],["PISCO L型彎頭","PL4-M5"],["PISCO L型彎頭","PL4-01"],["PISCO L型彎頭","PL6-M5"],["PISCO L型彎頭","PL6-01"]];
var _scm=showCompMenu;showCompMenu=function(cid,cx,cy){_scm.apply(this,arguments);var c=findComp(cid);if(!c||c.type==="note")return;var pm=palMenu;var br=pm.querySelector("#cm-brand");if(br)br.setAttribute("list","dl-brand");if(!c.props.accessories)c.props.accessories=[];
 var w=document.createElement("div");w.id="cm-accw";w.innerHTML='<label class="f" style="font-weight:600">配件 Accessories（BOM 顯示為 編號.1、.2…）</label><select id="cm-acclist" size="4"></select><div class="r"><input id="cm-accnm" placeholder="名稱"><input id="cm-accbr" placeholder="廠商／品牌" list="dl-brand"><input id="cm-accmd" placeholder="型號"><input type="number" id="cm-accq" value="1" min="1" style="flex:0 0 46px"></div><div class="r"><select id="cm-accpre"><option value="">常用配件…</option>'+PRE.map(function(p,i){return'<option value="'+i+'">'+p[0]+' '+p[1]+'</option>'}).join("")+'</select></div><div class="r"><button class="btn" id="cm-accadd">＋ 新增</button><button class="btn" id="cm-accupd">修改</button><button class="btn" id="cm-accdel">刪除</button></div>';
 var row=pm.querySelector(".btnrow");pm.insertBefore(w,row);
 var ls=w.querySelector("#cm-acclist"),nm=w.querySelector("#cm-accnm"),br=w.querySelector("#cm-accbr"),md=w.querySelector("#cm-accmd"),qt=w.querySelector("#cm-accq");
 function draw(si){ls.innerHTML="";c.props.accessories.forEach(function(a,i){var o=document.createElement("option");o.value=i;o.textContent=((a.nm||"配件")+"  "+(a.brand?a.brand+" ":"")+(a.model||"")+"  ×"+(a.qty||1));ls.appendChild(o)});if(si!=null&&ls.options[si])ls.selectedIndex=si}
 function commit(){render();autosave();try{renderProps()}catch(e){}}
 draw();ls.addEventListener("change",function(){var a=c.props.accessories[ls.selectedIndex];if(a){nm.value=a.nm||"";br.value=a.brand||"";md.value=a.model||"";qt.value=a.qty||1}});
 w.querySelector("#cm-accpre").addEventListener("change",function(e){var p=PRE[e.target.value];if(p){var sp=p[0].split(" ");br.value=sp.length>1?sp[0]:"";nm.value=sp.length>1?sp.slice(1).join(" "):p[0];md.value=p[1];qt.value=1}});
 function accessory(){
  if(!nm.value.trim()&&!md.value.trim()){toast("請輸入名稱或型號");return}
  if(!validQty(+qt.value)){toast("配件數量須為正整數");return}
  return {nm:nm.value.trim(),brand:br.value.trim(),model:md.value.trim(),qty:+qt.value}
 }
 w.querySelector("#cm-accadd").addEventListener("click",function(){var a=accessory();if(!a)return;c.props.accessories.push(a);draw(c.props.accessories.length-1);nm.value="";br.value="";md.value="";qt.value=1;commit()});
 w.querySelector("#cm-accupd").addEventListener("click",function(){var i=ls.selectedIndex;if(i<0){toast("請先在清單選一筆");return}var a=accessory();if(!a)return;c.props.accessories[i]=a;draw(i);commit()});
 w.querySelector("#cm-accdel").addEventListener("click",function(){var i=ls.selectedIndex;if(i<0){toast("請先在清單選一筆");return}c.props.accessories.splice(i,1);draw(Math.min(i,c.props.accessories.length-1));commit()});
 [nm,br,md,qt].forEach(function(e){e.addEventListener("keydown",function(ev){if(ev.key==="Enter"){ev.preventDefault();w.querySelector("#cm-accadd").click()}})});
 var hh=pm.offsetHeight;pm.style.top=Math.max(6,Math.min(cy,innerHeight-hh-8))+"px"};
})();

/* ================= v1.28 標註工具（框／線／備註／筆記）＋旋轉文字轉正 ================= */
(function(){
var NS="http://www.w3.org/2000/svg";
function mkE(tag,a,p){var e=document.createElementNS(NS,tag);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function A(){if(!state.anns)state.anns=[];return state.anns}
function fa(id){return A().filter(function(a){return a.id===id})[0]}
var _mg=migrate;migrate=function(o){var r=_mg.apply(this,arguments);if(r&&!r.anns)r.anns=[];return r};
var annSel=null,amode=null,adrag=null;var lastDn={};
function cw(ch){return /[\u2E80-\uFFEF]/.test(ch)?13:7.2}
function wrap(txt,maxW){var out=[];String(txt||"").split("\n").forEach(function(line){var cur="",w=0;for(var i=0;i<line.length;i++){var c=line[i],x=cw(c);if(w+x>maxW&&cur){out.push(cur);cur="";w=0}cur+=c;w+=x}out.push(cur)});return out}
function tw(s){var w=0;for(var i=0;i<s.length;i++)w+=cw(s[i]);return w}
function callSize(a){var ls=wrap(a.text||"備註",260);var w=Math.max(60,Math.max.apply(null,ls.map(tw))+18);return{w:w,h:ls.length*17+12,ls:ls}}
function annBox(a){if(a.t==="line")return{x:Math.min(a.x1,a.x2),y:Math.min(a.y1,a.y2),w:Math.abs(a.x2-a.x1),h:Math.abs(a.y2-a.y1)};if(a.t==="call"){var s=callSize(a);var x1=Math.min(a.x,a.px),y1=Math.min(a.y,a.py);return{x:x1,y:y1,w:Math.max(a.x+s.w,a.px)-x1,h:Math.max(a.y+s.h,a.py)-y1}}return{x:a.x,y:a.y-(a.t==="rect"&&a.text?20:0),w:a.w,h:a.h+(a.t==="rect"&&a.text?20:0)}}
var _cb=contentBBox;contentBBox=function(){var bb=_cb.apply(this,arguments);var an=A();if(!an.length)return bb;var x1=bb?bb.x:1e9,y1=bb?bb.y:1e9,x2=bb?bb.x+bb.w:-1e9,y2=bb?bb.y+bb.h:-1e9;an.forEach(function(a){var b=annBox(a);x1=Math.min(x1,b.x-12);y1=Math.min(y1,b.y-12);x2=Math.max(x2,b.x+b.w+12);y2=Math.max(y2,b.y+b.h+12)});return{x:x1,y:y1,w:x2-x1,h:y2-y1}};
function txt(g,x,y,s,fs,fill,anchor,fw){var e=mkE("text",{x:x,y:y,"font-size":fs,fill:fill,"text-anchor":anchor||"start","font-family":"Arial, 'Noto Sans TC', sans-serif","pointer-events":"none"},g);if(fw)e.setAttribute("font-weight",fw);e.textContent=s;return e}
function arrowHead(g,x1,y1,x2,y2,col){var an=Math.atan2(y2-y1,x2-x1),s=11;mkE("path",{d:"M"+x2+","+y2+" L"+(x2-s*Math.cos(an-0.4))+","+(y2-s*Math.sin(an-0.4))+" L"+(x2-s*Math.cos(an+0.4))+","+(y2-s*Math.sin(an+0.4))+" Z",fill:col,stroke:"none"},g)}
function hdl(g,a,k,x,y){mkE("circle",{cx:x,cy:y,r:6,fill:"#fff",stroke:"#1D66AD","stroke-width":2,"data-annh":a.id+":"+k,cursor:k==="br"?"nwse-resize":"move"},g)}
function drawAnn(a,back,front){var simOn=window.__sim&&window.__sim.S.on;var isS=annSel===a.id&&!simOn;var g=mkE("g",{"data-ann":a.id,cursor:"move"},a.t==="rect"?back:front);
 if(a.t==="rect"){var col=a.color||"#1D66AD";mkE("rect",{x:a.x,y:a.y,width:a.w,height:a.h,fill:"none",stroke:"transparent","stroke-width":12,"pointer-events":"stroke"},g);mkE("rect",{x:a.x,y:a.y,width:a.w,height:a.h,rx:6,fill:col,"fill-opacity":0.04,stroke:col,"stroke-width":1.8,"stroke-dasharray":"8 5","pointer-events":"none"},g);if(a.text){var w0=tw(a.text)+16;mkE("rect",{x:a.x,y:a.y-20,width:w0,height:20,rx:4,fill:col},g);txt(g,a.x+8,a.y-5,a.text,12.5,"#fff","start","700")}if(isS){mkE("rect",{x:a.x-4,y:a.y-4,width:a.w+8,height:a.h+8,fill:"none",stroke:"#1D66AD","stroke-width":1,"stroke-dasharray":"3 3","pointer-events":"none"},g);hdl(g,a,"br",a.x+a.w,a.y+a.h)}}
 else if(a.t==="line"){var col2=a.color||"#E4002B";mkE("line",{x1:a.x1,y1:a.y1,x2:a.x2,y2:a.y2,stroke:"transparent","stroke-width":14},g);mkE("line",{x1:a.x1,y1:a.y1,x2:a.x2,y2:a.y2,stroke:col2,"stroke-width":2,"stroke-dasharray":a.dash?"7 5":"","pointer-events":"none"},g);if(a.arrow!==false)arrowHead(g,a.x1,a.y1,a.x2,a.y2,col2);if(a.text){txt(g,(a.x1+a.x2)/2,(a.y1+a.y2)/2-7,a.text,12,col2,"middle","700").setAttribute("stroke","#fff")}if(isS){hdl(g,a,"p1",a.x1,a.y1);hdl(g,a,"p2",a.x2,a.y2)}}
 else if(a.t==="call"){var col3=a.color||"#2C2C2B";var s=callSize(a);var bx=a.x+s.w/2,by=a.y+s.h/2;var ex=Math.max(a.x,Math.min(a.px,a.x+s.w)),ey=Math.max(a.y,Math.min(a.py,a.y+s.h));if(Math.abs(a.px-bx)/s.w>Math.abs(a.py-by)/s.h){ex=a.px<bx?a.x:a.x+s.w;ey=by}else{ey=a.py<by?a.y:a.y+s.h;ex=bx}mkE("line",{x1:ex,y1:ey,x2:a.px,y2:a.py,stroke:col3,"stroke-width":1.4},g);mkE("circle",{cx:a.px,cy:a.py,r:3.5,fill:col3},g);mkE("rect",{x:a.x,y:a.y,width:s.w,height:s.h,rx:5,fill:"#fff",stroke:col3,"stroke-width":1.4},g);s.ls.forEach(function(l,i){txt(g,a.x+9,a.y+19+i*17,l,12.5,a.text?col3:"#999")});if(isS){mkE("rect",{x:a.x-4,y:a.y-4,width:s.w+8,height:s.h+8,fill:"none",stroke:"#1D66AD","stroke-dasharray":"3 3","pointer-events":"none"},g);hdl(g,a,"pt",a.px,a.py)}}
 else if(a.t==="note"){var ls=wrap(a.text||"雙擊輸入筆記…",a.w-18);mkE("path",{d:"M"+a.x+","+a.y+" H"+(a.x+a.w)+" V"+(a.y+a.h-16)+" L"+(a.x+a.w-16)+","+(a.y+a.h)+" H"+a.x+" Z",fill:a.color||"#FFF4B3",stroke:"#D9B840","stroke-width":1.2},g);mkE("path",{d:"M"+(a.x+a.w)+","+(a.y+a.h-16)+" L"+(a.x+a.w-16)+","+(a.y+a.h-16)+" L"+(a.x+a.w-16)+","+(a.y+a.h)+" Z",fill:"#E9D27A",stroke:"#D9B840","stroke-width":1},g);txt(g,a.x+8,a.y+15,"筆記",10.5,"#8a6d1a","start","700");ls.slice(0,Math.max(1,Math.floor((a.h-30)/16))).forEach(function(l,i){txt(g,a.x+9,a.y+34+i*16,l,12,a.text?"#3b3000":"#a8964d")});if(isS){mkE("rect",{x:a.x-4,y:a.y-4,width:a.w+8,height:a.h+8,fill:"none",stroke:"#1D66AD","stroke-dasharray":"3 3","pointer-events":"none"},g);hdl(g,a,"br",a.x+a.w,a.y+a.h)}}}
function upright(){var cvE=document.getElementById("cv"),lay=document.getElementById("drawing");if(!cvE||!lay)return;var base=null;state.comps.forEach(function(c){if(!((c.rot||0)%360)&&!c.mir)return;var g=cvE.querySelector('[data-comp="'+c.id+'"]');if(!g)return;[].forEach.call(g.querySelectorAll("text"),function(t){if(t.getAttribute("transform"))return;var r=__relM(t.parentNode,lay),m;if(r){m={a:r[0],b:r[1],c:r[2],d:r[3]}}else{if(!base){var lc=lay.getCTM();if(!lc)return;base=lc.inverse()}var pc=t.parentNode.getCTM();if(!pc)return;m=base.multiply(pc)}var s=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c))||1;var a=m.a/s,b=m.b/s,cc=m.c/s,d=m.d/s;if(Math.abs(a-1)<1e-3&&Math.abs(d-1)<1e-3&&Math.abs(b)<1e-3)return;var det=a*d-b*cc;var ia=d/det,ib=-b/det,ic=-cc/det,id=a/det;var x=parseFloat(t.getAttribute("x"))||0,y=parseFloat(t.getAttribute("y"))||0;var cy=y-4;t.setAttribute("transform","matrix("+[ia,ib,ic,id,x-(ia*x+ic*cy),cy-(ib*x+id*cy)].map(function(v){return Math.round(v*1e4)/1e4}).join(",")+")")})})}
var HINT={rect:"拖曳拉出框（Esc 取消）",line:"拖曳拉出線／箭頭（Esc 取消）",call:"按在要說明的位置，拖到文字框位置放開（Esc 取消）",note:"點一下放置筆記（Esc 取消）"};
var _r=window.render;window.render=function(){var r=_r.apply(this,arguments);try{post()}catch(e){console.warn(e)}return r};
function post(){var lay=document.getElementById("drawing");if(!lay)return;try{upright()}catch(e){}if(annSel&&!fa(annSel))annSel=null;var back=mkE("g",{id:"ann-back"});lay.insertBefore(back,lay.firstChild);var front=mkE("g",{id:"ann-front"},lay);A().forEach(function(a){drawAnn(a,back,front)});var hE=document.getElementById("hint");if(hE&&amode)hE.textContent=HINT[amode];var cvE=document.getElementById("cv");if(cvE)cvE.style.cursor=amode?"crosshair":"";["rect","line","call","note"].forEach(function(k){var b=document.getElementById("b-ann-"+k);if(b)b.classList.toggle("on",amode===k)})}
/* ---------- 工具列 ---------- */
var ref=document.getElementById("b-ovl")||document.getElementById("b-sim");if(ref&&ref.parentNode){[["rect","框","拉框：圈出區塊並加標題"],["line","線","拉線／箭頭（不是氣管）"],["call","備註","備註說明：帶引線的文字框"],["note","筆記","筆記：黃色便利貼"]].forEach(function(d){var b=document.createElement("button");b.id="b-ann-"+d[0];b.className=ref.className.replace(/\b(on|warn)\b/g,"").trim();b.textContent=d[1];b.title=d[2];b.addEventListener("click",function(){amode=amode===d[0]?null:d[0];render()});ref.parentNode.insertBefore(b,ref)})}
var st=document.createElement("style");st.textContent="#pal-mod-grid.colx,#pal-tpl-grid.colx{display:none!important}[id^=b-ann-].on{background:#1D66AD!important;color:#fff!important}#anned{position:fixed;z-index:210;background:#fff;border:1px solid #d5d3d0;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.18);padding:10px;width:280px;display:none;font-size:13px}#anned textarea{width:100%;box-sizing:border-box;min-height:72px;font-size:13px}#anned .r{display:flex;gap:6px;align-items:center;margin-top:6px}#anned .r .sp{flex:1}";document.head.appendChild(st);
/* ---------- 文字編輯視窗 ---------- */
var ed=document.createElement("div");ed.id="anned";ed.innerHTML='<div id="anned-t" style="font-weight:700;margin-bottom:6px"></div><textarea id="anned-x" placeholder="輸入文字（可換行）"></textarea><div class="r"><label>顏色 <input type="color" id="anned-c"></label><label id="anned-arw"><input type="checkbox" id="anned-a"> 箭頭</label><label id="anned-dsh"><input type="checkbox" id="anned-d"> 虛線</label></div><div class="r"><button class="btn" id="anned-del" style="color:#C0392B">刪除</button><span class="sp"></span><button class="btn" id="anned-x0">取消</button><button class="btn pri" id="anned-ok">確定</button></div>';document.body.appendChild(ed);
var edA=null;var DEF={rect:"#1D66AD",line:"#E4002B",call:"#2C2C2B",note:"#FFF4B3"};var NM={rect:"框標題",line:"線上文字",call:"備註說明",note:"筆記內容"};
function openEd(a,cx,cy){edA=a;document.getElementById("anned-t").textContent=NM[a.t];var x=document.getElementById("anned-x");x.value=a.text||"";document.getElementById("anned-c").value=a.color||DEF[a.t];document.getElementById("anned-arw").style.display=a.t==="line"?"":"none";document.getElementById("anned-dsh").style.display=a.t==="line"?"":"none";document.getElementById("anned-a").checked=a.arrow!==false;document.getElementById("anned-d").checked=!!a.dash;ed.style.display="block";ed.style.left=Math.max(8,Math.min((cx||innerWidth/2)+10,innerWidth-300))+"px";ed.style.top=Math.max(8,Math.min((cy||innerHeight/2)+10,innerHeight-240))+"px";setTimeout(function(){x.focus()},0)}
function closeEd(){ed.style.display="none";edA=null;try{if(window.__annEdClose150)window.__annEdClose150()}catch(e){}}
window.__annEdA150=function(){return edA};
document.getElementById("anned-ok").addEventListener("click",function(){if(!edA)return;edA.text=document.getElementById("anned-x").value;var c=document.getElementById("anned-c").value;edA.color=c===DEF[edA.t]?undefined:c;if(edA.t==="line"){edA.arrow=document.getElementById("anned-a").checked;edA.dash=document.getElementById("anned-d").checked}closeEd();render();autosave()});
document.getElementById("anned-x0").addEventListener("click",function(){closeEd()});
document.getElementById("anned-del").addEventListener("click",function(){if(!edA)return;var id=edA.id;state.anns=A().filter(function(a){return a.id!==id});annSel=null;closeEd();render();autosave()});
document.getElementById("anned-x").addEventListener("keydown",function(ev){ev.stopPropagation();if(ev.key==="Enter"&&(ev.ctrlKey||ev.metaKey)){document.getElementById("anned-ok").click()}if(ev.key==="Escape")closeEd()});
/* ---------- 滑鼠操作 ---------- */
var cvE=document.getElementById("cv");
cvE.addEventListener("pointerdown",function(ev){if(window.__sim&&window.__sim.S.on)return;if(ev.button!==0)return;var w=evtW(ev);
 if(amode){ev.stopImmediatePropagation();ev.preventDefault();var a;var x=snap(w.x),y=snap(w.y);if(amode==="note"){a={id:uid(),t:"note",x:x,y:y,w:180,h:110,text:""};A().push(a);annSel=a.id;amode=null;sel=null;render();autosave();openEd(a,ev.clientX,ev.clientY);return}
  if(amode==="rect")a={id:uid(),t:"rect",x:x,y:y,w:0,h:0,text:""};else if(amode==="line")a={id:uid(),t:"line",x1:x,y1:y,x2:x,y2:y,arrow:true};else a={id:uid(),t:"call",px:w.x,py:w.y,x:x+40,y:y-60,text:""};A().push(a);annSel=a.id;sel=null;adrag={k:"new",a:a,sx:w.x,sy:w.y,cx:ev.clientX,cy:ev.clientY};try{cvE.setPointerCapture(ev.pointerId)}catch(e){}render();return}
 var t=ev.target.closest&&ev.target.closest("[data-annh],[data-ann]");if(t){ev.stopImmediatePropagation();ev.preventDefault();var hk=t.getAttribute("data-annh");var id=hk?hk.split(":")[0]:t.getAttribute("data-ann");var a2=fa(id);if(!a2)return;var now9=Date.now();if(!hk&&lastDn.id===id&&now9-lastDn.t<450){lastDn={t:now9,op:1};adrag=null;annSel=id;render();openEd(a2,ev.clientX,ev.clientY);return}lastDn={id:id,t:now9};annSel=id;sel=null;selMulti=null;adrag={k:hk?hk.split(":")[1]:"move",a:a2,sx:w.x,sy:w.y,o:JSON.parse(JSON.stringify(a2))};try{cvE.setPointerCapture(ev.pointerId)}catch(e){}render();return}
 if(annSel){annSel=null}},true);
window.addEventListener("pointermove",function(ev){if(!adrag)return;var w=evtW(ev),a=adrag.a,o=adrag.o,dx=w.x-adrag.sx,dy=w.y-adrag.sy;
 if(adrag.k==="new"){if(a.t==="rect"){a.x=snap(Math.min(adrag.sx,w.x));a.y=snap(Math.min(adrag.sy,w.y));a.w=snap(Math.abs(dx));a.h=snap(Math.abs(dy))}else if(a.t==="line"){a.x2=ev.shiftKey?(Math.abs(dx)>Math.abs(dy)?w.x:a.x1):w.x;a.y2=ev.shiftKey?(Math.abs(dx)>Math.abs(dy)?a.y1:w.y):w.y}else{a.x=snap(w.x);a.y=snap(w.y)}}
 else if(adrag.k==="move"){if(a.t==="line"){a.x1=o.x1+snap(dx);a.y1=o.y1+snap(dy);a.x2=o.x2+snap(dx);a.y2=o.y2+snap(dy)}else{a.x=o.x+snap(dx);a.y=o.y+snap(dy);if(a.t==="call"&&!ev.altKey){a.px=o.px+snap(dx);a.py=o.py+snap(dy)}}}
 else if(adrag.k==="br"){a.w=Math.max(40,snap(o.w+dx));a.h=Math.max(30,snap(o.h+dy))}else if(adrag.k==="p1"){a.x1=w.x;a.y1=w.y}else if(adrag.k==="p2"){a.x2=w.x;a.y2=w.y}else if(adrag.k==="pt"){a.px=w.x;a.py=w.y}
 adrag.moved=true;render()});
window.addEventListener("pointerup",function(ev){if(!adrag)return;var d=adrag;adrag=null;var a=d.a;if(d.k==="new"){amode=null;if(a.t==="rect"&&(a.w<16||a.h<16)){a.w=200;a.h=120}if(a.t==="line"&&Math.hypot(a.x2-a.x1,a.y2-a.y1)<8){a.x2=a.x1+120}if(a.t==="call"&&Math.hypot(a.x-a.px,a.y-a.py)<12){a.x=snap(a.px+40);a.y=snap(a.py-60)}render();autosave();if(a.t!=="line")openEd(a,ev.clientX,ev.clientY);return}render();if(d.moved)autosave()});
cvE.addEventListener("dblclick",function(ev){if(lastDn.op&&Date.now()-lastDn.t<600){ev.stopImmediatePropagation();ev.preventDefault();return}var t=ev.target.closest&&ev.target.closest("[data-ann]");if(!t)return;ev.stopImmediatePropagation();ev.preventDefault();var a=fa(t.getAttribute("data-ann"));if(a)openEd(a,ev.clientX,ev.clientY)},true);
document.addEventListener("keydown",function(ev){var tg=ev.target&&ev.target.tagName;if(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT")return;if(ev.key==="Escape"&&amode){amode=null;render();return}if(!annSel)return;var a=fa(annSel);if(!a)return;if(ev.key==="Delete"){ev.stopImmediatePropagation();ev.preventDefault();state.anns=A().filter(function(x){return x.id!==annSel});annSel=null;render();autosave();return}if(ev.key==="Enter"){ev.preventDefault();ev.stopImmediatePropagation();openEd(a)}},true);
window.__ann={list:A,sel:function(){return annSel},mode:function(m){amode=m;render()},open:openEd};
render();
})();
/* v1.28 常用模組／教學範例收折（獨立處理，避免與分類收折衝突） */
(function(){var CFG={"pal-mod-h":["pal-mod-grid","gpdo_mod_col","常用模組（點一下整組插入）"],"pal-tpl-h":["pal-tpl-grid","gpdo_tpl_col","初階教學範例（小卡・點藍色圓鈕直接模擬）"]};
function lab(id,col){var h=document.getElementById(id);if(h)h.textContent=(col?"▶︎ ":"▼ ")+CFG[id][2]}
function apply(){Object.keys(CFG).forEach(function(id){var g=document.getElementById(CFG[id][0]);if(!g)return;var pq=((document.getElementById("pal-q")||{}).value||"").trim();var col=lsGet(CFG[id][1])==="1"&&!pq;g.style.display=col?"none":"";g.classList.toggle("colx",col);lab(id,col)})}
document.addEventListener("click",function(ev){var h=ev.target&&ev.target.closest&&ev.target.closest("#pal-mod-h,#pal-tpl-h");if(!h)return;ev.stopImmediatePropagation();ev.preventDefault();var c=CFG[h.id];var g=document.getElementById(c[0]);if(!g)return;var col=g.style.display!=="none";g.style.display=col?"none":"";g.classList.toggle("colx",col);lsSet(c[1],col?"1":"0");lab(h.id,col)},true);
var _bp2=buildPalette;buildPalette=function(){var r=_bp2.apply(this,arguments);try{apply()}catch(e){}return r};apply();
window.__col128=apply})();

