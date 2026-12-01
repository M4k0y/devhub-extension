// Análisis heurístico de un repo. NO es una auditoría de seguridad.
(function (root) {
  const BAD = /watermark|anti-?attribution|crack|keygen|cheat|bypass|stealer|exploit kit|ransom/i;

  function monthsSince(iso, now) {
    const t = Date.parse(iso);
    if (isNaN(t)) return null;
    return (now - t) / (1000 * 60 * 60 * 24 * 30.44);
  }

  // repo: respuesta de GET /repos/{o}/{r}; files: nombres del directorio raíz (array de strings)
  function analyze(repo, files, now) {
    now = now || Date.now();
    files = files || [];
    const names = files.map((f) => String(f).toLowerCase());
    const has = (re) => names.some((n) => re.test(n));
    const flags = [];
    const good = [];
    const m = monthsSince(repo.pushed_at, now);

    if (repo.archived) flags.push('Archivado: ya no se mantiene.');
    if (!repo.license) flags.push('Sin licencia declarada: no sabes si puedes usarlo.');
    else good.push('Licencia: ' + (repo.license.spdx_id || repo.license.name));
    if (m !== null && m > 12) flags.push('Sin cambios desde hace ' + Math.round(m) + ' meses.');
    else if (m !== null) good.push('Actividad reciente (' + (m < 1 ? 'este mes' : 'hace ' + Math.round(m) + ' meses') + ').');
    if (repo.stargazers_count < 10) flags.push('Pocas estrellas (' + repo.stargazers_count + '): poco contrastado.');
    if (repo.fork) flags.push('Es un fork: comprueba el original.');
    if (BAD.test((repo.full_name || '') + ' ' + (repo.description || ''))) flags.push('El nombre o la descripción tienen palabras de riesgo: léelo con mucho cuidado.');
    if (!has(/^readme/)) flags.push('Sin README en la raíz.');

    const isSkill = has(/^skill\.md$/) || has(/^skills$/) || has(/^\.claude(-plugin)?$/) || (repo.topics || []).some((t) => /skill/.test(t));
    const isNode = has(/^package\.json$/);
    const isPy = has(/^(pyproject\.toml|requirements\.txt|setup\.py)$/);
    const hasActions = has(/^\.github$/);

    let verdict = 'Revisar con calma';
    if (flags.length === 0) verdict = 'Pinta bien (revisa el código igualmente)';
    else if (flags.length >= 3 || repo.archived) verdict = 'Mejor no instalar sin leerlo entero';

    return {
      verdict, flags, good,
      kind: { isSkill, isNode, isPy, hasActions },
      facts: {
        stars: repo.stargazers_count, issues: repo.open_issues_count,
        language: repo.language || '', pushed: repo.pushed_at, size: repo.size
      }
    };
  }

  function commands(full, cfg, a) {
    cfg = cfg || {};
    const dir = (cfg.cloneDir || '~/Documents/GitHub').replace(/\/+$/, '').replace(/^~/, '$HOME');
    const name = full.split('/')[1];
    const list = [];
    if (a && a.kind.isSkill) list.push({ id: 'skill', label: 'Skill → mi Claude', cmd: 'npx skills add ' + full + ' -g -y', note: 'Pégalo en la terminal. Lee antes el SKILL.md.' });
    list.push({ id: 'clone', label: 'Clonar en mi PC', cmd: 'git clone https://github.com/' + full + '.git "' + dir + '/' + name + '"', note: 'Se guarda en ' + (cfg.cloneDir || '~/Documents/GitHub').replace(/\/+$/, '') + '/' + name });
    list.push({ id: 'gh', label: 'Clonar con gh', cmd: 'gh repo clone ' + full + ' "' + dir + '/' + name + '"', note: 'Necesita GitHub CLI con sesión iniciada.' });
    if (a && a.kind.isNode) list.push({ id: 'npm', label: 'Instalar dependencias', cmd: 'cd "' + dir + '/' + name + '" && npm install', note: 'Solo tras revisar package.json y los scripts.' });
    if (a && a.kind.isPy) list.push({ id: 'py', label: 'Entorno Python', cmd: 'cd "' + dir + '/' + name + '" && python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt', note: 'Solo tras revisar los requisitos.' });
    return list;
  }

  // Lee el texto de un SKILL.md y avisa de patrones delicados. Heurístico.
  const RISKS = [
    [/curl[^|\n]*\|\s*(ba|z)?sh/i, 'Descarga y ejecuta un script (curl | sh)'],
    [/\brm\s+-rf?\b/i, 'Borra archivos (rm -r)'],
    [/\bsudo\b/i, 'Pide permisos de administrador (sudo)'],
    [/base64\s+(-d|--decode)/i, 'Decodifica contenido oculto (base64)'],
    [/\beval\b/i, 'Usa eval'],
    [/(\.ssh\b|id_rsa|\.aws\b|credentials\b|\.env\b)/i, 'Toca claves o credenciales'],
    [/\b(curl|wget)\b/i, 'Hace peticiones de red'],
    [/chmod\s+\+x/i, 'Da permisos de ejecución a archivos'],
    [/(api[_-]?key|secret|password|token)/i, 'Menciona claves o tokens']
  ];
  function scanText(text) {
    text = String(text || '');
    const fm = /^---\s*\n([\s\S]*?)\n---/.exec(text);
    const get = (k) => { const m = fm && new RegExp('^' + k + ':\\s*(.+)$', 'm').exec(fm[1]); return m ? m[1].trim().replace(/^["']|["']$/g, '') : ''; };
    const risks = RISKS.filter(([re]) => re.test(text)).map(([, l]) => l);
    return { name: get('name'), description: get('description'), risks, lines: text.split('\n').length };
  }

  function toMarkdown(full, repo, a, scan) {
    const L = ['# ' + full, '', '- Veredicto: ' + a.verdict, '- Estrellas: ' + a.facts.stars + (a.facts.language ? ' · ' + a.facts.language : ''), '- Enlace: ' + (repo.html_url || 'https://github.com/' + full), '- Revisado: ' + new Date().toISOString().slice(0, 10)];
    if (repo.description) L.push('- Descripción: ' + repo.description);
    if (a.flags.length) { L.push('', '## Avisos'); a.flags.forEach((f) => L.push('- ' + f)); }
    if (a.good.length) { L.push('', '## Bien'); a.good.forEach((g) => L.push('- ' + g)); }
    if (scan) { L.push('', '## SKILL.md', '- Nombre: ' + (scan.name || '(sin nombre)')); if (scan.description) L.push('- Dice que hace: ' + scan.description); L.push(scan.risks.length ? '- Revisar: ' + scan.risks.join('; ') : '- Sin patrones delicados detectados (léelo igualmente)'); }
    L.push('', '#devhub #github');
    return L.join('\n');
  }

  const api = { analyze, commands, scanText, toMarkdown, BAD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DevHubAnalyze = api;
})(typeof self !== 'undefined' ? self : this);
