/* v1.37 */
(function(){"use strict";
/* v1.37: no emoji. Template quick-sim button uses a CSS triangle instead of an icon character. */
var st=document.createElement("style");
st.textContent=".pi.tpl .tplsim{display:flex;align-items:center;justify-content:center;padding:0}.pi.tpl .tplsim::before{content:'';display:block;width:0;height:0;border-left:8px solid #fff;border-top:5px solid transparent;border-bottom:5px solid transparent;margin-left:2px}[data-emo136]::before{content:none!important}.ic130{display:none!important}#simbar button,#simbar .st{white-space:nowrap}#simbar{flex-wrap:wrap;max-width:calc(100vw - 340px)}";
document.head.appendChild(st);
function clean(){[].forEach.call(document.querySelectorAll("[data-emo136]"),function(e){e.removeAttribute("data-emo136")})}
clean();setTimeout(clean,700);setTimeout(clean,2100);
/* v1.37 fix: double-click a component reliably opens its data dialog (brand / model / accessories).
   The canvas re-renders on mouse down, so the browser's native dblclick never reached the component. */
var dbl={id:null,t:0,x:0,y:0};
function simOn(){try{return !!(window.__sim&&window.__sim.S&&window.__sim.S.on)}catch(e){return false}}
window.addEventListener("pointerdown",function(ev){
 if(ev.button!==0||ev.shiftKey||ev.ctrlKey||ev.metaKey)return;
 var cv=document.getElementById("cv");var t=ev.target;
 if(!cv||!t||!t.closest||!cv.contains(t)||simOn()){dbl.id=null;return}
 if(t.closest("[data-port],[data-ann],[data-annh],[data-wire],[data-wv]")){dbl.id=null;return}
 var g=t.closest("[data-comp]");if(!g){dbl.id=null;return}
 var id=g.getAttribute("data-comp"),now=Date.now();
 if(dbl.id===id&&now-dbl.t<450&&Math.abs(ev.clientX-dbl.x)<8&&Math.abs(ev.clientY-dbl.y)<8){
  dbl.id=null;var x=ev.clientX,y=ev.clientY;
  var up=function(e){window.removeEventListener("pointerup",up,true);if(Math.hypot(e.clientX-x,e.clientY-y)>5)return;/* v1.7：點選後馬上拖曳不算雙擊 */setTimeout(function(){var pm=document.getElementById("palmenu");if(pm&&pm.style.display==="block"&&pm.textContent.indexOf("\u8cc7\u6599\u8f38\u5165")>=0)return;var el=document.querySelector('#cv g[data-comp="'+id+'"]');var ok=false;if(el){try{ok=true;selMulti=null;/* 群組成員也直接開資料視窗 */el.dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true,clientX:x,clientY:y,button:2}))}catch(e){ok=false}}if(!ok){try{window.__t.compMenu(id,x,y)}catch(e){}}},40)};
  window.addEventListener("pointerup",up,true);return}
 dbl={id:id,t:now,x:ev.clientX,y:ev.clientY};
},true);
/* sim-aware fit: keep circuit left of the simulation panel */
function fitAvoid(){try{var pn=document.getElementById("simpanel"),cv=document.getElementById("cv");if(!pn||!cv||!window.__t)return false;if(getComputedStyle(pn).display==="none")return false;var r=cv.getBoundingClientRect(),pr=pn.getBoundingClientRect();if(pr.left>=r.right-4)return false;var U=null;cv.querySelectorAll("g[data-comp],g[data-wire]").forEach(function(g){var b=g.getBoundingClientRect();if(!b.width&&!b.height)return;if(!U)U={l:b.left,t:b.top,r:b.right,b:b.bottom};else{U.l=Math.min(U.l,b.left);U.t=Math.min(U.t,b.top);U.r=Math.max(U.r,b.right);U.b=Math.max(U.b,b.bottom)}});if(!U)return false;if(U.r<=pr.left-12&&U.l>=r.left)return false;var avail=pr.left-r.left-80;if(avail<300)return false;var v=window.__t.view();var wx=v.x+(U.l-r.left)/v.z,wy=v.y+(U.t-r.top)/v.z,bw=(U.r-U.l)/v.z,bh=(U.b-U.t)/v.z;var z=Math.min(2.5,Math.max(.3,Math.min(avail/(bw+60),r.height/(bh+60))));v.z=z;v.x=wx-30-Math.max(0,(avail-(bw+60)*z)/2)/z;v.y=wy-30-Math.max(0,(r.height-(bh+60)*z)/2)/z;cv.setAttribute("viewBox",v.x+" "+v.y+" "+(r.width/z)+" "+(r.height/z));var zl=document.getElementById("zl");if(zl)zl.textContent=Math.round(z*100)+"%";return true}catch(e){return false}}
var simWas=false;setInterval(function(){var pn=document.getElementById("simpanel");var vis=!!(pn&&getComputedStyle(pn).display!=="none");if(vis&&!simWas)setTimeout(fitAvoid,380);simWas=vis},250);
window.__ui137={clean:clean,dbl:dbl,fitAvoid:fitAvoid};
})();

