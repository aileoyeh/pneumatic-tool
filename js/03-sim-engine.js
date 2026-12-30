
/* ================= v1.22 動作模擬引擎 (Phase A 手動模擬 + Phase B 順序自動循環) ================= */
(function(){
var SIM={on:false,vs:{},coil:{},man:{},pos:{},stall:{},mov:{},t:0,speed:1,seq:null,net:null,anyMov:false,force:null,manualClock:false,pulse:[],pilot:{}};
window.SIMP=SIM.pos;
var NS2="http://www.w3.org/2000/svg";
function E(t,a,p){var e=document.createElementNS(NS2,t);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function $(id){return document.getElementById(id)}
var PASS={qcoup:1,frl:1,frl_e:1,fr2:1,energy:1,regline:1,filter:1,regulator:1,lubricator:1,fitting:1,tank:1,dryer:1,aff:1,afm:1,itv:1,booster:1,flowsw:1,vac_filter:1,flowmid:1,flowin:1,flowout:1};
var ALLC={tee:1,ytee:1,cross:1,fit_s:1,fit_l:1};
var V2={v22no:1,v22p:1,v52pd:1,push52:1,v52s:1,v52d:1,v32s:1,v22:1,hand32:1,mech32:1,foot32:1,v32so:1,v52p:1,v32p:1,hand52:1,push32:1,residual:1,ballv:1};
var PIL={v52p:"14",v32p:"12",pcheck:"X",v22p:"12"};
var PIL2={v52pd:1,v53pc:1};
var V3={v53pc:1,hand53:1,v53c:1,v53o:1,v53e:1};
var ELEC={v22no:"s",vac_mod:"3",v32so:"s",v52s:"s",v32s:"s",v22:"s",v52d:"d",v53c:"3",v53o:"3",v53e:"3"};
var MAN={hand53:1,push52:1,hand32:1,mech32:1,foot32:1,hand52:1,push32:1,residual:1,ballv:1};
var ACTS={pad:9,pad_bel:9,cyl_thin:2,cyl_pen:2,cyl_cush:2,cyl_stop:3,gripper_a:2,cyl_double:2,rodless:2,gripper:2,rotary:2,cyl_single:1,cyl_dblrod:2,cyl_guide:2,cyl_slide:2,gripper3:2,cyl_spe:3,bellows:1};
function isValve(t){return !!(V2[t]||V3[t])}
function ctrlable(c){return !!(ELEC[c.type]||MAN[c.type])}
function vstate(c){var t=c.type,k=ELEC[t],id=c.id;
 if(SIM.force&&SIM.force[id]!=null)return SIM.force[id];
 if(PIL2[t]){var p14=!!SIM.pilot[id+":14"],p12=!!SIM.pilot[id+":12"];if(V3[t]){if(p14&&!p12)return"a";if(p12&&!p14)return"b";return"m"}if(p14&&!p12)SIM.vs[id]="a";else if(p12&&!p14)SIM.vs[id]="b";return SIM.vs[id]||"b"}
 if(t==="hand53")return SIM.man[id]||"m";
 if(PIL[t])return SIM.pilot[id]?"a":"b";
 if(MAN[t])return SIM.man[id]?"a":"b";
 var c14=!!SIM.coil[id+":14"],c12=!!SIM.coil[id+":12"];
 if(k==="s")return c14?"a":"b";
 if(k==="d"){if(c14&&!c12)SIM.vs[id]="a";else if(c12&&!c14)SIM.vs[id]="b";return SIM.vs[id]||"b"}
 if(k==="3"){if(c14&&!c12)return"a";if(c12&&!c14)return"b";return"m"}
 return"b"}
var CONN={};function BT(t){var d=SYM[t];return d&&d.base||t}/* v1.9.0：新元件比照 base 模擬；CONN＝新閥的通路表 */
function valveConn(t,s){
 if(CONN[t]&&s!=="x"&&s!=="*")return CONN[t][s]||[];t=CONN[t]?t:BT(t);
 if(s==="x")return t==="ballv"||t==="residual"||t==="hand32"?[["1","2"]]:[];
 if(s==="*"){var al=[],sn={};["a","b","m"].forEach(function(q){valveConn(t,q).forEach(function(e){var k=e.join();if(!sn[k]){sn[k]=1;al.push(e)}})});return al}
 if(t==="v22no")return s==="a"?[]:[["1","2"]];
 if(t==="v22p")t="v22";
 if(t==="v52pd"||t==="push52")t="v52s";
 if(t==="v53pc"||t==="hand53")t="v53c";
 if(t==="v32so")return s==="a"?[["2","3"]]:[["1","2"]];
 if(t==="ballv")return s==="a"?[]:[["1","2"]];
 if(t==="v52s"||t==="v52d"||t==="v52p"||t==="hand52"||V3[t]){if(s==="a")return[["1","4"],["2","3"]];if(s==="b")return[["1","2"],["4","5"]];if(t==="v53o")return[["1","4"],["1","2"]];if(t==="v53e")return[["4","5"],["2","3"]];return[]}
 if(t==="v32s"||t==="hand32"||t==="v32p"||t==="push32"||t==="residual")return s==="a"?[["1","2"]]:[["2","3"]];
 if(t==="v22")return s==="a"?[["1","2"]]:[];
 if(t==="mech32"||t==="foot32")return s==="a"?[["1","2"]]:[["2","@"]];
 return[]}
function hasPort(c,id){try{return portsOf(c).some(function(q){return q.id===id})}catch(e){return false}}
function compute(){var net;for(var it=0;it<8;it++){net=compute0();var chg=false;state.comps.forEach(function(c){if(PIL2[c.type]){["14","12"].forEach(function(q){var o=pst(net,c.id+"."+q)==="P";if(!!SIM.pilot[c.id+":"+q]!==o){SIM.pilot[c.id+":"+q]=o;chg=true}});return}var pp=PIL[c.type];if(!pp)return;var on=pst(net,c.id+"."+pp)==="P";if(!!SIM.pilot[c.id]!==on){SIM.pilot[c.id]=on;chg=true}});if(!chg)break}return net}
window.pressurePaths=function(bar){return compute0(bar)};
function compute0(designBar){
 var uf={};function f(x){if(uf[x]===undefined){uf[x]=x;return x}while(uf[x]!==x){uf[x]=uf[uf[x]];x=uf[x]}return x}
 function u(a,b){var ra=f(a),rb=f(b);if(ra!==rb)uf[ra]=rb}
 var deg={};function dg(x){deg[x]=(deg[x]||0)+1}
 state.wires.forEach(function(w){if(w.hose)return;u(w.from,w.to);dg(w.from);dg(w.to)});
 (state.docks||[]).forEach(function(d){u(d.a,d.b);dg(d.a);dg(d.b)});
 var isl=[],pE=[],vE=[],src=[],vents=[],twop=[],vac=[],vsrc=[],chk=[],vgo=[];/* v1.38: chk = 止回方向（真空反向通過）；vgo = 真空產生器停止時吸盤側回大氣 */
 function bi(a,b){pE.push([a,b],[b,a]);vE.push([a,b],[b,a])}
 state.comps.forEach(function(c){if(c.type!=="island")return;var n0=c.props.stations||4,W=24+n0*ISP(c);var L0=[c.id+".1L",c.id+".1R"],L1=[c.id+".3L",c.id+".3R"],L2=[c.id+".5L",c.id+".5R"];
  (c.props.taps||[]).forEach(function(tp){(tp.line===0?L0:(tp.line===1?L1:L2)).push(c.id+"."+tp.id)});
  state.comps.forEach(function(v){if(!isValve(v.type)||!v.props.station)return;var sz=sizeOf(v);var cx=v.x+sz.w/2,cb=v.y+sz.h;if(Math.abs(cb-(c.y+6))<4&&cx>c.x&&cx<c.x+W){L0.push(v.id+".1");if(hasPort(v,"3")){L1.push(v.id+".3");dg(v.id+".3")}if(hasPort(v,"5")){L2.push(v.id+".5");dg(v.id+".5")}dg(v.id+".1")}});
  [L0,L1,L2].forEach(function(Lx){isl.push(Lx);for(var i=1;i<Lx.length;i++)u(Lx[0],Lx[i])});(window.__islVent133?window.__islVent133(c,[L0,L1,L2]):[L1[0],L2[0]]).forEach(function(x){vents.push(x)})});
 state.comps.forEach(function(c){var t=BT(c.type),id=c.id;function P(p){return id+"."+p}
  if(t==="air_source"){if(!designBar&&SIM.cut)vents.push(P("OUT"));else src.push(P("OUT"))}
  else if(isRegulator(c)){
   // 與壓力流量模型一致：未畫出旁通時，不假設可經調壓閥逆向排氣。
   pE.push([P("1"),P("2"),c.props.pset180||designBar]);vE.push([P("1"),P("2")])
  }
  else if(designBar&&isValve(t)){
   valveConn(c.type,"*").forEach(function(pair){
    if(pair[0]==="1"&&/^(2|4)$/.test(pair[1]))pE.push([P("1"),P(pair[1])])
   })
  }
  else if(/^flow(in|out|mid)$/.test(t)&&c.props.open180===0){
   if(t!=="flowmid"){var free=t==="flowout"?[P("2"),P("1")]:[P("1"),P("2")];pE.push(free);vE.push(free);chk.push(free)}
  }
  else if(PASS[t])bi(P("1"),P("2"));
  else if(ALLC[t]){var ps=portsOf(c);for(var i=1;i<ps.length;i++)bi(P(ps[0].id),P(ps[i].id))}
  else if(t==="vac_mod"){if(designBar)return;var vm=vstate(c);if(vm==="a")vac.push(c);else if(vm==="b")bi(P("1"),P("V"));else vents.push(P("V"))}
  else if(t==="vac_pump"){vsrc.push(P("V"))}
  else if(t==="pcheck"){if(!designBar&&SIM.pilot[id])bi(P("1"),P("2"));else{pE.push([P("1"),P("2")]);vE.push([P("1"),P("2")]);chk.push([P("1"),P("2")])}}
  else if(t==="check"){pE.push([P("1"),P("2")]);vE.push([P("1"),P("2")]);chk.push([P("1"),P("2")])}
  else if(t==="motor_air"){["1","2"].forEach(function(x){if(!deg[P(x)])vents.push(P(x))})}
  else if(t==="shuttle"||t==="twop"){vE.push([P("2"),P("1a")],[P("2"),P("1b")]);if(t==="shuttle")pE.push([P("1a"),P("2")],[P("1b"),P("2")]);else twop.push(c)}
  else if(t==="qexh"){pE.push([P("1"),P("2")]);vE.push([P("2"),P("3")],[P("2"),P("1")]);if(!deg[P("3")])vents.push(P("3"))}
  else if(t==="silencer"||t==="silencer_v"||t==="blowoff"||t==="silencer_t"||t==="exh_clean")vents.push(P("1"));
  else if(t==="vac_gen"){vE.push([P("1"),P("3")]);if(!deg[P("3")])vents.push(P("3"));vac.push(c);vgo.push(c)}
  else if(ACTS[t]){["A","B"].forEach(function(x){if(hasPort(c,x)&&!deg[P(x)])vents.push(P(x))})}
  else if(isValve(t)){var s=vstate(c);valveConn(c.type,s).forEach(function(pr){if(pr[1]==="@")vents.push(P(pr[0]));else bi(P(pr[0]),P(pr[1]))});["3","5"].forEach(function(x){if(hasPort(c,x)&&!deg[P(x)])vents.push(P(x))})}
 });
 if(designBar){
  // 各工作口可達的供壓上限，不是動作中的瞬時壓力。
  var bars=new Map(),changed=true;
  src.forEach(function(r){bars.set(f(r),designBar)});
  function raise(ref,value){
   var node=f(ref);if(value>(bars.get(node)||0)){bars.set(node,value);changed=true}
  }
  while(changed){
   changed=false;
   pE.forEach(function(e){raise(e[1],Math.min(bars.get(f(e[0]))||0,e[2]||designBar))});
   twop.forEach(function(c){raise(c.id+".2",Math.min(bars.get(f(c.id+".1a"))||0,bars.get(f(c.id+".1b"))||0))})
  }
  return function(ref){return bars.get(f(ref))}
 }
 if(SIM.cut){src.length=0;vsrc.length=0;SIM.virt=false}else if(!src.length&&!vsrc.length&&!state.comps.some(function(c){return /^(air_source|compressor)$/.test(c.type)})){state.comps.forEach(function(c){if(isValve(c.type)&&hasPort(c,"1"))src.push(c.id+".1");if(c.type==="island")src.push(c.id+".1L")});SIM.virt=src.length>0}else SIM.virt=false;
 var pEn=pE.map(function(e){return[f(e[0]),f(e[1])]}),vEn=vE.map(function(e){return[f(e[0]),f(e[1])]});
 var Pn={};src.forEach(function(x){Pn[f(x)]=1});
 var ch=true;while(ch){ch=false;pEn.forEach(function(e){if(Pn[e[0]]&&!Pn[e[1]]){Pn[e[1]]=1;ch=true}});twop.forEach(function(c){var o=f(c.id+".2");if(!Pn[o]&&Pn[f(c.id+".1a")]&&Pn[f(c.id+".1b")]){Pn[o]=1;ch=true}})}
 var Vn={};vents.forEach(function(x){var r=f(x);if(!Pn[r])Vn[r]=1});
 ch=true;while(ch){ch=false;vEn.forEach(function(e){if(Vn[e[1]]&&!Vn[e[0]]&&!Pn[e[0]]){Vn[e[0]]=1;ch=true}})}
 var ckS={};chk.forEach(function(e){ckS[f(e[0])+">"+f(e[1])]=1});
 /* v1.38 真空產生器沒有供氣：吸盤側經噴嘴回大氣，但不能逆著止回閥灌回（止回閥後保持真空） */
 var Vq={};vgo.forEach(function(c){if(!Pn[f(c.id+".1")]){var r=f(c.id+".V");if(!Pn[r])Vq[r]=1}});
 ch=true;while(ch){ch=false;vEn.forEach(function(e){if(ckS[e[0]+">"+e[1]])return;if(Vq[e[1]]&&!Vq[e[0]]&&!Pn[e[0]]){Vq[e[0]]=1;ch=true}})}
 for(var vk in Vq)Vn[vk]=1;
 var Qn={};vsrc.forEach(function(x){var r=f(x);if(!Pn[r])Qn[r]=1});vac.forEach(function(c){if(Pn[f(c.id+".1")]){var r=f(c.id+".V");if(!Pn[r])Qn[r]=1}});
 var qEn=[];pEn.forEach(function(e){if(ckS[e[0]+">"+e[1]])qEn.push([e[1],e[0]]);else qEn.push(e)});
 ch=true;while(ch){ch=false;qEn.forEach(function(e){if(Qn[e[0]]&&!Qn[e[1]]&&!Pn[e[1]]){Qn[e[1]]=1;ch=true}})}
 return{n:f,P:Pn,V:Vn,Q:Qn,vEn:vEn,isl:isl,vents:vents,src:src,deg:deg}}
function pst(net,ref){var r=net.n(ref);return net.P[r]?"P":(net.Q[r]?"Q":(net.V[r]?"V":"-"))}
function actTarget(c,net){if(ACTS[c.type]===9){var vac=pst(net,c.id+".V");return{t:vac==="Q"?1:vac==="-"?null:0}}
 var a=pst(net,c.id+".A");
 if(ACTS[c.type]===3||ACTS[c.type]===1){
  var ex3=ACTS[c.type]===1?1:0;
  if(a==="P")return{t:ex3};
  if(a==="V"&&c.type!=="cyl_ext")return{t:1-ex3};
  return{t:null}
 }
 var b=pst(net,c.id+".B");
 if(a==="P"&&b!=="P")return b==="V"?{t:1}:{t:null,stall:"B",want:1};
 if(b==="P"&&a!=="P")return a==="V"?{t:0}:{t:null,stall:"A",want:0};
 return{t:null}}
function actT(c){var t=parseFloat(c.props.simT);if(t>0)return t;var cc=c.props.calc;if(cc&&cc.stroke>0)return Math.max(0.2,cc.stroke/250);return 1}
function actList(){return state.comps.filter(function(c){return ACTS[c.type]}).sort(function(a,b){return(a.no||0)-(b.no||0)})}
function valveList(){return state.comps.filter(ctrlable).sort(function(a,b){return(a.no||0)-(b.no||0)})}
function labels(){var m={},used={},Ls=actList();Ls.forEach(function(c){var t=String(c.props.tag||"").trim();if(t&&!used[t.toUpperCase()]){m[c.id]=t;used[t.toUpperCase()]=1}});var k=0;Ls.forEach(function(c){if(m[c.id])return;var s;do{s=String.fromCharCode(65+k%26)+(k>=26?String(Math.floor(k/26)):"");k++}while(used[s.toUpperCase()]);m[c.id]=s;used[s.toUpperCase()]=1});return m}
function vlabel(c){return (window.escH||String)(String(c.props.tag||"").trim()||("V"+(c.no||"")))}/* v1.6.3：只用在 HTML，先轉義 */
function byLabel(lb){var m=labels(),u=String(lb).replace(/\s+/g,"").toUpperCase();return actList().filter(function(c){return m[c.id].replace(/\s+/g,"").toUpperCase()===u})[0]}
/* v1.8.0：標籤含空白（如「X 橫移」）時先合併成無空白，避免被拆成兩段 */
function joinSpacedLabels(s){try{var L=Object.values(labels()).filter(function(t){return /\s/.test(t)}).sort(function(a,b){return b.length-a.length});L.forEach(function(t){var re=new RegExp(t.trim().split(/\s+/).map(function(w){return w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}).join("\\s+"),"gi");s=s.replace(re,t.replace(/\s+/g,""))})}catch(e){}return s}
/* ---------- 閥位搜尋：找出能讓目標致動器動作的閥位組合 ---------- */
function statesOf(c){return V3[c.type]?["a","b","m"]:["a","b"]}
function goalOK(goals,net){return goals.every(function(g){return actTarget(g.c,net).t===g.t})}
function sideCost(goals,net){var ids={};goals.forEach(function(g){ids[g.c.id]=1});var n=0;actList().forEach(function(c){if(ids[c.id])return;var r=actTarget(c,net);if(r.t!=null&&Math.abs(r.t-(SIM.pos[c.id]||0))>1e-3)n++;if(r.stall)n+=0.5});return n}
/* v1.8.0：先只用電磁閥找；找不到才加手動閥。球閥、殘壓釋放閥是主管路的總開關，只有圖上沒有其他控制閥時才會用到，
   否則「吸盤放開」這類動作會變成關掉總氣源。兩顆閥的組合也比較對其他致動器的影響，取影響最小的。 */
function ctrlTiers(){var all=valveList(),el=all.filter(function(c){return ELEC[c.type]}),mn=all.filter(function(c){return c.type!=="ballv"&&c.type!=="residual"});var T=[];if(el.length)T.push(el);if(mn.length>el.length)T.push(mn);if(!mn.length)T.push(all);return T}
function findCtrl(goals){
 SIM.force={};var net=compute();if(goalOK(goals,net)){SIM.force=null;return{}}
 var T=ctrlTiers(),r=null;for(var i=0;i<T.length&&!r;i++)r=findIn(T[i],goals);SIM.force=null;return r}
function findIn(vs,goals){var best=null;
 vs.forEach(function(v){statesOf(v).forEach(function(s){SIM.force={};SIM.force[v.id]=s;var nt=compute();if(goalOK(goals,nt)){var cost=sideCost(goals,nt);if(!best||cost<best.cost){var fo={};fo[v.id]=s;best={cost:cost,f:fo}}}})});
 if(!best){for(var i=0;i<vs.length&&!(best&&!best.cost);i++)for(var j=i+1;j<vs.length&&!(best&&!best.cost);j++){statesOf(vs[i]).forEach(function(s1){statesOf(vs[j]).forEach(function(s2){if(best&&!best.cost)return;SIM.force={};SIM.force[vs[i].id]=s1;SIM.force[vs[j].id]=s2;var n2=compute();if(goalOK(goals,n2)){var c2=sideCost(goals,n2);if(!best||c2<best.cost)best={cost:c2,f:JSON.parse(JSON.stringify(SIM.force))}}})})}}
 return best?best.f:null}
function applyState(c,s){var id=c.id,k=ELEC[c.type];
 if(c.type==="hand53"){SIM.man[id]=s;return}
 if(MAN[c.type]){SIM.man[id]=(s==="a");return}
 if(k==="s"){SIM.coil[id+":14"]=(s==="a");return}
 if(k==="d"){delete manualPulse[id];SIM.vs[id]=s;SIM.coil[id+":14"]=(s==="a");SIM.coil[id+":12"]=(s==="b");SIM.pulse.push(id);return}
 if(k==="3"){SIM.coil[id+":14"]=(s==="a");SIM.coil[id+":12"]=(s==="b")}}
function releasePulses(){SIM.pulse.forEach(function(id){SIM.coil[id+":14"]=false;SIM.coil[id+":12"]=false});SIM.pulse=[]}
/* ---------- 動作順序 ---------- */
function parseSeq(txt){var s=String(txt||"").replace(/＋/g,"+").replace(/[－−–]/g,"-").replace(/[，,；;→]/g," ");s=joinSpacedLabels(s);var toks=s.split(/\s+/).filter(Boolean);if(!toks.length){var au9=window.__autoSeq129&&window.__autoSeq129();if(au9){toks=joinSpacedLabels(au9).split(/\s+/).filter(Boolean);var sq9=document.getElementById("sim-seq");if(sq9)sq9.value=au9;try{state.meta=state.meta||{};state.meta.simSeq=au9}catch(e){}if(window.__toast)window.__toast("未輸入動作順序：已自動產生「"+au9+"」往復")}else throw"請先輸入動作順序，例如：A+ B+ B- A-"}
 return toks.map(function(tk){
  var st={moves:[],wait:0,raw:tk};
  tk.split("&").forEach(function(p){
   if(!p)throw "「"+tk+"」的 & 前後都要有動作，例如 A+&B+";
   var m=/^[Tt](\d+(?:\.\d+)?)$/.exec(p);
   if(m){if(!Number.isFinite(+m[1]))throw "等待時間超出範圍";st.wait=Math.max(st.wait,+m[1]);return}
   var m2=/^(.+?)([+\-])$/.exec(p);if(!m2)throw"無法解析「"+p+"」（格式：A+ / A- / A+&B+ / T1.5）";
   var c=byLabel(m2[1]);if(!c)throw"找不到致動器「"+m2[1]+"」（可用："+Object.values(labels()).join("、")+"）";
   if(st.moves.some(function(x){return x.c===c}))throw "「"+tk+"」重複指定同一致動器，請分成兩步";
   st.moves.push({c:c,t:m2[2]==="+"?1:0})
  });return st
 })}
function snap(){var o={};actList().forEach(function(c){o[c.id]=SIM.pos[c.id]||0});return o}
function msg(h,cls){var m=$("sim-msg");if(m){m.textContent=h;m.style.color=cls==="err"?"#C62828":(cls==="ok"?"#2E7D32":"#37474F")}}
function runSeq(mode){var steps;try{steps=parseSeq(($("sim-seq")||{}).value)}catch(e){msg(""+e,"err");return}
 resetTiming();releasePulses();SIM.seq={steps:steps,mode:mode,cycle:1,i:0,stepT:0,cycT:0,state:"run",rec:{snaps:[snap()],durs:[]},prevRec:null,last:null};msg(mode==="loop"?"連續循環中…（按「停止」）":(mode==="step"?"單步執行：步驟 1":"執行中…"));startStep(0);sampleTiming(compute(),0)}
function startStep(i){var q=SIM.seq,S=q.steps[i];q.i=i;q.stepT=0;q.state="run";if(S.moves.length){var f=findCtrl(S.moves);if(!f){q.state="err";msg("步驟 "+(i+1)+"「"+S.raw+"」：找不到能驅動的閥位組合——請檢查該致動器的配管是否接到方向閥 2／4 口、氣源是否接通","err");return}Object.keys(f).forEach(function(id){var c=findComp(id);if(c)applyState(c,f[id])})}}
function seqTick(dt){var q=SIM.seq;if(!q||q.state!=="run")return;q.stepT+=dt;q.cycT+=dt;var S=q.steps[q.i];
 var done=S.moves.every(function(m){return Math.abs((SIM.pos[m.c.id]||0)-m.t)<1e-3})&&q.stepT>=S.wait-1e-9;
 if(!done){var mx=0;S.moves.forEach(function(m){mx=Math.max(mx,actT(m.c))});if(q.stepT>S.wait+(window.__phys180&&window.__phys180.on?20:mx*3+2)){var bad=S.moves.filter(function(m){return Math.abs((SIM.pos[m.c.id]||0)-m.t)>=1e-3})[0];var lb=bad?labels()[bad.c.id]:"";q.state="err";msg("步驟 "+(q.i+1)+"「"+S.raw+"」逾時："+lb+" 未到位（"+(window.__phys180&&window.__phys180.on?"出力不夠推不動負載，或流量太小":bad&&SIM.stall[bad.c.id]?"排氣側被封閉／堵塞":"閥位被其他步驟抵銷或氣源未接通")+"）","err")}return}
 releasePulses();q.rec.durs.push(q.stepT);q.rec.snaps.push(snap());var ni=q.i+1;
 if(ni>=q.steps.length){q.last=q.cycT;if(q.mode==="loop"){msg("第 "+q.cycle+" 循環完成｜週期時間 "+q.cycT.toFixed(2)+" s（按「停止」）","ok");q.cycle++;q.cycT=0;q.prevRec=q.rec;q.rec={snaps:[snap()],durs:[]};startStep(0)}else{q.state="done";msg("完成 1 個循環（"+q.steps.length+" 步）｜週期時間 "+q.cycT.toFixed(2)+" s","ok")}}
 else if(q.mode==="step"){q.state="pause";q.next=ni;msg("步驟 "+(q.i+1)+"「"+S.raw+"」完成（"+q.stepT.toFixed(2)+" s）｜按「單步」執行下一步：「"+q.steps[ni].raw+"」")}
 else startStep(ni)}
function stepBtn(){var q=SIM.seq;if(q&&q.state==="pause"){startStep(q.next);msg("單步執行：步驟 "+(q.next+1));return}runSeq("step")}
function stopSeq(){var q=SIM.seq;if(q&&(q.state==="run"||q.state==="pause")){q.state="stop";releasePulses();msg("已停止順序（步驟 "+(q.i+1)+"），閥位與致動器仍可能動作")}}
var manualPulse={};
function initSim(){
 manualPulse={};SIM.t=0;SIM.cut=false;SIM.virt=false;SIM.net=null;SIM.force=null;
 SIM.seq=null;SIM.coil={};SIM.man={};SIM.vs={};SIM.pulse=[];SIM.pilot={};SIM.stall={};SIM.mov={};SIM.anyMov=false;
 Object.keys(SIM.pos).forEach(function(k){delete SIM.pos[k]});actList().forEach(function(c){SIM.pos[c.id]=0});
 if(window.__phys180)window.__phys180.reset();
 resetTiming()
}
function resetSim(){initSim();msg("模擬已重置：恢復供氣、線圈斷電、位置歸零；元件可能隨初始閥位動作");render();buildPanel();tick(0)}
/* ---------- 迴圈 ---------- */
var lastTs=0,lastPanel=0;
var simFrame;
function loop(ts){if(!SIM.on)return;if(!SIM.manualClock){var dt=lastTs?Math.min(0.05,(ts-lastTs)/1000):0;tick(dt)}lastTs=ts;simFrame=requestAnimationFrame(loop)}
function tick(dt){if(!SIM.on)return;var sdt=dt*SIM.speed;SIM.t+=sdt;
 Object.keys(manualPulse).forEach(function(id){if(SIM.t+1e-9>=manualPulse[id]){SIM.coil[id+":14"]=SIM.coil[id+":12"]=false;delete manualPulse[id]}});
 if(window.__plc180)window.__plc180.scan(sdt);var net=compute();SIM.net=net;var any=false,changed=[];
 var PH=window.__phys180&&window.__phys180.on?window.__phys180.step(sdt,net):null;
 if(PH)Object.keys(PH).forEach(function(id){var c=findComp(id),p0=SIM.pos[id]||0,p1=PH[id];SIM.mov[id]=0;if(c&&Math.abs(p1-p0)>1e-7){SIM.pos[id]=p1;SIM.mov[id]=p1>p0?1:-1;any=true;changed.push(c)}});
 actList().forEach(function(c){if(SIM.pos[c.id]==null)SIM.pos[c.id]=0;var r=actTarget(c,net),p=SIM.pos[c.id];SIM.stall[c.id]=r.stall||null;if(PH&&PH[c.id]!=null)return;SIM.mov[c.id]=0;
  if(r.t!=null&&Math.abs(r.t-p)>1e-6){var T=actT(c);var np=r.t>p?Math.min(r.t,p+sdt/T):Math.max(r.t,p-sdt/T);if(Math.abs(r.t-np)<1e-6)np=r.t;if(np!==p){SIM.pos[c.id]=np;SIM.mov[c.id]=r.t>p?1:-1;any=true;changed.push(c)}}});
 SIM.anyMov=any;changed.forEach(redrawComp);var q0=SIM.seq,k0=q0?q0.state+q0.i+q0.cycle:"";seqTick(sdt);var q1=SIM.seq,k1=q1?q1.state+q1.i+q1.cycle:"";
 if(k0!==k1)SIM.net=net=compute();
 overlay(net);
 sampleTiming(net,sdt,k0!==k1);
 var now=Date.now();if(now-lastPanel>90||!dt||k0!==k1||q0!==q1){lastPanel=now;panelUpdate()}}
function redrawComp(c){var g=cv.querySelector('g[data-comp="'+c.id+'"]');if(!g)return;var kids=[].slice.call(g.childNodes);kids.forEach(function(k,i){if(i===0)return;if(k.getAttribute&&k.getAttribute("data-port"))return;g.removeChild(k)});var gi=E("g",{"data-simbody":"1"});g.insertBefore(gi,g.childNodes[1]||null);try{SYM[c.type].draw(gi,c)}catch(e){}}
/* ---------- 疊圖：管線上色、閥位、線圈、感測器 ---------- */
var CELLS={v22no:[16,12,30,28,2],v22p:[16,12,30,28,2],v52pd:[16,12,30,28,2],push52:[16,12,30,28,2],v53pc:[24,12,30,28,3],hand53:[24,12,30,28,3],v32so:[16,12,30,28,2],v52p:[16,12,30,28,2],v32p:[16,12,30,28,2],hand52:[16,12,30,28,2],push32:[16,12,30,28,2],residual:[16,12,30,28,2],v52s:[16,12,30,28,2],v52d:[16,12,30,28,2],v32s:[16,12,30,28,2],v22:[16,12,30,28,2],hand32:[16,12,30,28,2],v53c:[24,12,30,28,3],v53o:[24,12,30,28,3],v53e:[24,12,30,28,3],mech32:[10,14,20,20,2],foot32:[10,16,20,20,2]};
var COILR={vac_mod:[64,20],v52d:[76,20],v53c:[122,20],v53o:[122,20],v53e:[122,20]};
function ovText(g,x,y,s,fill,fs){var t=E("text",{x:x,y:y,"font-size":fs||12,"font-family":"Arial, 'Noto Sans TC', sans-serif","font-weight":"700",fill:fill,"text-anchor":"middle","pointer-events":"none","data-simov":"1",stroke:"#fff","stroke-width":3,"paint-order":"stroke"},g);t.textContent=s;return t}
function reedLit(c){var best=null,cc={x:c.x+18,y:c.y+11};actList().forEach(function(a){var sz=sizeOf(a);var d=Math.hypot(a.x+sz.w/2-cc.x,a.y+sz.h/2-cc.y);if(d<260&&(!best||d<best.d))best={d:d,a:a}});if(!best)return false;var a=best.a,end=1;if(hasPort(a,"B")){var pa=portPos(a.id+".A"),pb=portPos(a.id+".B");if(pa&&pb)end=Math.hypot(pb.x-cc.x,pb.y-cc.y)<=Math.hypot(pa.x-cc.x,pa.y-cc.y)?1:0}var p=SIM.pos[a.id]||0;return Math.abs(p-end)<0.02}
function overlay(net){if(!SIM.on||!net)return;[].slice.call(cv.querySelectorAll("[data-simov]")).forEach(function(e){e.parentNode&&e.parentNode.removeChild(e)});
 var flowV={};actList().forEach(function(c){var m=SIM.mov[c.id];if(!m||ACTS[c.type]===9)return;var ex=ACTS[c.type]===3?(m>0?"A":null):(ACTS[c.type]===1?(m<0?"A":null):(m>0?"B":"A"));if(!ex)return;var st=[net.n(c.id+"."+ex)];while(st.length){var x=st.pop();if(flowV[x]||!net.V[x])continue;flowV[x]=1;net.vEn.forEach(function(e){if(e[0]===x&&!flowV[e[1]])st.push(e[1])})}});
 var wm={};state.wires.forEach(function(w){wm[w.id]=w});
 [].slice.call(cv.querySelectorAll("g[data-wire]")).forEach(function(g){var w=wm[g.getAttribute("data-wire")];if(!w||w.hose)return;var ps=g.querySelectorAll("path");var p=ps[1];if(!p)return;var r=net.n(w.from),s=pst(net,w.from);p.removeAttribute("class");p.removeAttribute("stroke-dasharray");p.setAttribute("stroke-opacity",1);
  if(s==="P"){p.setAttribute("stroke","#1E88E5");p.setAttribute("stroke-width",3);if(SIM.anyMov)p.setAttribute("class","simflow")}
  else if(s==="Q"){p.setAttribute("stroke","#00ACC1");p.setAttribute("stroke-width",2.6)}
  else if(s==="V"){if(flowV[r]){p.setAttribute("stroke","#FB8C00");p.setAttribute("stroke-width",2.8);p.setAttribute("class","simflowr")}else{p.setAttribute("stroke","#9E9E9E");p.setAttribute("stroke-width",1.7)}}
  else{p.setAttribute("stroke","#BDBDBD");p.setAttribute("stroke-width",1.7);p.setAttribute("stroke-dasharray","3 3")}});
 state.comps.forEach(function(c){var g=cv.querySelector('g[data-comp="'+c.id+'"]');if(!g)return;var t=BT(c.type);if(CELLS[c.type])t=c.type;
  if(CELLS[t]){var cl=CELLS[t],s=vstate(c),idx=cl[4]===3?(s==="a"?0:(s==="m"?1:2)):(s==="a"?0:1);E("rect",{x:cl[0]+idx*cl[2],y:cl[1],width:cl[2],height:cl[3],fill:"#1D66AD","fill-opacity":.2,stroke:"#1D66AD","stroke-width":2,"pointer-events":"none","data-simov":"1"},g)}
  if(ELEC[t]){["14","12"].forEach(function(q){if(!SIM.coil[c.id+":"+q])return;var cb=SYM[c.type].coil190?SYM[c.type].coil190(c,q):(q==="14"?[0,20,16,12]:(COILR[t]||[0,0]).concat([16,12]));E("rect",{x:cb[0],y:cb[1],width:cb[2],height:cb[3],fill:"#E53935","fill-opacity":.75,"pointer-events":"none","data-simov":"1"},g)})}
  if(ACTS[t]&&SIM.stall[c.id])ovText(g,sizeOf(c).w/2,-6,"排氣受阻","#C62828",12);
  if(t==="reed"&&reedLit(c))E("circle",{cx:18,cy:10,r:6,fill:"#00C853",stroke:"#1B5E20","stroke-width":1,"pointer-events":"none","data-simov":"1"},g);
  if(t==="gauge"||t==="psw_e"||t==="vac_sw"||t==="flowsw"){var pid=(portsOf(c)[0]||{}).id;var s2=pst(net,c.id+"."+pid);if(s2===(t==="vac_sw"?"Q":"P")){var sz2=sizeOf(c);E("circle",{cx:sz2.w-4,cy:4,r:5,fill:s2==="P"?"#00C853":"#00ACC1","pointer-events":"none","data-simov":"1"},g)}}
  if(t==="blowoff"&&pst(net,c.id+".1")==="P"){[12,20,28].forEach(function(y){E("line",{x1:60,y1:y,x2:86,y2:y+(y-20)*0.6,stroke:"#1E88E5","stroke-width":2,"class":"simflow","pointer-events":"none","data-simov":"1"},g)})}
  if(t==="vac_gauge"&&pst(net,c.id+".V")==="Q")ovText(g,sizeOf(c).w/2,-4,"-80kPa","#00838F",11);
  if(t==="vac_mod"&&vstate(c)==="a"&&pst(net,c.id+".1")==="P")ovText(g,sizeOf(c).w/2,-4,"真空 ON","#00838F",11);
  if(t==="vac_mod"&&vstate(c)==="b"&&pst(net,c.id+".1")==="P")ovText(g,sizeOf(c).w/2,-4,"破壞","#C62828",11);
  if((t==="pad"||t==="pad_bel")&&pst(net,c.id+".V")==="Q")ovText(g,sizeOf(c).w/2,-4,"吸附","#00838F",12);
  if(t==="vac_gen"&&pst(net,c.id+".1")==="P")ovText(g,sizeOf(c).w/2,-4,"真空 ON","#00838F",11);
  if(t==="dispv"&&pst(net,c.id+".1")==="P")ovText(g,sizeOf(c).w/2,-4,"出膠","#C62828",12)})}
/* ---------- 點擊操作 ---------- */
function clickComp(g,ev){var c=findComp(g.getAttribute("data-comp"));if(!c||!ctrlable(c))return;var lp={x:0,y:0};try{var pt=cv.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;lp=pt.matrixTransform(g.getScreenCTM().inverse())}catch(e){}operate(c,lp.x/(sizeOf(c).w||1));setTimeout(function(){try{g=cv.querySelector('g[data-comp="'+c.id+'"]');if(g)g.dispatchEvent(new MouseEvent("mousemove",{bubbles:true,clientX:ev.clientX,clientY:ev.clientY}))}catch(e){}},60)}
function operate(c,fx){var id=c.id,k=ELEC[c.type];
 if(c.type==="hand53"){var cur=SIM.man[id]||"m";SIM.man[id]=fx<1/3?(cur==="a"?"m":"a"):(fx>2/3?(cur==="b"?"m":"b"):"m")}
 else if(MAN[c.type]){SIM.man[id]=!SIM.man[id]}
 else if(k==="s"){SIM.coil[id+":14"]=!SIM.coil[id+":14"]}
 else if(k==="d"){var a=fx<0.5;SIM.coil[id+":14"]=a;SIM.coil[id+":12"]=!a;vstate(c);manualPulse[id]=SIM.t+.3}
 else if(k==="3"){if(fx<1/3){var on=!SIM.coil[id+":14"];SIM.coil[id+":14"]=on;SIM.coil[id+":12"]=false}else if(fx>2/3){var on2=!SIM.coil[id+":12"];SIM.coil[id+":12"]=on2;SIM.coil[id+":14"]=false}else{SIM.coil[id+":14"]=false;SIM.coil[id+":12"]=false}}
 if(SIM.manualClock)tick(0)}
/* ---------- 面板 ---------- */
var css=document.createElement("style");css.textContent=".simflow{stroke-dasharray:8 6;animation:simdash .6s linear infinite}@keyframes simdash{to{stroke-dashoffset:-14}}.simflowr{stroke-dasharray:6 5;animation:simdash2 .5s linear infinite}@keyframes simdash2{to{stroke-dashoffset:-11}}#simpanel h4{margin:10px 0 4px;font-size:12.5px;color:#1663a8}#simpanel .sv{display:flex;align-items:center;gap:4px;margin:3px 0;flex-wrap:wrap}#simpanel .sv b{min-width:46px}#simpanel .sv .btn{padding:2px 7px}#simpanel .btn.on{background:#FFEBEE;border-color:#E53935;color:#C62828}#simpanel table{width:100%;border-collapse:collapse}#simpanel td{padding:2px 3px;border-bottom:1px solid #eee}#simpanel .bar{height:8px;background:#ECEFF1;border-radius:4px;overflow:hidden;width:90px}#simpanel .bar i{display:block;height:100%;background:#1E88E5}#simpanel .lg{display:inline-flex;align-items:center;gap:3px;margin-right:8px;font-size:11.5px}#simpanel .lg s{display:inline-block;width:18px;height:0;border-top:3px solid;text-decoration:none}#b-sim.on{background:#E53935;border-color:#E53935;color:#fff}";document.head.appendChild(css);
var pnl=document.createElement("div");pnl.id="simpanel";pnl.style.cssText="position:fixed;right:14px;top:96px;width:410px;max-height:calc(100vh - 120px);overflow:auto;background:#fff;border:1px solid #cfd8dc;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.18);z-index:60;font-size:12.5px;padding:10px 12px;display:none";
pnl.innerHTML='<div style="display:flex;align-items:center;gap:8px"><b style="font-size:14px">動作模擬</b><span id="sim-stat" style="flex:1;color:#607D8B;font-size:11.5px"></span><button class="btn" id="sim-exit">結束模擬</button></div>'+
'<div style="margin-top:6px"><span class="lg"><s style="border-color:#1E88E5"></s>加壓</span><span class="lg"><s style="border-color:#FB8C00;border-top-style:dashed"></s>排氣中</span><span class="lg"><s style="border-color:#9E9E9E"></s>大氣</span><span class="lg"><s style="border-color:#00ACC1"></s>真空</span><span class="lg"><s style="border-color:#BDBDBD;border-top-style:dotted"></s>封閉</span></div>'+
'<h4>手動操作（方向閥）</h4><div style="color:#78909C;font-size:11.5px">單線圈點一下切換；雙線圈左／右為工具代碼 14／12，三位置閥點中間回中位。斷氣只排空氣源端，調壓閥不假設可逆流。綠燈僅提示管壓或端點，非實測流量。</div><div id="sim-valves"></div>'+
'<h4>致動器（行程時間可調）</h4><table id="sim-acts"></table>'+
'<h4>動作順序</h4><textarea id="sim-seq" rows="2" placeholder="例：A+ B+ B- A-" style="font-family:Consolas,monospace;font-size:13px"></textarea><div style="color:#78909C;font-size:11.5px;margin:3px 0">語法：A+ 伸出／夾持、A- 縮回／放開；吸盤用標籤，例如 吸盤+ 吸附、吸盤- 放開；A+&amp;B+ 同時動作；T1.5 等待 1.5 秒。系統自動找出要切換的閥。</div>'+
'<div class="btnrow"><button class="btn pri" id="sim-run">執行一次</button><button class="btn" id="sim-loop">連續循環</button><button class="btn" id="sim-step">單步</button><button class="btn" id="sim-stop">停止</button><button class="btn" id="sim-reset">重置</button><select id="sim-spd" style="width:auto;padding:3px"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></div>'+
'<div id="sim-msg" style="min-height:18px;font-weight:600"></div>'+
'<h4>位移步驟圖</h4><div id="sim-dia" style="overflow-x:auto"></div><div id="sim-warn" style="color:#C62828;font-size:11.5px;margin-top:4px"></div>';
document.body.appendChild(pnl);
var timing=document.createElement("details"),traces=[],traceTime=0,lastTrace=-1;
timing.id="timing250";
timing.innerHTML='<summary>動作時序 <span>最近 10 秒</span></summary><div class="wave250"><canvas aria-label="致動器位置、閥位、線圈與感測訊號"></canvas></div><small>藍：行程比例　橘：閥位 a／中／b　紫：線圈通電<br>綠：端點或氣路狀態推估，非實測及開關閾值判定。</small>';
$("sim-msg").after(timing);
timing.addEventListener("toggle",function(){if(timing.open)paintTiming()});
function resetTiming(){
 traces=[];traceTime=0;lastTrace=-1;
 var names=labels();
 function channel(name,color,read,continuous){traces.push({name:name,color:color,read:read,continuous:continuous,points:[]})}
 actList().forEach(function(c){
  var name=names[c.id];
  channel(name,"#1768AE",function(){return SIM.pos[c.id]||0},true);
  var count=switchAccessories(c).reduce(function(n,a){return n+(a.qty||1)},0);
  if(count)channel(name+" "+actVerb(c,1)+"端","#008267",function(){return +(SIM.pos[c.id]>.98)});
  if(count>1)channel(name+" "+actVerb(c,0)+"端","#008267",function(){return +(SIM.pos[c.id]<.02)})
 });
 state.comps.forEach(function(c){
  var type=c.type,tag=c.props.tag||"V"+c.no;
  if(isValve(type)||ELEC[type])channel(tag,"#B3540D",function(){
   var pos=vstate(c);return pos==="a"?1:pos==="m"?0.5:0
  });
  if(ELEC[type]) (ELEC[type]==="s"?["14"]:["14","12"]).forEach(function(k){
   channel(tag+" · "+k,"#8445AD",function(){return +!!SIM.coil[c.id+":"+k]})
  });
  if(/^(psw_e|vac_sw|flowsw|reed)$/.test(BT(type))){
   var port=portsOf(c)[0];
   channel((c.props.tag||"S"+c.no)+(BT(type)==="flowsw"?" 管壓":""),"#008267",function(net){
    if(BT(type)==="reed")return +reedLit(c);
    return +(!!port&&pst(net,c.id+"."+port.id)===(BT(type)==="vac_sw"?"Q":"P"))
   })
  }
 });
 paintTiming()
}
function sampleTiming(net,dt,transition){
 var sequence=SIM.seq;
 if(!transition&&sequence&&sequence.state!=="run"&&!SIM.anyMov&&dt&&traces.every(function(row){
  var a=row.points;return a.length&&a[a.length-1][1]===row.read(net)
 }))return;
 traceTime+=dt;
 if(!transition&&dt&&traceTime-lastTrace<.025&&(!sequence||sequence.state==="run")&&
    traces.every(function(row){var a=row.points;return row.continuous||a.length&&a[a.length-1][1]===row.read(net)}))return;
 lastTrace=traceTime;
 traces.forEach(function(row){
  var a=row.points,v=row.read(net);
  if(a.length&&a[a.length-1][0]===traceTime)a.pop();
  a.push([traceTime,v]);while(a.length>512||a.length>1&&a[1][0]<traceTime-10)a.shift()
 });
 if(timing.open)paintTiming()
}
function paintTiming(){
 if(!timing.open)return;
 var canvas=timing.querySelector("canvas"),width=360,height=28+traces.length*28;
 if(canvas.width!==width*2||canvas.height!==height*2){canvas.width=width*2;canvas.height=height*2}
 var ctx=canvas.getContext("2d"),start=Math.max(0,traceTime-10),span=Math.max(1,Math.min(10,Math.ceil(traceTime)));
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,width,height);ctx.font="12px Arial, sans-serif";ctx.textBaseline="middle";
 function x(t){return 88+(t-start)*260/span}
 for(var i=0;i<=5;i++){
  var s=i*span/5;
  var left=x(start+s);ctx.fillStyle="#DBE4EF";ctx.fillRect(left,21,1,height-21);
  ctx.textAlign="center";ctx.fillStyle="#526479";ctx.fillText((start+s).toFixed(1),left,11)
 }
 ctx.textAlign="left";
 traces.forEach(function(row,i){
  var y=45+i*28;ctx.fillStyle=row.color;ctx.fillText(row.name,3,y-9,79);
  ctx.fillStyle="#E3EAF2";ctx.fillRect(88,y,260,1);ctx.lineWidth=1.8;ctx.strokeStyle=row.color;ctx.beginPath();
  var prev;
  row.points.forEach(function(pair,j){
   var px=Math.max(88,x(pair[0])),py=y-18*pair[1];
   if(!j)ctx.moveTo(px,py);else{if(!row.continuous)ctx.lineTo(px,prev);ctx.lineTo(px,py)}
   prev=py
  });ctx.stroke()
 })
}
function typeNm(c){return(SYM[c.type]||{}).nm||c.type}
function buildPanel(){var vb=$("sim-valves"),h="";var vl=valveList();if(!vl.length)h='<div style="color:#999">（圖面上沒有可操作的方向閥）</div>';
 vl.forEach(function(c){var k=ELEC[c.type];h+='<div class="sv" data-sv="'+c.id+'"><b>'+vlabel(c)+'</b><span style="flex:1;color:#607D8B">'+typeNm(c)+'</span><span data-svs="'+c.id+'" style="min-width:58px;color:#1663a8;font-weight:600"></span>';
  if(MAN[c.type])h+='<button class="btn" data-op="'+c.id+'" data-fx="0">切換</button>';
  else if(k==="s")h+='<button class="btn" data-op="'+c.id+'" data-fx="0" data-cl="14">線圈 14</button>';
  else if(k==="d")h+='<button class="btn" data-op="'+c.id+'" data-fx="0.1">脈衝 14</button><button class="btn" data-op="'+c.id+'" data-fx="0.9">脈衝 12</button>';
  else h+='<button class="btn" data-op="'+c.id+'" data-fx="0.1" data-cl="14">14</button><button class="btn" data-op="'+c.id+'" data-fx="0.5">中位</button><button class="btn" data-op="'+c.id+'" data-fx="0.9" data-cl="12">12</button>';
  h+='</div>'});vb.innerHTML=h;
 [].slice.call(vb.querySelectorAll("[data-op]")).forEach(function(b){b.addEventListener("click",function(){var c=findComp(b.getAttribute("data-op"));if(c)operate(c,parseFloat(b.getAttribute("data-fx")))})});
 var lb=labels(),ta=$("sim-acts"),th='<tr style="color:#607D8B"><td>代號</td><td>元件</td><td>位置</td><td>行程時間 s</td></tr>';var al=actList();if(!al.length)th+='<tr><td colspan="4" style="color:#999">（圖面上沒有致動器）</td></tr>';
 al.forEach(function(c){th+='<tr><td><b>'+escH(lb[c.id])+'</b></td><td>'+(c.no?c.no+". ":"")+typeNm(c)+'</td><td><div class="bar"><i data-bar="'+c.id+'" style="width:0"></i></div></td><td><input type="number" step="0.1" min="0.1" data-actt="'+c.id+'" value="'+actT(c).toFixed(2)+'" style="width:64px;padding:2px 4px"></td></tr>'});ta.innerHTML=th;
 [].slice.call(ta.querySelectorAll("[data-actt]")).forEach(function(inp){inp.addEventListener("change",function(){var c=findComp(inp.getAttribute("data-actt"));if(!c)return;var v=inp.valueAsNumber;if(v>0){c.props.simT=v;autosave()}else{inp.value=actT(c);uiAlert("行程時間必須大於 0")}})});
 var sq=$("sim-seq");if(!sq.value){var m=state.meta&&state.meta.simSeq;if(!m&&al.length){var L1=al.map(function(c){return lb[c.id]});m=L1.map(function(x){return x+"+"}).concat(L1.slice().reverse().map(function(x){return x+"-"})).join(" ")}sq.value=m||""}
 panelUpdate()}
function stateTxt(c){var s=vstate(c);if(s==="m")return "中位";if(MAN[c.type])return s==="a"?"作動":"復歸";return s==="a"?"14 側":ELEC[c.type]==="s"?"彈簧復歸":"12 側"}
function panelUpdate(){if(!SIM.on)return;valveList().forEach(function(c){var e=pnl.querySelector('[data-svs="'+c.id+'"]');if(e)e.textContent=stateTxt(c);[].slice.call(pnl.querySelectorAll('[data-op="'+c.id+'"][data-cl]')).forEach(function(b){b.classList.toggle("on",!!SIM.coil[c.id+":"+b.getAttribute("data-cl")])})});
 actList().forEach(function(c){var e=pnl.querySelector('[data-bar="'+c.id+'"]');if(e)e.style.width=Math.round((SIM.pos[c.id]||0)*100)+"%"});
 var q=SIM.seq,st=$("sim-stat");st.textContent=q?("步驟 "+(q.i+1)+"/"+q.steps.length+(q.mode==="loop"?"｜第 "+q.cycle+" 循環":"")+"｜t="+q.cycT.toFixed(2)+"s"+(q.last!=null?"｜上次週期 "+q.last.toFixed(2)+"s":"")):"手動模式";
 var lb=labels(),wr=[];actList().forEach(function(c){if(SIM.stall[c.id])wr.push(""+lb[c.id]+"（"+typeNm(c)+"）："+(SIM.stall[c.id]==="B"?"B":"A")+" 口未找到排氣通路，可能有殘壓或動作受阻")});$("sim-warn").innerHTML=wr.map(escH).join("<br>");
 drawDia()}
function drawDia(){var box=$("sim-dia");var q=SIM.seq,al=actList(),lb=labels();if(!q||!al.length){box.innerHTML='<div style="color:#999">執行動作順序後，這裡會自動畫出位移步驟圖。</div>';return}
 var rec=(q.rec.snaps.length>1||!q.prevRec)?q.rec:q.prevRec;var n=q.steps.length,sw=Math.max(44,Math.min(80,300/n)),ml=40,rh=44,W=ml+n*sw+16,H=26+al.length*rh+22;
 var s='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" style="font-family:Arial;font-size:10px">';
 if((q.state==="run"||q.state==="pause")&&rec===q.rec)s+='<rect x="'+(ml+q.i*sw)+'" y="14" width="'+sw+'" height="'+(al.length*rh+8)+'" fill="#E3F2FD"/>';
 for(var k=0;k<=n;k++){var x=ml+k*sw;s+='<line x1="'+x+'" y1="14" x2="'+x+'" y2="'+(22+al.length*rh)+'" stroke="#CFD8DC" stroke-dasharray="2 2"/><text x="'+x+'" y="10" text-anchor="middle" fill="#607D8B">'+(k===n?1:k+1)+'</text>'}
 for(var k2=0;k2<n;k2++){s+='<text x="'+(ml+k2*sw+sw/2)+'" y="'+(H-12)+'" text-anchor="middle" fill="#455A64">'+q.steps[k2].raw.replace(/&/g,"&amp;").replace(/</g,"&lt;")+'</text>';if(rec.durs[k2]!=null)s+='<text x="'+(ml+k2*sw+sw/2)+'" y="'+(H-1)+'" text-anchor="middle" fill="#90A4AE">'+rec.durs[k2].toFixed(2)+'s</text>'}
 al.forEach(function(c,ri){var y0=22+ri*rh+rh-10,y1=22+ri*rh+6;s+='<text x="4" y="'+((y0+y1)/2+4)+'" font-weight="bold" font-size="12" fill="#263238">'+String(lb[c.id]).replace(/</g,"&lt;")+'</text><text x="'+(ml-4)+'" y="'+(y1+3)+'" text-anchor="end" fill="#90A4AE">1</text><text x="'+(ml-4)+'" y="'+(y0+3)+'" text-anchor="end" fill="#90A4AE">0</text><line x1="'+ml+'" y1="'+y0+'" x2="'+(ml+n*sw)+'" y2="'+y0+'" stroke="#ECEFF1"/>';
  var pts=rec.snaps.map(function(sn,k){var p=sn[c.id]||0;return(ml+k*sw)+","+(y0-(y0-y1)*p).toFixed(1)});
  if(rec===q.rec&&q.state==="run"){var p2=SIM.pos[c.id]||0,fr=0;q.steps[q.i].moves.forEach(function(m){if(m.c.id===c.id){var s0=rec.snaps[rec.snaps.length-1][c.id]||0;fr=Math.abs(m.t-s0)>1e-6?Math.abs(p2-s0)/Math.abs(m.t-s0):1}});var anyM=q.steps[q.i].moves.length;var fx=anyM?Math.max(fr,0):Math.min(1,q.stepT/Math.max(q.steps[q.i].wait,0.01));pts.push((ml+(q.i+fx)*sw).toFixed(1)+","+(y0-(y0-y1)*p2).toFixed(1))}
  s+='<polyline data-dia="'+c.id+'" points="'+pts.join(" ")+'" fill="none" stroke="#1E88E5" stroke-width="2.4" stroke-linejoin="round"/>'});
 s+='</svg>';var tot=rec.durs.reduce(function(a,b){return a+b},0);box.innerHTML=s+'<div style="color:#455A64;font-size:11.5px">本循環累計 '+tot.toFixed(2)+' s'+(q.last!=null?'｜上次完整週期 <b>'+q.last.toFixed(2)+' s</b>':'')+'</div>'}
/* ---------- 模擬開關 ---------- */
var LOCKB=["b-wire","b-group","b-rot","b-mir","b-del","b-undo","b-redo","b-paste","b-open-json"];
function startSim(){if(SIM.on)return;if(window.__simGuard180&&window.__simGuard180())return;SIM.on=true;sel=null;selMulti=null;wiring=null;try{uiMode=""}catch(e){}
 initSim();
 LOCKB.forEach(function(id){var b=$(id);if(b)b.disabled=true});var pal=$("palette");if(pal)pal.style.pointerEvents="none",pal.style.opacity=".45";
 var b=$("b-sim");if(b){(b.querySelector(".lb138")||b).textContent="結束模擬";b.classList.add("on")}pnl.style.display="block";$("sim-seq").value="";buildPanel();msg("模擬中：點圖上的閥或上方按鈕操作，或在「動作順序」輸入後按「執行一次」");render();tick(0);lastTs=0;simFrame=requestAnimationFrame(loop)}
function stopSim(){if(!SIM.on)return;cancelAnimationFrame(simFrame);SIM.on=false;SIM.seq=null;Object.keys(SIM.pos).forEach(function(k){delete SIM.pos[k]});SIM.coil={};SIM.man={};SIM.vs={};
 LOCKB.forEach(function(id){var b=$(id);if(b)b.disabled=false});var pal=$("palette");if(pal)pal.style.pointerEvents="",pal.style.opacity="";var b=$("b-sim");if(b){(b.querySelector(".lb138")||b).textContent="動作模擬";b.classList.remove("on")}pnl.style.display="none";render()}
var bs=document.createElement("button");bs.className="btn";bs.id="b-sim";bs.title="設計完成後模擬動作（F8）";bs.textContent="動作模擬";bs.style.fontWeight="700";bs.style.color="#C62828";var rb=$("b-redo");if(rb&&rb.parentNode)rb.parentNode.insertBefore(bs,rb.nextSibling);
bs.addEventListener("click",function(){SIM.on?stopSim():startSim()});
$("sim-exit").addEventListener("click",stopSim);$("sim-run").addEventListener("click",function(){runSeq("once")});$("sim-loop").addEventListener("click",function(){runSeq("loop")});$("sim-step").addEventListener("click",stepBtn);$("sim-stop").addEventListener("click",stopSeq);$("sim-reset").addEventListener("click",resetSim);
$("sim-spd").addEventListener("change",function(){SIM.speed=parseFloat(this.value)||1;this.blur()});
$("sim-seq").addEventListener("change",function(){state.meta.simSeq=this.value;autosave()});
/* ---------- 模擬中鎖定編輯 ---------- */
cv.addEventListener("pointerdown",function(ev){if(!SIM.on||ev.button===2)return;var t=ev.target;if(!t.closest)return;var g=t.closest("[data-comp]");if(g||t.closest("[data-wire],[data-port],[data-lbl],[data-bus],[data-grp],[data-islres],[data-wv]")){ev.stopImmediatePropagation();ev.preventDefault();if(g)clickComp(g,ev)}},true);
["dblclick","contextmenu"].forEach(function(en){cv.addEventListener(en,function(ev){if(SIM.on){ev.stopImmediatePropagation();ev.preventDefault()}},true)});
window.addEventListener("keydown",function(ev){var tg=ev.target&&ev.target.tagName;if(ev.key==="F8"){ev.preventDefault();SIM.on?stopSim():startSim();return}if(!SIM.on)return;if(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT")return;var k=ev.key||"";if(k==="Escape"){stopSeq()}if(k==="Delete"||k==="Backspace"||k.slice(0,5)==="Arrow"||ev.ctrlKey||ev.metaKey){ev.stopImmediatePropagation();ev.preventDefault()}},true);
/* ---------- 包裝 render / updateHint ---------- */
var _render=window.render;window.render=function(){var r=_render.apply(this,arguments);if(SIM.on&&SIM.net)overlay(SIM.net);return r};
var _uh=window.updateHint;window.updateHint=function(){var r=_uh.apply(this,arguments);if(SIM.on){var h=$("hint");if(h)h.textContent="模擬中：點圖上的閥切換閥位（左線圈 14／右線圈 12）｜右側面板可執行動作順序｜編輯已鎖定，F8 或「結束模擬」返回"}return r};
/* ===== v1.26 模擬互動 UI ===== */
var UI={log:[],tourKey:"gpdo_sim_tour_v126"};
var css3=document.createElement("style");css3.textContent="#simbar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);display:none;align-items:center;gap:6px;background:rgba(255,255,255,.96);border:1px solid #cfd8dc;border-radius:24px;box-shadow:0 6px 20px rgba(0,0,0,.18);padding:6px 10px;z-index:70;font-size:13px}#simbar button{border:1px solid #cfd8dc;background:#fff;border-radius:16px;padding:5px 12px;cursor:pointer;font-size:13px}#simbar button:hover{background:#E3F2FD}#simbar button.big{background:#1E88E5;color:#fff;border-color:#1E88E5;font-weight:700;padding:6px 16px}#simbar button.big.run{background:#E53935;border-color:#E53935}#simbar select{border-radius:12px;padding:3px}#simbar .st{color:#607D8B;font-size:12px;min-width:90px}.simclick{animation:simpulse 1.2s ease-in-out infinite}@keyframes simpulse{50%{stroke-opacity:.25}}#simtip{position:fixed;z-index:90;background:#263238;color:#fff;font-size:12px;padding:5px 8px;border-radius:5px;pointer-events:none;display:none;max-width:260px;line-height:1.4}#simtour{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:95;background:#fff;border:2px solid #1E88E5;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.2);padding:12px 14px;width:360px;font-size:13px;display:none}#simtour .tt{font-weight:700;color:#1663a8;margin-bottom:6px}#simtour .dots{color:#90A4AE;font-size:11px}#simtour button{margin-left:6px}#sim-log div{font-size:11.5px;padding:1px 0;border-bottom:1px dashed #eee}#sim-log span{color:#90A4AE;margin-right:6px}";document.head.appendChild(css3);
var cbox=cv.parentNode;if(getComputedStyle(cbox).position==="static")cbox.style.position="relative";
var bar=document.createElement("div");bar.id="simbar";bar.innerHTML='<button class="big" id="sb-run" title="空白鍵">執行</button><button id="sb-loop">循環</button><button id="sb-step">單步</button><button id="sb-reset" title="R">重置</button><select id="sb-spd"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select><span class="st" id="sb-st"></span><button id="sb-help" title="操作教學">？</button><button id="sb-exit" title="Esc">■ 結束</button>';cbox.appendChild(bar);
var tip=document.createElement("div");tip.id="simtip";document.body.appendChild(tip);
var tour=document.createElement("div");tour.id="simtour";cbox.appendChild(tour);
var lgH=document.createElement("div");lgH.innerHTML='<h4>操作紀錄</h4><div id="sim-log"><div style="color:#999">（還沒有操作）</div></div><div style="color:#78909C;font-size:11.5px;margin-top:6px">快速鍵：空白鍵＝執行／停止、數字 1～9＝切換第 n 顆閥、R＝重置、Esc＝結束模擬</div>';pnl.appendChild(lgH);
function tm(){var d=new Date(),z=function(n){return(n<10?"0":"")+n};return z(d.getMinutes())+":"+z(d.getSeconds())}
function uiLog(t){UI.log.unshift({t:tm(),m:t});UI.log=UI.log.slice(0,8);var e=$("sim-log");if(e)e.innerHTML=UI.log.map(function(x){return'<div><span>'+x.t+'</span>'+x.m+'</div>'}).join("")}
function seqRunning(){return !!(SIM.seq&&SIM.seq.state==="run")}
function runOrStop(){if(seqRunning())stopSeq();else runSeq("once")}
function keyFx(c){var k=ELEC[c.type],s=vstate(c);if(k==="d")return s==="a"?0.9:0.1;if(k==="3"||c.type==="hand53")return s==="a"?0.9:(s==="b"?0.5:0.1);return 0}
function ctrlList(){return valveList().filter(ctrlable)}
$("sb-run").addEventListener("click",runOrStop);$("sb-loop").addEventListener("click",function(){runSeq("loop")});$("sb-step").addEventListener("click",stepBtn);$("sb-reset").addEventListener("click",function(){resetSim()});$("sb-exit").addEventListener("click",function(){stopSim()});$("sb-help").addEventListener("click",function(){showTour(0)});
$("sb-spd").addEventListener("change",function(){var s=$("sim-spd");if(s){s.value=this.value;s.dispatchEvent(new Event("change"))}SIM.speed=parseFloat(this.value)||1});
var TOUR=[["點閥切換","圖上有<b style=\"color:#FB8C00\">橘色虛線框</b>的元件可以直接點。框左上角的數字就是快速鍵（按 1～9）。滑鼠停在元件上會告訴你怎麼點。"],["看氣壓與動作","<b style=\"color:#1E88E5\">藍線</b>＝加壓、<b style=\"color:#FB8C00\">橘色流動線</b>＝排氣中、灰線＝大氣。氣缸下方會顯示「伸出中 42%」這類即時狀態；滑鼠停在管線上可看壓力狀態。"],["一鍵跑動作順序","按下方 <b>執行</b>（或空白鍵）自動跑右側面板的動作順序；連續循環、單步、R 重置、Esc 結束。右側面板最下面會記錄你的操作。"]];
function showTour(i){if(i>=TOUR.length){tour.style.display="none";try{localStorage.setItem(UI.tourKey,"1")}catch(e){}return}var s=TOUR[i];tour.setAttribute("data-i",i);tour.innerHTML='<div class="tt">'+s[0]+'</div><div>'+s[1]+'</div><div style="display:flex;align-items:center;margin-top:10px"><span class="dots" style="flex:1">'+(i+1)+' / '+TOUR.length+'</span><button class="btn" id="tour-skip">略過</button><button class="btn pri" id="tour-next">'+(i===TOUR.length-1?"開始使用":"下一步")+'</button></div>';tour.style.display="block";$("tour-next").onclick=function(){showTour(i+1)};$("tour-skip").onclick=function(){showTour(99)}}
function placeUi(){var r=cbox.getBoundingClientRect(),rt=r.right;if(pnl.style.display!=="none"){var pr=pnl.getBoundingClientRect();if(pr.width)rt=Math.min(rt,pr.left-8)}var cx=Math.round((r.left+rt)/2);bar.style.left=cx+"px";tour.style.left=cx+"px"}
function syncUi(){var on=!!SIM.on;bar.style.display=on?"flex":"none";if(on)placeUi();if(!on){tour.style.display="none";tip.style.display="none";UI.started=false;return}if(!UI.started){UI.started=true;UI.log=[];var e=$("sim-log");if(e)e.innerHTML='<div style="color:#999">（還沒有操作）</div>';var seen=null;try{seen=localStorage.getItem(UI.tourKey)}catch(e2){}if(!seen&&!SIM.seq)showTour(0)}var r=$("sb-run");var run=seqRunning();r.textContent=run?"停止":"執行";r.classList.toggle("run",run);var q=SIM.seq,st=$("sb-st");st.textContent=q?(q.state==="run"?"步驟 "+(q.i+1)+(q.cycle?"｜第 "+q.cycle+" 循環":""):(q.state==="done"?"完成":(q.state==="stop"?"已暫停":""))):"手動操作中"}
setInterval(syncUi,150);
function actWord(c,p,m){var g=/gripper/.test(c.type);if(m)return(m>0?(g?"夾持中 ":"伸出中 "):(g?"放開中 ":"縮回中 "))+Math.round(p*100)+"%";if(p>0.98)return g?"夾持":"伸出端";if(p<0.02)return g?"放開":"原點";return"停在 "+Math.round(p*100)+"%"}
function uiOverlay(net){if(!SIM.on)return;var lb=labels();
 ctrlList().forEach(function(c,i){var g=cv.querySelector('g[data-comp="'+c.id+'"]');if(!g)return;var sz=sizeOf(c);E("rect",{x:-5,y:-5,width:sz.w+10,height:sz.h+10,rx:6,fill:"none",stroke:"#FB8C00","stroke-width":2,"stroke-dasharray":"5 4","class":"simclick","pointer-events":"none","data-simov":"1","data-simclick":c.id},g);if(i<9){E("circle",{cx:-5,cy:-5,r:8,fill:"#FB8C00","pointer-events":"none","data-simov":"1"},g);var t=E("text",{x:-5,y:-1,"text-anchor":"middle","font-size":11,"font-weight":700,fill:"#fff","pointer-events":"none","data-simov":"1"},g);t.textContent=String(i+1)}});
 actList().forEach(function(c){var g=cv.querySelector('g[data-comp="'+c.id+'"]');if(!g)return;var sz=sizeOf(c),p=SIM.pos[c.id]||0,m=SIM.mov[c.id];var t=E("text",{x:sz.w/2,y:sz.h+14,"text-anchor":"middle","font-size":11,"font-weight":700,fill:m?"#1E88E5":"#455A64","pointer-events":"none","data-simov":"1","data-actlbl":c.id},g);t.textContent=(lb[c.id]||"")+" "+actWord(c,p,m)})}
var _ov=overlay;overlay=function(net){_ov(net);uiOverlay(net)};
var _op=operate;operate=function(c,fx){_op(c,fx);if(SIM.on&&tour.style.display==="block"&&tour.getAttribute("data-i")==="0")showTour(1);if(SIM.on&&c&&!SIM.seqOp)uiLog('<b>'+vlabel(c)+'</b> '+typeNm(c)+' → '+stateTxt(c))};
var _rs=runSeq;runSeq=function(m){var q0=SIM.seq;var r=_rs(m);var v=($("sim-seq")||{}).value||"";if(SIM.seq&&SIM.seq!==q0)uiLog((m==="loop"?"循環：":(m==="step"?"單步：":"執行："))+v);return r};
var _rz=resetSim;resetSim=function(){_rz();uiLog("重置")};
function tipTxt(c){var k=ELEC[c.type];if(c.type==="hand53"||k==="3")return"點左側＝14 側、中間＝回中位、右側＝12 側";if(k==="d")return"點左側＝線圈 14 脈衝、右側＝線圈 12 脈衝（會記憶）";if(k==="s")return"點一下＝線圈通電／斷電";return"點一下＝操作／復歸"}
var PSTW={P:"加壓",V:"大氣／排氣",Q:"真空"};
cv.addEventListener("mousemove",function(ev){if(!SIM.on){tip.style.display="none";return}var t=ev.target,h="";var g=t.closest?t.closest("[data-comp]"):null;var w=t.closest?t.closest("[data-wire]"):null;
 if(g){var c=findComp(g.getAttribute("data-comp"));if(c){var idx=ctrlList().indexOf(c);if(ctrlable(c))h='<b>'+vlabel(c)+' '+typeNm(c)+'</b>'+(idx>=0&&idx<9?'（快速鍵 '+(idx+1)+'）':'')+'<br>目前：'+stateTxt(c)+'<br>'+tipTxt(c);else if(ACTS[c.type]){var lb=labels();h='<b>'+(lb[c.id]||"")+' '+typeNm(c)+'</b><br>'+actWord(c,SIM.pos[c.id]||0,SIM.mov[c.id])+'<br>行程時間可在右側面板調整'}}}
 else if(w){var wi=w.getAttribute("data-wire"),wo=null;state.wires.forEach(function(x){if(x.id===wi)wo=x});if(wo&&SIM.net){
  var s=pst(SIM.net,wo.from);h='管線狀態：<b>'+(PSTW[s]||"封閉／無氣")+'</b>';
  var ph=window.__phys180;
  if(wo.hose)h="膠管不參與氣壓計算";
  else if(ph&&ph.on){
   var p1=ph.barAt(wo.from),p2=ph.barAt(wo.to),spec=pipeSpec(wo);
   if(p1!=null&&p2!=null)h+="　兩端 "+p1.toFixed(2)+" / "+p2.toFixed(2)+" bar · 壓差 "+Math.abs(p1-p2).toFixed(2)+" bar · "+spec.L+" m · "+spec.ml.toFixed(1)+" mL"
  }
 }}
 if(h){tip.innerHTML=h;tip.style.display="block";tip.style.left=(ev.clientX+14)+"px";tip.style.top=(ev.clientY+14)+"px"}else tip.style.display="none"});
cv.addEventListener("mouseleave",function(){tip.style.display="none"});
document.addEventListener("keydown",function(ev){if(!SIM.on)return;/* v1.9.1：有視窗開著時，按鍵不傳給模擬；Esc 先關視窗 */var ov=document.querySelector(".dlg138,#keys134,#tourov");if(ov){if(ev.key==="Escape"&&ov.classList.contains("big160")){ov.remove();ev.preventDefault();ev.stopPropagation()}return}var tg=(ev.target&&ev.target.tagName)||"";if(/INPUT|TEXTAREA|SELECT/.test(tg))return;var k=ev.key,done=true;
 if(k===" "){runOrStop()}else if(/^[1-9]$/.test(k)){var c=ctrlList()[parseInt(k)-1];if(c)operate(c,keyFx(c));else done=false}else if(k==="r"||k==="R"){resetSim()}else if(k==="Escape"){stopSim()}else done=false;
 if(done){ev.preventDefault();ev.stopPropagation()}},true);
window.__ui126={showTour:showTour,syncUi:syncUi,log:function(){return UI.log}};
window.__sim={maps:{PASS:PASS,ALLC:ALLC,V2:V2,V3:V3,PIL:PIL,PIL2:PIL2,ELEC:ELEC,MAN:MAN,ACTS:ACTS,CELLS:CELLS,CONN:CONN,COIL:{},INP:{}},bt:BT,S:SIM,start:startSim,stop:stopSim,tick:tick,compute:compute,pst:pst,labels:labels,run:runSeq,step:stepBtn,stopSeq:stopSeq,reset:resetSim,operate:operate,findCtrl:findCtrl,parse:parseSeq,vstate:vstate,actTarget:actTarget,valveConn:valveConn,applyState:applyState,actT:actT,ELEC:ELEC,PIL2:PIL2,ACTS:ACTS,actList:actList,valveList:valveList};
})();

