/* SDA Studio · client model. The server owns the rules, the lifecycle, the health score and the generated files;
   this file holds a copy of the open project and reads the server's verdicts from it. No rule is implemented here. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const text = v => String(v ?? '').trim();
const slugify = s => text(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'untitled';
const day = t => new Date(t).toISOString().slice(0, 10);
const cleanList = v => (Array.isArray(v) ? v.map(text).filter(Boolean) : []);

/* ---------- catalogue: fetched once from /api/catalog ---------- */
let STAGES = [], AREAS = [], FOLDERS = [], STATUSES = [], STOP_RULES = [], GATE = [], REVIEW_CHECKS = [], CHAIN_STEPS = [], CATALOG = [];
let TYPE = {}, STAGE_NO = {}, AREA_NAME = {};
function initCatalog(c) {
  STAGES = c.stages; AREAS = c.areas; FOLDERS = c.folders; STATUSES = c.statuses; STOP_RULES = c.stopRules;
  GATE = c.gate; REVIEW_CHECKS = c.reviewChecks; CHAIN_STEPS = c.chainSteps; CATALOG = c.catalog;
  for (const t of CATALOG) { t.upstream = t.upstream || []; t.fields = t.fields || []; }
  TYPE = Object.fromEntries(CATALOG.map(t => [t.key, t]));
  STAGE_NO = Object.fromEntries(STAGES.map((s, i) => [s.name, i]));
  AREA_NAME = Object.fromEntries(AREAS.map(a => [a.key, a.name]));
}

/* ---------- the open project ---------- */
const store = { p: null, insights: null, memo: new Map(), rev: 0 };
const memo = (key, make) => { if (!store.memo.has(key)) store.memo.set(key, make()); return store.memo.get(key); };
/* Call after the local copy changes: derived lookups are rebuilt on next use. */
function changed() { store.memo.clear(); store.rev++; }
const all = () => store.p.assets;
const find = id => memo('find:' + id, () => all().find(a => a.id === id) || null);
const kids = id => memo('kids:' + id, () => all().filter(a => a.up.includes(id)));
const parents = a => a.up.map(find).filter(Boolean);
function reach(id, step) {
  const seen = new Set(), queue = [id];
  while (queue.length) for (const n of step(queue.pop())) if (!seen.has(n.id)) { seen.add(n.id); queue.push(n.id); }
  seen.delete(id);
  return [...seen].map(find).filter(Boolean);
}
const descendants = id => memo('desc:' + id, () => reach(id, kids));
const ancestors = id => memo('anc:' + id, () => reach(id, x => { const a = find(x); return a ? parents(a) : []; }));

/* ---------- reading an asset's fields ---------- */
const fieldOf = (a, key) => TYPE[a.type].fields.find(f => f.key === key);
const blankRow = field => Object.fromEntries(field.columns.map(c => [c.key, '']));
const filledRows = (f, a) => (a.f[f.key] || []).filter(r => Object.values(r).some(text));
const isBlank = (f, v) => f.kind === 'list' ? !cleanList(v).length : f.kind === 'pick' ? !(v && v.length) : f.kind === 'table' ? !(v || []).some(r => Object.values(r).some(text)) : f.kind === 'gate' || f.kind === 'checks' ? false : !text(v);
const elementNames = a => [a.f.system, ...['people', 'externals', 'containers'].flatMap(k => (a.f[k] || []).map(r => r.name))].map(text).filter(Boolean);
const participantNames = a => (a.f.participants || []).map(r => text(r.name)).filter(Boolean);
const optionsFor = (opts, a) => opts === '@elements' ? elementNames(a) : opts === '@participants' ? participantNames(a) : opts || [];
/* Used only to keep impossible choices out of the link picker; the server checks again and has the final word. */
const canLink = (a, id) => id !== a.id && !a.up.includes(id) && !!find(id) && !descendants(a.id).some(d => d.id === id);
const isLocked = a => a.status !== 'DRAFT' && a.status !== 'PROPOSED';

/* ---------- the server's verdicts ---------- */
const NO_INSIGHT = { findings: [], path: '', moves: [], outcome: null };
const insightOf = a => (store.insights && store.insights.assets[a.id]) || NO_INSIGHT;
const issuesOf = a => insightOf(a).findings;
const countOf = (a, level) => issuesOf(a).filter(i => i.level === level).length;
const allIssues = () => memo('lint:*', () => all().flatMap(a => issuesOf(a).map(issue => ({ asset: a, issue }))));
const filePath = a => insightOf(a).path;
const movesOf = a => insightOf(a).moves;
const outcomeOf = a => insightOf(a).outcome || 'INCOMPLETE';
const outcomeTone = o => /^PASS$/.test(o) ? 'ok' : /MIGRATION|HOLD|INCOMPLETE|sunset/.test(o) ? 'warn' : 'bad';
const health = () => store.insights.health;
const minimumSpec = () => store.insights.minimumSpec;
const nextActions = () => store.insights.nextActions;
const checkStages = () => store.insights.checkStages;
const chains = () => memo('chains', () => store.insights.chains.map(c => ({
  driver: find(c.driver), steps: c.steps, closed: c.closed,
  qa: c.qa.map(find).filter(Boolean), design: c.design.map(find).filter(Boolean), ff: c.ff.map(find).filter(Boolean), evidence: c.evidence.map(find).filter(Boolean),
})).filter(c => c.driver));

/* Small, escaping Markdown renderer for previews and model answers: headings, tables, lists, code, bold. */
function markdownToHtml(src) {
  const lines = String(src).split('\n'), inline = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const cells = row => row.replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
  let html = '', i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith('```')) { const body = []; i++; while (i < lines.length && !lines[i].startsWith('```')) body.push(lines[i++]); i++; html += `<pre class="code">${esc(body.join('\n'))}</pre>`; }
    else if (/^#{1,4} /.test(l)) { const n = l.match(/^#+/)[0].length; html += `<h${n + 1}>${inline(l.slice(n + 1))}</h${n + 1}>`; i++; }
    else if (l.startsWith('|')) { const rows = []; while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]); html += `<div class="scrollx"><table class="plain"><thead><tr>${cells(rows[0]).map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(2).map(r => `<tr>${cells(r).map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
    else if (/^\s*([-*]|\d+\.) /.test(l)) { const items = []; while (i < lines.length && /^\s*([-*]|\d+\.) /.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.) /, '')); html += `<ul>${items.map(x => `<li>${inline(x.replace(/^\[x\] /, '☑ ').replace(/^\[ \] /, '☐ '))}</li>`).join('')}</ul>`; }
    else { if (l.trim()) html += `<p>${inline(l)}</p>`; i++; }
  }
  return html;
}
