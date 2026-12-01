const X = typeof browser !== 'undefined' ? browser : chrome;
const $ = (id) => document.getElementById(id);
const LAB = { like: '♥ Me gusta', idea: '💡 Idea', have: '✔ Ya lo tengo', no: '✕ No' };
function get(k) { return new Promise((r) => X.storage.local.get(k, (v) => r(v || {}))); }
function set(o) { return new Promise((r) => X.storage.local.set(o, r)); }
async function draw() {
  const st = await get(['items', 'react', 'ideas', 'cfg']);
  const items = st.items || {}, react = st.react || {}, ideas = st.ideas || {};
  const names = Object.keys(items).filter((n) => react[n]);
  $('c').textContent = names.length + ' repos con reacción.';
  const l = $('l'); l.replaceChildren();
  names.forEach((n) => {
    const d = document.createElement('div'); d.className = 'i';
    const a = document.createElement('a'); a.href = items[n].u; a.target = '_blank'; a.rel = 'noopener'; a.textContent = n;
    const m = document.createElement('div'); m.className = 'm'; m.textContent = LAB[react[n]] + (ideas[n] ? ' · ' + ideas[n] : '');
    d.append(a, m); l.append(d);
  });
  if (!names.length) l.textContent = 'Todavía nada. Abre un repo en GitHub y usa el botón Dev Hub.';
  $('d').value = (st.cfg || {}).cloneDir || '';
}
$('d').onchange = async () => { const st = await get(['cfg']); const cfg = st.cfg || {}; cfg.cloneDir = $('d').value.trim(); await set({ cfg }); };
$('e').onclick = async () => {
  const st = await get(['items', 'react', 'ideas']);
  const data = { format: 'devhub-ext-v1', exported: new Date().toISOString(), items: st.items || {}, react: st.react || {}, ideas: st.ideas || {} };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  a.download = 'devhub-extension-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
};
$('x').onclick = async () => { if (confirm('¿Vaciar los repos guardados en la extensión?')) { await set({ items: {}, react: {}, ideas: {} }); draw(); } };
draw();
