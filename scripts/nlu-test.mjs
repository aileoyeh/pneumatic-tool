// 文字畫圖的考題：node scripts/nlu-test.mjs （需要 playwright）
// nlu-cases.json 每題 [說明, 期望迴路]；/ 是都可接受，+ 是兩個機構。看不懂的句子就加一題再改 js/40-v210-nlu.js
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const dir = path.dirname(new URL(import.meta.url).pathname), cases = JSON.parse(fs.readFileSync(path.join(dir, "nlu-cases.json"), "utf8"));
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "nlu-")), "tool.html"); execFileSync("node", [path.join(dir, "build-offline.mjs"), tmp]);
const score = (exp,units)=>{const left=units.map(u=>u.m);let miss=[];exp.split(' ').forEach(g=>{ // g: 'C09/C01+C01' 或 'H01/H13+H01/H13'
 const alts=g.split('/');let ok=false;
 if(/\+/.test(g)&&!alts.some(a=>!/\+/.test(a)&&/^(C09|H25|T03)$/.test(a))&&alts.every((a,i)=>i===0||/^[A-Z]+\d+(\+[A-Z]+\d+)?$/.test(a))&&!g.includes('*')){ // 每個 + 段是一個機構
  const segs=g.split('+').map(s=>s.split('/'));const L=left.slice();ok=segs.every(s=>{const i=L.findIndex(x=>s.includes(x));if(i<0)return false;L.splice(i,1);return true});if(ok){left.length=0;left.push(...L);return}
 }
 for(const a of alts){if(a.includes('*'))continue;const p=a.split('+');const L=left.slice();if(p.every(x=>{const i=L.indexOf(x);if(i<0)return false;L.splice(i,1);return true})){left.length=0;left.push(...L);ok=true;break}}
 if(!ok&&g.includes('*')){const fam=g.replace(/\+\*/,'').split('/');const n=left.filter(x=>fam.includes(x)).length;if(n){ok=true;for(let i=left.length;i--;)if(fam.includes(left[i]))left.splice(i,1)}}
 if(!ok)miss.push(g)});return {ok:!miss.length&&!left.length,miss,extra:left}};
const b = await chromium.launch(), p = await b.newPage(); await p.goto("file://" + tmp); await p.waitForFunction(() => window.__t2d && window.__nlu210);
const out = await p.evaluate((C) => C.map(([q]) => { try { const o = window.__t2d.parse(q); return o ? o.units : []; } catch (e) { return []; } }), cases);
let ok = 0; cases.forEach(([q, e], i) => { const r = score(e, out[i]); if (r.ok) ok++; else console.log("✗ " + q + "\n   得到 " + out[i].map((u) => u.m).join(" ") + "｜缺 " + r.miss.join(" ") + "｜多 " + r.extra.join(" ")); });
console.log(ok + "/" + cases.length + " 題正確"); await b.close(); process.exit(ok >= cases.length - 2 ? 0 : 1);
