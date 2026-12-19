/* SDA Studio · tours: a spotlight engine plus one full tour and a tour per capability. Every step has a plain-words text and an architect's text. */
const tour = { on: false, id: null, i: 0, audience: 'plain', steps: [], menu: false };
const firstOf = (...types) => { for (const t of types) { const a = all().find(x => x.type === t); if (a) return a; } return all()[0] || null; };
function tourBase() { if (co.open) { co.open = false; renderCopilot(); } closePalette(); if (ui.libOpen) { ui.libOpen = false; renderChrome(); } }
const toView = (view, extra) => () => { tourBase(); if (ui.view !== view || extra) go(view, extra || {}); };
const toAsset = (types, tab = 'write') => () => { tourBase(); const a = firstOf(...types); if (!a) return go('overview'); if (ui.view !== 'asset' || ui.id !== a.id || ui.tab !== tab) openAsset(a.id, tab); };
const toStage = name => () => { tourBase(); go('stage', { stage: name }); };
const toLibrary = () => { toView('overview')(); ui.libOpen = true; renderChrome(); };
const toCopilot = tab => () => { closePalette(); const a = firstOf('adr'); if (a && (ui.view !== 'asset' || ui.id !== a.id)) openAsset(a.id); openCopilot(tab); };
const step = (title, at, go, plain, expert) => ({ title, at, go, plain, expert });

