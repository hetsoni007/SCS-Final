/* SDA Studio · interface: chrome, views, asset sheet, palette and event wiring. State lives on the server; see core.js. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PREFS_KEY = 'sda-studio-ui';
const ui = { view: 'overview', id: null, tab: 'write', group: 'stage', filter: '', stage: null, folder: null, focus: null, checks: null, file: null, raw: false, theme: '', libOpen: false, blocked: null, welcome: true, projects: [], files: null, assetFile: null };
const VIEWS = [['overview', 'Overview'], ['trace', 'Trace'], ['checks', 'Checks'], ['export', 'Export']];
const LEVEL_NAME = { error: 'Error', warn: 'Warning', info: 'Note' };
const current = () => (ui.view === 'asset' ? find(ui.id) : null);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* ---------- small pieces ---------- */
const dot = a => `<i class="dot st-${a.status}" title="${a.status}"></i>`;
const chip = (a, extra = '') => `<button type="button" class="chip" data-do="open" data-id="${esc(a.id)}" title="${esc(a.title)}">${dot(a)}<span class="mono">${esc(a.id)}</span>${extra}</button>`;
const idChip = id => { const a = find(id); return a ? chip(a) : `<span class="chip missing mono">${esc(id)}</span>`; };
const actAttrs = act => act.open ? `data-do="open" data-id="${esc(act.open)}"` : `data-do="new" data-type="${act.create.type}" data-up="${esc((act.create.up || []).join(','))}" data-area="${act.create.area || ''}"`;
function badge(a) { const e = countOf(a, 'error'), w = countOf(a, 'warn'); return e ? `<span class="count bad" title="${plural(e, 'error')}">${e}</span>` : w ? `<span class="count warn" title="${plural(w, 'warning')}">${w}</span>` : ''; }
const row = a => `<button type="button" class="row${ui.view === 'asset' && ui.id === a.id ? ' on' : ''}" data-do="open" data-id="${esc(a.id)}">${dot(a)}<span class="rid mono">${esc(a.id)}</span><span class="rt">${esc(a.title)}</span>${a.ai && !a.ai.reviewed ? '<span class="aimark" title="AI-drafted, awaiting review">AI</span>' : ''}${badge(a)}</button>`;
const empty = msg => `<p class="muted">${msg}</p>`;
function toast(msg, action) {
  const el = $('#toast');
  ui.toastAction = action || null;
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button" data-do="toastact">${esc(action.label)}</button>` : ''}`;
  el.classList.add('show'); clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => el.classList.remove('show'), action ? 7000 : 2600);
}

/* ---------- chrome: top bar, stage rail, library ---------- */
function renderChrome() {
  const name = $('#pname');
  if (document.activeElement !== name) name.value = store.p.name;
  $('#views').innerHTML = VIEWS.map(([v, label]) => `<button type="button" class="${ui.view === v ? 'on' : ''}" data-do="go" data-view="${v}">${label}</button>`).join('');
  const h = health();
  $('#gauge').innerHTML = ringSvg(h.score, 34) + '<span>Health</span>';
  $('#gauge').setAttribute('aria-label', `Loop health ${h.score} of 100`);
  $('#gauge').title = `Loop health ${h.score} of 100`;
  $('#rail').innerHTML = `<button type="button" class="libtoggle" data-do="lib" aria-label="Show the asset library">☰ Library</button>` + STAGES.map((s, i) => {
    const n = all().filter(a => TYPE[a.type].stage === s.name).length, ms = minimumSpec().filter(m => m.stage === s.name), pct = ms.length ? ms.filter(m => m.ok).length / ms.length : 0;
    return `<button type="button" class="stage${ui.view === 'stage' && ui.stage === s.name ? ' on' : ''}" data-do="stage" data-stage="${s.name}" style="--c:var(--s${i})" title="${esc(s.hint)}"><span class="no">${i + 1}</span><span class="nm">${s.name}</span><span class="ct">${n}</span><i class="meter"><b style="width:${Math.round(pct * 100)}%"></b></i></button>`;
  }).join('<span class="then" aria-hidden="true">›</span>') + '<span class="then loop" aria-hidden="true" title="Evolve feeds the next round of requirements">↻</span>';
  $('#groupseg').innerHTML = [['stage', 'Stage'], ['folder', 'Folder'], ['status', 'Status']].map(([g, l]) => `<button type="button" class="${ui.group === g ? 'on' : ''}" data-do="group" data-group="${g}">${l}</button>`).join('');
  const picker = $('#projsel');
  if (document.activeElement !== picker) picker.innerHTML = ui.projects.map(p => `<option value="${esc(p.id)}"${p.id === store.p.id ? ' selected' : ''}>${esc(p.id === store.p.id ? store.p.name : p.name)}</option>`).join('');
  renderLibrary();
  setSaveState();
  document.body.classList.toggle('libopen', ui.libOpen);
}
function renderLibrary() {
  const tokens = ui.filter.toLowerCase().split(/\s+/).filter(Boolean);
  const list = [...all()].filter(a => tokens.every(t => (a.id + ' ' + a.title + ' ' + TYPE[a.type].name).toLowerCase().includes(t))).sort((x, y) => x.id.localeCompare(y.id));
  const groups = ui.group === 'stage' ? STAGES.map((s, i) => ({ label: `${i + 1} · ${s.name}`, attrs: `data-do="stage" data-stage="${s.name}"`, on: ui.view === 'stage' && ui.stage === s.name, color: `var(--s${i})`, items: list.filter(a => TYPE[a.type].stage === s.name) }))
    : ui.group === 'folder' ? FOLDERS.map(f => ({ label: f.key, attrs: `data-do="folder" data-folder="${f.key}"`, on: ui.view === 'folder' && ui.folder === f.key, items: list.filter(a => TYPE[a.type].folder === f.key) }))
    : STATUSES.map(s => ({ label: s, items: list.filter(a => a.status === s) })).filter(g => g.items.length);
  $('#liblist').innerHTML = groups.map(g => `<div class="group"><${g.attrs ? 'button type="button"' : 'div'} class="ghead${g.on ? ' on' : ''}" ${g.attrs || ''} ${g.color ? `style="--c:${g.color}"` : ''}><span>${esc(g.label)}</span><span class="gcount">${g.items.length}</span></${g.attrs ? 'button' : 'div'}>${g.items.map(row).join('')}</div>`).join('') || empty('No assets match.');
}

