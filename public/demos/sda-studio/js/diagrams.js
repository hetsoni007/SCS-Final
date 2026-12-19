/* SDA Studio · diagrams: trace graph, container (C4) diagram and sequence diagram, drawn as inline SVG that inherits the theme tokens. */
const clip = (s, n) => { s = text(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const ARROW_DEFS = '<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="arrowhead"/></marker></defs>';

function traceSvg(focus) {
  const W = 142, H = 40, GX = 46, GY = 10, TOP = 40, PAD = 14;
  const cols = STAGES.map(() => []);
  for (const a of [...all()].sort((x, y) => x.id.localeCompare(y.id))) cols[STAGE_NO[TYPE[a.type].stage]].push(a);
  const pos = {};
  cols.forEach((list, c) => list.forEach((a, r) => { pos[a.id] = { x: PAD + c * (W + GX), y: TOP + r * (H + GY), c }; }));
  const width = PAD * 2 + STAGES.length * W + (STAGES.length - 1) * GX, height = TOP + Math.max(1, ...cols.map(c => c.length)) * (H + GY) + PAD;
  const lit = focus && find(focus) ? new Set([focus, ...ancestors(focus).map(x => x.id), ...descendants(focus).map(x => x.id)]) : null;
  const tone = on => (lit ? (on ? ' on' : ' off') : '');
  let edges = '', nodes = '', heads = '';
  for (const a of all()) for (const u of a.up) {
    const p = pos[u], q = pos[a.id];
    if (!p || !q) continue;
    const y1 = p.y + H / 2, y2 = q.y + H / 2;
    const d = q.c > p.c
      ? `M${p.x + W} ${y1}C${p.x + W + GX * 0.6} ${y1} ${q.x - GX * 0.6} ${y2} ${q.x} ${y2}`
      : `M${p.x + W} ${y1}C${p.x + W + 30} ${y1} ${q.x + W + 30} ${y2} ${q.x + W} ${y2}`;
    edges += `<path class="edge${tone(lit && lit.has(u) && lit.has(a.id))}" d="${d}"/>`;
  }
  STAGES.forEach((s, c) => { heads += `<text class="colhead" x="${PAD + c * (W + GX)}" y="20" style="fill:var(--s${c})">${c + 1} · ${s.name}</text><line x1="${PAD + c * (W + GX)}" x2="${PAD + c * (W + GX) + W}" y1="28" y2="28" style="stroke:var(--s${c})" stroke-width="2"/>`; });
  for (const a of all()) {
    const p = pos[a.id], errors = countOf(a, 'error');
    nodes += `<g class="node${tone(lit && lit.has(a.id))}${a.id === focus ? ' focus' : ''}" data-do="focus" data-id="${esc(a.id)}" tabindex="0" role="button" aria-label="${esc(a.id + ' ' + a.title)}">
<rect x="${p.x}" y="${p.y}" width="${W}" height="${H}" rx="5"/><rect x="${p.x}" y="${p.y}" width="4" height="${H}" rx="2" style="fill:var(--s${p.c})"/>
<text class="nid" x="${p.x + 12}" y="${p.y + 16}">${esc(a.id)}</text><text class="ntitle" x="${p.x + 12}" y="${p.y + 31}">${esc(clip(a.title, 22))}</text>
<circle class="st-${a.status}" cx="${p.x + W - 12}" cy="${p.y + 12}" r="4.5"/>${errors ? `<circle class="errdot" cx="${p.x + W - 12}" cy="${p.y + 29}" r="3.5"/>` : ''}</g>`;
  }
  return `<svg class="trace" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Trace graph of all assets by stage">${heads}${edges}${nodes}</svg>`;
}

/* Point where the segment from the centre of box b towards (tx,ty) leaves the box. */
function boxExit(b, tx, ty) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, dx = tx - cx, dy = ty - cy;
  if (!dx && !dy) return [cx, cy];
  const k = Math.min(dx ? (b.w / 2) / Math.abs(dx) : Infinity, dy ? (b.h / 2) / Math.abs(dy) : Infinity);
  return [cx + dx * k, cy + dy * k];
}
function c4Svg(a) {
  const named = k => (a.f[k] || []).filter(r => text(r.name));
  const BW = 172, BH = 60, GX = 34, GY = 76, PAD = 30, PER = 4;
  const rows = [];
  if (named('people').length) rows.push({ kind: 'person', items: named('people') });
  const cont = named('containers'), firstBox = rows.length;
  for (let i = 0; i < cont.length; i += PER) rows.push({ kind: 'container', items: cont.slice(i, i + PER) });
  const lastBox = rows.length - 1;
  if (named('externals').length) rows.push({ kind: 'external', items: named('externals') });
  if (!rows.length) return '<p class="muted">Add people, containers or external systems to see the diagram.</p>';
  const most = Math.max(...rows.map(r => r.items.length)), width = PAD * 2 + most * BW + (most - 1) * GX, height = PAD * 2 + rows.length * BH + (rows.length - 1) * GY;
  const box = {};
  let shapes = '', lines = '';
  rows.forEach((row, r) => {
    const span = row.items.length * BW + (row.items.length - 1) * GX, x0 = (width - span) / 2;
    row.items.forEach((it, i) => {
      const b = box[text(it.name)] = { x: x0 + i * (BW + GX), y: PAD + r * (BH + GY), w: BW, h: BH };
      shapes += `<g class="c4 ${row.kind}"><rect x="${b.x}" y="${b.y}" width="${BW}" height="${BH}" rx="${row.kind === 'person' ? 30 : 6}"/><text class="c4name" x="${b.x + BW / 2}" y="${b.y + 25}">${esc(clip(it.name, 24))}</text><text class="c4sub" x="${b.x + BW / 2}" y="${b.y + 43}">${esc(clip(row.kind === 'container' ? it.tech || it.desc : it.desc, 30))}</text></g>`;
    });
  });
  let boundary = '';
  if (cont.length) {
    const y = PAD + firstBox * (BH + GY) - 38, h = (lastBox - firstBox + 1) * BH + (lastBox - firstBox) * GY + 76;
    boundary = `<rect class="boundary" x="8" y="${y}" width="${width - 16}" height="${h}" rx="8"/><text class="boundarylabel" x="18" y="${y + 14}">${esc(text(a.f.system) || 'System')}</text>`;
  }
  for (const r of a.f.rels || []) {
    const from = box[r.from], to = box[r.to];
    if (!from || !to || from === to) continue;
    if (from.y === to.y) {
      /* Same row: arc over the boxes when reading left to right, under them on the way back, so labels stay clear of the boxes. */
      const over = to.x > from.x, y = over ? from.y : from.y + from.h, bend = over ? -30 : 30, xa = from.x + from.w / 2 + (over ? 24 : -24), xb = to.x + to.w / 2 + (over ? -24 : 24);
      lines += `<path class="rel" d="M${xa} ${y}C${xa} ${y + bend} ${xb} ${y + bend} ${xb} ${y}" marker-end="url(#arr)"/>`;
      if (text(r.label)) lines += `<text class="rellabel" x="${(xa + xb) / 2}" y="${y + bend * 0.75 + (over ? -4 : 12)}">${esc(clip(r.label, Math.max(14, Math.round(Math.abs(xb - xa) / 6))))}</text>`;
      continue;
    }
    const [x1, y1] = boxExit(from, to.x + to.w / 2, to.y + to.h / 2), [x2, y2] = boxExit(to, from.x + from.w / 2, from.y + from.h / 2);
    lines += `<line class="rel" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#arr)"/>`;
    if (text(r.label)) lines += `<text class="rellabel" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 3}">${esc(clip(r.label, 26))}</text>`;
  }
  return `<svg class="c4svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Container diagram">${ARROW_DEFS}${boundary}${shapes}${lines}</svg>`;
}
function sequenceSvg(a) {
  const ps = participantNames(a), steps = (a.f.steps || []).filter(r => ps.includes(r.from) && ps.includes(r.to));
  if (!ps.length) return '<p class="muted">Add participants and interactions to see the diagram.</p>';
  const COL = 176, PAD = 20, TOP = 16, HEAD = 38, STEP = 46;
  const x = n => PAD + ps.indexOf(n) * COL + COL / 2, width = PAD * 2 + ps.length * COL, height = TOP + HEAD + 30 + steps.length * STEP + 16;
  let out = '';
  for (const n of ps) out += `<line class="lifeline" x1="${x(n)}" x2="${x(n)}" y1="${TOP + HEAD}" y2="${height - 8}"/><rect class="actor" x="${x(n) - 74}" y="${TOP}" width="148" height="${HEAD}" rx="5"/><text class="c4name" x="${x(n)}" y="${TOP + 24}">${esc(clip(n, 20))}</text>`;
  steps.forEach((s, i) => {
    const y = TOP + HEAD + 44 + i * STEP, x1 = x(s.from), x2 = x(s.to), dash = s.kind === 'async' ? ' async' : '';
    if (x1 === x2) out += `<path class="rel${dash}" d="M${x1} ${y - 12}h34v16h-30" marker-end="url(#arr)"/><text class="steplabel" x="${x1 + 42}" y="${y - 1}" text-anchor="start">${i + 1}. ${esc(clip(s.msg, 28))}</text>`;
    else out += `<line class="rel${dash}" x1="${x1}" y1="${y}" x2="${x2 + (x2 > x1 ? -2 : 2)}" y2="${y}" marker-end="url(#arr)"/><text class="steplabel" x="${(x1 + x2) / 2}" y="${y - 7}">${i + 1}. ${esc(clip(s.msg, Math.round(Math.abs(x2 - x1) / 7)))}</text>`;
  });
  return `<svg class="seqsvg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Sequence diagram">${ARROW_DEFS}${out}</svg>`;
}
/* Health ring: score in the centre, arc proportional to the score. */
function ringSvg(score, size) {
  const r = size / 2 - size * 0.09, c = 2 * Math.PI * r, tone = score >= 80 ? 'ok' : score >= 55 ? 'warn' : 'bad';
  return `<svg class="ring ${tone}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle class="track" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${size * 0.09}"/><circle class="arc" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${size * 0.09}" stroke-dasharray="${(c * score / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="50%" dy=".35em" style="font-size:${size * 0.32}px">${score}</text></svg>`;
}