const TOURS = [
  { id: 'full', name: 'The whole Studio', about: 'Start here. One pass over every part, from the loop to the export.', steps: [
    step('What this tool is for', null, toView('overview'), 'Big software needs agreed rules: what it must do, what it must never do, and how we know it works. This Studio keeps each rule as a small card, links the cards together, and checks that nothing is missing.', 'SDA Studio authors specification assets with IDs, owners, a lifecycle and typed links. The server lints them, scores chain closure, enforces promotion rules and generates the repository files; MongoDB is the system of record. The seeded project is an illustrative auto-finance Origination system.'),
    step('The loop', '#rail', toView('overview'), 'Work moves through eight stages, left to right, then round again. Each box shows how many cards the stage holds and how much of its essentials exist. Select a stage to see what belongs there.', 'REQUIRE, CONSTRAIN, MODEL, DECIDE, CONTRACT, IMPLEMENT, VERIFY, EVOLVE. The count is assets per stage; the meter is minimum-specification coverage for that stage. Each stage page lists its asset types and their usual upstream.'),
    step('The library', '#lib', toLibrary, 'Every card in the project, grouped by stage. The dot shows how settled a card is: hollow for a draft, half for proposed, solid for approved. A number means a rule is unhappy.', 'Assets grouped by stage, by repository folder or by status. Badges show error counts first, then warnings. The filter matches ID, title and type. Folder headings open the folder page.'),
    step('Health at a glance', '#health', toView('overview'), 'One number out of 100. It rises when the essentials exist, when each reason for the design is proven, and when no rule is broken. It says the paperwork is complete, not that the design is clever.', 'Score = 35% minimum-spec coverage + 45% mean chain closure + 20% error freedom, where eight or more lint errors zero the last term. It is a completeness and evidence measure, not a design-quality measure.'),
    step('Chains', '#chains', toView('overview'), 'Each row starts with a reason the system is built the way it is. To be believed, that reason needs a number to hit, a design that hits it, a check that runs, and proof the check passed.', 'One chain per driver: measurable quality scenario, at least one design asset, a fitness function, and passing evidence, found by walking downstream links. A chain is closed when all four exist.'),
    step('What to do next', '#next', toView('overview'), 'The Studio works out the most useful next job and offers a button to do it. Follow this list and the gaps close in a sensible order.', 'Ranked actions: missing ARS or drivers, open chain steps in order, first error per asset, then fixes for unused constraints and sandbox gaps. Each action opens an asset or creates one pre-linked.'),
    step('One card, one sheet', '#titleblock', toAsset(['adr']), 'Opening a card shows it as a sheet with a title block, like an engineering drawing: its ID, name, stage, owner, status and the file it becomes.', 'The title block carries the stable ID, title, stage, owner, lifecycle status and the generated repository path. IDs never change; QA and FF IDs include a quality area.'),
    step('Filling it in', '#form', toAsset(['adr']), 'Each kind of card asks for the things that kind needs. A decision asks what was considered, what was chosen, and what it costs us.', 'Forms come from the type catalogue: text, long text, choices, lists, tables, a 12-question compatibility gate and a review checklist. Required fields are marked and enforced by rule REQ.'),
    step('Rules watch as you type', '#issues', toAsset(['adr']), 'This box lists what is wrong or thin on this card, in plain words, often with a button that fixes it by creating the missing card.', 'Lint findings have stable codes and three levels. Errors block promotion; warnings and notes do not. Fix buttons create the missing downstream asset already linked.'),
    step('Links make the chain', '#links', toAsset(['adr']), 'Cards point at the cards they answer to. A decision points at the reason behind it, and checks point back at the decision. The buttons suggest what usually comes next.', 'Upstream links are typed by convention, not enforced: the picker lists the usual upstream types first and refuses cycles. Downstream is derived. Suggested followers come from the catalogue.'),
    step('From draft to approved', '#lifecycle', toAsset(['adr']), 'A card starts as a draft, is proposed for others to check, and is then approved. An approved card is locked. If something stands in the way, the Studio says exactly what.', 'DRAFT, PROPOSED, APPROVED, then SUPERSEDED (by an ID) or RETIRED (with a reason). Promotion is blocked by lint errors, a missing owner, unreviewed AI content and, for approval, any DRAFT upstream (FF-GOV-001).'),
    step('The file it becomes', '.panel', toAsset(['adr'], 'file'), 'Every card turns into a real file a team can keep with its code. This is that file, ready to copy or download.', 'Generators emit Markdown with a metadata table, YAML, Structurizr DSL, OpenAPI 3.0 and AsyncAPI 2.6 skeletons, and Mermaid for sequence diagrams.'),
    step('See how it all connects', '#trace', toView('trace'), 'A map of every card, in stage order, with lines for the links. Select one to light up everything it relies on and everything that relies on it.', 'A stage-columned DAG. Focus highlights the transitive upstream and downstream closure, which is the impact set for a change to that asset.'),
    step('Run the checks', '#pipeline', toView('checks'), 'Press the button and the Studio checks the whole project in seven steps, the way an automatic gatekeeper would before work is accepted.', 'The same rules a CI job would run on the generated repository: ID resolution, status rules, the contract gate, NPI and prohibited-basis scans, measurable scenarios, chain closure, then everything else.'),
    step('Take it with you', '#files', toView('export'), 'All the files, arranged in folders. Download one, copy one, or take the lot as a single document or a project file you can reopen later.', 'A ten-folder repository layout with README, asset-index.yaml and conventions, generated on the server. Export is per file, as one Markdown bundle, or as project JSON, which can be opened again as a new project.'),
    step('Find or make anything', '.search', toView('overview'), 'Press Ctrl and K anywhere. Type part of a name to jump to a card, or type what you want to make.', 'The palette token-matches assets, types and commands. “new” narrows to creation. Types with a quality area ask for the area before the ID is minted.'),
    step('An assistant that proposes', '#aibtn', toView('overview'), 'The copilot can draft a card, review one, explain one or answer questions. It never changes anything by itself, and whatever it writes stays marked until a person checks it.', 'Requests go through the server, which holds the API key and enforces the model policy. Structured output is validated in the page and again on the server, which stamps applied drafts as AI-drafted; they cannot be promoted until reviewed.'),
    step('More tours', '#tourbtn', toView('overview'), 'That is the whole Studio. This button lists shorter tours, one for each thing you can do.', 'Capability tours cover creation, lifecycle, links, rules, health, contracts, diagrams, trace, checks, export, delivery, the copilot and project handling.'),
  ] },
  { id: 'create', name: 'Create an asset', about: 'Three ways to start a new card and where it lands.', steps: [
    step('Start from the palette', '.search', toView('overview'), 'Press Ctrl and K, type what you want, such as “decision”, and press Enter.', 'The palette lists all 41 types with prefix and stage. Singleton types such as the ARS open the existing asset instead.'),
    step('Start from a stage', '.types', toStage('DECIDE'), 'Each stage page shows the kinds of card that belong there, what each is for, and a New button.', 'Stage and folder pages render the catalogue: purpose, usual upstream prefixes and the generated path pattern for each type.'),
    step('Name it and own it', '#titleblock', toAsset(['adr']), 'A new card opens with its title selected. Give it a clear name and an owner.', 'The ID is minted as PREFIX-### or PREFIX-AREA-### from the highest existing number. An owner becomes mandatory at PROPOSED (rule OWNER).'),
    step('Start from a neighbour', '#links', toAsset(['drv']), 'The quickest way: open a card and press one of the “usually followed by” buttons. The new card arrives already linked.', 'Creating from a parent sets the upstream link and inherits the quality area, so the chain is correct from the first keystroke.'),
  ] },
  { id: 'lifecycle', name: 'Lifecycle and approval', about: 'How a card moves from draft to approved, and what stops it.', steps: [
    step('Three steps, then an ending', '#lifecycle', toAsset(['qa']), 'Draft means still being written. Proposed means ready for others to check. Approved means agreed, and locked.', 'One vocabulary for every asset: DRAFT, PROPOSED, APPROVED, SUPERSEDED, RETIRED. DEPRECATED is deliberately not used.'),
    step('What blocks a move', '#issues', toAsset(['asm']), 'A card cannot move forward while it has errors. The reasons appear under the buttons when you try.', 'Blockers: any error-level finding, unreviewed AI content, and for approval any upstream still in DRAFT (FF-GOV-001).'),
    step('Changing an approved card', '#lifecycle', toAsset(['ars']), 'An approved card is read-only. Reopen it as a draft to change it, replace it with a newer card, or retire it with a reason.', 'The server refuses edits to locked assets. Reopening is logged. Superseding needs a replacement of the same type; retiring needs a reason. Approved contracts should change through a CHG record and the gate.'),
    step('The mix across the project', '#health', toView('overview'), 'The overview shows how many cards sit in each state, so you can see how settled the whole plan is.', 'Status distribution sits beside the activity log, which records every creation, move, deletion and applied AI draft.'),
  ] },
  { id: 'links', name: 'Links and lineage', about: 'How cards connect, and how to follow a connection.', steps: [
    step('Upstream and downstream', '#links', toAsset(['qa']), 'Upstream is what this card answers to. Downstream is what depends on it. You add upstream links; downstream fills itself in.', 'Links are stored once, as upstream IDs. The picker lists the usual upstream types first and excludes descendants, so cycles cannot form.'),
    step('The full lineage', '.panel', toAsset(['qa'], 'lineage'), 'This tab lists everything this card depends on, however far back, and everything that depends on it.', 'Transitive ancestors and descendants, ordered by stage. This is the read and impact set for the asset.'),
    step('On the map', '#trace', () => { const a = firstOf('qa'); toView('trace', { focus: a ? a.id : null })(); }, 'The same lineage, lit up on the map of the whole project.', 'Focus dims everything outside the closure. Edges entering the same or an earlier stage loop on the right-hand side.'),
  ] },
  { id: 'rules', name: 'Rules and findings', about: 'What the Studio checks on each card and how to fix it.', steps: [
    step('Findings on a card', '#issues', toAsset(['ext', 'con']), 'Errors must be fixed. Warnings should be. Notes are reminders. Each one says what is wrong in a sentence.', 'About forty rules with stable codes: required fields, dangling links, governance, placeholders, orphans and type-specific rules such as QA-MEASURE, ADR-OPTIONS, NPI and SLICE-PROOF.'),
    step('Safety scans', '#form', toAsset(['evt']), 'Some rules protect people. An event may not carry personal details, and a lending decision may not see things like religion or marital status.', 'Field names in event payloads are scanned for NPI patterns (FF-SEC-001) and API and event fields for prohibited-basis attributes (GRD-001).'),
    step('Badges in the library', '#lib', toLibrary, 'A red number is a count of errors on that card; an amber one counts warnings.', 'Every save returns fresh findings and insights for the whole project, so badges, health and the margin always agree with the server.'),
    step('Everything at once', '#pipeline', toView('checks'), 'The Checks page runs every rule over every card and groups the results.', 'Findings are bucketed into seven CI-style stages; the final stage catches every code not claimed by an earlier one.'),
  ] },
  { id: 'health', name: 'Health and chains', about: 'What the score means and how to raise it.', steps: [
    step('The score', '#gauge', toView('overview'), 'This ring is always in view. Green is healthy, amber needs work, red is thin.', 'Thresholds: 80 and above, 55 to 79, below 55. Selecting it opens the overview.'),
    step('Three ingredients', '#health', toView('overview'), 'The bars show the three things the score is made of and how much each counts.', 'Coverage counts fifteen minimum-spec items. Closure averages the four chain steps over all drivers. Error freedom falls linearly to zero at eight errors.'),
    step('The essentials', '#coverage', toView('overview'), 'A short list of things every project should have, stage by stage. A hollow circle is a gap; select it to create the missing card.', 'The minimum specification set: ARS, drivers, a measurable scenario, constraints, guardrails, C4, a dynamic view, an ADR, a contract, deployment, security, a slice, a fitness function, an agent brief and evidence.'),
    step('Closing a chain', '#chains', toView('overview'), 'Find a row with a hollow circle, open the driver, and add what is missing. The score moves as soon as you do.', 'Runtime evidence only counts when its result is pass; tests, reviews, contract verification and the evidence report count as they are.'),
  ] },
  { id: 'contracts', name: 'Contracts and the gate', about: 'API and event contracts, and changing them safely.', steps: [
    step('Describe the promise', '#form', toAsset(['api']), 'A contract is a promise between two parts of the system. List what can be asked and what comes back.', 'Endpoints with method, path, idempotency, schemas and error codes; schema fields with type and required flag. A POST without an idempotency key raises IDEMP.'),
    step('The generated contract', '.panel', toAsset(['api'], 'file'), 'The Studio writes the technical file for you from the table.', 'An OpenAPI 3.0.3 skeleton with a shared Problem schema and an Idempotency-Key header parameter where required. Events produce AsyncAPI 2.6 with a common envelope.'),
    step('Changing a contract', '#form', toAsset(['chg']), 'Changing a promise others rely on is risky. Twelve yes or no questions decide whether the change is safe.', 'The compatibility gate yields PASS, PASS WITH MIGRATION, BREAKING, REJECT, BLOCKED or INCOMPLETE. Semantic changes, NPI in events and prohibited-basis inputs always reject.'),
  ] },
  { id: 'diagrams', name: 'Diagrams from tables', about: 'Container and sequence diagrams drawn from what you type.', steps: [
    step('List the parts', '#form', toAsset(['c4']), 'Name the people, the outside systems and the parts of your system, then say who talks to whom.', 'People, external systems, containers and relationships. From and To menus are fed by the names above them; undefined ends raise C4-REL.'),
    step('The picture', '.panel', toAsset(['c4'], 'diagram'), 'The drawing updates from the tables. Nobody has to keep a picture and a document in step by hand.', 'A layered layout: people, the system boundary with its containers, then externals. The File tab holds equivalent Structurizr DSL.'),
    step('One behaviour, step by step', '.panel', toAsset(['dyn'], 'diagram'), 'A sequence diagram shows one story: who asks whom for what, in order. Dashed arrows are messages that do not wait for a reply.', 'Numbered interactions between declared participants, sync or async. The generated file embeds Mermaid sequenceDiagram source.'),
  ] },
  { id: 'trace', name: 'The trace graph', about: 'Read the whole project as one connected map.', steps: [
    step('Columns are stages', '#trace', toView('trace', { focus: null }), 'Cards sit in columns by stage, so reasons are on the left and proof is on the right.', 'Eight stage columns, assets sorted by ID. The coloured bar on each node is its stage; the dot is its status; a red dot marks errors.'),
    step('Focus on one card', '#trace', () => { const a = firstOf('drv'); toView('trace', { focus: a ? a.id : null })(); }, 'Select a card to light up its whole chain. Everything else fades.', 'The lit set is the transitive closure in both directions. Use it to judge the blast radius of a change before making it.'),
    step('Open from the map', '.tracebar', () => { const a = firstOf('drv'); toView('trace', { focus: a ? a.id : null })(); }, 'The bar above the map names the card in focus and has a button to open it.', 'The bar also reports the upstream and downstream counts for the focused asset.'),
  ] },
  { id: 'checks', name: 'The checks pipeline', about: 'Run every rule the way a build would.', steps: [
    step('Seven stages', '#pipeline', toView('checks'), 'Each row is one kind of check, from “do all the links work” to “is every reason proven”.', 'IDs resolve, status rules, contract gate, NPI and prohibited-basis scan, measurable scenarios, chain closure, required fields and the rest.'),
    step('Run them', '[data-do="runchecks"]', toView('checks'), 'Press this to run them in order. A tick is clean, an exclamation mark has warnings, a cross has errors.', 'A stage fails on any error-level finding. The summary line reports failed, passed with warnings, or all passed.'),
    step('Jump to the cause', '#pipeline', toView('checks'), 'Each finding names the card it is about. Select the ID to go straight there.', 'Up to twelve findings are listed per stage, each linked to its asset.'),
  ] },
  { id: 'export', name: 'Export and files', about: 'Turn the project into files and bring one back in.', steps: [
    step('A ready-made repository', '#files', toView('export'), 'The files are arranged in ten numbered folders, the way a team would keep them beside the code.', 'Paths are folder, optional subfolder, then ID and a slug of the title. asset-index.yaml lists every ID with its path, owner, status and links.'),
    step('Look before you take', '.filepane', toView('export'), 'Select any file to read it. Switch between the tidy view and the raw text.', 'Files come from the server (GET /api/projects/{id}/files), so a pipeline can fetch exactly what you see. Markdown is rendered by a small escaping renderer.'),
    step('Download or reopen', '.exportbar', toView('export'), 'Take everything as one document, or save the project as a file and open it again later.', 'Nothing is zipped. The bundle concatenates every file under a path comment. Project JSON round-trips, including files saved by the browser-only versions.'),
  ] },
  { id: 'delivery', name: 'Delivery slices', about: 'Plan small, reversible pieces of work that cite the design.', steps: [
    step('A small piece of work', '#form', toAsset(['slice']), 'A slice is a small piece that can be built, tested, released and undone by itself. It says what is in, what is out and when it is done.', 'Outcome, scope, prohibited changes, tasks, done-when, proving tests, release order, compatibility window and rollback. A slice with no rollback raises SLICE-REVERSE.'),
    step('Tied to decisions and proof', '#links', toAsset(['slice']), 'A slice points up at the decisions it carries out and down at the tests that prove it.', 'Usual upstream is a dynamic view and ADRs. With no TEST, FF or CV downstream the rule SLICE-PROOF fires and offers to create a test.'),
    step('What can go wrong', '#form', toAsset(['fail']), 'The failure model lists what might break, how we would notice, and who tries again, so two parts do not both retry and make it worse.', 'Failure, component, effect, detection, retry owner, containment and recovery. A failure without a retry owner raises FAIL-RETRY.'),
    step('Where it lives', '.types', toView('folder', { folder: '07-delivery' }), 'Delivery cards are kept in their own folder, between runtime and verification.', 'Folder 07-delivery holds slices and failure models. The minimum specification expects at least one slice.'),
  ] },
  { id: 'copilot', name: 'The AI copilot', about: 'Connect Claude, then draft, review, explain and ask.', steps: [
    step('Check it is on', '#copilot', toCopilot('settings'), 'The key that lets the copilot talk to Claude is kept on the server, never in this page. This tab says whether it is set, and lets you test it.', 'ANTHROPIC_API_KEY (or Claude__ApiKey) is read by the application container. POST /api/llm/messages relays Messages API requests, allowing only configured models and capping max_tokens.'),
    step('Draft a card', '#copilot', toCopilot('draft'), 'Add a few notes and ask for a draft. You see each proposed change and tick the ones you want.', 'The model must call one tool whose schema is built from the asset type. The page filters the output, then POST …/ai-draft coerces it again on the server: unknown keys, bad options, missing IDs and cycles are dropped, and status, owner and gate answers cannot be set.'),
    step('Review and explain', '#copilot', toCopilot('review'), 'Review marks the card against an eight-point checklist. Explain describes it in plain words or for an architect.', 'A review can be saved as a REV asset linked to the subject. Explain streams over server-sent events.'),
    step('Ask about the project', '#copilot', toCopilot('ask'), 'Ask anything about the whole plan. The copilot looks things up before it answers.', 'Read-only tools run in the page: list_assets, get_asset, get_findings, trace and project_health, capped at six turns. Answers render through the escaping Markdown renderer.'),
    step('A person signs off', '#aiprov, #issues', () => { toAsset(['adr'])(); }, 'Anything the copilot wrote is marked. The card cannot move forward until a person presses “Mark as reviewed”.', 'Provenance is stored on the asset by the server, raised as AI-REVIEW, enforced as a promotion blocker and written into the generated file and asset-index.yaml.'),
  ] },
  { id: 'project', name: 'Projects and settings', about: 'Rename, switch, add, save and delete projects.', steps: [
    step('Name the system', '#pname', toView('overview'), 'Type here to rename the project. The name heads the exported files. The note beside it says when your work is saved.', 'Edits are saved to MongoDB about half a second after typing stops, one asset per document, each save carrying the version it was based on. A stale save is refused, not merged.'),
    step('Several projects', '.libfoot', toLibrary, 'Switch between projects here. Add a fresh copy of the worked example to explore, or start empty with just the first card.', 'Projects are separate in the database. The sample is seeded once at start-up; “Add sample” creates an independent copy. A blank project holds one ARS in DRAFT.'),
    step('Take a copy, bring one in, or delete', '.exportbar', toView('export'), 'Download the project as a file to keep or share, open a file as a new project, or delete this project.', 'Imports are rebuilt through the domain: unknown types and duplicate IDs are refused, fields are coerced to the catalogue. Deleting a project removes its assets and log.'),
    step('Light or dark', '[data-do="theme"]', toView('overview'), 'Switch between a light and a dark look.', 'Both palettes are defined as tokens; without a choice the page follows the system setting. Theme and the last open project are the only things remembered in the browser.'),
  ] },
];