/* ---------- overview ---------- */
function overviewHtml() {
  const h = health(), ms = minimumSpec(), ch = chains(), acts = nextActions(), mix = STATUSES.map(s => [s, all().filter(a => a.status === s).length]).filter(x => x[1]);
  const bar = (label, value, weight, note) => `<div class="hbar"><div class="hlabel"><b>${label}</b><span>${Math.round(value * 100)}% · counts for ${weight}%</span></div><i class="meter big"><b style="width:${Math.round(value * 100)}%"></b></i><small>${note}</small></div>`;
  const cell = (ok, items, missing) => `<td class="${ok ? 'ok' : 'gap'}">${ok ? '<span class="tick">✓</span> ' + items.slice(0, 3).map(x => chip(x)).join(' ') + (items.length > 3 ? ` <span class="muted">+${items.length - 3}</span>` : '') : `<span class="gapmark">○</span> ${missing}`}</td>`;
  return `${ui.welcome ? `<section class="welcome"><div><b>New to Specification-Driven Architecture?</b> The guided tour explains every part of the Studio in plain words or in architect's terms.</div><div class="btns"><button type="button" class="primary" data-do="tour" data-tour="full">Take the tour</button><button type="button" data-do="dismiss">Not now</button></div></section>` : ''}
<h1>${esc(store.p.name)}</h1><p class="lede">${plural(all().length, 'asset')} across ${STAGES.length} stages. ${h.errors ? `${plural(h.errors, 'error')} ${h.errors === 1 ? 'blocks' : 'block'} promotion.` : 'No errors block promotion.'}</p>
<div class="grid2">
<section class="card" id="health"><h2>Loop health</h2><div class="healthrow">${ringSvg(h.score, 104)}<div class="hbars">${bar('Minimum specification', h.coverage, 35, `${ms.filter(x => x.ok).length} of ${ms.length} essential items exist`)}${bar('Chain closure', h.closure, 45, `${ch.filter(c => c.closed).length} of ${ch.length} drivers reach passing evidence`)}${bar('Free of errors', h.clean, 20, h.errors ? `${plural(h.errors, 'error')}; eight or more scores zero` : 'no rule errors')}</div></div>
<p class="formula">Score = 35% coverage + 45% closure + 20% freedom from errors. It measures whether the specification is complete and proven, not whether the design is good.</p></section>
<section class="card" id="next"><h2>Next best actions</h2>${acts.length ? `<ol class="actions">${acts.map(x => `<li><div><b>${esc(x.title)}</b><small>${esc(x.why)}</small></div><button type="button" class="small" ${actAttrs(x.act)}>${x.act.open ? 'Open' : 'Create'}</button></li>`).join('')}</ol>` : empty('Nothing urgent. Every driver is closed and no rule is failing.')}</section>
</div>
<section class="card" id="coverage"><h2>Minimum specification by stage</h2><div class="cover">${STAGES.map((s, i) => `<div class="covercol" style="--c:var(--s${i})"><button type="button" class="coverhead" data-do="stage" data-stage="${s.name}">${i + 1} · ${s.name}</button>${ms.filter(m => m.stage === s.name).map(m => `<button type="button" class="coveritem ${m.ok ? 'ok' : 'gap'}" ${m.ok ? `data-do="stage" data-stage="${s.name}"` : `data-do="new" data-type="${m.type}" data-up="" data-area=""`} title="${m.ok ? 'Present' : 'Missing: create it'}"><span>${m.ok ? '✓' : '○'}</span>${esc(m.label)}</button>`).join('')}</div>`).join('')}</div></section>
<section class="card" id="chains"><h2>Chain closure</h2><p class="muted">Each driver should reach a measurable scenario, a design asset, an automated check and passing evidence.</p>${ch.length ? `<div class="scrollx"><table class="plain chains"><thead><tr><th>Driver</th><th>Scenario</th><th>Design</th><th>Check</th><th>Evidence</th></tr></thead><tbody>${ch.map(c => `<tr><th>${chip(c.driver)} <span class="drvtitle">${esc(c.driver.title)}</span></th>${cell(c.steps[0], c.qa, c.qa.length ? 'no number yet' : 'no scenario')}${cell(c.steps[1], c.design, 'no design')}${cell(c.steps[2], c.ff, 'no check')}${cell(c.steps[3], c.evidence, 'no evidence')}</tr>`).join('')}</tbody></table></div>` : empty('No drivers yet. Drivers are where chains start.')}</section>
<div class="grid2">
<section class="card"><h2>Status mix</h2><div class="mix">${mix.map(([s, n]) => `<div><i class="dot st-${s}"></i><b>${n}</b><span>${s}</span></div>`).join('')}</div><p class="muted">An APPROVED asset may not depend on a DRAFT one (FF-GOV-001).</p></section>
<section class="card"><h2>Recent activity</h2>${store.p.log.length ? `<ul class="log">${store.p.log.slice(0, 7).map(e => `<li><time>${day(e.at)}</time><span>${esc(e.text)}</span>${e.id && find(e.id) ? chip(find(e.id)) : ''}</li>`).join('')}</ul>` : empty('Nothing yet.')}</section>
</div>`;
}

/* ---------- stage and folder pages ---------- */
function collectionHtml() {
  const byStage = ui.view === 'stage', i = STAGE_NO[ui.stage], folder = FOLDERS.find(f => f.key === ui.folder);
  const types = CATALOG.filter(t => (byStage ? t.stage === ui.stage : t.folder === ui.folder)), ms = byStage ? minimumSpec().filter(m => m.stage === ui.stage) : [];
  const head = byStage ? `<h1 style="--c:var(--s${i})"><span class="stagetag">Stage ${i + 1}</span> ${ui.stage}</h1><p class="lede">${esc(STAGES[i].hint)}.</p>` : `<h1><span class="mono">${esc(folder.key)}/</span> ${esc(folder.name)}</h1><p class="lede">${esc(folder.about)}</p>`;
  return `${head}${ms.length ? `<div class="msline">${ms.map(m => `<span class="${m.ok ? 'ok' : 'gap'}">${m.ok ? '✓' : '○'} ${esc(m.label)}</span>`).join('')}</div>` : ''}
<div class="types">${types.map(t => { const mine = all().filter(a => a.type === t.key); return `<section class="card type"><header><span class="prefix mono">${t.prefix}</span><h2>${esc(t.name)}</h2><button type="button" class="small" data-do="new" data-type="${t.key}" data-up="" data-area="">${t.singleton && mine.length ? 'Open' : 'New'}</button></header><p>${esc(t.about)}</p><p class="muted small">${t.upstream.length ? 'Usually follows ' + t.upstream.join(', ') : 'Starts a chain'} · saved as <code>${t.folder}/${t.sub ? t.sub + '/' : ''}*.${t.ext}</code></p>${mine.length ? `<div class="rows">${mine.map(row).join('')}</div>` : ''}</section>`; }).join('')}</div>`;
}

/* ---------- asset sheet ---------- */
function controlHtml(a, f, ro) {
  const v = a.f[f.key], id = 'f-' + f.key, dis = ro ? ' disabled' : '', k = `data-k="${f.key}"`;
  const req = f.required ? ' <em class="req">required</em>' : '';
  const group = body => `<div class="field" role="group" aria-label="${esc(f.label)}"><div class="flabel">${esc(f.label)}${req}</div>${body}</div>`;
  const yn = (i, q) => `<div class="ynrow"><span>${i + 1}. ${esc(q)}</span><span class="yn">${['yes', 'no'].map(x => `<button type="button" class="${v[i] === x ? 'on ' + x : ''}" data-do="yn" ${k} data-i="${i}" data-v="${x}" aria-pressed="${v[i] === x}"${dis}>${x === 'yes' ? 'Yes' : 'No'}</button>`).join('')}</span></div>`;
  switch (f.kind) {
    case 'text': return `<div class="field short"><label for="${id}">${esc(f.label)}${req}</label><input id="${id}" ${k} value="${esc(v)}" placeholder="${esc(f.hint || '')}"${dis}></div>`;
    case 'select': return `<div class="field short"><label for="${id}">${esc(f.label)}${req}</label><select id="${id}" ${k}${dis}><option value="">Choose…</option>${optionsFor(f.options, a).map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
    case 'long': return `<div class="field"><label for="${id}">${esc(f.label)}${req}</label><textarea id="${id}" ${k} rows="2" class="${f.mono ? 'mono' : ''}" placeholder="${esc(f.hint || '')}"${dis}>${esc(v)}</textarea></div>`;
    case 'list': return group(`<div class="items">${v.map((x, i) => `<div class="item"><input id="${id}-${i}" ${k} data-i="${i}" value="${esc(x)}" aria-label="${esc(f.label)} ${i + 1}"${dis}>${ro ? '' : `<button type="button" class="icon" data-do="delitem" ${k} data-i="${i}" aria-label="Remove item ${i + 1}">×</button>`}</div>`).join('')}</div>${ro ? (v.length ? '' : empty('None.')) : `<button type="button" class="small add" data-do="additem" ${k}>+ Add</button>`}`);
    case 'pick': return group(`<div class="picks">${f.options.map((o, i) => `<label><input type="checkbox" id="${id}-${i}" ${k} data-i="${i}"${v.includes(i) ? ' checked' : ''}${dis}><span>${esc(o)}</span></label>`).join('')}</div>`);
    case 'table': return group(`<div class="scrollx"><table class="grid"><thead><tr>${f.columns.map(c => `<th${c.width ? ` style="width:${c.width}"` : ''}>${esc(c.label)}</th>`).join('')}${ro ? '' : '<th class="x"></th>'}</tr></thead><tbody>${v.map((r, i) => `<tr>${f.columns.map(c => { const at = `id="${id}-${i}-${c.key}" ${k} data-i="${i}" data-c="${c.key}" aria-label="${esc(c.label)} row ${i + 1}"${dis}`, val = r[c.key] || ''; if (c.kind !== 'select') return `<td><input ${at} value="${esc(val)}"></td>`; const opts = optionsFor(c.options, a); return `<td><select ${at}><option value=""></option>${(opts.includes(val) || !val ? opts : [...opts, val]).map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></td>`; }).join('')}${ro ? '' : `<td class="x"><button type="button" class="icon" data-do="delrow" ${k} data-i="${i}" aria-label="Remove row ${i + 1}">×</button></td>`}</tr>`).join('')}</tbody></table></div>${ro ? '' : `<button type="button" class="small add" data-do="addrow" ${k}>+ Add row</button>`}`);
    case 'gate': { const o = outcomeOf(a); return group(`<p class="muted">Answer each question about the change. The outcome updates as you go.</p>${GATE.map((g, i) => yn(i, g.q)).join('')}<div class="outcome ${outcomeTone(o)}" id="outcome-${f.key}">Gate outcome: <b>${o}</b></div>`); }
    case 'checks': { const o = outcomeOf(a); return group(`${f.items.map((q, i) => yn(i, q)).join('')}<div class="outcome ${outcomeTone(o)}" id="outcome-${f.key}">Review outcome: <b>${o}</b></div>`); }
  }
  return '';
}
function formHtml(a, ro) {
  let html = '', shorts = [];
  const flush = () => { if (shorts.length) { html += `<div class="shorts">${shorts.join('')}</div>`; shorts = []; } };
  for (const f of TYPE[a.type].fields) {
    if (f.kind === 'text' || f.kind === 'select') shorts.push(controlHtml(a, f, ro));
    else { flush(); html += controlHtml(a, f, ro); }
  }
  flush();
  return html;
}
function lifecycleHtml(a) {
  const steps = ['DRAFT', 'PROPOSED', 'APPROVED'], at = steps.indexOf(a.status), ended = at < 0;
  const others = all().filter(x => x.type === a.type && x.id !== a.id);
  const label = { PROPOSED: 'Propose for review', APPROVED: 'Approve', DRAFT: a.status === 'APPROVED' ? 'Reopen as draft' : 'Back to draft' };
  let controls = movesOf(a).filter(to => label[to]).map(to => `<button type="button" class="${to === 'DRAFT' ? '' : 'primary'}" data-do="move" data-to="${to}">${label[to]}</button>`).join('');
  if (a.status === 'APPROVED') controls += `<div class="endform"><label for="lc-by">Replaced by</label><select id="lc-by"><option value="">Choose an asset…</option>${others.map(x => `<option value="${esc(x.id)}">${esc(x.id + ' ' + x.title)}</option>`).join('')}</select><button type="button" data-do="move" data-to="SUPERSEDED">Supersede</button></div><div class="endform"><label for="lc-reason">Reason for retiring</label><input id="lc-reason" placeholder="Why it no longer applies"><button type="button" data-do="move" data-to="RETIRED">Retire</button></div>`;
  const blocked = ui.blocked && ui.blocked.id === a.id ? `<div class="blocked" role="alert"><b>Cannot move to ${ui.blocked.to} yet</b><ul>${ui.blocked.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>` : '';
  return `<section class="mcard" id="lifecycle"><h3>Lifecycle</h3><ol class="track">${steps.map((s, i) => `<li class="${!ended && i < at ? 'done' : ''}${i === at ? ' now' : ''}">${s}</li>`).join('')}</ol>${ended ? `<p class="ended"><span class="stamp st-${a.status}">${a.status}</span> ${a.status === 'SUPERSEDED' ? 'by ' + idChip(a.by) : esc(a.reason || '')}</p>` : ''}<div class="lcbtns">${controls}</div>${blocked}</section>`;
}
function marginHtml(a) {
  const t = TYPE[a.type], ro = isLocked(a), list = issuesOf(a), order = { error: 0, warn: 1, info: 2 };
  const follow = CATALOG.filter(x => x.upstream.includes(t.prefix)).slice(0, 7);
  const candidates = all().filter(x => canLink(a, x.id)).sort((x, y) => (t.upstream.includes(TYPE[y.type].prefix) - t.upstream.includes(TYPE[x.type].prefix)) || x.id.localeCompare(y.id));
  const ai = a.ai ? `<section class="mcard aibox ${a.ai.reviewed ? 'done' : ''}" id="aiprov"><h3>AI provenance</h3>${a.ai.reviewed ? '<p>AI-drafted, then reviewed by a person.</p>' : '<p>AI-drafted. It cannot be proposed or approved until a person reviews it.</p><button type="button" class="primary" data-do="reviewed">Mark as reviewed</button>'}</section>` : '';
  return `${lifecycleHtml(a)}${ai}
<section class="mcard" id="issues"><h3>Rules <span class="muted">${list.length ? plural(list.length, 'finding') : 'all clear'}</span></h3>${list.length ? `<ul class="issues">${[...list].sort((x, y) => order[x.level] - order[y.level]).map(i => `<li class="${i.level}"><span class="lvl">${LEVEL_NAME[i.level]}</span><code>${i.code}</code><p>${esc(i.msg)}</p>${i.fix ? `<button type="button" class="small" ${actAttrs(i.fix)}>${esc(i.fix.label)}</button>` : ''}</li>`).join('')}</ul>` : '<p class="clear">✓ This asset passes every rule.</p>'}</section>
<section class="mcard" id="links"><h3>Links</h3><div class="flabel">Upstream: what this answers to</div><div class="chips">${a.up.length ? a.up.map(u => `<span class="linked">${idChip(u)}${ro ? '' : `<button type="button" class="icon" data-do="unlink" data-id="${esc(u)}" aria-label="Remove link to ${esc(u)}">×</button>`}</span>`).join('') : '<span class="muted">None yet</span>'}</div>
${ro ? '' : `<select id="addup" aria-label="Add an upstream asset"><option value="">+ Link an upstream asset…</option>${candidates.map(x => `<option value="${esc(x.id)}">${esc(x.id + ' · ' + clip(x.title, 40))}</option>`).join('')}</select>`}
<div class="flabel">Downstream: what depends on this</div><div class="chips">${kids(a.id).length ? kids(a.id).map(x => chip(x)).join('') : '<span class="muted">Nothing yet</span>'}</div>
${follow.length ? `<div class="flabel">Usually followed by</div><div class="chips">${follow.map(x => `<button type="button" class="small" data-do="new" data-type="${x.key}" data-up="${esc(a.id)}" data-area="${a.area || ''}">+ ${esc(x.name)}</button>`).join('')}</div>` : ''}</section>
<section class="mcard"><h3>Record</h3><p class="muted">Created ${day(a.created)} · updated ${day(a.updated)}</p><button type="button" class="danger small" data-do="delete">Delete this asset</button></section>`;
}
function lineageHtml(a) {
  const list = (title, items, none) => `<section><h3>${title} <span class="muted">${items.length}</span></h3>${items.length ? `<div class="rows">${[...items].sort((x, y) => STAGE_NO[TYPE[x.type].stage] - STAGE_NO[TYPE[y.type].stage] || x.id.localeCompare(y.id)).map(row).join('')}</div>` : empty(none)}</section>`;
  return `<div class="lineage">${list('Depends on', ancestors(a.id), 'This asset starts a chain.')}${list('Depended on by', descendants(a.id), 'Nothing depends on this yet.')}</div><button type="button" data-do="showtrace">Show in the trace graph</button>`;
}
function filePanel(path, body) {
  if (body == null) return `<div class="filebar"><code>${esc(path)}</code></div><p class="muted">Generating the file…</p>`;
  const md = path.endsWith('.md');
  return `<div class="filebar"><code>${esc(path)}</code><span class="grow"></span>${md ? `<button type="button" class="small" data-do="raw">${ui.raw ? 'Rendered' : 'Raw'}</button>` : ''}<button type="button" class="small" data-do="copyfile">Copy</button><button type="button" class="small primary" data-do="savefile">Download</button></div><div class="preview">${md && !ui.raw ? markdownToHtml(body) : `<pre class="code">${esc(body)}</pre>`}</div>`;
}
function assetHtml() {
  const a = find(ui.id);
  if (!a) return `<h1>Not found</h1>${empty('That asset no longer exists.')}`;
  const t = TYPE[a.type], ro = isLocked(a), si = STAGE_NO[t.stage], hasDiagram = a.type === 'c4' || a.type === 'dyn';
  const tabs = [['write', 'Write'], ...(hasDiagram ? [['diagram', 'Diagram']] : []), ['file', 'File'], ['lineage', 'Lineage']];
  if (!tabs.some(x => x[0] === ui.tab)) ui.tab = 'write';
  const body = ui.tab === 'write' ? `${ro ? `<div class="notice">This asset is ${a.status} and read-only. ${a.status === 'APPROVED' ? 'Reopen it as a draft to change it; approved contracts should change through a CHG record.' : ''}</div>` : ''}<div id="form">${formHtml(a, ro)}</div>`
    : ui.tab === 'diagram' ? `<div class="scrollx diagram">${a.type === 'c4' ? c4Svg(a) : sequenceSvg(a)}</div><p class="muted">Drawn from the tables on the Write tab. The File tab holds the ${a.type === 'c4' ? 'Structurizr DSL' : 'Mermaid source'}.</p>`
    : ui.tab === 'file' ? filePanel(filePath(a), assetFileText(a)) : lineageHtml(a);
  return `<div class="assetwrap"><article class="sheet" id="sheet">
<header class="titleblock" id="titleblock" style="--c:var(--s${si})">
<div class="tb id"><span class="tl">${esc(t.name)}</span><b class="mono">${esc(a.id)}</b></div>
<div class="tb title"><label class="tl" for="f-title">Title</label><input id="f-title" data-meta="title" value="${esc(a.title)}"${ro ? ' disabled' : ''}></div>
<div class="tb"><span class="tl">Stage</span><button type="button" class="stagelink" data-do="stage" data-stage="${t.stage}">${si + 1} · ${t.stage}</button></div>
<div class="tb"><label class="tl" for="f-owner">Owner</label><input id="f-owner" data-meta="owner" value="${esc(a.owner)}" placeholder="Role or name"${ro ? ' disabled' : ''}></div>
<div class="tb"><span class="tl">Status</span><span class="stamp st-${a.status}" id="tb-status">${a.status}</span></div>
<div class="tb path"><span class="tl">File</span><code id="tb-path">${esc(filePath(a))}</code></div>
</header>
<p class="about">${esc(t.about)}</p>
<div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${ui.tab === k}" class="${ui.tab === k ? 'on' : ''}" data-do="tab" data-tab="${k}">${l}</button>`).join('')}</div>
<div class="panel">${body}</div></article>
<aside class="margin" id="margin" aria-label="Lifecycle, rules and links">${marginHtml(a)}</aside></div>`;
}

/* ---------- trace, checks, export ---------- */
function traceHtml() {
  const f = ui.focus && find(ui.focus);
  return `<h1>Trace graph</h1><p class="lede">Every asset by stage, linked from what it answers to. Select a node to light up everything it depends on and everything that depends on it.</p>
