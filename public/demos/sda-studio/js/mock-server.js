/* SDA Studio demo · the "server". Keeps projects in memory, implements the product's HTTP API over the ported domain,
   and answers the interface's fetch('api/...') calls. Nothing leaves the page; a reload starts again from the sample. */
(function () {
  'use strict';
  const D = window.SdaDomain, F = window.SdaFiles, C = D.C;
  const { DomainError, typeOf } = D;

  class Failure extends Error { constructor(kind, message, details) { super(message); this.kind = kind; this.details = details || null; } }
  const notFoundProject = id => new Failure('NotFound', `There is no project '${id}'.`);
  const notFoundAsset = id => new Failure('NotFound', `There is no asset '${id}' in this project.`);
  const invalid = m => new Failure('Invalid', m);
  const conflict = m => new Failure('Conflict', m);
  class ConcurrencyConflict extends Error {}

  const now = () => new Date().toISOString();
  const PROJECTS = new Map();
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
  const cleanName = n => { const c = String(n ?? '').trim(); return c.length === 0 ? 'Untitled system' : c.slice(0, 120); };
  const omitNull = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined));

  /* ---------- DTOs ---------- */
  const assetDto = a => omitNull({ id: a.id, type: a.type, area: a.area, title: a.title, status: a.status, owner: a.owner, up: [...a.up], f: JSON.parse(JSON.stringify(a.f)), ai: a.ai ? { at: a.ai.at, reviewed: a.ai.reviewed } : null, by: a.by, reason: a.reason, created: a.created, updated: a.updated, version: a.version });
  const projectDto = p => ({ id: p.id, name: p.name, created: p.created, seeded: p.seedKey !== null });
  const fixDto = fx => omitNull({ label: fx.label, open: fx.open ?? null, create: fx.create ? omitNull({ type: fx.create.type, up: fx.create.up, area: fx.create.area ?? null }) : null });
  function insightsDto(ins) {
    const ids = xs => xs.map(a => a.id);
    const assets = {};
    for (const a of ins.graph.assets) assets[a.id] = omitNull({ findings: ins.findings.get(a.id).map(f => omitNull({ level: f.level, code: f.code, msg: f.msg, fix: f.fix ? fixDto(f.fix) : null })), path: F.pathOf(a), moves: [...D.allowedMoves(a.status)], outcome: D.outcomeFor(a) });
    return {
      health: { ...ins.health },
      minimumSpec: ins.minimumSpec.map(m => ({ ...m })),
      chains: ins.chains.map(c => ({ driver: c.driver.id, steps: [...c.steps], qa: ids(c.scenarios), design: ids(c.design), ff: ids(c.checks), evidence: ids(c.evidence), closed: c.closed })),
      nextActions: ins.nextActions.map(a => ({ title: a.title, why: a.why, act: fixDto(a.act) })),
      checkStages: ins.checkStages.map(s => ({ name: s.name, about: s.about, items: s.items.map(i => ({ ...i })), state: s.state })),
      assets,
    };
  }

  /* ---------- workspace ---------- */
  const load = id => { const p = PROJECTS.get(id); if (!p) throw notFoundProject(id); return p; };
  const graphOf = p => D.makeGraph(p.name, p.assets);
  const live = (p, id) => p.assets.find(a => a.id === id && !D.isDeleted(a)) || null;
  const deleted = (p, id) => p.assets.find(a => a.id === id && D.isDeleted(a)) || null;
  const nextSequence = p => (p.assets.length === 0 ? 0 : Math.max(...p.assets.map(a => a.sequence)) + 1);
  const recent = (p, n = 12) => p.log.slice(-n).reverse().map(e => omitNull({ at: e.at, text: e.text, id: e.id ?? null }));
  const snapshot = p => { const g = graphOf(p); return { project: projectDto(p), assets: g.assets.map(assetDto), insights: insightsDto(D.buildInsights(g)), log: recent(p) }; };
  function changed(p, happened, assetId, changedAssets, removed) {
    p.log.push({ at: now(), text: happened, id: assetId });
    const g = graphOf(p);
    return { changed: changedAssets.filter(a => !D.isDeleted(a)).map(assetDto), removed: [...removed], insights: insightsDto(D.buildInsights(g)), log: recent(p) };
  }
  const changedQuiet = (p, changedAssets) => { const g = graphOf(p); return { changed: changedAssets.map(assetDto), removed: [], insights: insightsDto(D.buildInsights(g)) }; };
  const save = a => { a.version++; };

  /* ---------- projects ---------- */
  function parseTime(v) { if (typeof v === 'number' && v > 0 && v < 253402300800000) return new Date(v).toISOString(); if (typeof v === 'string' && !Number.isNaN(Date.parse(v))) return v; return null; }
  function parseProjectFile(root) {
    for (const w of ['project', 'P']) if (root && typeof root === 'object' && root[w] && typeof root[w] === 'object' && !Array.isArray(root[w])) root = root[w];
    if (!root || typeof root !== 'object' || !Array.isArray(root.assets)) throw new DomainError('This is not an SDA Studio project: it has no list of assets.');
    if (root.assets.length > 5000) throw new DomainError('A project can hold at most 5000 assets.');
    const assets = root.assets.map((a, i) => {
      if (!a || typeof a !== 'object' || typeof a.id !== 'string' || !a.id || typeof a.type !== 'string' || !a.type) throw new DomainError(`Asset ${i + 1} in the file has no id or type.`);
      const str = k => (typeof a[k] === 'string' ? a[k] : null);
      return { id: a.id, type: a.type, area: str('area'), title: str('title'), status: str('status'), owner: str('owner'), up: Array.isArray(a.up) ? a.up.filter(u => typeof u === 'string') : [], f: a.f && typeof a.f === 'object' ? a.f : null,
        ai: a.ai && typeof a.ai === 'object' ? { at: parseTime(a.ai.at) || parseTime(a.ai.ts) || '1970-01-01T00:00:00Z', reviewed: a.ai.reviewed === true } : null,
        by: str('by'), reason: str('reason'), created: parseTime(a.created), updated: parseTime(a.updated) };
    });
    const log = Array.isArray(root.log) ? root.log.filter(e => e && typeof e === 'object' && !Array.isArray(e)).slice(0, 150).map(e => ({ at: parseTime(e.at) || parseTime(e.ts) || '1970-01-01T00:00:00Z', text: typeof e.text === 'string' ? e.text : '', id: typeof e.id === 'string' && e.id ? e.id : null })) : [];
    return { name: typeof root.name === 'string' ? root.name : 'Imported system', assets, log };
  }
  function importProject(file, seedKey) {
    const t = now();
    const built = file.assets.map((s, i) => D.fromSnapshot(s, t, i));
    const dup = built.find((a, i) => built.findIndex(b => b.id === a.id) !== i);
    if (dup) throw invalid(`The file contains the ID ${dup.id} more than once.`);
    const p = { id: newId(), name: cleanName(file.name), created: t, updated: t, seedKey: seedKey ?? null, assets: built, log: [] };
    p.log.push(...[...file.log].reverse(), { at: t, text: seedKey ? `Seeded the sample: ${built.length} assets` : `Imported ${built.length} assets`, id: null });
    PROJECTS.set(p.id, p);
    return p;
  }
  function createBlank(name) {
    const t = now(), type = typeOf('ars');
    const p = { id: newId(), name: cleanName(name), created: t, updated: t, seedKey: null, assets: [], log: [] };
    const ars = D.newAsset(type, D.nextId(type, null, []), null, 'Architecture requirements', 0, t);
    p.assets.push(ars); p.log.push({ at: t, text: 'Created ' + ars.id, id: ars.id });
    PROJECTS.set(p.id, p);
    return p;
  }

  /* ---------- asset use cases ---------- */
  function createAsset(p, body) {
    const type = D.TYPES.get(body.type);
    if (!type) throw invalid(`There is no asset type '${body.type}'.`);
    const g = graphOf(p);
    if (type.singleton && g.anyOf(type.key)) throw conflict(`A project has one ${type.prefix}.`);
    const up = Array.isArray(body.up) ? body.up : [];
    const missing = up.find(u => !g.find(u)); if (missing) throw invalid(`Upstream ${missing} does not exist.`);
    const t = now(), area = type.area ? (D.isArea(body.area) ? body.area : D.DEFAULT_AREA) : null;
    const a = D.newAsset(type, D.nextId(type, area, p.assets.map(x => x.id)), area, body.title, nextSequence(p), t);
    D.replaceLinks(a, up, t);
    for (const [k, v] of Object.entries(body.fields || {})) if (D.fieldOf(type, k)) D.setField(a, k, v, t);
    if (body.ai) D.flagAi(a, t);
    p.assets.push(a);
    return changed(p, 'Created ' + a.id + (body.ai ? ' from an AI suggestion' : ''), a.id, [a], []);
  }
  function updateAsset(p, id, body) {
    const a = live(p, id); if (!a) throw notFoundAsset(id);
    if (body.version != null && body.version !== a.version) throw new ConcurrencyConflict(`${a.id} was changed by someone else.`);
    const t = now();
    if (body.title !== undefined && body.title !== null) D.rename(a, body.title, t);
    if (body.owner !== undefined && body.owner !== null) D.assignOwner(a, body.owner, t);
    for (const [k, v] of Object.entries(body.fields || {})) D.setField(a, k, v, t);
    if (Array.isArray(body.up)) {
      const g = graphOf(p);
      const refused = body.up.find(u => !a.up.includes(u) && !g.canLink(a.id, u));
      if (refused) throw invalid(!g.find(refused) ? `Upstream ${refused} does not exist.` : `Linking ${a.id} to ${refused} would make a cycle.`);
      D.replaceLinks(a, body.up, t);
    }
    save(a);
    return changedQuiet(p, [a]);
  }
  function moveAsset(p, id, body) {
    if (!C.statuses.includes(body.to)) throw invalid(`'${body.to}' is not a status.`);
    const a = live(p, id); if (!a) throw notFoundAsset(id);
    const req = { to: body.to, supersededBy: body.by ?? null, retiredReason: body.reason ?? null };
    const g = graphOf(p), why = D.blockers(g, a, req);
    if (why.length > 0) throw new Failure('Blocked', `${a.id} cannot move to ${req.to} yet.`, why);
    const from = a.status;
    D.applyMove(a, req, now()); save(a);
    return changed(p, `${a.id}: ${from} → ${req.to}`, a.id, [a], []);
  }
  function markReviewed(p, id) {
    const a = live(p, id); if (!a) throw notFoundAsset(id);
    D.markReviewed(a, now()); save(a);
    return changed(p, a.id + ': AI draft reviewed by a person', a.id, [a], []);
  }
  function applyAiDraft(p, id, body) {
    const a = live(p, id); if (!a) throw notFoundAsset(id);
    if (body.version != null && body.version !== a.version) throw new ConcurrencyConflict(`${a.id} was changed by someone else.`);
    const t = now(); let n = 0;
    if (typeof body.title === 'string' && body.title.trim()) { D.rename(a, body.title, t); n++; }
    for (const [k, v] of Object.entries(body.fields || {})) {
      const f = D.fieldOf(typeOf(a.type), k);
      if (f && f.kind !== 'gate' && f.kind !== 'checks') { D.setField(a, k, v, t); n++; }
    }
    const g = graphOf(p);
    const links = [...new Set((body.links || []).filter(l => !a.up.includes(l) && g.canLink(a.id, l)))];
    if (links.length > 0) { D.replaceLinks(a, [...a.up, ...links], t); n += links.length; }
    if (n === 0) throw invalid('The draft contained nothing that could be applied.');
    D.flagAi(a, t); save(a);
    return changed(p, `${a.id}: applied an AI draft (${n} ${n === 1 ? 'change' : 'changes'})`, a.id, [a], []);
  }
  function deleteAsset(p, id) {
    const a = live(p, id); if (!a) throw notFoundAsset(id);
    const t = now(), deps = graphOf(p).kids(a.id).slice();
    a.deletedAt = t; a.deletedLinks = deps.map(d => d.id); a.updated = t; save(a);
    for (const d of deps) { D.dropLink(d, a.id, t); save(d); }
    return changed(p, 'Deleted ' + a.id, null, deps, [a.id]);
  }
  function restoreAsset(p, id) {
    const a = deleted(p, id); if (!a) throw notFoundAsset(id);
    const t = now(), relink = a.deletedLinks.map(x => live(p, x)).filter(Boolean);
    a.deletedAt = null; a.deletedLinks = []; a.updated = t; save(a);
    for (const d of relink) if (D.restoreLink(d, a.id, t)) save(d);
    return changed(p, 'Restored ' + a.id, a.id, [a, ...relink], []);
  }
  const assetFile = (p, id) => { const g = graphOf(p), a = g.find(id); if (!a) throw notFoundAsset(id); return { path: F.pathOf(a), text: F.render(g, D.buildInsights(g), a) }; };
  const projectFiles = p => { const g = graphOf(p); return F.projectFiles(g, D.buildInsights(g)); };
  const exportProject = p => {
    const g = graphOf(p);
    return { name: p.name, assets: g.assets.map(a => { const d = assetDto(a); delete d.version; return d; }), log: recent(p, 150) };
  };

  /* ---------- routing ---------- */
  const LLM_STATUS = { configured: true, model: 'claude-sonnet-5-5', models: ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5', 'claude-fable-5-2'], maxTokens: 8000 };
  function route(method, path, body) {
    let m;
    if (method === 'GET' && path === '/catalog') return C;
    if (method === 'GET' && path === '/llm/status') return LLM_STATUS;
    if (path === '/projects') {
      if (method === 'GET') return [...PROJECTS.values()].sort((a, b) => (a.created < b.created ? -1 : a.created > b.created ? 1 : 0)).map(projectDto);
      if (method === 'POST') return snapshot(createBlank(body && body.name));
    }
    if (method === 'POST' && path === '/projects/sample') return snapshot(importProject(parseProjectFile(window.SDA_SAMPLE), null));
    if (method === 'POST' && path === '/projects/import') return snapshot(importProject(parseProjectFile(body), null));
    if ((m = /^\/projects\/([^/]+)$/.exec(path))) {
      const p = load(m[1]);
      if (method === 'GET') return snapshot(p);
      if (method === 'PATCH') { p.name = cleanName(body && body.name); p.updated = now(); return projectDto(p); }
      if (method === 'DELETE') { PROJECTS.delete(p.id); return null; }
    }
    if ((m = /^\/projects\/([^/]+)\/(export|files|bundle)$/.exec(path)) && method === 'GET') {
      const p = load(m[1]);
      if (m[2] === 'export') return exportProject(p);
      if (m[2] === 'files') return projectFiles(p);
      return { path: F.slug(p.name) + '-specifications.md', text: F.bundle(projectFiles(p)) };
    }
    if ((m = /^\/projects\/([^/]+)\/assets(?:\/([^/]+)(?:\/(move|reviewed|ai-draft|restore|file))?)?$/.exec(path))) {
      const p = load(m[1]), id = m[2], act = m[3];
      if (!id && method === 'POST') return createAsset(p, body || {});
      if (id && !act && method === 'PATCH') return updateAsset(p, id, body || {});
      if (id && !act && method === 'DELETE') return deleteAsset(p, id);
      if (id && act === 'move' && method === 'POST') return moveAsset(p, id, body || {});
      if (id && act === 'reviewed' && method === 'POST') return markReviewed(p, id);
      if (id && act === 'ai-draft' && method === 'POST') return applyAiDraft(p, id, body || {});
      if (id && act === 'restore' && method === 'POST') return restoreAsset(p, id);
      if (id && act === 'file' && method === 'GET') return assetFile(p, id);
    }
    throw new Failure('NotFound', 'There is no such route.');
  }
  const PROBLEM = { NotFound: [404, 'Not found'], Conflict: [409, 'Conflict'], Blocked: [422, 'Blocked by the rules'], Unavailable: [503, 'Not available'], Invalid: [400, 'Invalid request'] };
  const reply = (status, body, type = 'application/json') => new Response(body === null ? null : JSON.stringify(body), { status, headers: body === null ? {} : { 'content-type': type } });
  /* A request is all-or-nothing, as on the server (which rebuilds assets from storage on every call): if it fails, discard its partial changes. */
  function respond(method, path, body) {
    const pm = method !== 'GET' ? /^\/projects\/([^/]+)/.exec(path) : null, target = pm ? PROJECTS.get(pm[1]) : null;
    const backup = target ? { name: target.name, updated: target.updated, assets: structuredClone(target.assets), log: structuredClone(target.log) } : null;
    try {
      const out = route(method, path, body);
      return out === null ? new Response(null, { status: 204 }) : reply(200, out);
    } catch (e) {
      if (backup && PROJECTS.get(target.id) === target) Object.assign(target, backup);
      if (e instanceof Failure) { const [status, title] = PROBLEM[e.kind]; return reply(status, { title, status, detail: e.message, ...(e.details ? { blockers: e.details } : {}) }, 'application/problem+json'); }
      if (e instanceof DomainError) return reply(422, { title: 'The rules do not allow this', status: 422, detail: e.message }, 'application/problem+json');
      if (e instanceof ConcurrencyConflict) return reply(409, { title: 'Changed by someone else', status: 409, detail: e.message }, 'application/problem+json');
      console.error(e);
      return reply(500, { title: 'An error occurred while processing your request.', status: 500 }, 'application/problem+json');
    }
  }

  /* seed the sample, as the server does at start-up */
  importProject(parseProjectFile(window.SDA_SAMPLE), 'origination-sample-v1');

  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const url = typeof input === 'string' ? input : input.url;
    const m = /^(?:\.\/)?api(\/[^?#]*)/.exec(url);
    if (!m) return realFetch(input, init);
    if (m[1].startsWith('/llm/messages')) return window.SdaCopilot.messages(init);
    await new Promise(r => setTimeout(r, 12));
    const method = (init.method || 'GET').toUpperCase();
    let body; if (init.body) { try { body = JSON.parse(init.body); } catch (e) { return reply(400, { title: 'Invalid request', status: 400, detail: 'The body is not JSON.' }, 'application/problem+json'); } }
    return respond(method, m[1].replace(/\/+$/, '') || '/', body);
  };
  window.SdaServer = { PROJECTS, respond, route };
})();
