/* SDA Studio demo · the domain, in the browser.
   A JavaScript port of the product's server-side domain: asset model and field coercion, the status lifecycle, the link
   graph, the rule engine, project insights (health, chains, next actions, checks) and the generators for the repository
   files. The interface is the product's own front end and talks to this through the same /api routes. */
(function () {
  'use strict';
  const C = window.SDA_CATALOG;
  const TYPES = new Map(C.catalog.map(t => [t.key, t]));
  const AREAS = new Map(C.areas.map(a => [a.key, a.name]));
  const STATUSES = C.statuses;
  const DEFAULT_AREA = 'PERF';
  const MAX_TITLE = 200, MAX_OWNER = 120, MAX_TEXT = 1000, MAX_LONG = 20000, MAX_ITEMS = 200;

  class DomainError extends Error {}
  const clip = (s, n) => (s.length <= n ? s : s.slice(0, n));
  const isBlankText = s => !s || !String(s).trim();

  /* ---------- catalogue helpers ---------- */
  const typeOf = key => { const t = TYPES.get(key); if (!t) throw new DomainError(`There is no asset type '${key}'.`); return t; };
  const fieldOf = (type, key) => type.fields.find(f => f.key === key) || null;
  const isArea = k => typeof k === 'string' && AREAS.has(k);
  const hasArea = t => t.area === true;

  /* ---------- field values: stored in their "loose" form, which is also the JSON the front end reads ---------- */
  const blankRow = f => Object.fromEntries(f.columns.map(c => [c.key, '']));
  function emptyValue(f) {
    switch (f.kind) {
      case 'table': return [blankRow(f)];
      case 'list': return [];
      case 'pick': return [];
      case 'gate': case 'checks': return {};
      default: return '';
    }
  }
  const asString = v => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
  const asInt = v => (typeof v === 'number' && Number.isInteger(v) ? v : -1);
  const isMap = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const asSeq = v => (Array.isArray(v) ? v : []);
  function answers(raw, count) {
    const out = {};
    if (isMap(raw)) {
      for (const [k, v] of Object.entries(raw)) {
        if (/^[0-9]+$/.test(k) && Number(k) < count && (asString(v) === 'yes' || asString(v) === 'no')) out[Number(k)] = asString(v);
      }
    }
    return Object.fromEntries(Object.keys(out).map(Number).sort((a, b) => a - b).map(k => [String(k), out[k]]));
  }
  function coerce(f, raw) {
    if (raw === null || raw === undefined) return emptyValue(f);
    switch (f.kind) {
      case 'text': return clip(asString(raw), MAX_TEXT);
      case 'long': return clip(asString(raw), MAX_LONG);
      case 'select': { const v = asString(raw); return !f.options || f.options.length === 0 || f.options.includes(v) ? v : ''; }
      case 'list': return asSeq(raw).slice(0, MAX_ITEMS).map(x => clip(asString(x), MAX_TEXT * 2));
      case 'pick': return [...new Set(asSeq(raw).map(asInt).filter(i => i >= 0 && i < (f.options || []).length))].sort((a, b) => a - b);
      case 'table': return asSeq(raw).slice(0, MAX_ITEMS).filter(isMap).map(m => {
        const row = {};
        for (const c of f.columns) {
          const v = clip(asString(m[c.key]), MAX_TEXT * 2);
          row[c.key] = Array.isArray(c.options) && c.options.length > 0 && !c.options.includes(v) ? '' : v;
        }
        return row;
      });
      case 'gate': return answers(raw, C.gate.length);
      case 'checks': return answers(raw, (f.items || []).length);
      default: return emptyValue(f);
    }
  }
  const valueBlank = (f, v) => {
    switch (f.kind) {
      case 'list': return v.map(x => x.trim()).filter(Boolean).length === 0;
      case 'pick': return v.length === 0;
      case 'table': return !v.some(r => Object.values(r).some(x => x.trim()));
      case 'gate': case 'checks': return false;
      default: return !String(v).trim();
    }
  };

  /* ---------- asset ---------- */
  const isLocked = a => a.status !== 'DRAFT' && a.status !== 'PROPOSED';
  const isDeleted = a => !!a.deletedAt;
  const needsReview = a => !!a.ai && !a.ai.reviewed;
  const cleanTitle = t => { const c = String(t ?? '').trim(); return c ? clip(c, MAX_TITLE) : null; };
  const validId = (type, area, id) => {
    const stem = (hasArea(type) ? `${type.prefix}-${area}` : type.prefix) + '-';
    return id.startsWith(stem) && /^[0-9]{3,}$/.test(id.slice(stem.length));
  };
  function nextId(type, area, existing) {
    const stem = (hasArea(type) ? `${type.prefix}-${area}` : type.prefix) + '-';
    let max = 0;
    for (const id of existing) if (id.startsWith(stem) && /^[0-9]+$/.test(id.slice(stem.length))) max = Math.max(max, Number(id.slice(stem.length)));
    return stem + String(max + 1).padStart(3, '0');
  }
  function newAsset(type, id, area, title, sequence, now) {
    area = hasArea(type) ? (isArea(area) ? area : DEFAULT_AREA) : null;
    if (!validId(type, area, id)) throw new DomainError(`'${id}' is not a valid ID for a ${type.name}.`);
    const a = { id, type: type.key, area, title: cleanTitle(title) || (area === null ? type.name : `${AREAS.get(area)} ${type.name.toLowerCase()}`), status: 'DRAFT', owner: '', up: [], f: {}, ai: null, by: null, reason: null, created: now, updated: now, version: 0, sequence, deletedAt: null, deletedLinks: [] };
    for (const f of type.fields) a.f[f.key] = emptyValue(f);
    if (type.key === 'adr') { const o = fieldOf(type, 'options'); a.f.options = [blankRow(o), blankRow(o)]; }
    return a;
  }
  function fromSnapshot(s, now, index) {
    const type = TYPES.get(s.type);
    if (!type) throw new DomainError(`Asset '${s.id}' has an unknown type '${s.type}'.`);
    const area = hasArea(type) ? (isArea(s.area) ? s.area : DEFAULT_AREA) : null;
    if (!s.id || !validId(type, area, s.id)) throw new DomainError(`'${s.id}' is not a valid ID for a ${type.name}.`);
    const a = {
      id: s.id, type: type.key, area, title: cleanTitle(s.title) || type.name, status: STATUSES.includes(s.status) ? s.status : 'DRAFT',
      owner: clip(String(s.owner ?? '').trim(), MAX_OWNER), up: [...new Set((s.up || []).filter(u => u && u.trim() && u !== s.id))], f: {},
      ai: s.ai ? { at: s.ai.at || now, reviewed: !!s.ai.reviewed } : null, by: s.by ?? null, reason: s.reason ?? null,
      created: s.created || now, updated: s.updated || s.created || now, version: 0, sequence: index, deletedAt: null, deletedLinks: [],
    };
    for (const f of type.fields) a.f[f.key] = coerce(f, s.f ? s.f[f.key] : null);
    return a;
  }
  function ensureEditable(a) {
    if (isDeleted(a)) throw new DomainError(`${a.id} has been deleted.`);
    if (isLocked(a)) throw new DomainError(`${a.id} is ${a.status} and read-only. Reopen it as a draft to change it.`);
  }
  const rename = (a, title, now) => { ensureEditable(a); a.title = cleanTitle(title) || (() => { throw new DomainError('A title is required.'); })(); a.updated = now; };
  const assignOwner = (a, owner, now) => { ensureEditable(a); a.owner = clip(String(owner ?? '').trim(), MAX_OWNER); a.updated = now; };
  const setField = (a, key, raw, now) => {
    ensureEditable(a);
    const f = fieldOf(typeOf(a.type), key);
    if (!f) throw new DomainError(`A ${typeOf(a.type).name} has no field '${key}'.`);
    a.f[key] = coerce(f, raw); a.updated = now;
  };
  const replaceLinks = (a, up, now) => { ensureEditable(a); a.up = [...new Set([...up].filter(u => u !== a.id))]; a.updated = now; };
  const dropLink = (a, id, now) => { const i = a.up.indexOf(id); if (i < 0) return false; a.up.splice(i, 1); a.updated = now; return true; };
  const restoreLink = (a, id, now) => { if (a.up.includes(id)) return false; a.up.push(id); a.updated = now; return true; };
  const flagAi = (a, now) => { ensureEditable(a); a.ai = { at: now, reviewed: false }; a.updated = now; };
  const markReviewed = (a, now) => { if (!a.ai) throw new DomainError(`${a.id} holds no AI-drafted content to review.`); a.ai = { ...a.ai, reviewed: true }; a.updated = now; };

  /* typed readers over the loose values */
  const kindOf = (a, key) => { const f = fieldOf(typeOf(a.type), key); return f ? f.kind : null; };
  const text = (a, key) => { const k = kindOf(a, key); return k === 'text' || k === 'long' || k === 'select' ? a.f[key] : ''; };
  const lines = (a, key) => (kindOf(a, key) === 'list' ? a.f[key].map(x => x.trim()).filter(Boolean) : []);
  const picks = (a, key) => (kindOf(a, key) === 'pick' ? a.f[key] : []);
  const rows = (a, key) => (kindOf(a, key) === 'table' ? a.f[key] : []);
  const filledRows = (a, key) => rows(a, key).filter(r => Object.values(r).some(v => v.trim()));
  const answersOf = (a, key) => { const k = kindOf(a, key); return k === 'gate' || k === 'checks' ? a.f[key] : {}; };
  const answerAt = (ans, i) => ans[String(i)];

  /* ---------- graph ---------- */
  function makeGraph(projectName, all) {
    const assets = all.filter(a => !isDeleted(a)).sort((x, y) => x.sequence - y.sequence || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
    const byId = new Map(); for (const a of assets) if (!byId.has(a.id)) byId.set(a.id, a);
    const kidsMap = new Map();
    for (const a of assets) for (const u of a.up) { if (!kidsMap.has(u)) kidsMap.set(u, []); kidsMap.get(u).push(a); }
    const g = {
      projectName, assets,
      find: id => (id != null && byId.has(id) ? byId.get(id) : null),
      kids: id => kidsMap.get(id) || [],
      parents: a => a.up.map(u => byId.get(u)).filter(Boolean),
      anyOf: (...types) => assets.some(a => types.includes(a.type)),
    };
    const reach = (start, step) => {
      const seen = new Set(), order = [], stack = [start];
      while (stack.length) for (const n of step(stack.pop())) if (!seen.has(n.id)) { seen.add(n.id); order.push(n.id); stack.push(n.id); }
      const i = order.indexOf(start); if (i >= 0) order.splice(i, 1);
      return order.map(g.find).filter(Boolean);
    };
    const descCache = new Map();
    g.descendants = id => { if (!descCache.has(id)) descCache.set(id, reach(id, g.kids_)); return descCache.get(id); };
    g.kids_ = id => g.kids(id);
    g.ancestors = id => reach(id, x => { const a = g.find(x); return a ? g.parents(a) : []; });
    g.canLink = (assetId, targetId) => targetId !== assetId && g.find(targetId) !== null && g.descendants(assetId).every(d => d.id !== targetId);
    return g;
  }

  /* ---------- outcomes ---------- */
  const OUT = { PASS: 'PASS', MIGRATION: 'PASS WITH MIGRATION', BREAKING: 'BREAKING', SUNSET: 'BREAKING (with sunset)', REJECT: 'REJECT', BLOCKED: 'BLOCKED', INCOMPLETE: 'INCOMPLETE', HOLD: 'HOLD', REDESIGN: 'REDESIGN' };
  function gateOutcome(ans) {
    const yes = effect => C.gate.some((q, i) => q.effect === effect && answerAt(ans, i) === 'yes');
    if (yes('reject')) return OUT.REJECT;
    if (answerAt(ans, 10) === 'no') return OUT.BLOCKED;
    if (yes('breaking')) return answerAt(ans, 11) === 'yes' ? OUT.SUNSET : OUT.BREAKING;
    if (C.gate.some((_, i) => answerAt(ans, i) === undefined)) return OUT.INCOMPLETE;
    return yes('migration') ? OUT.MIGRATION : OUT.PASS;
  }
  function reviewOutcome(ans, n) {
    for (let i = 0; i < n; i++) if (answerAt(ans, i) === undefined) return OUT.INCOMPLETE;
    const no = Array.from({ length: n }, (_, i) => answerAt(ans, i)).filter(x => x === 'no').length;
    return no >= 4 ? OUT.REDESIGN : no > 0 ? OUT.HOLD : OUT.PASS;
  }
  function outcomeFor(a) {
    for (const f of typeOf(a.type).fields) {
      if (f.kind === 'gate') return gateOutcome(answersOf(a, f.key));
      if (f.kind === 'checks') return reviewOutcome(answersOf(a, f.key), f.items.length);
    }
    return null;
  }

  /* ---------- rule engine ---------- */
  const CONTRACT = ['api', 'evt', 'data'], DECISION_DRIVERS = ['drv', 'qa', 'con'], PROOF = ['ff', 'test', 'rte'];
  const NPI = /ssn|social.?sec|\bdob\b|birth|account.?n(umber|o)|password|secret/i;
  const PROHIBITED = /\brace\b|religio|national.?origin|\bsex\b|gender|marital/i;
  const PLACEHOLDER = /illustrative|\bTBD\b|\bTODO\b|XXX/i;
  const ID_PATTERN = /[A-Z]+(-[A-Z]+)?-[0-9]{3}/;
  const elementNames = a => [text(a, 'system'), ...rows(a, 'people').map(r => r.name), ...rows(a, 'externals').map(r => r.name), ...rows(a, 'containers').map(r => r.name)].map(n => n.trim()).filter(Boolean);
  const participantNames = a => rows(a, 'participants').map(r => r.name.trim()).filter(Boolean);
  function allText(a) {
    const parts = [a.title];
    for (const f of typeOf(a.type).fields) {
      const v = a.f[f.key];
      if (f.kind === 'text' || f.kind === 'long' || f.kind === 'select') parts.push(v);
      else if (f.kind === 'list') parts.push(...v);
      else if (f.kind === 'table') parts.push(...v.flatMap(r => Object.values(r)));
    }
    return parts.join('\n');
  }
  function inspect(graph, asset, assume) {
    const status = assume || asset.status, type = typeOf(asset.type), found = [];
    const down = graph.kids(asset.id), ups = graph.parents(asset);
    const flag = (level, code, msg, fix) => found.push({ level, code, msg, fix: fix || null });
    const has = (...ts) => down.some(x => ts.includes(x.type));
    const blank = s => !s || !s.trim();
    const create = (t, up, area) => ({ type: t, up, area: area ?? null });
    for (const f of type.fields) if (f.required && valueBlank(f, asset.f[f.key])) flag('error', 'REQ', `“${f.label}” is required`);
    if (status !== 'DRAFT' && blank(asset.owner)) flag('error', 'OWNER', 'An owner is required once the asset is PROPOSED');
    for (const up of asset.up) {
      const target = graph.find(up);
      if (!target) flag('error', 'DANGLING', `Upstream ${up} does not exist`);
      else if (status === 'APPROVED' && target.status === 'DRAFT') flag('error', 'GOV', `APPROVED asset depends on DRAFT ${up} (FF-GOV-001)`, { label: 'Open ' + up, open: up });
    }
    if (needsReview(asset)) flag('warn', 'AI-REVIEW', 'AI-drafted content: a person must review it before it is promoted');
    if (PLACEHOLDER.test(allText(asset))) flag('warn', 'PLACEHOLDER', 'Placeholder text left in (illustrative, TBD or TODO)');
    if (asset.up.length === 0 && down.length === 0 && !['ars', 'rev'].includes(type.key)) flag('warn', 'ORPHAN', 'Not linked to anything yet: add an upstream asset');
    switch (type.key) {
      case 'ars': if (graph.assets.filter(x => x.type === 'ars').length > 1) flag('warn', 'ARS-SINGLE', 'A project has one ARS'); break;
      case 'drv': if (!has('qa')) flag('warn', 'DRV-QA', 'No quality scenario measures this driver', { label: 'Create quality scenario', create: create('qa', [asset.id], DEFAULT_AREA) }); break;
      case 'con': if (down.length === 0) flag('warn', 'CON-USE', 'This constraint shapes no scenario, decision or guardrail', { label: 'Create guardrail', create: create('grd', [asset.id]) }); break;
      case 'qa':
        if (!/[0-9]/.test(text(asset, 'measure'))) flag('warn', 'QA-MEASURE', 'Response measure has no number, so it cannot be tested');
        if (!has('ff', 'test')) flag('warn', 'QA-VERIFY', 'No fitness function or test verifies this scenario', { label: 'Create fitness function', create: create('ff', [asset.id], asset.area) });
        if (!ups.some(x => ['drv', 'con'].includes(x.type))) flag('warn', 'QA-DRIVER', 'Link the driver or constraint this scenario serves');
        break;
      case 'adr':
        if (filledRows(asset, 'options').filter(r => !blank(r.opt)).length < 2) flag('error', 'ADR-OPTIONS', 'List at least two real options');
        if (!ups.some(x => DECISION_DRIVERS.includes(x.type))) flag('error', 'ADR-DRIVER', 'Link the driver, scenario or constraint this decision answers');
        if (!graph.descendants(asset.id).some(x => PROOF.includes(x.type))) flag(status === 'APPROVED' ? 'error' : 'warn', 'ADR-EVIDENCE', 'No fitness function, test or evidence backs this decision', { label: 'Create fitness function', create: create('ff', [asset.id], 'DEP') });
        break;
      case 'ff':
        if (asset.up.length === 0) flag('error', 'FF-PROTECTS', 'A fitness function must protect something: link a scenario, guardrail or decision');
        if (text(asset, 'assertion').trim().length < 25) flag('warn', 'FF-ASSERT', 'Assertion is too short to be checkable');
        if (!has('rte')) flag('info', 'FF-EVIDENCE', 'No runtime evidence recorded yet', { label: 'Record evidence', create: create('rte', [asset.id]) });
        break;
      case 'api': if (rows(asset, 'endpoints').some(e => e.method === 'POST' && e.idem === 'None')) flag('warn', 'IDEMP', 'A POST endpoint has no idempotency key'); break;
      case 'chg': {
        const outcome = gateOutcome(answersOf(asset, 'gate'));
        if (!ups.some(x => CONTRACT.includes(x.type))) flag('error', 'CHG-TARGET', 'Link the contract this change applies to');
        if (outcome === OUT.REJECT) flag('error', 'CHG-REJECT', 'Gate outcome REJECT: needs a new version, not an edit');
        else if (outcome === OUT.BLOCKED) flag('error', 'CHG-BLOCKED', 'Consumer contract tests must pass first');
        else if (outcome === OUT.BREAKING) flag('warn', 'CHG-BREAKING', 'Breaking change: set a deprecation notice and sunset date');
        else if (outcome === OUT.INCOMPLETE) flag('warn', 'CHG-INCOMPLETE', 'Answer all 12 gate questions');
        break;
      }
      case 'c4': {
        const names = elementNames(asset);
        for (const rel of rows(asset, 'rels')) {
          const { from, to } = rel;
          if ((from.length > 0 || to.length > 0) && !(names.includes(from) && names.includes(to))) flag('error', 'C4-REL', `Relationship “${from.length > 0 ? from : '?'} → ${to.length > 0 ? to : '?'}” uses an undefined element`);
        }
        for (const container of filledRows(asset, 'containers')) {
          const name = container.name;
          if (!blank(name) && !rows(asset, 'rels').some(r => r.from === name || r.to === name)) flag('warn', 'C4-ISOLATED', `Container “${name}” has no relationship`);
        }
        break;
      }
      case 'dyn': {
        const names = participantNames(asset), steps = rows(asset, 'steps');
        steps.forEach((s, i) => { if ((s.from.length > 0 || s.to.length > 0) && !(names.includes(s.from) && names.includes(s.to))) flag('error', 'DYN-PART', `Step ${i + 1} uses an undeclared participant`); });
        break;
      }
      case 'agt':
        for (const line of [...lines(asset, 'ground'), ...lines(asset, 'verify')]) {
          const m = ID_PATTERN.exec(line);
          if (m && !graph.find(m[0])) flag('error', 'AGT-REF', m[0] + ' does not exist');
        }
        if (lines(asset, 'verify').length === 0) flag('warn', 'AGT-VERIFY', 'List the fitness functions the agent must run');
        break;
      case 'ext': {
        const crit = text(asset, 'crit');
        if ((crit === 'High' || crit === 'Critical') && blank(text(asset, 'failure'))) flag('error', 'EXT-FAIL', `A ${crit.toLowerCase()} dependency needs a failure behaviour`);
        const sandbox = text(asset, 'sandbox');
        if (sandbox.length > 0 && sandbox !== 'Yes' && !has('envx')) flag('warn', 'EXT-ENV', 'No sandbox: record a parity exception with compensating tests', { label: 'Create parity exception', create: create('envx', [asset.id]) });
        break;
      }
      case 'slice':
        if (!has('test', 'ff', 'cv')) flag('warn', 'SLICE-PROOF', 'Nothing proves this slice: link a test, fitness function or contract verification', { label: 'Create architecture test', create: create('test', [asset.id]) });
        if (blank(text(asset, 'rollback'))) flag('warn', 'SLICE-REVERSE', 'A slice must be reversible on its own: say how');
        break;
      case 'fail': if (filledRows(asset, 'rows').some(r => !blank(r.failure) && blank(r.retry))) flag('warn', 'FAIL-RETRY', 'Name who owns the retry for each failure, so retries are not stacked'); break;
      case 'msg': if (blank(text(asset, 'dlq'))) flag('warn', 'MSG-DLQ', 'Define the dead-letter policy'); break;
      case 'sec': if (filledRows(asset, 'threats').length < 3) flag('warn', 'SEC-THREATS', 'A threat model usually names at least three threats'); break;
      default: break;
    }
    if (type.key === 'evt' || type.key === 'api') {
      for (const row of rows(asset, 'fields')) {
        const name = row.field;
        if (type.key === 'evt' && NPI.test(name)) flag('error', 'NPI', `Event field “${name}” looks like NPI (FF-SEC-001): publish a token instead`);
        if (PROHIBITED.test(name)) flag('error', 'PROHIB', `Field “${name}” is a prohibited-basis attribute (GRD-001 #7)`);
      }
    }
    return found;
  }

  /* ---------- lifecycle ---------- */
  const MOVES = { DRAFT: ['PROPOSED'], PROPOSED: ['APPROVED', 'DRAFT'], APPROVED: ['SUPERSEDED', 'RETIRED', 'DRAFT'], SUPERSEDED: [], RETIRED: [] };
  const allowedMoves = from => MOVES[from];
  function blockers(graph, asset, req) {
    if (!MOVES[asset.status].includes(req.to)) return [`Not an allowed move from ${asset.status}`];
    const why = [];
    if (req.to === 'PROPOSED' || req.to === 'APPROVED') {
      why.push(...inspect(graph, asset, req.to).filter(f => f.level === 'error' && f.code !== 'GOV').map(f => f.msg));
      if (needsReview(asset)) why.push('AI-drafted content must be marked as reviewed by a person first');
    }
    if (req.to === 'APPROVED') why.push(...graph.parents(asset).filter(p => p.status === 'DRAFT').map(p => `Upstream ${p.id} is still DRAFT (FF-GOV-001)`));
    if (req.to === 'SUPERSEDED') {
      const s = graph.find(req.supersededBy);
      if (!s || s.id === asset.id) why.push('Choose the asset that replaces it');
      else if (s.type !== asset.type) why.push(`Choose a replacement of the same type (${typeOf(asset.type).name})`);
    }
    if (req.to === 'RETIRED' && isBlankText(req.retiredReason)) why.push('Give a reason for retiring it');
    return why;
  }
  function applyMove(asset, req, now) {
    asset.status = req.to;
    asset.by = req.to === 'SUPERSEDED' ? (req.supersededBy ?? null) : null;
    asset.reason = req.to === 'RETIRED' ? (req.retiredReason ? req.retiredReason.trim() : null) : null;
    asset.updated = now;
  }

  /* ---------- insights ---------- */
  const CHAIN_STEPS = C.chainSteps;
  const DESIGN_TYPES = ['adr', 'c4', 'dyn', 'dom', 'own', 'dep', 'api', 'evt', 'data', 'deploy', 'topo', 'msg', 'net', 'avl', 'scl', 'cfg', 'secret', 'hlt', 'obs', 'cost', 'sec', 'slice', 'fail', 'grd'];
  const EVIDENCE_TYPES = ['rte', 'test', 'aer', 'cv', 'rev'];
  function buildInsights(graph) {
    const findings = new Map(); for (const a of graph.assets) findings.set(a.id, inspect(graph, a));
    const allFindings = () => graph.assets.flatMap(a => findings.get(a.id).map(f => [a, f]));
    const chains = graph.assets.filter(a => a.type === 'drv').map(driver => {
      const reach = graph.descendants(driver.id);
      const scenarios = reach.filter(x => x.type === 'qa'), design = reach.filter(x => DESIGN_TYPES.includes(x.type)), checks = reach.filter(x => x.type === 'ff');
      const evidence = reach.filter(x => EVIDENCE_TYPES.includes(x.type) && (x.type !== 'rte' || text(x, 'result') === 'pass'));
      const steps = [scenarios.some(x => /[0-9]/.test(text(x, 'measure'))), design.length > 0, checks.length > 0, evidence.length > 0];
      return { driver, steps, scenarios, design, checks, evidence, closed: steps.every(Boolean) };
    });
    const item = (stage, label, type, ok) => ({ stage, label, type, ok });
    const minimumSpec = [
      item('REQUIRE', 'ARS: purpose and scope', 'ars', graph.anyOf('ars')), item('REQUIRE', 'Drivers recorded', 'drv', graph.anyOf('drv')),
      item('REQUIRE', 'Measurable quality scenario', 'qa', graph.assets.some(a => a.type === 'qa' && /[0-9]/.test(text(a, 'measure')))),
      item('CONSTRAIN', 'Constraints recorded', 'con', graph.anyOf('con')), item('CONSTRAIN', 'Guardrails recorded', 'grd', graph.anyOf('grd')),
      item('MODEL', 'Container model (C4)', 'c4', graph.anyOf('c4')), item('MODEL', 'A dynamic diagram', 'dyn', graph.anyOf('dyn')),
      item('DECIDE', 'At least one decision record', 'adr', graph.anyOf('adr')), item('CONTRACT', 'API or event contract', 'api', graph.anyOf('api', 'evt')),
      item('IMPLEMENT', 'Deployment spec', 'deploy', graph.anyOf('deploy')), item('IMPLEMENT', 'Security model', 'sec', graph.anyOf('sec')),
      item('IMPLEMENT', 'Delivery slice', 'slice', graph.anyOf('slice')), item('VERIFY', 'Fitness function', 'ff', graph.anyOf('ff')),
      item('EVOLVE', 'AI agent brief', 'agt', graph.anyOf('agt')), item('EVOLVE', 'Evidence recorded', 'rte', graph.anyOf('rte', 'aer')),
    ];
    const coverage = minimumSpec.filter(x => x.ok).length / minimumSpec.length;
    const closure = chains.length > 0 ? chains.reduce((s, c) => s + c.steps.filter(Boolean).length / 4, 0) / chains.length : 0;
    const errors = allFindings().filter(([, f]) => f.level === 'error').length;
    const clean = 1 - Math.min(1, errors / 8);
    const score = Math.floor(100 * (0.35 * coverage + 0.45 * closure + 0.2 * clean) + 0.5);
    const health = { coverage, closure, errors, clean, score };
    /* next actions */
    const actions = [];
    const add = (rank, title, why, act) => actions.push({ rank, title, why, act });
    const mk = (type, up, area) => ({ label: '', create: { type, up, area: area ?? null } });
    const ars = graph.assets.find(a => a.type === 'ars');
    if (!ars) add(0, 'Write the Architecture Requirements Spec', 'Every chain starts here: purpose, scope and requirements.', mk('ars', []));
    else if (!graph.anyOf('drv')) add(1, 'Record what drives the architecture', 'Drivers explain why the design is the way it is.', mk('drv', [ars.id]));
    for (const c of chains) {
      if (c.scenarios.length === 0) add(2, 'Define a quality scenario for ' + c.driver.id, `“${c.driver.title}” has no measurable scenario.`, mk('qa', [c.driver.id], 'PERF'));
      else if (c.checks.length === 0) add(3, 'Add a fitness function for ' + c.driver.id, 'No automated check protects this driver.', mk('ff', [c.scenarios[0].id], c.scenarios[0].area));
      else if (c.evidence.length === 0) add(4, 'Record evidence for ' + c.driver.id, 'A check exists but nothing shows it passing.', mk('rte', [c.checks[0].id]));
    }
    for (const a of graph.assets) { const e = findings.get(a.id).find(f => f.level === 'error'); if (e) add(2, a.id + ': ' + e.msg, 'Error: this blocks promotion.', { label: '', open: a.id }); }
    for (const [a, f] of allFindings()) if (f.fix && (f.code === 'CON-USE' || f.code === 'EXT-ENV')) add(5, f.fix.label + ' for ' + a.id, f.msg, f.fix);
    if (graph.anyOf('adr') && !graph.anyOf('slice')) {
      const d = graph.assets.find(a => a.type === 'adr' && a.status === 'APPROVED') || graph.assets.find(a => a.type === 'adr');
      add(5, 'Plan a delivery slice', 'Turn decisions into a small, reversible slice that cites them.', mk('slice', [d.id]));
    }
    if (graph.assets.length > 0 && !graph.anyOf('agt')) add(6, 'Write the AI agent brief', 'Tell agents what to read, what they may do and when to stop.', mk('agt', ars ? [ars.id] : []));
    const nextActions = actions.map((a, i) => [a, i]).sort((x, y) => x[0].rank - y[0].rank || x[1] - y[1]).map(x => x[0]).slice(0, 8);
    /* check stages */
    const every = allFindings().filter(([, f]) => f.level !== 'info');
    const used = new Set();
    const pick = (...codes) => { codes.forEach(c => used.add(c)); return every.filter(([, f]) => codes.includes(f.code)).map(([a, f]) => ({ id: a.id, msg: f.msg, level: f.level })); };
    const stage = (name, about, items) => ({ name, about, items, state: items.some(i => i.level === 'error') ? 'bad' : items.length > 0 ? 'warn' : 'ok' });
    const checkStages = [
      stage('IDs resolve', 'Every ID is unique and every link points to an asset', pick('DANGLING', 'AGT-REF')),
      stage('Status rules', 'No APPROVED asset depends on a DRAFT; owners set; decisions have evidence', pick('GOV', 'OWNER', 'ADR-EVIDENCE')),
      stage('Contract gate', 'Compatibility gate outcomes and idempotency', pick('CHG-TARGET', 'CHG-REJECT', 'CHG-BLOCKED', 'CHG-BREAKING', 'CHG-INCOMPLETE', 'IDEMP')),
      stage('NPI and prohibited-basis scan', 'No NPI in events; no prohibited attributes in contracts', pick('NPI', 'PROHIB')),
      stage('Measurable quality scenarios', 'Each scenario has a number, a driver and a check', pick('QA-MEASURE', 'QA-VERIFY', 'QA-DRIVER')),
      stage('Chain closure', 'Each driver reaches scenario, design, check and evidence', chains.filter(c => !c.closed).map(c => ({ id: c.driver.id, msg: 'Open at: ' + CHAIN_STEPS.filter((_, i) => !c.steps[i]).join(', '), level: 'warn' }))),
    ];
    checkStages.push(stage('Required fields and everything else', 'Required fields, placeholders, orphans and type-specific rules', every.filter(([, f]) => !used.has(f.code)).map(([a, f]) => ({ id: a.id, msg: f.msg, level: f.level }))));
    return { graph, findings, chains, minimumSpec, health, nextActions, checkStages };
  }

  window.SdaDomain = { C, TYPES, AREAS, DomainError, typeOf, fieldOf, isArea, hasArea, coerce, emptyValue, isLocked, isDeleted, needsReview, cleanTitle, nextId, newAsset, fromSnapshot, rename, assignOwner, setField, replaceLinks, dropLink, restoreLink, flagAi, markReviewed, text, lines, picks, rows, filledRows, answersOf, answerAt, makeGraph, gateOutcome, reviewOutcome, outcomeFor, elementNames, participantNames, inspect, allowedMoves, blockers, applyMove, buildInsights, OUT, DEFAULT_AREA };
})();