<div class="tracebar">${f ? `<span>Focused on</span>${chip(f)}<span class="muted">${ancestors(f.id).length} upstream · ${descendants(f.id).length} downstream</span><button type="button" class="small primary" data-do="open" data-id="${esc(f.id)}">Open</button><button type="button" class="small" data-do="focus" data-id="">Clear</button>` : '<span class="muted">Nothing focused.</span>'}<span class="grow"></span><span class="legend"><i class="dot st-DRAFT"></i>Draft <i class="dot st-PROPOSED"></i>Proposed <i class="dot st-APPROVED"></i>Approved <i class="dot errdot"></i>Has errors</span></div>
<div class="scrollx card" id="trace">${all().length ? traceSvg(ui.focus) : empty('No assets yet.')}</div>`;
}
function checksHtml() {
  const c = ui.checks, stages = c ? c.stages : checkStages(), done = c && !c.running;
  const bad = done ? c.stages.filter(s => s.state === 'bad').length : 0, warn = done ? c.stages.filter(s => s.state === 'warn').length : 0;
  return `<h1>Checks</h1><p class="lede">The rules a build pipeline would enforce on the generated repository, run against your assets in seven stages.</p>
<button type="button" class="primary" data-do="runchecks"${c && c.running ? ' disabled' : ''}>${c && c.running ? 'Running…' : c ? 'Run again' : 'Run all checks'}</button>
${done ? `<div class="outcome ${bad ? 'bad' : warn ? 'warn' : 'ok'}">${bad ? `Failed: ${plural(bad, 'stage')} with errors. Fix them before approving anything.` : warn ? 'Passed with warnings.' : 'All checks passed.'}</div>` : ''}
<ol class="pipeline" id="pipeline">${stages.map((s, i) => { const shown = c && i < c.shown, running = c && c.running && i === c.shown; return `<li class="${shown ? s.state : running ? 'running' : 'idle'}"><div class="phead"><span class="pmark">${shown ? (s.state === 'ok' ? '✓' : s.state === 'bad' ? '✕' : '!') : i + 1}</span><div><b>${esc(s.name)}</b><small>${esc(s.about)}</small></div><span class="presult">${shown ? (s.items.length ? plural(s.items.length, 'finding') : 'clean') : running ? 'checking…' : ''}</span></div>${shown && s.items.length ? `<ul class="findings">${s.items.slice(0, 12).map(x => `<li>${idChip(x.id)}<span class="lvl ${x.level}">${LEVEL_NAME[x.level]}</span><span>${esc(x.msg)}</span></li>`).join('')}${s.items.length > 12 ? `<li class="muted">and ${s.items.length - 12} more</li>` : ''}</ul>` : ''}</li>`; }).join('')}</ol>`;
}
function exportHtml() {
  const bar = `<div class="exportbar"><button type="button" data-do="bundle">Download bundle (.md)</button><button type="button" data-do="savejson">Download project (.json)</button><label class="filebtn">Open a project file<input type="file" id="importfile" accept=".json,application/json"></label><span class="grow"></span><button type="button" class="danger" data-do="delproject">Delete this project</button></div>`;
  const files = ui.files;
  if (!files) { loadFiles(); return `<h1>Export</h1><p class="lede">The server is generating the repository files for this project.</p>${bar}<p class="muted" id="files">Generating files…</p>`; }
  if (!files.some(f => f.path === ui.file)) ui.file = files[0].path;
  const sel = files.find(f => f.path === ui.file), dirs = {};
  for (const f of files) { const d = f.path.includes('/') ? f.path.slice(0, f.path.indexOf('/')) : '.'; (dirs[d] = dirs[d] || []).push(f); }
  return `<h1>Export</h1><p class="lede">${files.length} files generated from your assets, laid out as a repository. Download them one at a time, or take everything as one Markdown bundle or one project file. Nothing is zipped.</p>