/* ---------- engine ---------- */
function tourTarget(s) { if (!s.at) return null; for (const sel of s.at.split(',')) { const el = $(sel.trim()); if (el && el.getClientRects().length) return el; } return null; }
function placeTour() {
  if (!tour.on) return;
  const s = tour.steps[tour.i], el = tourTarget(s), spot = $('#tour .spot'), card = $('#tour .tcard'), vw = innerWidth, vh = innerHeight;
  if (el) {
    const r = el.getBoundingClientRect(), top = Math.max(4, r.top - 6), left = Math.max(4, r.left - 6), bottom = Math.min(vh - 4, r.bottom + 6), right = Math.min(vw - 4, r.right + 6);
    Object.assign(spot.style, { display: 'block', top: top + 'px', left: left + 'px', width: Math.max(0, right - left) + 'px', height: Math.max(0, bottom - top) + 'px' });
    const cw = card.offsetWidth, chh = card.offsetHeight, below = vh - bottom, above = top;
    let x = Math.min(Math.max(8, left), vw - cw - 8), y;
    if (below >= chh + 16) y = bottom + 10; else if (above >= chh + 16) y = top - chh - 10;
    else { y = vh - chh - 10; if (right + cw + 16 <= vw) x = right + 10; else if (left - cw - 16 >= 0) x = left - cw - 10; }
    Object.assign(card.style, { left: x + 'px', top: Math.max(8, y) + 'px', transform: 'none' });
  } else {
    spot.style.display = 'none';
    Object.assign(card.style, { left: '50%', top: '50%', transform: 'translate(-50%,-50%)' });
  }
  $('#tour').classList.toggle('nospot', !el);
}
function showStep() {
  const s = tour.steps[tour.i], t = TOURS.find(x => x.id === tour.id);
  if (s.go) s.go();
  $('#tour').className = 'show';
  $('#tour').innerHTML = `<div class="block"></div><div class="spot"></div><div class="tcard" role="dialog" aria-label="Guided tour"><div class="thead"><span>${esc(t.name)} · ${tour.i + 1} of ${tour.steps.length}</span><button type="button" class="icon" data-do="tourend" aria-label="Close the tour">×</button></div><h3>${esc(s.title)}</h3><p>${esc(tour.audience === 'plain' ? s.plain : s.expert)}</p><div class="seg wide" role="group" aria-label="Explain for">${[['plain', 'Plain words'], ['expert', 'For architects']].map(([k, l]) => `<button type="button" class="${tour.audience === k ? 'on' : ''}" data-do="touraud" data-aud="${k}">${l}</button>`).join('')}</div><div class="tfoot"><button type="button" data-do="tourback"${tour.i ? '' : ' disabled'}>Back</button><span class="dots">${tour.steps.map((_, i) => `<i class="${i === tour.i ? 'on' : ''}"></i>`).join('')}</span><button type="button" class="primary" data-do="tournext">${tour.i === tour.steps.length - 1 ? 'Finish' : 'Next'}</button></div></div>`;
  const el = tourTarget(s);
  if (el) el.scrollIntoView({ block: 'center', inline: 'nearest' });
  placeTour(); requestAnimationFrame(placeTour); setTimeout(placeTour, 180);
  const next = $('#tour [data-do="tournext"]'); if (next) next.focus({ preventScroll: true });
}
function startTour(id) {
  const t = TOURS.find(x => x.id === id) || TOURS[0];
  closeTourMenu();
  Object.assign(tour, { on: true, id: t.id, steps: t.steps, i: 0 });
  if (ui.welcome) { ui.welcome = false; savePrefs(); }
  showStep();
}
function endTour() { tour.on = false; $('#tour').className = ''; $('#tour').innerHTML = ''; tourBase(); }
function openTourMenu() {
  tour.menu = true; closePalette();
  const box = $('#tourmenu');
  box.className = 'show';
  box.innerHTML = `<div class="menubox" role="dialog" aria-label="Tours"><header><h2>Tours</h2><button type="button" class="icon" data-do="toursclose" aria-label="Close">×</button></header><p class="muted">Each tour walks the real screen and explains it twice: in plain words and for architects. Switch between the two at any step.</p><div class="tourlist">${TOURS.map((t, i) => `<button type="button" class="tourcard${i ? '' : ' lead'}" data-do="tour" data-tour="${t.id}"><b>${esc(t.name)}</b><span>${esc(t.about)}</span><small>${t.steps.length} steps</small></button>`).join('')}</div></div>`;
}
function closeTourMenu() { tour.menu = false; const box = $('#tourmenu'); box.className = ''; box.innerHTML = ''; }
Object.assign(ACTIONS, {
  tours: openTourMenu,
  toursclose: closeTourMenu,
  tour: el => startTour(el.dataset.tour),
  tourend: endTour,
  touraud: el => { tour.audience = el.dataset.aud; showStep(); },
  tournext: () => { if (tour.i >= tour.steps.length - 1) endTour(); else { tour.i++; showStep(); } },
  tourback: () => { if (tour.i) { tour.i--; showStep(); } },
});
document.addEventListener('keydown', e => {
  if (tour.menu && e.key === 'Escape') return closeTourMenu();
  if (!tour.on) return;
  if (e.key === 'Escape') endTour();
  else if (e.key === 'ArrowRight') ACTIONS.tournext();
  else if (e.key === 'ArrowLeft') ACTIONS.tourback();
});
document.addEventListener('click', e => { if (e.target.id === 'tourmenu') closeTourMenu(); });
addEventListener('resize', placeTour);
