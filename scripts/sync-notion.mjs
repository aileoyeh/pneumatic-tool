// 從 Notion「氣壓迴路圖工具｜後端資料庫」同步到 data/*.json，網站開啟時會讀這些檔。
// 用法：NOTION_TOKEN=secret_xxx node scripts/sync-notion.mjs
// 只用 Node 內建功能（Node 18 以上），不需要安裝套件。
//
// 產出：
//   data/modlib.js      迴路模組庫（網站開啟時直接載入；圖面來自 Notion 頁面裡的「圖面資料」程式碼區塊，或「迴路檔」附的 .json）
//   data/symbols.json   元件符號（名稱、分類、說明、排序、隱藏；新符號附 SVG）
//   data/cylinders.json 氣缸系列
//   data/accessories.json 配件規則庫（只取「啟用」）
//   data/manifest.json  同步時間、筆數、警告
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TOKEN = process.env.NOTION_TOKEN;
const API = process.env.NOTION_API_BASE || 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';
const DB = {
  modules: '43662288bc13812c9faec89256024891',
  symbols: '43662288bc138186914ee218533d738b',
  cylinders: '43662288bc13817b9193de9f72f50c3b',
  guide: '43662288bc1381999c38f66a65580bf3',
  accessories: '44462288bc13818482b1d4dfe4069126',
};
// 含這些字的模組不發布，避免公司敏感字上網（逗號分隔）
const SENSITIVE = (process.env.SENSITIVE_WORDS ?? 'Garmin,GARMIN,garmin,台灣國際航電,國際航電')
  .split(',').map(s => s.trim()).filter(Boolean);
const DATA = path.join(ROOT, 'data');
const warnings = [];
const warn = m => { warnings.push(m); console.log('⚠ ' + m); };