${bar}
<div class="exportgrid"><nav class="card files" id="files" aria-label="Generated files">${Object.keys(dirs).sort().map(d => `<div class="fdir mono">${d === '.' ? '/' : esc(d) + '/'}</div>${dirs[d].map(f => `<button type="button" class="frow${f.path === ui.file ? ' on' : ''}" data-do="file" data-path="${esc(f.path)}" title="${esc(f.path)}">${esc(f.path.slice(f.path.indexOf('/') + 1))}</button>`).join('')}`).join('')}</nav>
<section class="card filepane">${filePanel(sel.path, sel.text)}</section></div>`;
}

/* ---------- render ---------- */
const VIEW_HTML = { overview: overviewHtml, stage: collectionHtml, folder: collectionHtml, asset: assetHtml, trace: traceHtml, checks: checksHtml, export: exportHtml };
function autosize(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; }
function renderMain() { $('#main').innerHTML = VIEW_HTML[ui.view](); $$('#main textarea').forEach(autosize); }
function render() { renderChrome(); renderMain(); renderCopilot(); }
/* Re-render without losing the caret: used after structural edits inside the form. */
function rerender(focusSel) {
  const el = document.activeElement, sel = focusSel || (el && el.id && $('#main').contains(el) ? '#' + CSS.escape(el.id) : null);
  render();
  const again = sel && $(sel);
  if (again) again.focus();
}
function go(view, extra = {}) { Object.assign(ui, { view, blocked: null, libOpen: false }, extra); render(); $('#main').scrollTop = 0; window.scrollTo(0, 0); }
const openAsset = (id, tab = 'write') => go('asset', { id, tab });
/* After an edit to the open asset: refresh what the server's verdict changes, and leave the form and the caret alone. */
function refreshAfterEdit(a) {
  renderChrome();
  const m = $('#margin'); if (m) m.innerHTML = marginHtml(a);
  const p = $('#tb-path'); if (p) p.textContent = filePath(a);
  for (const f of TYPE[a.type].fields) {
    const el = (f.kind === 'gate' || f.kind === 'checks') && $('#outcome-' + f.key);
    if (!el) continue;
    const o = outcomeOf(a);
    el.className = 'outcome ' + outcomeTone(o);
    el.innerHTML = `${f.kind === 'gate' ? 'Gate' : 'Review'} outcome: <b>${esc(o)}</b>`;
  }
}

/* ---------- talking to the server ---------- */
const projectUrl = () => '/projects/' + store.p.id;
const assetUrl = id => `${projectUrl()}/assets/${encodeURIComponent(id)}`;
/* Every change the server makes comes back as: the assets that changed, the IDs that went away, and fresh insights.
   keepLocal names the asset being typed into: its text stays as typed, only what the server decides is taken. */
function applyChange(r, keepLocal) {
  for (const a of r.changed) {
    const i = all().findIndex(x => x.id === a.id);
    if (i < 0) all().push(a);
    else if (a.id === keepLocal) Object.assign(all()[i], { version: a.version, updated: a.updated, status: a.status, ai: a.ai });
    else all()[i] = a;
  }
  for (const id of r.removed) { const i = all().findIndex(x => x.id === id); if (i >= 0) all().splice(i, 1); }
  store.insights = r.insights;
  if (r.log) store.p.log = r.log;
  ui.files = null;
  changed();
}
function showProject(s, msg, keepView) {
  store.p = { id: s.project.id, name: s.project.name, seeded: s.project.seeded, assets: s.assets, log: s.log };
  store.insights = s.insights;
  changed();
  Object.assign(ui, { files: null, assetFile: null, checks: null, blocked: null });
  if (!keepView) Object.assign(ui, { view: 'overview', id: null, focus: null, file: null });
  else if (ui.view === 'asset' && !find(ui.id)) Object.assign(ui, { view: 'overview', id: null });
  savePrefs(); render();
  if (msg) toast(msg);
}
async function refreshProjects() { ui.projects = await api.get('/projects'); }
async function openProject(id, msg) { await settleAll(); showProject(await api.get('/projects/' + id), msg); }
async function reloadProject() { try { pending.clear(); showProject(await api.get(projectUrl()), null, true); } catch (e) { toast(e.message); } }
function fail(e) {
  toast((e && e.message) || 'Something went wrong.');
  if (e && (e.status === 404 || e.status === 409) && store.p) reloadProject();
}

/* Edits are saved a moment after typing stops, one request per asset at a time, each carrying the version it was based on. */
const pending = new Map();
function setSaveState() {
  const el = $('#savestate'), busy = [...pending.values()].some(s => s.patch || s.busy);
  el.textContent = ui.offline ? 'Not saved: the server cannot be reached' : busy ? 'Saving…' : ui.savedOnce ? 'Saved' : '';
  el.classList.toggle('bad', !!ui.offline);
}
const mergePatch = (older, newer) => ({ ...older, ...(newer || {}), ...(older.fields || (newer && newer.fields) ? { fields: { ...(older.fields || {}), ...((newer && newer.fields) || {}) } } : {}) });
function queueSave(a, patch, delay = 450) {
  let s = pending.get(a.id);
  if (!s) pending.set(a.id, s = { patch: null, timer: 0, busy: null });
  s.patch = mergePatch(s.patch || {}, patch);
  clearTimeout(s.timer);
  s.timer = setTimeout(() => flush(a.id), delay);
  setSaveState();
}
async function flush(id) {
  const s = pending.get(id);
  if (!s) return;
  clearTimeout(s.timer);
  while (s.busy) await s.busy;
  const a = find(id);
  if (!s.patch || !a) { s.patch = null; setSaveState(); return; }
  const patch = s.patch;
  s.patch = null;
  s.busy = (async () => {
    try {
      applyChange(await api.patch(assetUrl(id), { ...patch, version: a.version }), id);
      ui.offline = false; ui.savedOnce = true;
      const open = current();
      if (open && open.id === id) refreshAfterEdit(open); else renderChrome();
    } catch (e) {
      if (e.status === 0) {
        /* Keep the edit and try again shortly: nothing typed is lost while the tab stays open. */
        s.patch = mergePatch(patch, s.patch); ui.offline = true;
        s.timer = setTimeout(() => flush(id), 4000);
      } else {
        toast(e.status === 409 ? `${id} was changed elsewhere. The latest version is shown; your last edit was not saved.` : e.message);
        await reloadProject();
      }
    }
  })();
  await s.busy;
  s.busy = null;
  setSaveState();
  if (s.patch && !ui.offline) return flush(id);
}
/* Push pending edits before another operation on the same asset, so the server judges what the person sees. */
const settle = flush;
const settleAll = () => Promise.all([...pending.keys()].map(flush));

async function newAsset(type, o = {}) {
  const t = TYPE[type], existing = t.singleton && all().find(a => a.type === type);
  if (existing) { closePalette(); openAsset(existing.id); toast(`A project has one ${t.prefix}; opened it.`); return existing; }
  if (t.area && !o.area) { openPalette('area', { type, up: o.up || [] }); return null; }
  const r = await api.post(projectUrl() + '/assets', { type, area: o.area, up: o.up || [], title: o.title, fields: o.fields, ai: !!o.ai });
  applyChange(r);
  const a = find(r.changed[0].id);
  closePalette(); openAsset(a.id); toast('Created ' + a.id);
  const first = $('#f-title'); if (first) { first.focus(); first.select(); }
  return a;
}

/* ---------- files ---------- */
function saveFile(name, body) {
  try { const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([body], { type: 'text/plain' })); link.download = name; document.body.appendChild(link); link.click(); link.remove(); toast('Downloaded ' + name); }
  catch (e) { toast('Download is not available here. Use Copy instead.'); }
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('Copied'); }
  catch (e) { const x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); toast('Copied'); } catch (_) { toast('Copy is not available here'); } x.remove(); }
}
/* The generated file for the open asset. Returns null while the server is producing it, then redraws the tab. */
function assetFileText(a) {
  const key = a.id + '@' + store.rev;
  if (ui.assetFile && ui.assetFile.key === key) return ui.assetFile.text;
  if (!ui.assetFile || ui.assetFile.loading !== a.id) {
    ui.assetFile = { loading: a.id };
    settle(a.id).then(() => api.get(assetUrl(a.id) + '/file')).then(f => {
      ui.assetFile = { key: a.id + '@' + store.rev, text: f.text };
      if (ui.view === 'asset' && ui.id === a.id && ui.tab === 'file') renderMain();
    }).catch(e => { ui.assetFile = null; fail(e); });
  }
  return null;
}
function loadFiles() {
  if (ui.filesLoading) return;
  ui.filesLoading = true;
  const rev = store.rev;
  settleAll().then(() => api.get(projectUrl() + '/files')).then(files => {
    ui.filesLoading = false;
    if (rev !== store.rev) { if (ui.view === 'export') loadFiles(); return; }
    ui.files = files;
    if (ui.view === 'export') renderMain();
  }).catch(e => { ui.filesLoading = false; fail(e); });
}
const shownFile = () => {
  const a = current();
  if (a) return ui.assetFile && ui.assetFile.text != null ? { path: filePath(a), text: ui.assetFile.text } : null;
  return (ui.files || []).find(f => f.path === ui.file) || null;
};
const baseName = p => p.slice(p.lastIndexOf('/') + 1);
async function importProject(src) {
  let raw;
  try { raw = JSON.parse(src); } catch (e) { toast('That file is not JSON.'); return; }
  await settleAll();
  const s = await api.post('/projects/import', raw);
  await refreshProjects();
  showProject(s, `Opened “${s.project.name}” as a new project`);
}
async function deleteProject() {
  pending.clear();
  await api.del(projectUrl());
  await refreshProjects();
  if (ui.projects.length) return openProject(ui.projects[0].id, 'Project deleted');
  const s = await api.post('/projects', { name: 'New system' });
  await refreshProjects();
  showProject(s, 'Project deleted. Started a blank one.');
}

/* ---------- command palette ---------- */
const pal = { open: false, mode: 'all', q: '', sel: 0, pending: null, items: [] };
function paletteItems() {
  if (pal.mode === 'area') return AREAS.filter(ar => (ar.name + ' ' + ar.key).toLowerCase().includes(pal.q.toLowerCase().trim())).map(ar => ({ label: ar.name, hint: `${TYPE[pal.pending.type].prefix}-${ar.key}`, kind: 'Area', run: () => newAsset(pal.pending.type, { up: pal.pending.up, area: ar.key }) }));
  let q = pal.q.toLowerCase().trim(), onlyNew = pal.mode === 'new';
  if (q.startsWith('new ')) { onlyNew = true; q = q.slice(4); }
  const tokens = q.split(/\s+/).filter(Boolean), hit = s => tokens.every(t => s.toLowerCase().includes(t));
  const types = CATALOG.filter(t => hit(`${t.prefix} ${t.name} ${t.stage} ${t.about}`)).map(t => ({ label: 'New ' + t.name, hint: `${t.prefix} · ${t.stage}`, kind: 'Create', run: () => newAsset(t.key) }));
  if (onlyNew) return types;
  const found = all().filter(a => hit(`${a.id} ${a.title} ${TYPE[a.type].name} ${a.owner}`)).slice(0, tokens.length ? 12 : 6).map(a => ({ label: `${a.id}  ${a.title}`, hint: `${TYPE[a.type].name} · ${a.status}`, kind: 'Open', run: () => { closePalette(); openAsset(a.id); } }));
  const commands = [
    ...VIEWS.map(([v, l]) => ['Go to ' + l, () => go(v)]),
    ['Open the AI copilot', () => openCopilot()], ['Copilot settings', () => openCopilot('settings')],
    ['Browse the tours', () => openTourMenu()], ['Start the full guided tour', () => startTour('full')],
    ['Add a copy of the sample project', () => ACTIONS.sample()], ['Start a blank project', () => ACTIONS.blank()],
    ...ui.projects.filter(p => p.id !== store.p.id).map(p => ['Switch to project: ' + p.name, () => openProject(p.id)]),
    ['Switch between light and dark', () => toggleTheme()],
  ].filter(c => hit(c[0])).map(([label, fn]) => ({ label, hint: '', kind: 'Command', run: () => { closePalette(); return fn(); } }));
  return tokens.length ? [...found, ...types.slice(0, 8), ...commands] : [...commands.slice(0, 4), ...found, ...types.slice(0, 5)];
}
function renderPalette() {
  const box = $('#palette');
  box.classList.toggle('show', pal.open);
  if (!pal.open) { box.innerHTML = ''; return; }
  pal.items = paletteItems(); pal.sel = Math.min(pal.sel, Math.max(0, pal.items.length - 1));
  const list = pal.items.map((it, i) => `<button type="button" class="pitem${i === pal.sel ? ' on' : ''}" data-do="palrun" data-i="${i}"><span class="pkind">${it.kind}</span><span class="plabel">${esc(it.label)}</span><span class="phint">${esc(it.hint)}</span></button>`).join('') || empty('No match. Try a type name such as “decision” or an ID such as “ADR-001”.');
  if (!$('#palq')) box.innerHTML = `<div class="palbox" role="dialog" aria-label="Search or create"><input id="palq" autocomplete="off" spellcheck="false"><div id="pallist"></div><div class="palfoot"><kbd>↑</kbd><kbd>↓</kbd> move · <kbd>Enter</kbd> choose · <kbd>Esc</kbd> close</div></div>`;
  const input = $('#palq');
  input.placeholder = pal.mode === 'area' ? `Which quality area is this ${TYPE[pal.pending.type].name.toLowerCase()} about?` : pal.mode === 'new' ? 'What do you want to create?' : 'Search assets, create a type, or run a command';
  $('#pallist').innerHTML = list;
  if (document.activeElement !== input) input.focus();
}
function openPalette(mode = 'all', pending = null) { Object.assign(pal, { open: true, mode, pending, q: '', sel: 0 }); const i = $('#palq'); if (i) i.value = ''; renderPalette(); }
function closePalette() { if (pal.open) { pal.open = false; renderPalette(); } }

/* ---------- theme and preferences (the only things kept in the browser) ---------- */
function toggleTheme() {
  const root = document.documentElement, dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  ui.theme = dark ? 'light' : 'dark'; root.dataset.theme = ui.theme; savePrefs();
}
function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: ui.theme, welcome: ui.welcome, group: ui.group, projectId: store.p ? store.p.id : null })); } catch (e) { /* preferences are optional */ } }
function loadPrefs() { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || 'null') || {}; } catch (e) { return {}; } }

/* ---------- actions ---------- */
const ACTIONS = {
  go: el => go(el.dataset.view),
  open: el => { closePalette(); openAsset(el.dataset.id); },
  stage: el => go('stage', { stage: el.dataset.stage }),
  folder: el => go('folder', { folder: el.dataset.folder }),
  group: el => { ui.group = el.dataset.group; savePrefs(); renderChrome(); },
  lib: () => { ui.libOpen = !ui.libOpen; renderChrome(); },
  new: el => newAsset(el.dataset.type, { up: (el.dataset.up || '').split(',').filter(Boolean), area: el.dataset.area || undefined }),
  create: () => openPalette('new'),
  palette: () => openPalette(),
  palrun: el => pal.items[+el.dataset.i].run(),
  tab: el => { ui.tab = el.dataset.tab; renderMain(); },
  dismiss: () => { ui.welcome = false; savePrefs(); renderMain(); },
  theme: toggleTheme,
  retry: () => start(),
  toastact: () => { const act = ui.toastAction; $('#toast').classList.remove('show'); return act && act.run(); },
  sample: async () => { await settleAll(); const s = await api.post('/projects/sample'); await refreshProjects(); showProject(s, 'Added a copy of the sample project'); },
  blank: async () => { await settleAll(); const s = await api.post('/projects', { name: 'New system' }); await refreshProjects(); showProject(s, 'Started a blank project'); },
  delproject: () => toast(`Delete “${store.p.name}” and everything in it?`, { label: 'Delete', run: deleteProject }),
  move: async el => {
    const a = current(), to = el.dataset.to, by = ($('#lc-by') || {}).value || null, reason = ($('#lc-reason') || {}).value || null;
    await settle(a.id);
    try { applyChange(await api.post(assetUrl(a.id) + '/move', { to, by, reason })); ui.blocked = null; toast(`${a.id} is now ${to}`); }
    catch (e) {
      /* 422 with a list of blockers is the rules saying "not yet", not a failure. */
      if (e.status !== 422 || !e.problem.blockers) throw e;
      ui.blocked = { id: a.id, to, why: e.problem.blockers }; toast(`${a.id} cannot move to ${to} yet`);
    }
    render();
  },
  reviewed: async () => { const a = current(); await settle(a.id); applyChange(await api.post(assetUrl(a.id) + '/reviewed')); render(); toast('Marked as reviewed'); },
  unlink: el => { const a = current(); a.up = a.up.filter(u => u !== el.dataset.id); changed(); refreshAfterEdit(a); queueSave(a, { up: [...a.up] }, 0); },
  additem: el => { const a = current(), k = el.dataset.k; a.f[k].push(''); rerender(`#f-${k}-${a.f[k].length - 1}`); },
  delitem: el => { const a = current(), k = el.dataset.k; a.f[k].splice(+el.dataset.i, 1); rerender(); queueSave(a, { fields: { [k]: a.f[k] } }); },
  addrow: el => { const a = current(), k = el.dataset.k, f = fieldOf(a, k); a.f[k].push(blankRow(f)); rerender(`#f-${k}-${a.f[k].length - 1}-${f.columns[0].key}`); },
  delrow: el => { const a = current(), k = el.dataset.k; a.f[k].splice(+el.dataset.i, 1); rerender(); queueSave(a, { fields: { [k]: a.f[k] } }); },
  yn: el => { const a = current(), k = el.dataset.k, g = a.f[k], i = el.dataset.i; if (g[i] === el.dataset.v) delete g[i]; else g[i] = el.dataset.v; rerender(); queueSave(a, { fields: { [k]: g } }, 0); },
  delete: async () => {
    const a = current();
    await settle(a.id);
    applyChange(await api.del(assetUrl(a.id)));
    go('overview');
    toast('Deleted ' + a.id, { label: 'Undo', run: async () => { applyChange(await api.post(assetUrl(a.id) + '/restore')); openAsset(a.id); } });
  },
  showtrace: () => go('trace', { focus: ui.id }),
  focus: el => { ui.focus = el.dataset.id || null; renderMain(); },
  runchecks: async () => {
    await settleAll();
    ui.checks = { stages: checkStages(), shown: 0, running: true }; renderMain();
    for (let i = 1; i <= ui.checks.stages.length; i++) { await new Promise(r => setTimeout(r, 320)); if (!ui.checks) return; ui.checks.shown = i; if (ui.view === 'checks') renderMain(); }
    ui.checks.running = false; if (ui.view === 'checks') renderMain();
  },
  file: el => { ui.file = el.dataset.path; renderMain(); },
  raw: () => { ui.raw = !ui.raw; renderMain(); },
  copyfile: () => { const f = shownFile(); return f && copyText(f.text); },
  savefile: () => { const f = shownFile(); if (f) saveFile(baseName(f.path), f.text); },
  bundle: async () => { await settleAll(); const f = await api.get(projectUrl() + '/bundle'); saveFile(f.path, f.text); },
  savejson: async () => { await settleAll(); saveFile(slugify(store.p.name) + '.sda.json', JSON.stringify(await api.get(projectUrl() + '/export'), null, 1)); },
};

