(function () {
  const X = typeof browser !== 'undefined' ? browser : chrome;
  const A = self.DevHubAnalyze;
  const HOST_ID = 'devhub-host';
  let lastKey = '';

  const store = {
    get: (keys) => new Promise((res) => X.storage.local.get(keys, (v) => res(v || {}))),
    set: (obj) => new Promise((res) => X.storage.local.set(obj, res))
  };

  const RESERVED = new Set(['settings','login','logout','signup','join','explore','topics','trending','collections','marketplace','features','pricing','notifications','pulls','issues','sponsors','about','new','search','codespaces','apps','enterprise','security','orgs','users','organizations','events','readme','site','contact','customer-stories','resources','solutions','why-github','copilot','models','github-copilot','sessions','password_reset','account','dashboard','stars','watching']);
  function repoName() {
    const p = location.pathname.split('/').filter(Boolean);
    if (p.length >= 2 && !RESERVED.has(p[0].toLowerCase()) && /^[A-Za-z0-9_.-]+$/.test(p[0]) && /^[A-Za-z0-9_.-]+$/.test(p[1])) return p[0] + '/' + p[1].replace(/\.git$/, '');
    const m = document.querySelector('meta[name="octolytics-dimension-repository_nwo"]');
    return m && m.content && /^[^/]+\/[^/]+$/.test(m.content) ? m.content : null;
  }
  function devhub(action, params) { window.open('devhub://' + action + '?' + new URLSearchParams(params).toString(), '_self'); }

  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      if (k === 'class') e.className = props[k];
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]);
      else e.setAttribute(k, props[k]);
    }
    kids.flat().forEach((c) => e.append(c && c.nodeType ? c : document.createTextNode(c == null ? '' : String(c))));
    return e;
  }

  const CSS = `
  :host{all:initial}
  *{box-sizing:border-box;font-family:-apple-system,"SF Pro Text","Helvetica Neue",sans-serif}
  .fab{position:fixed;right:18px;bottom:18px;z-index:2147483000;background:#0071e3;color:#fff;border:0;border-radius:999px;padding:10px 16px;font-size:14px;font-weight:600;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.25)}
  .panel{position:fixed;right:18px;bottom:66px;width:340px;max-height:72vh;overflow:auto;z-index:2147483000;background:#fff;color:#1d1d1f;border:1px solid #d2d2d7;border-radius:16px;padding:14px;box-shadow:0 12px 40px rgba(0,0,0,.28);font-size:13px;line-height:1.45}
  .hide{display:none}
  h4{margin:0 0 6px;font-size:15px}
  h5{margin:12px 0 6px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#6e6e73}
  .mu{color:#6e6e73}
  .v{font-weight:700;margin-bottom:6px}
  .flag{color:#c93400;margin:2px 0}.ok{color:#248a3d;margin:2px 0}
  .btn{display:block;width:100%;text-align:left;background:#f5f5f7;color:#1d1d1f;border:1px solid #d2d2d7;border-radius:10px;padding:8px 10px;margin:5px 0;font-size:13px;cursor:pointer}
  .btn:hover{border-color:#0071e3}
  .btn small{display:block;color:#6e6e73;font-size:11px;margin-top:2px;word-break:break-all}
  .row{display:flex;gap:6px;flex-wrap:wrap}.row .btn{width:auto;flex:1 1 45%;text-align:center}
  .on{background:#0071e3!important;color:#fff!important;border-color:#0071e3!important}
  textarea{width:100%;min-height:56px;border:1px solid #d2d2d7;border-radius:8px;padding:6px;font-size:13px;background:inherit;color:inherit}
  .toast{position:fixed;right:18px;bottom:70px;background:#1d1d1f;color:#fff;border-radius:10px;padding:8px 12px;font-size:13px;z-index:2147483001}
  @media(prefers-color-scheme:dark){.panel{background:#1c1c1e;color:#f5f5f7;border-color:#3a3a3c}.btn{background:#2c2c2e;color:#f5f5f7;border-color:#3a3a3c}.mu{color:#98989d}}
  `;

  async function fetchJSON(url) {
    const r = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(r.status === 403 ? 'Límite de la API de GitHub (60 consultas/hora). Prueba en un rato.' : 'GitHub respondió ' + r.status);
    return r.json();
  }

  async function getAnalysis(full) {
    const key = 'devhub-an-' + full;
    try {
      const c = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (c && Date.now() - c.t < 30 * 60 * 1000) return c.d;
    } catch (e) {}
    const repo = await fetchJSON('https://api.github.com/repos/' + full);
    let files = [];
    try {
      const list = await fetchJSON('https://api.github.com/repos/' + full + '/contents');
      files = Array.isArray(list) ? list.map((f) => f.name) : [];
    } catch (e) {}
    const a = A.analyze(repo, files);
    let scan = null;
    if (a.kind.isSkill && files.some((f) => /^skill\.md$/i.test(f))) {
      try {
        const f = await fetchJSON('https://api.github.com/repos/' + full + '/contents/SKILL.md');
        const txt = new TextDecoder().decode(Uint8Array.from(atob(String(f.content).replace(/\n/g, '')), (c) => c.charCodeAt(0)));
        scan = A.scanText(txt);
      } catch (e) {}
    }
    const d = { repo, a, scan };
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
    return d;
  }

  function toast(shadow, msg) {
    const t = h('div', { class: 'toast' }, msg);
    shadow.append(t);
    setTimeout(() => t.remove(), 2200);
  }

  async function copy(shadow, text, label) {
    try {
      await navigator.clipboard.writeText(text);
      toast(shadow, 'Copiado: ' + label + '. Pégalo en la terminal.');
    } catch (e) {
      window.prompt('Copia el comando:', text);
    }
  }

  async function build() {
    const full = repoName();
    const old = document.getElementById(HOST_ID);
    if (!full) { if (old) old.remove(); return; }
    if (old && old.dataset.repo === full) return;
    if (old) old.remove();

    const host = h('div', { id: HOST_ID });
    host.dataset.repo = full;
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(h('style', {}, CSS));
    const panel = h('div', { class: 'panel hide' }, h('div', { class: 'mu' }, 'Analizando ' + full + '…'));
    const fab = h('button', { class: 'fab', onclick: () => panel.classList.toggle('hide') }, 'Dev Hub');
    shadow.append(panel, fab);
    document.documentElement.append(host);

    const st = await store.get(['items', 'react', 'ideas', 'cfg']);
    const state = { items: st.items || {}, react: st.react || {}, ideas: st.ideas || {}, cfg: st.cfg || {} };

    let data;
    try { data = await getAnalysis(full); }
    catch (e) { panel.replaceChildren(h('h4', {}, full), h('div', { class: 'flag' }, 'No se pudo analizar: ' + e.message)); return; }
    const { repo, a, scan } = data;

    const item = { n: full, d: repo.description || '', s: repo.stargazers_count, l: repo.language || '', u: repo.html_url, k: 'ext' };
    async function setReact(v) {
      state.react[full] = state.react[full] === v ? null : v;
      state.items[full] = item;
      await store.set({ items: state.items, react: state.react });
      render();
    }

    function render() {
      const cmds = A.commands(full, state.cfg, a);
      const cur = state.react[full];
      panel.replaceChildren(
        h('h4', {}, full),
        h('div', { class: 'v' }, a.verdict),
        ...a.flags.map((f) => h('div', { class: 'flag' }, '⚠ ' + f)),
        ...a.good.map((g) => h('div', { class: 'ok' }, '✔ ' + g)),
        h('div', { class: 'mu', style: 'margin-top:6px' }, '★ ' + a.facts.stars + (a.facts.language ? ' · ' + a.facts.language : '') + ' · ' + a.facts.issues + ' issues abiertos'),
        h('div', { class: 'mu', style: 'font-size:11px;margin-top:4px' }, 'Análisis automático con la API pública. No es una auditoría de seguridad: lee el código antes de instalar.'),
        scan ? h('h5', {}, 'Qué dice y qué pide la skill') : '',
        scan ? h('div', {}, (scan.name || 'SKILL.md') + (scan.description ? ': ' + scan.description.slice(0, 160) : '')) : '',
        ...(scan ? (scan.risks.length ? scan.risks.map((r) => h('div', { class: 'flag' }, '⚠ ' + r)) : [h('div', { class: 'ok' }, '✔ Sin patrones delicados detectados (léelo igualmente)')]) : []),
        h('h5', {}, 'Instalar en mi Mac (app Dev Hub)'),
        h('div', { class: 'mu', style: 'font-size:11px;margin-bottom:4px' }, 'Se abre la app Dev Hub y te pide confirmar antes de ejecutar nada. Revisa el repo antes.'),
        ...(a.kind.isSkill ? [h('button', { class: 'btn', onclick: () => devhub('install', { k: 'skills', n: full }) }, 'Instalar como skill', h('small', {}, 'npx skills add ' + full + ' -g -y'))] : []),
        h('button', { class: 'btn', onclick: () => devhub('install', { k: 'clone', n: full }) }, 'Clonar a ~/DevHub-Repos', h('small', {}, 'git clone --depth 1 · solo descarga el código')),
        h('button', { class: 'btn', onclick: () => devhub('like', { n: full, t: 'me gusta', d: repo.description || '' }) }, 'Enviar a la Sede para que lo analice'),
        h('h5', {}, 'Copiar comando'),
        ...cmds.map((c) => h('button', { class: 'btn', onclick: () => copy(shadow, c.cmd, c.label) }, c.label, h('small', {}, c.cmd))),
        h('button', { class: 'btn', onclick: () => copy(shadow, A.toMarkdown(full, repo, a, scan), 'resumen en Markdown') }, 'Copiar resumen (Markdown para Obsidian)'),
        h('h5', {}, 'Abrir'),
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: () => window.open('https://github.com/' + full + '/fork', '_blank', 'noopener') }, 'Fork a mi cuenta'),
          h('button', { class: 'btn', onclick: () => window.open('https://github.dev/' + full, '_blank', 'noopener') }, 'Abrir en github.dev')),
        h('h5', {}, 'Guardar en mi Dev Hub'),
        h('div', { class: 'row' },
          ...[['like', '♥ Me gusta'], ['idea', '💡 Idea'], ['have', '✔ Ya lo tengo'], ['no', '✕ No']].map(([v, t]) =>
            h('button', { class: 'btn' + (cur === v ? ' on' : ''), onclick: () => setReact(v) }, t))),
        cur === 'idea'
          ? h('textarea', { placeholder: '¿Qué podrías construir con esto?', onchange: async (e) => { state.ideas[full] = e.target.value; await store.set({ ideas: state.ideas }); toast(shadow, 'Idea guardada'); } }, state.ideas[full] || '')
          : '',
        h('div', { class: 'mu', style: 'font-size:11px;margin-top:8px' }, 'Para llevarlo a la app: icono de la extensión → Exportar → Dev Hub → Datos → Importar de la extensión.')
      );
      const ta = panel.querySelector('textarea');
      if (ta) ta.value = state.ideas[full] || '';
    }
    render();
  }

  function tick() {
    const key = location.href + '|' + (repoName() || '');
    if (key !== lastKey) { lastKey = key; build(); }
  }
  tick();
  setInterval(tick, 1000);
})();