if (!TOKEN) { console.log('沒有設定 NOTION_TOKEN，略過同步。'); process.exit(0); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(method, url, body, tries = 0) {
  let res;
  try {
    res = await fetch(url.startsWith('http') ? url : API + url, {
      method,
      headers: { Authorization: `Bearer ${TOKEN}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(60000),
    });
  } catch (e) {
    if (tries >= 6) throw new Error(`連線失敗：${url}（${e.cause?.code || e.message}）`);
    await sleep(1000 * 2 ** tries); return api(method, url, body, tries + 1);
  }
  if (res.status === 429 || res.status >= 500) {
    if (tries >= 6) throw new Error(`Notion API ${res.status}：${url}`);
    await sleep(Number(res.headers.get('retry-after') || 0) * 1000 || 1000 * 2 ** tries);
    return api(method, url, body, tries + 1);
  }
  if (!res.ok) throw new Error(`Notion API ${res.status}：${url}\n${await res.text()}`);
  return res.json();
}

async function queryAll(dbId) {
  const out = []; let cursor;
  do {
    const r = await api('POST', `/databases/${dbId}/query`, { page_size: 100, start_cursor: cursor });
    out.push(...r.results.filter(p => !p.archived && !p.in_trash)); cursor = r.has_more ? r.next_cursor : undefined;
  } while (cursor);
  return out;
}
async function children(id) {
  const out = []; let cursor;
  do {
    const r = await api('GET', `/blocks/${id}/children?page_size=100${cursor ? '&start_cursor=' + cursor : ''}`);
    out.push(...r.results); cursor = r.has_more ? r.next_cursor : undefined;
  } while (cursor);
  return out;
}

const plain = arr => (arr || []).map(t => t.plain_text).join('');
function prop(page, name) {
  const p = page.properties?.[name]; if (!p) return '';
  switch (p.type) {
    case 'title': return plain(p.title).trim();
    case 'rich_text': return plain(p.rich_text).trim();
    case 'select': return p.select?.name || '';
    case 'number': return p.number;
    case 'files': return (p.files || []).map(f => ({ name: f.name, url: f.file?.url || f.external?.url }));
    default: return '';
  }
}
const splitList = s => String(s || '').split(/[、,，;；]/).map(x => x.trim()).filter(Boolean);

/* 上一次的模組庫（data/modlib.js）：Notion 沒有的欄位（模擬、狀態表…）以這份為底 */
const MODLIB_FILE = path.join(ROOT, 'data', 'modlib.js');
function builtinLib() {
  if (!fs.existsSync(MODLIB_FILE)) return { cats: {}, mods: [] };
  const s = fs.readFileSync(MODLIB_FILE, 'utf8');
  const i = s.indexOf('window.MODLIB=');
  if (i < 0) return { cats: {}, mods: [] };
  let j = i + 'window.MODLIB='.length, depth = 0, inStr = false, esc = false, k = j;
  for (; k < s.length; k++) {
    const c = s[k];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { depth--; if (!depth) break; }
  }
  return JSON.parse(s.slice(j, k + 1));
}

/* 「圖面資料」程式碼區塊 → c / w */
function parseDrawing(txt) {
  const c = [], w = [], states = [];
  for (const line of String(txt).split(/\r?\n/)) {
    const f = line.split('|');
    if (f[0] === 'C' && f.length >= 8) {
      const a = [f[1], f[2], +f[3] || 0, +f[4] || 0, +f[5] || 0, +f[6] || 0, f[7] || ''];
      const extra = f.slice(8).join('|').trim();
      if (extra) { try { a.push(JSON.parse(extra)); } catch { /* 壞掉的附加資料略過 */ } }
      c.push(a);
    } else if (f[0] === 'W' && f.length >= 3) {
      const a = [f[1], f[2], f[3] || ''];
      const route = (f[4] || '').split(',').map(Number).filter(n => !Number.isNaN(n));
      if (route.length >= 2 || f[5]) a.push(route.length >= 2 ? route : []);
      if (f[5]) a.push(f[5]);
      w.push(a);
    } else if (f[0] === 'S' && f.length >= 3) {
      const ports = f[2].split(/[;,，、]/).map(x => x.split('=').map(y => y.trim())).filter(x => x.length === 2 && x[0]);
      states.push({ state: f[1], ports, checked: f[3] !== '0' });
    }
  }
  return { c, w, states };
}
/* 工具「檔案→存檔」的 .json → c / w */
function fromState(o) {
  const comps = o.comps || o.components || [], wires = o.wires || [];
  const c = comps.map(x => {
    const p = x.props || {}, extra = {};
    for (const k of Object.keys(p)) if (!['brand', 'model', 'tag', 'station', 'accessories'].includes(k)) extra[k] = p[k];
    const a = [x.id, x.type, x.x, x.y, x.rot || 0, x.mir ? 1 : 0, p.tag || ''];
    if (Object.keys(extra).length) a.push(extra);
    return a;
  });
  const w = wires.map(x => {
    const a = [x.from, x.to, x.dia || ''];
    const r = (x.route || []).flatMap(q => [q.x, q.y]);
    if (r.length || x.color) a.push(r);
    if (x.color) a.push(x.color);
    return a;
  });
  return { c, w };
}

async function syncModules(base) {
  const BASE = Object.fromEntries(base.mods.map(m => [m.id, m]));
  const pages = await queryAll(DB.modules);
  const mods = [];
  for (const pg of pages) {
    const id = prop(pg, '編號'), status = prop(pg, '狀態') || '啟用';
    if (!id) continue;
    if (status !== '啟用') continue;
    const cat = (prop(pg, '類別') || '').split(' ')[0] || BASE[id]?.cat;
    const m = { ...(BASE[id] || {}), id, cat };
    m.name = prop(pg, '名稱') || m.name || id;
    m.use = prop(pg, '用途'); m.sel = prop(pg, '選用時機'); m.warn = prop(pg, '注意');
    const fail = [prop(pg, '斷電'), prop(pg, '斷氣'), prop(pg, '復氣')];
    m.fail = fail.some(Boolean) ? fail : (m.fail || []);
    m.keys = splitList(prop(pg, '關鍵字'));
    const parts = {};
    for (const s of splitList(prop(pg, '元件清單'))) { const r = /^(.+?)\s*[×xX]\s*(\d+)$/.exec(s); if (r) parts[r[1]] = +r[2]; }
    if (Object.keys(parts).length) m.parts = parts;
    m.sort = prop(pg, '排序') ?? 0; m.status = '啟用';

    let drawing = null;
    const files = prop(pg, '迴路檔') || [];
    const jf = files.find(f => /\.json$/i.test(f.name || '') && f.url);
    if (jf) {
      try { drawing = fromState(await (await fetch(jf.url, { signal: AbortSignal.timeout(60000) })).json()); }
      catch (e) { warn(`${id}：迴路檔讀不到（${e.message}），改用頁面圖面`); }
    }
    if (!drawing) {
      const code = (await children(pg.id)).find(b => b.type === 'code');
      if (code) drawing = parseDrawing(plain(code.code.rich_text));
    }
    if (drawing && drawing.c.length) {
      // Notion 圖面沒有存管線顏色：同一條管線（起點、終點相同）沿用上一版的顏色
      const old = new Map((m.w || []).map(x => [x[0] + '>' + x[1], x]));
      drawing.w = drawing.w.map(x => {
        const o = old.get(x[0] + '>' + x[1]);
        if (o && o[4] && !x[4]) { const y = x.slice(0, 3); y.push(x[3] && x[3].length ? x[3] : (o[3] || [])); y.push(o[4]); return y; }
        return x;
      });
      m.c = drawing.c; m.w = drawing.w;
      if (drawing.states?.length && !(m.states && m.states.length)) m.states = drawing.states;
    }
    if (!m.c || !m.c.length) { warn(`${id}：沒有圖面（頁面沒有「圖面資料」區塊、也沒附迴路檔），未發布`); continue; }
    const text = JSON.stringify([m.name, m.use, m.sel, m.warn, m.keys, m.c]);
    if (!/^[A-Za-z]{1,3}\d{1,3}[A-Za-z0-9_-]{0,8}$/.test(id)) { warn(`${id}：編號格式不對（例 H26），未發布`); continue; }
    if (!base.cats[cat]) { warn(`${id}：類別不對，未發布`); continue; }
    if (/[<>`]/.test(JSON.stringify([m.c, m.w, m.modules || [], m.supply || '']))) { warn(`${id}：圖面含不允許的字元 < > \`，未發布`); continue; }
    if (SENSITIVE.some(s => text.includes(s))) { warn(`${id}：含敏感字，未發布`); continue; }
    mods.push(m);
  }
  mods.sort((a, b) => (a.sort || 0) - (b.sort || 0));

  let guide = base.guide || [];
  try {
    const g = (await queryAll(DB.guide))
      .filter(p => (prop(p, '狀態') || '啟用') === '啟用')
      .map(p => ({ need: prop(p, '需求'), ids: splitList(prop(p, '建議模組')), sort: prop(p, '排序') ?? 0 }))
      .filter(r => r.need && r.ids.length).sort((a, b) => a.sort - b.sort).map(r => [r.need, r.ids]);
    if (g.length) guide = g;
  } catch (e) { warn(`「怎麼選模組」讀不到（${e.message}），用內建的`); }
  return { cats: base.cats, guide, mods };
}

async function syncSymbols() {
  const pages = await queryAll(DB.symbols);
  const syms = [];
  for (const pg of pages) {
    const id = prop(pg, '代號'); if (!id) continue;
    const s = { id, nm: prop(pg, '名稱'), cat: prop(pg, '分類'), ds: prop(pg, '說明'), sort: prop(pg, '排序') ?? 0, status: prop(pg, '狀態') || '啟用' };
    const svgFile = (prop(pg, '符號SVG') || []).find(f => f.url);
    if (svgFile) {
      try {
        s.svg = await (await fetch(svgFile.url, { signal: AbortSignal.timeout(60000) })).text();
        s.ports = prop(pg, '接點'); s.w = prop(pg, '寬') || undefined; s.h = prop(pg, '高') || undefined;
        if (!s.ports) warn(`${id}：新符號沒填「接點」，網站不會顯示`);
      } catch (e) { warn(`${id}：符號 SVG 讀不到（${e.message}）`); }
    }
    syms.push(s);
  }
  syms.sort((a, b) => a.sort - b.sort);
  return { syms };
}

async function syncCylinders() {
  const pages = await queryAll(DB.cylinders);
  return {
    series: pages.map(pg => ({ prefix: prop(pg, '系列前綴'), brand: prop(pg, '品牌'), type: prop(pg, '型式'), status: prop(pg, '狀態') || '啟用' }))
      .filter(s => s.prefix),
  };
}

async function syncAccessories() {
  const rules = [];
  for (const pg of await queryAll(DB.accessories)) {
    if ((prop(pg, '狀態') || '啟用') !== '啟用' || !prop(pg, '配件名稱')) continue;
    const r = { id: pg.id.replace(/-/g, '').slice(-12), cat: prop(pg, '主件類別'), brand: prop(pg, '主件品牌'), series: splitList(prop(pg, '主件系列')), kind: prop(pg, '配件類別'), name: prop(pg, '配件名稱'),
      model: prop(pg, '建議配件型號'), cond: prop(pg, '適用條件'), must: prop(pg, '是否必買') === '必買', ok: prop(pg, '確認狀態') === '已確認', note: prop(pg, '備註') };
    if (!r.series.length) { warn(`配件規則「${r.name}」：沒有填主件系列`); continue; }
    if (SENSITIVE.some(s => JSON.stringify(r).includes(s))) { warn(`配件規則「${r.name}」：含敏感字，未發布`); continue; }
    rules.push(r);
  }
  rules.sort((a, b) => (a.brand + a.name).localeCompare(b.brand + b.name, 'zh-Hant') || (a.id < b.id ? -1 : 1));
  return { rules };
}

let changed = false;
const writeJson = (f, o) => {
  const file = path.join(DATA, f), txt = JSON.stringify(o) + '\n';
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === txt) return;
  fs.writeFileSync(file, txt); changed = true;
};

const base = builtinLib();
fs.mkdirSync(DATA, { recursive: true });
const modules = await syncModules(base);
const symbols = await syncSymbols();
const cylinders = await syncCylinders();
let accessories = null;
try { accessories = await syncAccessories(); } catch (e) { warn(`「配件規則庫」讀不到（${e.message.split('\n')[0]}），沿用上一次的`); }
{
  const txt = '/* 迴路模組庫：由 scripts/sync-notion.mjs 從 Notion「迴路模組」「怎麼選模組」產生，請勿手改 */\nwindow.MODLIB=' + JSON.stringify(modules) + ';\n';
  if (!fs.existsSync(MODLIB_FILE) || fs.readFileSync(MODLIB_FILE, 'utf8') !== txt) { fs.writeFileSync(MODLIB_FILE, txt); changed = true; }
}
writeJson('symbols.json', symbols);
writeJson('cylinders.json', cylinders);
if (accessories) writeJson('accessories.json', accessories);
// 資料沒變就不改 manifest，避免每天產生沒內容的更新
if (!changed && fs.existsSync(path.join(DATA, 'manifest.json')) && !warnings.length) {
  console.log('Notion 沒有變更'); process.exit(0);
}
const now = new Date();
const tw = new Date(now.getTime() + 8 * 3600e3).toISOString();
writeJson('manifest.json', {
  date: tw.slice(0, 10), updated: tw.slice(0, 16).replace('T', ' ') + '（台灣時間）',
  counts: { modules: modules.mods.length, symbols: symbols.syms.length, cylinders: cylinders.series.length, guide: modules.guide.length, accessories: accessories ? accessories.rules.length : 0 },
  warnings,
});
console.log(`完成：模組 ${modules.mods.length}、符號 ${symbols.syms.length}、氣缸系列 ${cylinders.series.length}、警告 ${warnings.length}`);