function bindEvents() {
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-do]');
    if (el && ACTIONS[el.dataset.do]) {
      if (el.disabled || (!store.p && el.dataset.do !== 'retry')) return;
      try { const out = ACTIONS[el.dataset.do](el, e); if (out && typeof out.catch === 'function') out.catch(fail); } catch (err) { fail(err); }
      return;
    }
    if (e.target.id === 'palette') closePalette();
    if (e.target.id === 'scrim') { ui.libOpen = false; renderChrome(); }
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (!store.p) return;
    if (el.id === 'pname') {
      store.p.name = el.value || 'Untitled system';
      clearTimeout(ui.renameTimer);
      ui.renameTimer = setTimeout(() => api.patch(projectUrl(), { name: store.p.name }).then(refreshProjects).then(renderChrome).catch(fail), 600);
      return;
    }
    if (el.id === 'libfilter') { ui.filter = el.value; renderLibrary(); return; }
    if (el.id === 'palq') { pal.q = el.value; pal.sel = 0; renderPalette(); return; }
    const a = current();
    if (!a || !el.closest('#sheet')) return;
    if (el.dataset.meta) { a[el.dataset.meta] = el.value; queueSave(a, { [el.dataset.meta]: el.value }); if (el.dataset.meta === 'title') renderLibrary(); }
    else if (el.dataset.k) {
      const k = el.dataset.k, f = fieldOf(a, k);
      if (f.kind === 'table') a.f[k][+el.dataset.i][el.dataset.c] = el.value;
      else if (f.kind === 'list') a.f[k][+el.dataset.i] = el.value;
      else if (f.kind === 'pick') { const i = +el.dataset.i; a.f[k] = el.checked ? [...new Set([...a.f[k], i])].sort((x, y) => x - y) : a.f[k].filter(x => x !== i); }
      else a.f[k] = el.value;
      queueSave(a, { fields: { [k]: a.f[k] } });
    } else return;
    if (el.tagName === 'TEXTAREA') autosize(el);
  });
  document.addEventListener('change', e => {
    const el = e.target, a = current();
    if (!store.p) return;
    if (el.id === 'projsel') { openProject(el.value).catch(fail); return; }
    if (el.id === 'importfile' && el.files[0]) { el.files[0].text().then(importProject).catch(fail); return; }
    if (el.id === 'addup' && a && el.value && canLink(a, el.value)) { a.up.push(el.value); changed(); refreshAfterEdit(a); queueSave(a, { up: [...a.up] }, 0); return; }
    /* Names typed into a C4 or sequence table feed the From and To menus, so redraw once the edit is committed. */
    if (a && (a.type === 'c4' || a.type === 'dyn') && el.closest('#form') && el.tagName === 'INPUT') setTimeout(() => { if (current() === a) rerender(); }, 0);
  });
  document.addEventListener('keydown', e => {
    if (!store.p) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? closePalette() : openPalette(); return; }
    if (pal.open) {
      if (e.key === 'Escape') closePalette();
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pal.sel = (pal.sel + (e.key === 'ArrowDown' ? 1 : -1) + pal.items.length) % Math.max(1, pal.items.length); renderPalette(); const on = $('#pallist .on'); if (on) on.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter' && pal.items[pal.sel]) { e.preventDefault(); Promise.resolve().then(() => pal.items[pal.sel].run()).catch(fail); }
      return;
    }
    const el = e.target;
    if (e.key === 'Enter' && el.dataset && el.dataset.k && el.dataset.i != null && !el.dataset.c && el.type !== 'checkbox' && el.closest('.items')) { e.preventDefault(); const a = current(), k = el.dataset.k, at = +el.dataset.i + 1; a.f[k].splice(at, 0, ''); rerender(`#f-${k}-${at}`); }
    if ((e.key === 'Enter' || e.key === ' ') && el.classList && el.classList.contains('node')) { e.preventDefault(); ACTIONS.focus(el); }
    if (e.key === 'Escape' && ui.libOpen) { ui.libOpen = false; renderChrome(); }
  });
  /* Last chance for an edit made in the half second before the tab closes. */
  addEventListener('pagehide', () => {
    for (const [id, s] of pending) { const a = store.p && find(id); if (a && s.patch) api.patch(assetUrl(id), { ...s.patch, version: a.version }, { keepalive: true }).catch(() => {}); }
  });
}

