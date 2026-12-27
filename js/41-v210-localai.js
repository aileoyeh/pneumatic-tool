/* ===== v2.1.0 本機 AI：連到同一台電腦上的 Ollama（11434）或 LM Studio（1234），不經過網路 ===== */
(function () {
  "use strict";
  var KEY = "pt210_ai", cfg = { on: false, kind: "ollama", model: "" }, REC = "qwen3.5:4b";
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  var URLS = { ollama: "http://localhost:11434", lms: "http://localhost:1234" };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
  function get(u) { var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 4000); return fetch(u, { signal: ac.signal }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).finally(function () { clearTimeout(t); }); }
  /* 找得到哪一個；連不上時再分辨「沒開」和「有開但被擋」 */
  async function probe() {
    try { var a = await get(URLS.ollama + "/api/tags"); return { kind: "ollama", models: (a.models || []).map(function (m) { return m.name; }).filter(function (n) { return !/embed|bge/i.test(n); }) }; } catch (e) {}
    try { var b = await get(URLS.lms + "/v1/models"); return { kind: "lms", models: (b.data || []).map(function (m) { return m.id; }).filter(function (n) { return !/embed/i.test(n); }) }; } catch (e) {}
    for (var k in URLS) { try { await fetch(URLS[k], { mode: "no-cors", signal: AbortSignal.timeout ? AbortSignal.timeout(3000) : undefined }); return { blocked: k }; } catch (e) {} }
    return {};
  }
  async function json(prompt, signal, sc) {
    var oll = cfg.kind === "ollama", msg = [{ role: "user", content: prompt }];
    var body = oll ? { model: cfg.model, stream: false, think: false, format: sc, keep_alive: "15m", options: { temperature: 0, num_ctx: 4096, num_predict: 700 }, messages: msg } : { model: cfg.model, stream: false, temperature: 0, max_tokens: 900, messages: msg, response_format: { type: "json_schema", json_schema: { name: "circuit", schema: sc } } };
    var send = function () { return fetch(URLS[cfg.kind] + (oll ? "/api/chat" : "/v1/chat/completions"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: signal }); };
    var r = await send(); if (!r.ok && oll && r.status === 400) { delete body.think; r = await send(); }   /* 有些模型不認 think 參數 */
    if (!r.ok) throw new Error("HTTP " + r.status); var j = await r.json(); return window.__t2d.readJSON(oll ? j.message.content : j.choices[0].message.content);
  }
  function el(t, x) { var e = document.createElement(t); if (x != null) e.textContent = x; return e; }
  async function panel(box, done) {
    box.innerHTML = '<div class="ot"><p id="lai-s">正在找這台電腦上的 AI…</p></div>'; var o = box.firstChild, s = o.firstChild, r = await probe(); if (!s.isConnected) return;
    if (r.models && r.models.length) {
      cfg.kind = r.kind; if (r.models.indexOf(cfg.model) < 0) cfg.model = r.models.filter(function (m) { return m.indexOf(REC) === 0; })[0] || r.models[0];
      s.textContent = "已連到 " + (r.kind === "ollama" ? "Ollama" : "LM Studio") + "。開啟後，內建規則先列出結果，AI 再複查；說明文字只在這台電腦上處理。";
      var l = el("label", "模型 "), q = el("select"); q.id = "lai-m"; r.models.forEach(function (m) { var p = el("option", m); p.value = m; q.appendChild(p); }); q.value = cfg.model; l.appendChild(q); o.appendChild(l); var b = el("button", cfg.on ? "關閉本機 AI" : "開啟本機 AI"); b.type = "button"; b.className = "btn pri"; b.id = "lai-on"; b.style.marginLeft = "8px"; o.appendChild(b);
      q.onchange = function () { cfg.model = q.value; save(); }; b.onclick = function () { cfg.on = !cfg.on; cfg.model = q.value; save(); done(); box.innerHTML = ""; }; save(); return;
    }
    cfg.on = false; save(); done();
    if (r.blocked === "lms") s.textContent = "LM Studio 有開，但不讓網頁連線。請到 LM Studio 的 Developer 頁，打開 Enable CORS，再按重新尋找。";
    else if (r.blocked) s.textContent = location.protocol === "file:" ? "Ollama 有開，但會擋掉直接點開的檔案。請改用離線包裡的「start.bat」開啟這個工具，就能連上。" : "Ollama 有開，但會擋掉這個網站。請改用離線包（start.bat）開啟工具。";
    else if (r.models) s.textContent = "Ollama 有開，但還沒有模型。請在命令提示字元執行：ollama pull " + REC;
    else {
      s.textContent = "這台電腦上找不到 AI。不裝也能用內建規則；要裝的話，只有第一次需要網路："; var ol = el("ol"); ol.className = "al"; ["到 ollama.com 下載並安裝 Ollama", "開命令提示字元，執行：ollama pull " + REC + "（約 3.3 GB）", "用離線包裡的 start.bat 開啟這個工具，再按一次「本機 AI」"].forEach(function (t) { ol.appendChild(el("li", t)); }); o.appendChild(ol);
    }
    var b2 = el("button", "重新尋找"); b2.type = "button"; b2.className = "btn"; b2.onclick = function () { panel(box, done); }; o.appendChild(b2);
  }
  window.__lai210 = { cfg: cfg, probe: probe, json: json, panel: panel };
})();
