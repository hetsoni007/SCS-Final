/* SDA Studio demo · generators for the repository files (Markdown, YAML, Structurizr DSL, OpenAPI, AsyncAPI). Port of the server's. */
(function () {
  'use strict';
  const D = window.SdaDomain, C = D.C;
  const { text, lines, picks, rows, filledRows, answersOf, answerAt, typeOf } = D;

  /* ---------- YAML writer (objects keep insertion order; integer-like keys sort first, as in the server's Map) ---------- */
  const PLAIN = /^[A-Za-z_][A-Za-z0-9_./@ -]*$/, RESERVED = /^(true|false|null|yes|no|on|off)$/i, KEY = /^[A-Za-z0-9_.$/{}-]+$/, DIGITS = /^[0-9]+$/;
  function quote(v) {
    let out = '"';
    for (const ch of String(v ?? '')) {
      const c = ch.charCodeAt(0);
      if (ch === '"') out += '\\"'; else if (ch === '\\') out += '\\\\'; else if (ch === '\b') out += '\\b'; else if (ch === '\f') out += '\\f';
      else if (ch === '\n') out += '\\n'; else if (ch === '\r') out += '\\r'; else if (ch === '\t') out += '\\t';
      else if (c < 32) out += '\\u' + c.toString(16).padStart(4, '0'); else out += ch;
    }
    return out + '"';
  }
  function scalar(v) {
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'number') return String(v);
    const s = typeof v === 'string' ? v : '';
    return s.length > 0 && s.trim() === s && PLAIN.test(s) && !RESERVED.test(s) ? s : quote(s);
  }
  const isMapObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const size = v => (isMapObj(v) ? Object.keys(v).length : Array.isArray(v) ? v.length : 0);
  const leaf = v => (isMapObj(v) ? '{}' : Array.isArray(v) ? '[]' : scalar(v));
  function write(value, indent = 0) {
    const pad = ' '.repeat(indent);
    if (isMapObj(value)) {
      if (Object.keys(value).length === 0) return pad + '{}\n';
      let b = '';
      for (const [name, item] of Object.entries(value)) {
        const key = KEY.test(name) && !DIGITS.test(name) ? name : quote(name);
        if (size(item) > 0) b += pad + key + ':\n' + write(item, indent + 2); else b += pad + key + ': ' + leaf(item) + '\n';
      }
      return b;
    }
    if (Array.isArray(value)) {
      if (value.length === 0) return pad + '[]\n';
      let b = '';
      for (const item of value) {
        if (size(item) > 0) b += pad + '- ' + write(item, indent + 2).slice(indent + 2); else b += pad + '- ' + leaf(item) + '\n';
      }
      return b;
    }
    return pad + scalar(value) + '\n';
  }

  /* ---------- paths and names ---------- */
  function slug(v) {
    let s = String(v ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (s.length > 48) s = s.slice(0, 48);
    return s.length === 0 ? 'untitled' : s;
  }
  const pathOf = a => { const t = typeOf(a.type); return `${t.folder}/${t.sub ? t.sub + '/' : ''}${a.id}-${slug(a.title)}.${t.ext}`; };
  const provenance = a => (!a.ai ? '' : a.ai.reviewed ? 'AI-drafted, reviewed by a person' : 'AI-drafted, awaiting human review');
  const cell = c => String(c ?? '').split('|').join('\\|').split('\n').join(' ');
  const table = (head, rws) => `| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n` + rws.map(r => '| ' + r.map(cell).join(' | ') + ' |').join('\n') + '\n';

  function mermaid(a) {
    const parts = D.participantNames(a), alias = n => 'P' + (parts.indexOf(n) + 1);
    let b = 'sequenceDiagram\n  autonumber\n';
    for (const n of parts) b += `  participant ${alias(n)} as ${n}\n`;
    for (const s of rows(a, 'steps').filter(r => parts.includes(r.from) && parts.includes(r.to))) b += `  ${alias(s.from)}${s.kind === 'async' ? '-->>' : '->>'}${alias(s.to)}: ${s.msg}\n`;
    return b;
  }
  const frontMatter = (graph, a) => {
    const m = { id: a.id, title: a.title, status: a.status, owner: a.owner.length > 0 ? a.owner : 'unassigned', stage: typeOf(a.type).stage, upstream: [...a.up], downstream: graph.kids(a.id).map(x => x.id) };
    if (a.ai) m.provenance = provenance(a);
    return m;
  };

  function markdown(graph, ins, a) {
    const type = typeOf(a.type), downstream = graph.kids(a.id).map(x => x.id);
    const head = [['Status', a.status], ['Owner', a.owner.length > 0 ? a.owner : 'unassigned'], ['Stage', type.stage], ['Upstream', a.up.length > 0 ? a.up.join(', ') : '—'], ['Downstream', downstream.length > 0 ? downstream.join(', ') : '—']];
    if (a.ai) head.push(['Provenance', provenance(a)]);
    for (const f of type.fields) if ((f.kind === 'text' || f.kind === 'select') && text(a, f.key).trim()) head.push([f.label, text(a, f.key)]);
    let b = `# ${a.id} — ${a.title}\n\n` + table(['Field', 'Value'], head);
    const section = (title, body) => { b += `\n## ${title}\n\n${body}\n`; };
    for (const f of type.fields) {
      if (f.kind === 'long' && text(a, f.key).trim()) section(f.label, f.mono ? '```\n' + text(a, f.key) + '\n```' : text(a, f.key));
      else if (f.kind === 'list' && lines(a, f.key).length > 0) section(f.label, lines(a, f.key).map(x => '- ' + x).join('\n'));
      else if (f.kind === 'pick' && picks(a, f.key).length > 0) section(f.label, picks(a, f.key).map(i => '- ' + f.options[i]).join('\n'));
      else if (f.kind === 'table' && filledRows(a, f.key).length > 0) section(f.label, table(f.columns.map(c => c.label), filledRows(a, f.key).map(r => f.columns.map(c => r[c.key]))).replace(/\s+$/, ''));
      else if (f.kind === 'checks') {
        const ans = answersOf(a, f.key);
        section(f.label, f.items.map((item, i) => `- [${answerAt(ans, i) === 'yes' ? 'x' : ' '}] ${item}${answerAt(ans, i) === 'no' ? ' (no)' : ''}`).join('\n') + `\n\nOutcome: **${D.reviewOutcome(ans, f.items.length)}**`);
      } else if (f.kind === 'gate') {
        const ans = answersOf(a, f.key);
        section(f.label, table(['#', 'Check', 'Answer'], C.gate.map((g, i) => [String(i + 1), g.q, answerAt(ans, i) ?? '—'])) + `\nOutcome: **${D.gateOutcome(ans)}**`);
      }
    }
    if (type.key === 'dyn') section('Diagram', '```mermaid\n' + mermaid(a) + '```');
    if (type.key === 'aer') {
      section('Evidence table', table(['Driver', 'Scenario', 'Check', 'Evidence', 'Closed'], ins.chains.map(c => [c.driver.id + ' ' + c.driver.title, c.scenarios.length > 0 ? c.scenarios.map(x => x.id).join(', ') : '—', c.checks.length > 0 ? c.checks.map(x => x.id).join(', ') : '—', c.evidence.length > 0 ? c.evidence.map(x => x.id).join(', ') : '—', c.closed ? 'yes' : 'no'])).replace(/\s+$/, ''));
    }
    if (a.status === 'SUPERSEDED') b += `\nSuperseded by ${a.by}.\n`;
    if (a.status === 'RETIRED') b += `\nRetired: ${a.reason}\n`;
    return b;
  }
  function yamlFile(graph, a) {
    const map = frontMatter(graph, a);
    for (const f of typeOf(a.type).fields) {
      map[f.key] = f.kind === 'table' ? filledRows(a, f.key).map(r => Object.fromEntries(f.columns.map(c => [c.key, r[c.key]])))
        : f.kind === 'list' ? lines(a, f.key) : f.kind === 'pick' ? [...picks(a, f.key)]
        : f.kind === 'gate' ? Object.fromEntries(C.gate.map((g, i) => [g.q, answerAt(answersOf(a, f.key), i) ?? 'unanswered']))
        : f.kind === 'checks' ? { ...answersOf(a, f.key) } : text(a, f.key);
    }
    if (a.type === 'chg') map.outcome = D.gateOutcome(answersOf(a, 'gate'));
    return write(map);
  }
  function structurizr(a) {
    const ref = n => 'e_' + slug(n).replace(/-/g, '_'), q = quote;
    const named = key => rows(a, key).filter(r => r.name && r.name.trim());
    const system = text(a, 'system').trim(), systemRef = ref(system.length > 0 ? system : 'system');
    let b = `workspace ${q(a.title)} {\n  model {\n`;
    for (const p of named('people')) b += `    ${ref(p.name)} = person ${q(p.name)} ${q(p.desc)}\n`;
    b += `    ${systemRef} = softwareSystem ${q(system)} "" {\n`;
    for (const c of named('containers')) b += `      ${ref(c.name)} = container ${q(c.name)} ${q(c.desc)} ${q(c.tech)}\n`;
    b += '    }\n';
    for (const e of named('externals')) b += `    ${ref(e.name)} = softwareSystem ${q(e.name)} ${q(e.desc)} "External"\n`;
    for (const r of rows(a, 'rels').filter(x => x.from.length > 0 && x.to.length > 0)) b += `    ${ref(r.from)} -> ${ref(r.to)} ${q(r.label)} ${q(r.proto)}\n`;
    return b + `  }\n  views {\n    systemContext ${systemRef} "${a.id}-context" { include * autolayout lr }\n    container ${systemRef} "${a.id}" { include * autolayout lr }\n  }\n}\n`;
  }
  function openApi(a) {
    const of = t => ({ type: t }), refTo = n => ({ $ref: '#/components/schemas/' + n });
    const schemas = { Problem: { type: 'object', properties: { type: of('string'), title: of('string'), status: of('integer'), detail: of('string'), traceId: of('string'), retryable: of('boolean') } } };
    for (const row of filledRows(a, 'fields')) {
      const name = row.schema.trim(), field = row.field.trim();
      if (!name || !field) continue;
      if (!schemas[name]) schemas[name] = { type: 'object', properties: {}, required: [] };
      schemas[name].properties[field] = row.type.includes('date') ? { type: 'string', format: row.type } : of(row.type.length > 0 ? row.type : 'string');
      if (row.req === 'yes') schemas[name].required.push(field);
    }
    const paths = {};
    for (const e of filledRows(a, 'endpoints')) {
      const op = { summary: e.summary };
      if (e.idem === 'Required') op.parameters = [{ name: 'Idempotency-Key', in: 'header', required: true, schema: of('string') }];
      if (e.body.length > 0) op.requestBody = { required: true, content: { 'application/json': { schema: refTo(e.body) } } };
      const success = { description: 'Success' };
      if (e.resp.length > 0) success.content = { 'application/json': { schema: refTo(e.resp) } };
      const responses = { [e.ok.length > 0 ? e.ok : '200']: success };
      for (const code of e.errors.split(',').map(c => c.trim()).filter(Boolean)) responses[code] = { description: 'Error', content: { 'application/problem+json': { schema: refTo('Problem') } } };
      op.responses = responses;
      const path = e.path.length > 0 ? e.path : '/';
      if (!paths[path]) paths[path] = {};
      paths[path][(e.method.length > 0 ? e.method : 'GET').toLowerCase()] = op;
    }
    const cleaned = {};
    for (const [name, s] of Object.entries(schemas)) { const copy = {}; for (const [k, v] of Object.entries(s)) if (k !== 'required' || (Array.isArray(v) && v.length > 0)) copy[k] = v; cleaned[name] = copy; }
    const title = text(a, 'title2');
    return write({ openapi: '3.0.3', info: { title: title.length > 0 ? title : a.title, version: '1.0.0' }, paths, components: { schemas: cleaned } });
  }
  function asyncApi(a) {
    const of = (t, f) => (f ? { type: t, format: f } : { type: t });
    const channels = {}, messages = {}, fields = filledRows(a, 'fields'), or = (v, d) => (v.length > 0 ? v : d);
    for (const evt of filledRows(a, 'events')) {
      const name = evt.name.trim(); if (!name) continue;
      const properties = {};
      for (const f of fields.filter(x => x.event === name && x.field.length > 0)) properties[f.field] = of(f.type.length > 0 ? f.type : 'string');
      messages[name] = { name: `${name}.v${or(evt.ver, '1')}`, summary: `Producer ${or(evt.producer, '?')}; consumers ${or(evt.consumers, '?')}; ordering key ${or(evt.key, 'none')}`, payload: { allOf: [{ $ref: '#/components/schemas/Envelope' }, { type: 'object', properties: { data: { type: 'object', properties } } }] } };
      const topic = or(evt.topic.trim(), 'topic');
      if (!channels[topic]) channels[topic] = { subscribe: { message: { oneOf: [] } } };
      channels[topic].subscribe.message.oneOf.push({ $ref: '#/components/messages/' + name });
    }
    const envelope = { type: 'object', required: ['eventId', 'type', 'occurredAt', 'correlationId', 'source'], properties: { eventId: of('string', 'uuid'), type: of('string'), occurredAt: of('string', 'date-time'), correlationId: of('string'), source: of('string'), data: of('object') } };
    return write({ asyncapi: '2.6.0', info: { title: a.title, version: '1.0.0' }, channels, components: { messages, schemas: { Envelope: envelope } } });
  }
  const render = (graph, ins, a) => { switch (typeOf(a.type).ext) { case 'dsl': return structurizr(a); case 'openapi.yaml': return openApi(a); case 'asyncapi.yaml': return asyncApi(a); case 'yaml': return yamlFile(graph, a); default: return markdown(graph, ins, a); } };

  const cmpIgnoreCase = (x, y) => { const a = x.toUpperCase(), b = y.toUpperCase(); return a < b ? -1 : a > b ? 1 : 0; };
  const cmpOrdinal = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  function projectFiles(graph, ins) {
    const sorted = [...graph.assets].sort((x, y) => cmpIgnoreCase(pathOf(x), pathOf(y)) || cmpOrdinal(pathOf(x), pathOf(y)));
    const ids = xs => xs.map(a => a.id).join(', ');
    const index = sorted.map(a => `  - {id: ${a.id}, path: ${pathOf(a)}, owner: ${scalar(a.owner.length > 0 ? a.owner : 'unassigned')}, status: ${a.status},` + (!a.ai ? '' : ` provenance: ${a.ai.reviewed ? 'ai-reviewed' : 'ai-unreviewed'},`) + ` upstream: [${a.up.join(', ')}], downstream: [${ids(graph.kids(a.id))}]}`).join('\n');
    const files = [
      { path: 'README.md', text: `# ${graph.projectName} — architecture specifications\n\nGenerated by SDA Studio.\n\n` + table(['Folder', 'Assets'], C.folders.map(f => { const i = ids(sorted.filter(a => typeOf(a.type).folder === f.key)); return [`${f.key}/ ${f.name}`, i.length > 0 ? i : '—']; })) + '\n`asset-index.yaml` is the source of truth: every ID resolves to one file.\n' },
      { path: 'asset-index.yaml', text: '# asset index: CI checks that every id resolves, every upstream exists, no APPROVED asset depends on a DRAFT\nassets:\n' + index + '\n' },
      { path: 'conventions/id-scheme.md', text: '# ID scheme: one prefix, one meaning\n\n' + table(['Prefix', 'Meaning', 'Folder'], C.catalog.map(t => [t.prefix + (t.area ? '-[AREA]' : '') + '-###', t.name, t.folder])) + '\nAreas for QA and FF: ' + C.areas.map(a => a.key).join(', ') + '.\n' },
      { path: 'conventions/status-lifecycle.md', text: '# Status lifecycle\n\n`DRAFT → PROPOSED → APPROVED → SUPERSEDED | RETIRED`\n\n- One vocabulary for every asset, the ARS included.\n- An APPROVED asset may not depend on a DRAFT asset (FF-GOV-001).\n- Changing an APPROVED contract needs a CHG record and the compatibility gate.\n- DEPRECATED is not used: say SUPERSEDED (by an ID) or RETIRED (with a reason).\n' },
    ];
    for (const a of sorted) files.push({ path: pathOf(a), text: render(graph, ins, a) });
    return files;
  }
  const bundle = files => files.map(f => `<!-- file: ${f.path} -->\n\n` + (f.path.endsWith('.md') ? f.text : '```' + (f.path.endsWith('.dsl') ? '' : 'yaml') + '\n' + f.text + '```\n')).join('\n---\n\n');

  window.SdaFiles = { pathOf, slug, render, projectFiles, bundle };
})();