/* ---------- start-up ---------- */
async function start() {
  $('#main').innerHTML = '<p class="muted">Loading SDA Studio…</p>';
  try {
    if (!CATALOG.length) initCatalog(await api.get('/catalog'));
    await refreshProjects();
    /* On a first start the server may still be seeding the sample; give it a moment before starting empty. */
    for (let i = 0; i < 8 && !ui.projects.length; i++) { await new Promise(r => setTimeout(r, 750)); await refreshProjects(); }
    if (!ui.projects.length) { const s = await api.post('/projects', { name: 'New system' }); await refreshProjects(); showProject(s); }
    else await openProject((ui.projects.find(p => p.id === ui.wantProject) || ui.projects[0]).id);
    initCopilot();
  } catch (e) {
    $('#main').innerHTML = `<section class="startup"><h1>SDA Studio cannot start yet</h1><p class="lede">${esc(e.message)}</p><p class="muted">${e.status === 503 ? 'The application is running but its database is not answering. It keeps trying; this page will too.' : 'Check that the application is running, then try again.'}</p><button type="button" class="primary" data-do="retry">Try again</button></section>`;
    clearTimeout(ui.retryTimer);
    if (e.status === 503 || e.status === 0) ui.retryTimer = setTimeout(() => { if (!store.p) start(); }, 4000);
  }
}
function boot() {
  const prefs = loadPrefs();
  ui.theme = prefs.theme || ''; ui.welcome = prefs.welcome !== false; ui.group = prefs.group || 'stage'; ui.wantProject = prefs.projectId || null;
  if (ui.theme) document.documentElement.dataset.theme = ui.theme;
  bindEvents();
  start();
}
