
/* ===== v1.36：BOM 操作可視化（握把・欄寬拉條・複製閃爍＋提示）＋ 全程式彩色 emoji 圖示 ===== */
(function(){
"use strict";
function q6(id){return document.getElementById(id)}
var EF="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji'";
var st=document.createElement("style");st.textContent=
"[data-emo136]::before{content:attr(data-emo136);margin-right:5px;font-family:"+EF+",sans-serif;font-weight:400;font-style:normal}"+
"button.tab[data-emo136]::before{margin-right:6px}"+
"table.bt135 th{background:#EEF3F8!important;padding-left:20px!important}"+
"table.bt135 th:hover{background:#DDE9F6!important}"+
"table.bt135 th.sel135{background:#CFE0F7!important}"+
"table.bt135 th::before{content:'';position:absolute;left:7px;top:50%;width:7px;height:13px;margin-top:-7px;background-image:radial-gradient(circle,#78909C 1.1px,transparent 1.5px);background-size:3.5px 4.4px;pointer-events:none}"+
".rz135::after{content:'';position:absolute;top:22%;bottom:22%;right:2px;width:3px;border-radius:2px;background:#B0BEC5;pointer-events:none}"+
".rz135:hover::after,.rz135.on::after{background:#1F5FA8;top:6%;bottom:6%}"+
"table.bt135 td,table.bt135 th{transition:background-color .45s,box-shadow .45s}"+
"table.bt135 td.cp136,table.bt135 th.cp136{background:#C8F0CF!important;box-shadow:inset 0 0 0 1px #43A047!important}"+
".bomtip135{background:#F4F8FC;border:1px solid #D6E2EE;border-radius:6px;padding:6px 8px!important;margin:0 0 8px!important}"+
".bomtip135 .sp{display:flex;flex-wrap:wrap;gap:5px}"+
".chip136{display:inline-flex;align-items:center;background:#fff;border:1px solid #D6E2EE;border-radius:12px;padding:2px 9px;font-size:12px;color:#37474F;white-space:nowrap}"+
".bomtip135 .btn[data-a=all]{background:#1F5FA8;color:#fff;border-color:#1F5FA8;font-weight:600}"+
".bomtip135 .btn[data-a=all]:hover{background:#174A85}"+
".pulse136{animation:pl136 .9s ease-in-out 4}@keyframes pl136{50%{box-shadow:0 0 0 4px rgba(31,95,168,.28);border-color:#1F5FA8}}"+
"#cpb136{position:fixed;z-index:99999;background:#2E7D32;color:#fff;font-size:12.5px;font-weight:600;padding:5px 12px;border-radius:14px;box-shadow:0 3px 10px rgba(0,0,0,.22);pointer-events:none;opacity:0;transform:translateY(4px);transition:opacity .18s,transform .18s;white-space:nowrap}"+
"#cpb136.on{opacity:1;transform:none}";
document.head.appendChild(st);

/* ---------- 1. 全程式彩色 emoji：用 data-emo136 + ::before 顯示，不改按鈕文字（程式邏輯不受影響） ---------- */
function hasEmo(s){s=(s||"").trim();if(!s)return true;var c=s.codePointAt(0);return (c>=0x2190&&c<=0x2BFF)||c>=0x1F000||c===0x3030||c===0x303D}
var EMO={};
var TABS={};
var H3=[];
var TXT=[];
function tag(el,e){if(!el||!e)return;if(el.getAttribute("data-emo136")===e)return;if(!el.hasAttribute("data-emo136")&&hasEmo(el.textContent))return;el.setAttribute("data-emo136",e)}
function applyEmo(){
 Object.keys(EMO).forEach(function(id){tag(q6(id),EMO[id])});
 [].forEach.call(document.querySelectorAll("button.tab[data-tab]"),function(b){tag(b,TABS[b.getAttribute("data-tab")])});
 [].forEach.call(document.querySelectorAll("h3"),function(h){var t=(h.textContent||"").trim();for(var i=0;i<H3.length;i++){if(t.indexOf(H3[i][0])===0){tag(h,H3[i][1]);break}}});
 if(TXT.length)[].forEach.call(document.querySelectorAll("button"),function(b){if(b.hasAttribute("data-emo136"))return;var t=(b.textContent||"").trim();if(hasEmo(t))return;for(var i=0;i<TXT.length;i++){if(t.indexOf(TXT[i][0])===0){tag(b,TXT[i][1]);break}}});
}
applyEmo();setTimeout(applyEmo,600);setTimeout(applyEmo,2000);
function missing(){var out=[];[].forEach.call(document.querySelectorAll("button"),function(b){if(!b.offsetParent)return;var t=(b.textContent||"").trim();if(!t||t.length<=1)return;if(b.hasAttribute("data-emo136")||hasEmo(t))return;out.push((b.id||b.className||"")+":"+t.slice(0,18))});return out}

/* ---------- 2. BOM 提示列改成圖示標籤 ---------- */
var TIPS={bom:["拖曳標題 → 調換欄位順序","拉標題右緣藍條 → 調欄寬（雙擊還原）","拖曳選取儲存格 → 放開自動複製","點標題 → 選整欄（Shift 多欄）","到 Excel 按 Ctrl+V 貼上"],agg:["拖曳標題 → 換位","拉右緣 → 調欄寬","拖曳選取 → 自動複製","Excel 按 Ctrl+V"]};
function fixTips(){["bom","agg"].forEach(function(k){var d=q6("tip135-"+k);if(!d||d.getAttribute("data-t136"))return;var sp=d.querySelector(".sp");if(sp)sp.innerHTML=TIPS[k].map(function(t){return '<span class="chip136">'+t+'</span>'}).join("");d.setAttribute("data-t136","1")})}
fixTips();

/* ---------- 3. 複製成功：儲存格綠色閃一下＋「已複製」浮動標籤 ---------- */
var lastAll=null,px=0,py=0,badge=null,bt=0;
document.addEventListener("pointermove",function(e){px=e.clientX;py=e.clientY},true);
document.addEventListener("pointerdown",function(e){px=e.clientX;py=e.clientY;var b=e.target&&e.target.closest?e.target.closest(".bomtip135 [data-a=all]"):null;lastAll=b?b.closest(".bomtip135"):null},true);
function showBadge(txt,x,y){if(!badge){badge=document.createElement("div");badge.id="cpb136";document.body.appendChild(badge)}badge.textContent=txt;badge.style.left=Math.max(6,Math.min(window.innerWidth-330,x+14))+"px";badge.style.top=Math.max(6,y-36)+"px";badge.classList.add("on");clearTimeout(bt);bt=setTimeout(function(){badge.classList.remove("on")},1800)}
window.__bomFlash136=function(d){
 var cells=lastAll?[]:[].slice.call(document.querySelectorAll("table.bt135 .sel135"));var x=px,y=py;
 if(lastAll){var w=lastAll.nextElementSibling;var t=w&&w.querySelector?w.querySelector("table.bt135"):null;if(t)cells=[].slice.call(t.querySelectorAll("td,th"));var bb=lastAll.querySelector("[data-a=all]");if(bb){var r=bb.getBoundingClientRect();x=r.left-160;y=r.bottom+42}}
 lastAll=null;
 if(cells.length&&!x&&!y){var rr=cells[0].getBoundingClientRect();x=rr.right;y=rr.top}
 cells.forEach(function(c){c.classList.add("cp136")});setTimeout(function(){cells.forEach(function(c){c.classList.remove("cp136")})},650);
 var R=(d||[]).length,C=((d||[])[0]||[]).length;showBadge("已複製 "+R+" 列 × "+C+" 欄 → 到 Excel 按 Ctrl+V",x,y)};

/* ---------- 4. 第一次打開 BOM：提示列閃 4 下 ---------- */
function pulse(){var k="gpdo_bomtip136",seen=null;try{seen=localStorage.getItem(k)}catch(e){}if(seen)return;try{localStorage.setItem(k,"1")}catch(e){}["bom","agg"].forEach(function(id){var d=q6("tip135-"+id);if(d){d.classList.add("pulse136");setTimeout(function(){d.classList.remove("pulse136")},3800)}})}
var tb=document.querySelector("button.tab[data-tab=bom]");if(tb)tb.addEventListener("click",function(){fixTips();pulse()});

window.__emo136={apply:applyEmo,hasEmo:hasEmo,missing:missing,TXT:TXT,fixTips:fixTips};
})();

