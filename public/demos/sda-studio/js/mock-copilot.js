/* SDA Studio demo · the copilot, scripted.
   In the product the copilot calls the Claude API through the server. This demo has no server and no key, so the same
   requests are answered here from the project's own data: reviews come from the Studio's rule findings, suggestions from its
   next-action list, explanations from the asset's links. Drafts are short canned examples. Everything is labelled as a demo. */
(function () {
  'use strict';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const jsonRes = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const DEMO_NOTE = 'Scripted demo copilot: no AI model is called here. The real product sends this request to Claude.';

  /* ---------- helpers over the open project (globals of the front end) ---------- */
  const idFrom = prompt => { const m = /<data name="asset">[\s\S]*?"id":\s*"([A-Za-z0-9-]+)"/.exec(prompt || ''); return m ? m[1] : null; };
  const promptOf = body => { const m = body.messages && body.messages[0]; return !m ? '' : typeof m.content === 'string' ? m.content : (m.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n'); };

  /* ---------- canned drafts, by asset type and field ---------- */
  const DRAFTS = {
    qa: { source: 'Dealer submitting an application', stimulus: 'A dealer submits a complete application during the evening peak', env: 'Production, normal operation, 200 requests a second', artifact: 'Decision service', response: 'The service returns an approve, decline or refer decision with reason codes', measure: '95% of decisions return in under 2 seconds' },
    drv: { statement: 'Dealers decide in the showroom, so a decision has to come back while the customer is still at the desk.', priority: 'High', source: 'Dealer relations', measure: 'Median decision time under 2 seconds' },
    con: { kind: 'Regulatory', source: 'Fair lending rules', constraint: 'Every decline must carry specific, recorded reasons that can be sent to the applicant.', impact: 'The decision service must store reason codes with each decision and keep them for the retention period.' },
    ff: { assertion: 'The 95th percentile of decision latency in the load test stays under 2000 ms.', where: 'CI load-test stage', cadence: 'every PR', onfail: 'Block the merge and notify the owning team.' },
    adr: { context: 'The decision service needs a policy engine. Policies change weekly and must be versioned, signed and replayable.', decision: 'Package policies as signed, versioned bundles that the service loads at start-up and on a controlled refresh.', pos: ['Policy changes ship without a code release', 'Every decision can be replayed against the exact bundle that made it'], neg: ['A signing and rollout pipeline has to be built and run'], review: 'Review when the number of policies doubles or after the first audit.', options: [{ opt: 'Policies in application code', fit: 'Simple to start', cost: 'Low', risk: 'Every change is a release', rev: 'Hard' }, { opt: 'Signed policy bundles', fit: 'Fast, auditable changes', cost: 'Medium', risk: 'Pipeline to maintain', rev: 'Medium' }] },
    rsk: { risk: 'A tampered policy bundle changes decisions without anyone noticing.', like: 'Low', impact: 'High', treatment: 'Sign every bundle, verify the signature at load time and alert on any failure.', owner2: 'Security lead' },
    grd: { rules: ['No NPI in events or logs', 'No prohibited-basis attributes reach decision inputs', 'Every decision is stored with its reason codes'], enforced: 'Architecture tests in CI and a runtime check at the API boundary' },
    ext: { provider: 'Credit bureau', used: 'Pulls a credit report for each application.', crit: 'High', failure: 'Fall back to the secondary bureau, then refer to manual review.', data: 'NPI', sandbox: 'Yes', contract: 'Master services agreement' },
    slice: { goal: 'Decide a simple application end to end.', scope: 'Intake, bureau pull, policy decision and reason codes for one product.', out: ['Funding', 'Servicing hand-off'], tasks: ['Build intake API', 'Integrate the bureau', 'Load the policy bundle'], done: ['A test application is decided in under 2 seconds'], tests: ['End-to-end decision test', 'Replay test'], order: 'Intake, then bureau, then policy', rollout: 'Dark launch behind a flag, then 5% of dealers.', rollback: 'Switch the flag off; applications go back to the old path.' },
    rte: { check: 'Decision latency load test', result: 'pass', source: 'CI run', date: new Date().toISOString().slice(0, 10) },
  };
  function cannedValue(asset, key, prop) {
    const v = (DRAFTS[asset.type] || {})[key];
    if (prop.enum) return prop.enum.includes(v) ? v : prop.enum[0];
    if (v !== undefined) return v;
    if (prop.type === 'array' && prop.items && prop.items.type === 'integer') return [0];
    if (prop.type === 'array' && prop.items && prop.items.type === 'object') return [Object.fromEntries(Object.entries(prop.items.properties || {}).map(([k, p]) => [k, p.enum ? p.enum[0] : 'Example ' + k]))];
    if (prop.type === 'array') return ['First point to confirm', 'Second point to confirm'];
    return `${prop.description ? prop.description.split('. Example')[0] : key}: a first draft for “${asset.title}”. Replace it with your own facts.`;
  }
  function draft(prompt, schema) {
    const a = find(idFrom(prompt));
    if (!a) return { fields: {}, assumptions: [DEMO_NOTE] };
    const props = (schema.properties.fields && schema.properties.fields.properties) || {}, fields = {};
    for (const f of TYPE[a.type].fields) {
      if (!(f.key in props)) continue;
      const blank = isBlank(f, a.f[f.key]) || (f.kind === 'table' && !filledRows(f, a).length);
      if (blank) fields[f.key] = cannedValue(a, f.key, props[f.key]);
    }
    const out = { fields, assumptions: [DEMO_NOTE, 'The values above are examples for a US auto-finance origination system.'] };
    if (!a.up.length) { const p = all().find(x => TYPE[x.type].stage !== TYPE[a.type].stage && canLink(a, x.id)); if (p) out.upstream = [p.id]; }
    return out;
  }

  /* ---------- review: from the Studio's own rule findings ---------- */
  function review(prompt) {
    const a = find(idFrom(prompt)), n = REVIEW_CHECKS.length;
    if (!a) return { checks: Array(n).fill('yes'), summary: DEMO_NOTE, findings: [] };
    const found = issuesOf(a), errs = found.filter(f => f.level === 'error'), warns = found.filter(f => f.level === 'warn');
    const checks = Array(n).fill('yes');
    const flag = (cond, i) => { if (cond) checks[i] = 'no'; };
    const has = (...codes) => found.some(f => codes.includes(f.code));
    flag(has('ADR-DRIVER', 'QA-DRIVER', 'ORPHAN'), 0); flag(has('ADR-OPTIONS'), 1); flag(a.type === 'adr' && !cleanList(a.f.neg).length, 2);
    flag(has('ADR-EVIDENCE', 'QA-VERIFY', 'FF-PROTECTS'), 3); flag(has('NPI', 'PROHIB', 'CON-USE'), 4); flag(has('OWNER'), 5); flag(has('DANGLING', 'GOV'), 6); flag(has('PLACEHOLDER', 'REQ'), 7);
    const findings = found.filter(f => f.level !== 'info').slice(0, 8).map(f => ({ severity: f.level === 'error' ? 'High' : 'Medium', text: f.msg, action: f.fix ? f.fix.label || 'Apply the suggested fix.' : 'Resolve this finding, then review again.' }));
    const met = checks.filter(c => c === 'yes').length;
    return { checks, summary: `${a.id} meets ${met} of ${n} checks. ${errs.length ? errs.length + ' rule error(s) block promotion. ' : ''}${warns.length ? warns.length + ' warning(s) are open. ' : ''}${!found.length ? 'The Studio’s rules raise nothing on it. ' : ''}(${DEMO_NOTE})`, findings };
  }

  /* ---------- next: from the server-style next actions ---------- */
  function next() {
    const out = [];
    for (const act of nextActions()) {
      const c = act.act && act.act.create; if (!c || !TYPE[c.type]) continue;
      out.push({ type: c.type, area: c.area || 'PERF', title: act.title.replace(/^(Create|Define|Add|Record|Write|Plan)\s+(an?\s+|the\s+)?/i, '').replace(/ for .*/, '') || TYPE[c.type].name, why: act.why, upstream: (c.up || []).filter(id => find(id)) });
      if (out.length === 5) break;
    }
    return { suggestions: out };
  }

  /* ---------- explanations and answers ---------- */
  function explain(prompt) {
    const a = find(idFrom(prompt)); if (!a) return DEMO_NOTE;
    const t = TYPE[a.type], plain = /no architecture background/.test(prompt), up = parents(a), down = kids(a.id), found = issuesOf(a);
    const names = xs => xs.slice(0, 4).map(x => `${x.id} (${x.title})`).join(', ') + (xs.length > 4 ? ` and ${xs.length - 4} more` : '');
    const open = found.filter(f => f.level !== 'info');
    if (plain) {
      return `${a.id} is a ${t.name.toLowerCase()}: ${t.about.charAt(0).toLowerCase() + t.about.slice(1)}\n\nThink of it as one card in a binder. ${up.length ? `It answers to ${names(up)}, which is the reason it exists.` : 'It starts a chain, so nothing above it asks for it.'} ${down.length ? `Other cards rely on it: ${names(down)}.` : 'Nothing relies on it yet.'}\n\nIts status is ${a.status}${a.owner ? ` and ${a.owner} owns it` : ' and nobody owns it yet'}. ${open.length ? `Next, deal with this: ${open[0].msg}.` : 'The rules raise nothing on it, so a person can review it for sense and move it forward.'}\n\n(${DEMO_NOTE})`;
    }
    return `**${a.id}: ${a.title}** is a ${t.name} in the ${t.stage} stage (${a.status}${a.owner ? ', owner ' + a.owner : ', no owner'}).\n\nUpstream: ${up.length ? names(up) : 'none, so it roots a chain'}. Downstream: ${down.length ? names(down) : 'none yet'}. A change here reaches ${descendants(a.id).length} asset(s).\n\n${open.length ? 'Open findings: ' + open.slice(0, 3).map(f => `${f.code}: ${f.msg}`).join('; ') + '.' : 'No open findings.'} ${a.status === 'APPROVED' ? 'It is approved and locked: change it through a new version or a CHG record.' : 'It is editable; promotion needs its upstream assets approved and its required fields filled.'}\n\n(${DEMO_NOTE})`;
  }
  const lastUserText = messages => { const m = [...messages].reverse().find(x => x.role === 'user' && (typeof x.content === 'string' || x.content.some(b => b.type === 'text'))); return m ? (typeof m.content === 'string' ? m.content : m.content.filter(b => b.type === 'text').map(b => b.text).join('\n')) : ''; };
  function planTools(q) {
    const s = q.toLowerCase(), id = (/[A-Z]+(?:-[A-Z]+)?-\d{3}/.exec(q) || [])[0];
    const calls = [];
    if (id) { calls.push({ name: 'get_asset', input: { id } }); calls.push({ name: 'trace', input: { id } }); }
    else if (/evidence|decision|adr/.test(s)) calls.push({ name: 'list_assets', input: { type: 'adr' } }, { name: 'get_findings', input: { level: 'error' } });
    else if (/health|score|ready|status|how.*(doing|good)/.test(s)) calls.push({ name: 'project_health', input: {} });
    else if (/error|problem|wrong|fix|block|finding|issue/.test(s)) calls.push({ name: 'get_findings', input: { level: 'error' } });
    else if (/driver|chain|open|missing/.test(s)) calls.push({ name: 'project_health', input: {} }, { name: 'list_assets', input: { type: 'drv' } });
    else calls.push({ name: 'project_health', input: {} }, { name: 'get_findings', input: {} });
    return calls.slice(0, 2);
  }
  function answerFrom(q, results) {
    const parts = results.map(r => (typeof r.content === 'string' ? r.content : '')).filter(Boolean);
    const ids = [...new Set(parts.join('\n').match(/[A-Z]+(?:-[A-Z]+)?-\d{3}/g) || [])].slice(0, 8);
    const lines = parts.join('\n').split('\n').filter(l => l.trim() && l.length < 220 && !l.startsWith('{')).slice(0, 8);
    let health = null; for (const p of parts) { try { const j = JSON.parse(p); if (j && j.score !== undefined) health = j; } catch (e) { /* not json */ } }
    let out = '';
    if (health) out += `The project scores **${health.score}/100**: coverage ${Math.round(health.coverage * 100)}%, chain closure ${Math.round(health.closure * 100)}%, ${health.errors} rule error(s). ${(health.openChains || []).length ? 'Open chains: ' + health.openChains.map(c => `${c.driver} (missing ${c.missing.join(', ')})`).join('; ') + '.' : 'Every driver chain is closed.'}\n\n`;
    if (lines.length) out += lines.map(l => '- ' + l.replace(/^[-*]\s*/, '')).join('\n') + '\n\n';
    if (ids.length) out += `Look at ${ids.slice(0, 4).join(', ')} first.\n\n`;
    return (out || 'I could not find anything relevant in the project data.\n\n') + `(${DEMO_NOTE})`;
  }

  /* ---------- Messages-API-shaped replies ---------- */
  const sse = (events) => {
    const enc = new TextEncoder();
    return new Response(new ReadableStream({
      async start(c) { for (const [ev, data, wait] of events) { c.enqueue(enc.encode(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`)); if (wait) await sleep(wait); } c.close(); },
    }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
  };
  const chunks = s => s.match(/\S+\s*|\n+/g) || [];
  function streamText(text, tool) {
    const ev = [['message_start', { type: 'message_start', message: { id: 'msg_demo', type: 'message', role: 'assistant', content: [], model: 'demo' } }, 0], ['content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, 0]];
    for (let i = 0, parts = chunks(text); i < parts.length; i += 2) ev.push(['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: parts.slice(i, i + 2).join('') } }, 18]);
    ev.push(['content_block_stop', { type: 'content_block_stop', index: 0 }, 0]);
    (tool || []).forEach((t, k) => { const idx = k + 1; ev.push(['content_block_start', { type: 'content_block_start', index: idx, content_block: { type: 'tool_use', id: 'toolu_demo_' + k, name: t.name, input: {} } }, 0], ['content_block_delta', { type: 'content_block_delta', index: idx, delta: { type: 'input_json_delta', partial_json: JSON.stringify(t.input) } }, 30], ['content_block_stop', { type: 'content_block_stop', index: idx }, 0]); });
    ev.push(['message_delta', { type: 'message_delta', delta: { stop_reason: tool && tool.length ? 'tool_use' : 'end_turn' } }, 0], ['message_stop', { type: 'message_stop' }, 0]);
    return sse(ev);
  }

  async function messages(init) {
    await sleep(350);
    let body; try { body = JSON.parse(init.body); } catch (e) { return jsonRes(400, { title: 'Invalid request', detail: 'The body is not JSON.' }); }
    const tools = body.tools || [], submit = tools.find(t => t.name === 'submit'), prompt = promptOf(body);
    if (submit) {
      const props = (submit.input_schema && submit.input_schema.properties) || {};
      const input = props.suggestions ? next() : props.checks ? review(prompt) : draft(prompt, submit.input_schema);
      return jsonRes(200, { id: 'msg_demo', type: 'message', role: 'assistant', model: 'demo', stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'toolu_demo_submit', name: 'submit', input }] });
    }
    if (!body.stream) return jsonRes(200, { id: 'msg_demo', type: 'message', role: 'assistant', model: 'demo', stop_reason: 'end_turn', content: [{ type: 'text', text: 'OK (scripted demo copilot)' }] });
    const msgs = body.messages || [], last = msgs[msgs.length - 1];
    const afterTools = last && last.role === 'user' && Array.isArray(last.content) && last.content.some(b => b.type === 'tool_result');
    if (tools.length && !afterTools) return streamText('Let me look that up in the project.', planTools(lastUserText(msgs).split('\n\n')[0]));
    if (afterTools) return streamText(answerFrom(lastUserText(msgs), last.content.filter(b => b.type === 'tool_result')));
    return streamText(explain(prompt));
  }
  window.SdaCopilot = { messages };
})();
