// Power Up CRM: a field version of VaultCRM inside the routing app.
// Leads live in Firestore `crmLeads`, readable and editable only by the owner and approved team emails.
(function () {
  const STAGES = ['New lead', 'Follow-up', 'Appointment set', 'Proposal sent', 'Sold', 'Lost'];
  const OPEN = STAGES.slice(0, 4);
  const PHASES = [
    ['Contract & design', ['Contract', 'Pre-install', 'Design', 'Revisions & NTP / M1', 'PIR']],
    ['Pre-construction', ['MPU planning', 'Utility pre-check', 'Permit submitted', 'Permit approved', 'MPU']],
    ['Install', ['Install scheduled', 'Install verification & post-install design', 'Post-install permitting', 'System activation & inspection']],
    ['Close-out & service', ['PTO', 'M3', 'Closed', 'Service & monitoring']]
  ];
  const STEPS = PHASES.flatMap(p => p[1]);
  const SOURCES = ['Door knock', 'Referral', 'Call', 'Event', 'Online', 'Other'];
  const ACTIVITIES = [
    ['Knocked, no answer', null], ['Talked to homeowner', null], ['Callback set', 'Follow-up'],
    ['Appointment set', 'Appointment set'], ['Proposal sent', 'Proposal sent'], ['Not interested', 'Lost']
  ];
  const TABS = [['pipeline', 'Pipeline', 'tab-pipeline'], ['followups', 'Follow-ups', 'tab-follow'], ['projects', 'Projects', 'phase-install'], ['all', 'All leads', 'tab-all']];
  const STAGE_ART = { 'New lead': 'stage-new', 'Follow-up': 'stage-follow', 'Appointment set': 'stage-appt', 'Proposal sent': 'stage-proposal', Sold: 'stage-sold', Lost: 'stage-lost' };
  const PHASE_ART = ['phase-contract', 'phase-precon', 'phase-install', 'phase-close'];
  const NOART = { art: () => '', icon: () => '', sprite: '', hero: '' };
  // VaultCRM import: one row per deal for its Sales pipeline table. Header names match VaultCRM's field names,
  // so its Import CSV screen matches them automatically. Sources map onto VaultCRM's own pick list.
  const VAULT_SOURCE = { 'Door knock': 'Door knock', Referral: 'Referral', Call: 'Cold call', Event: 'Event', Online: 'Website', Other: 'Other' };
  const CSV_HEADERS = ['Deal name', 'Stage', 'Contract value', 'System size (kW)', 'Homeowner', 'Contact', 'Rep', 'Source', 'Follow up', 'Next step', 'Close date', 'Notes', 'Phone', 'Email', 'Address', 'City', 'ZIP', 'Lead ID'];
  const isoDay = ms => { if (!ms) return ''; const d = new Date(+ms); return isNaN(d) ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function csvCell(v) {
    let x = v == null ? '' : String(v);
    if (/^[=@\t\r]/.test(x) || /^[+-][^0-9 (]/.test(x)) x = "'" + x; // keep spreadsheet apps from running a cell as a formula
    return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
  }
  function leadsToCSV(rows) {
    const lines = [CSV_HEADERS.map(csvCell).join(',')];
    for (const l of rows) {
      const name = l.name || '', addr = l.address || '';
      const notes = [addr && `Address: ${[addr, l.city, l.zip].filter(Boolean).join(', ')}`, l.phone && `Phone: ${l.phone}`, l.email && `Email: ${l.email}`]
        .concat((l.notes || []).map(n => `${isoDay(n.at)}${n.by ? ' ' + n.by : ''}: ${n.text}`)).filter(Boolean).join('\n');
      lines.push([
        name && addr ? `${name} — ${addr}` : (name || addr || 'Lead'), l.stage || 'New lead', l.value ?? '', l.systemKw ?? '', name, name,
        l.assignedTo || l.createdBy || '', VAULT_SOURCE[l.source] || 'Other', l.nextFollowUp || '', l.stage === 'Sold' ? (l.projectStage || 'Contract') : '',
        l.stage === 'Sold' ? isoDay(l.soldAt) : '', notes, l.phone || '', l.email || '', addr, l.city || '', l.zip || '', l.id || ''
      ].map(csvCell).join(','));
    }
    return '\ufeff' + lines.join('\r\n') + '\r\n';
  }
  const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => n == null || n === '' || isNaN(+n) ? '' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(+n);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dayDiff = (a, b) => Math.round((Date.parse(a + 'T00:00:00') - Date.parse(b + 'T00:00:00')) / 86400000);
  const clip = (v, n) => String(v ?? '').trim().slice(0, n);
  const num = v => { if (v === '' || v == null) return null; const n = +String(v).replace(/[$,\s]/g, ''); return isFinite(n) ? n : null; };
  const telHref = p => 'tel:' + String(p || '').replace(/[^0-9+]/g, '');

  function create(deps) {
    const { db, collection, doc, setDoc, deleteDoc, onSnapshot, serverTimestamp, owner, getUser, onChange } = deps;
    const fsQuery = deps.query, fsWhere = deps.where;
    const track = (name, params) => { try { deps.track && deps.track(name, params); } catch (e) { /* analytics never blocks work */ } };
    const A = globalThis.PowerUpCRMArt || NOART;
    const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let leads = new Map(), byRecord = new Map(), unsub = null, state = 'off', tab = 'pipeline', query = '', root = null, editing = null, enter = true, fx = null;

    function index() {
      byRecord = new Map();
      for (const l of leads.values()) if (l.recordKey) byRecord.set(l.recordKey, l);
    }
    function start() {
      stop();
      state = 'loading';
      // Each rep sees only the leads they created. The owner sees every rep's leads. Firebase rules enforce the same split.
      const me = getUser()?.email || '';
      const source = isOwner() || !fsQuery || !fsWhere ? collection(db, 'crmLeads') : fsQuery(collection(db, 'crmLeads'), fsWhere('createdBy', '==', me));
      unsub = onSnapshot(source, snap => {
        leads = new Map();
        snap.forEach(d => leads.set(d.id, { id: d.id, ...d.data() }));
        index(); state = 'ready'; editing ? refresh() : paint(); onChange && onChange();
      }, e => { state = e && e.code === 'permission-denied' ? 'denied' : 'error'; paint(); });
    }
    function stop() {
      if (unsub) unsub();
      unsub = null; leads = new Map(); byRecord = new Map(); state = 'off'; close();
    }
    const isOwner = () => (getUser()?.email || '').toLowerCase() === owner;
    const leadFor = key => byRecord.get(key) || null;

    function stopButton(stop) {
      if (state !== 'ready') return '';
      const key = stop.record_key || stop.address, lead = leadFor(key), arg = h(JSON.stringify(key));
      return lead
        ? `<button type="button" class="crm-stopbtn crm-stopbtn-on" onclick='openCRMFor(${arg})'>In CRM • ${h(lead.stage)}</button>`
        : `<button type="button" class="crm-stopbtn" onclick='openCRMFor(${arg})'>Add to CRM</button>`;
    }

    // ---------- view ----------
    function open(nextTab) {
      if (nextTab) tab = nextTab;
      if (!root) {
        root = document.createElement('div');
        root.className = 'crm'; root.id = 'crmRoot';
        root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Power Up CRM');
        root.addEventListener('click', onClick);
        root.addEventListener('input', onInput);
        root.addEventListener('submit', onSubmit);
        document.body.appendChild(root);
        document.body.classList.add('crm-open');
        fx = effects(root);
      }
      enter = true;
      paint();
      enter = false;
    }
    function close() {
      editing = null;
      if (fx) { fx(); fx = null; }
      if (root) { root.remove(); root = null; document.body.classList.remove('crm-open'); }
    }
    function openForStop(stop) {
      if (!stop) return;
      const key = stop.record_key || stop.address, lead = leadFor(key);
      open();
      editing = lead ? { ...lead } : blank({
        address: stop.address, city: stop.city || '', zip: stop.zip || '', recordKey: key,
        market: String(stop.market || stop.city || '').toLowerCase(), source: 'Door knock'
      });
      paint();
    }
    function blank(extra) {
      return { id: null, name: '', phone: '', email: '', address: '', city: '', zip: '', recordKey: '', market: '', stage: 'New lead', projectStage: '', systemKw: null, value: null, source: 'Door knock', nextFollowUp: '', assignedTo: getUser()?.email || '', notes: [], soldAt: null, ...extra };
    }

    function list() {
      const q = query.toLowerCase();
      const all = [...leads.values()].sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
      return q ? all.filter(l => `${l.name} ${l.address} ${l.city} ${l.zip} ${l.phone} ${l.email}`.toLowerCase().includes(q)) : all;
    }
    function followInfo(l) {
      if (!l.nextFollowUp) return { cls: 'crm-due-none', text: 'No follow-up set' };
      const d = dayDiff(l.nextFollowUp, today());
      if (d < 0) return { cls: 'crm-due-late', text: `Overdue ${-d} day${d === -1 ? '' : 's'}` };
      if (d === 0) return { cls: 'crm-due-now', text: 'Due today' };
      return { cls: 'crm-due-soon', text: `Due in ${d} day${d === 1 ? '' : 's'}` };
    }
    function card(l, opts = {}) {
      const f = followInfo(l), i = STAGES.indexOf(l.stage);
      const meta = [l.city && `${l.city}${l.zip ? ' ' + l.zip : ''}`, money(l.value), l.systemKw ? `${l.systemKw} kW` : ''].filter(Boolean).join(' • ');
      return `<article class="crm-card crm-tilt"><button type="button" class="crm-card-main" data-act="edit" data-id="${h(l.id)}">${A.art(opts.project ? PHASE_ART[Math.max(0, PHASES.findIndex(p => p[1].includes(l.projectStage || 'Contract')))] : STAGE_ART[l.stage], 'crm-art-sm')}<span class="crm-card-text"><span class="crm-card-name">${h(l.name || l.address || 'Unnamed lead')}</span>${l.name && l.address ? `<span class="crm-card-addr">${h(l.address)}</span>` : ''}${meta ? `<span class="crm-card-meta crm-num">${h(meta)}</span>` : ''}</span></button>`
        + `<div class="crm-card-row">${opts.project ? `<span class="crm-chip">${h(l.projectStage || 'Contract')}</span>` : OPEN.includes(l.stage) ? `<span class="crm-due ${f.cls}">${h(f.text)}</span>` : `<span class="crm-chip">${h(l.stage)}</span>`}`
        + `${l.phone ? `<a class="crm-btn crm-btn-ghost" href="${h(telHref(l.phone))}" data-act="call" data-id="${h(l.id)}">${A.icon('phone')}Call</a>` : ''}`
        + (opts.project
          ? `<button type="button" class="crm-btn crm-btn-ghost" data-act="pback" data-id="${h(l.id)}" aria-label="Back one step">${A.icon('left') || '‹'}</button><button type="button" class="crm-btn" data-act="pnext" data-id="${h(l.id)}" aria-label="Next step">${A.icon('right') || '›'}</button>`
          : (i > 0 && i < 5 ? `<button type="button" class="crm-btn crm-btn-ghost" data-act="back" data-id="${h(l.id)}" aria-label="Back one stage">${A.icon('left') || '‹'}</button>` : '')
            + (i >= 0 && i < 4 ? `<button type="button" class="crm-btn" data-act="next" data-id="${h(l.id)}" aria-label="Next stage">${A.icon('right') || '›'}</button>` : ''))
        + `</div></article>`;
    }
    function group(title, items, opts, note, artName) {
      return `<section class="crm-group"><h3 class="crm-gh">${A.art(artName)}<span class="crm-gt">${h(title)}</span><span class="crm-count crm-num">${items.length}</span></h3>${note ? `<p class="crm-note">${h(note)}</p>` : ''}${items.length ? items.map(l => card(l, opts)).join('') : '<p class="crm-empty">Nothing here yet.</p>'}</section>`;
    }
    function body() {
      if (state === 'loading' || state === 'off') return '<p class="crm-empty">Loading your leads…</p>';
      if (state === 'denied') return isOwner() ? '<p class="crm-empty">Firebase is blocking the CRM. Publish the updated Firestore rules, then reopen the CRM.</p>' : '<p class="crm-empty">This Google account isn\'t approved for the CRM. Ask the owner to add your email.</p>';
      if (state === 'error') return '<p class="crm-empty">The CRM didn\'t load. Check your connection and reopen it.</p>';
      const all = list();
      if (tab === 'pipeline') return STAGES.map(s => group(s, all.filter(l => l.stage === s), {}, s === 'Sold' ? 'Sold deals move to Projects.' : '', STAGE_ART[s])).join('');
      if (tab === 'followups') {
        const open = all.filter(l => OPEN.includes(l.stage)), t = today();
        const late = open.filter(l => l.nextFollowUp && l.nextFollowUp < t).sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
        const now = open.filter(l => l.nextFollowUp === t);
        const soon = open.filter(l => l.nextFollowUp > t && dayDiff(l.nextFollowUp, t) <= 7).sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
        const none = open.filter(l => !l.nextFollowUp);
        return group('Overdue', late, {}, late.length ? 'Reach these homeowners first.' : '', 'due-late') + group('Due today', now, {}, '', 'due-today') + group('Next 7 days', soon, {}, '', 'due-week') + group('No follow-up date', none, {}, none.length ? 'Set a date so nobody slips.' : '', 'due-none');
      }
      if (tab === 'projects') {
        const sold = all.filter(l => l.stage === 'Sold');
        return PHASES.map(([phase, steps], i) => group(phase, sold.filter(l => steps.includes(l.projectStage || 'Contract')), { project: true }, '', PHASE_ART[i])).join('');
      }
      return group('All leads', all, {}, '', 'tab-all');
    }
    function form(l) {
      const opt = (list, v) => list.map(x => `<option ${x === v ? 'selected' : ''}>${h(x)}</option>`).join('');
      const notes = (l.notes || []).slice().reverse().map(n => `<li><blockquote>“${h(n.text)}”</blockquote><span class="crm-note-by">${h(n.by || '')}${n.at ? ' • ' + h(new Date(n.at).toLocaleString()) : ''}</span></li>`).join('');
      return `<div class="crm-sheet" role="dialog" aria-modal="true" aria-label="${l.id ? 'Edit lead' : 'New lead'}"><form class="crm-form" autocomplete="off">
        <div class="crm-sheet-head"><h2>${l.id ? h(l.name || l.address || 'Lead') : 'New lead'}</h2><button type="button" class="crm-x" data-act="cancel" aria-label="Close">×</button></div>
        <div class="crm-grid">
          <label>Homeowner name<input name="name" maxlength="120" value="${h(l.name)}" required></label>
          <label>Phone<input name="phone" type="tel" maxlength="40" value="${h(l.phone)}"></label>
          <label>Email<input name="email" type="email" maxlength="160" value="${h(l.email)}"></label>
          <label>Source<select name="source">${opt(SOURCES, l.source)}</select></label>
          <label class="crm-wide">Address<input name="address" maxlength="250" value="${h(l.address)}"></label>
          <label>City<input name="city" maxlength="80" value="${h(l.city)}"></label>
          <label>ZIP<input name="zip" maxlength="12" inputmode="numeric" value="${h(l.zip)}"></label>
          <label>Stage<select name="stage">${opt(STAGES, l.stage)}</select></label>
          <label>Next follow-up<input name="nextFollowUp" type="date" value="${h(l.nextFollowUp)}"></label>
          <label>Deal value ($)<input name="value" inputmode="decimal" class="crm-num" value="${l.value == null ? '' : h(l.value)}"></label>
          <label>System size (kW)<input name="systemKw" inputmode="decimal" class="crm-num" value="${l.systemKw == null ? '' : h(l.systemKw)}"></label>
          ${l.stage === 'Sold' ? `<label class="crm-wide">Project step<select name="projectStage">${opt(STEPS, l.projectStage || 'Contract')}</select></label>` : ''}
          ${isOwner() ? `<label class="crm-wide">Assigned rep (Google email)<input name="assignedTo" type="email" maxlength="160" value="${h(l.assignedTo)}"></label>` : ''}
        </div>
        <div class="crm-acts" role="group" aria-label="Log an activity">${ACTIVITIES.map(([t]) => `<button type="button" class="crm-btn crm-btn-ghost" data-act="activity" data-text="${h(t)}">${h(t)}</button>`).join('')}</div>
        <label class="crm-wide">Add a note<textarea name="note" maxlength="2000" placeholder="What did the homeowner say? Bill amount, timing, objections…"></textarea></label>
        <div class="crm-formbar">${l.id && isOwner() ? `<button type="button" class="crm-btn crm-btn-danger" data-act="delete">Delete lead</button>` : ''}<span class="crm-status" role="status"></span><button type="submit" class="crm-btn crm-btn-primary">Save lead</button></div>
        ${notes ? `<h3 class="crm-notes-title">Activity</h3><ul class="crm-notes">${notes}</ul>` : ''}
      </form></div>`;
    }
    function refresh() {
      // Update the lists without redrawing an open lead form, so typing is never lost.
      const b = root?.querySelector('.crm-body'); if (b) { b.classList.remove('crm-enter'); b.innerHTML = body(); }
    }
    function paint() {
      if (!root) return;
      const total = state === 'ready' ? leads.size : 0, t = today();
      const late = state === 'ready' ? [...leads.values()].filter(l => OPEN.includes(l.stage) && l.nextFollowUp && l.nextFollowUp < t).length : 0;
      root.innerHTML = `${A.sprite}<header class="crm-hero"><div class="crm-hero-bg">${A.hero}</div><div class="crm-hero-row"><div class="crm-brand"><img src="logo-192.webp" width="44" height="44" alt=""><div><div class="crm-title">POWER UP CRM</div><div class="crm-sub">Vault pipeline for the field team</div></div></div><button type="button" class="crm-x crm-x-dark" data-act="close" aria-label="Close CRM">${A.icon('close') || '×'}</button></div></header>
        <div class="crm-dock"><div class="crm-bar"><label class="crm-searchwrap">${A.icon('search')}<input class="crm-search" type="search" placeholder="Search name, address, phone" value="${h(query)}" aria-label="Search leads"></label><button type="button" class="crm-btn crm-btn-primary" data-act="new">${A.icon('plus')}New lead</button></div>
        <nav class="crm-tabs" aria-label="CRM views">${TABS.map(([k, l, a]) => `<button type="button" class="crm-tab crm-tilt ${tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}" aria-pressed="${tab === k}">${A.art(a, 'crm-art-tab')}<span class="crm-tab-label">${l}</span></button>`).join('')}</nav></div>
        ${late ? `<p class="crm-alert">${A.art('due-late', 'crm-art-sm')}<span><b class="crm-num">${late}</b> follow-up${late === 1 ? ' is' : 's are'} overdue. Call ${late === 1 ? 'that homeowner' : 'those homeowners'} today.</span></p>` : ''}
        <div class="crm-body${enter && !reduced() ? ' crm-enter' : ''}" aria-live="polite">${body()}</div>
        ${state === 'ready' ? `<div class="crm-export"><button type="button" class="crm-btn crm-btn-ghost crm-export-btn" data-act="export">${A.icon('download')}Download CSV for VaultCRM</button><p class="crm-export-note">${isOwner() ? 'Includes every rep\'s leads.' : 'Includes only your leads.'} Import it in VaultCRM under Sales pipeline.</p></div>` : ''}
        <p class="crm-foot crm-num">${total} lead${total === 1 ? '' : 's'} • ${isOwner() ? 'As the owner you see every rep\'s leads.' : 'Only you can see your leads.'}</p>
        ${editing ? form(editing) : ''}`;
      const b = root.querySelector('.crm-enter');
      if (b) setTimeout(() => b.classList.remove('crm-enter'), 900);
    }

    // ---------- 3D: tilt toward the finger or pointer, parallax hero on scroll and phone tilt ----------
    function effects(el) {
      if (reduced() || typeof requestAnimationFrame !== 'function') return () => {};
      let raf = 0, sy = 0, gx = 0, gy = 0, tiltEl = null, px = 0, py = 0;
      const flush = () => {
        raf = 0;
        el.style.setProperty('--sy', String(Math.round(sy)));
        el.style.setProperty('--gx', gx.toFixed(2)); el.style.setProperty('--gy', gy.toFixed(2));
        if (tiltEl && tiltEl.isConnected) {
          const r = tiltEl.getBoundingClientRect(), x = Math.min(1, Math.max(0, (px - r.left) / r.width)), y = Math.min(1, Math.max(0, (py - r.top) / r.height));
          const deep = tiltEl.classList.contains('crm-tab') ? 10 : 6;
          tiltEl.style.setProperty('--rx', ((0.5 - y) * deep).toFixed(2) + 'deg'); tiltEl.style.setProperty('--ry', ((x - 0.5) * deep * 1.3).toFixed(2) + 'deg');
          tiltEl.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); tiltEl.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        }
      };
      const ask = () => { if (!raf) raf = requestAnimationFrame(flush); };
      const reset = n => { if (!n) return; n.style.removeProperty('--rx'); n.style.removeProperty('--ry'); n.classList.remove('crm-lit'); };
      const onScroll = () => { sy = el.scrollTop; ask(); };
      const onMove = e => {
        const n = e.target.closest && e.target.closest('.crm-tilt');
        if (n !== tiltEl) { reset(tiltEl); tiltEl = n; if (n) n.classList.add('crm-lit'); }
        if (!n) return; px = e.clientX; py = e.clientY; ask();
      };
      const onDown = e => { if (e.pointerType === 'mouse') return; onMove(e); };
      const onUp = e => { if (e.pointerType === 'mouse') return; const n = tiltEl; tiltEl = null; setTimeout(() => reset(n), 120); };
      const onLeave = () => { reset(tiltEl); tiltEl = null; };
      // Phone tilt moves the hero layers. iPhones need a permission prompt for this, so they simply get scroll parallax.
      const needsPrompt = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
      const onTurn = e => { if (e.gamma == null) return; gx = Math.max(-1, Math.min(1, e.gamma / 30)); gy = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 30)); ask(); };
      el.addEventListener('scroll', onScroll, { passive: true });
      el.addEventListener('pointermove', onMove, { passive: true });
      el.addEventListener('pointerdown', onDown, { passive: true });
      el.addEventListener('pointerup', onUp, { passive: true });
      el.addEventListener('pointercancel', onUp, { passive: true });
      el.addEventListener('pointerleave', onLeave, { passive: true });
      if (!needsPrompt && typeof addEventListener === 'function') addEventListener('deviceorientation', onTurn, { passive: true });
      return () => {
        if (raf) cancelAnimationFrame(raf);
        if (!needsPrompt && typeof removeEventListener === 'function') removeEventListener('deviceorientation', onTurn);
      };
    }

    // ---------- actions ----------
    function exportCSV() {
      const rows = [...leads.values()].sort((a, b) => String(a.name || a.address).localeCompare(String(b.name || b.address)));
      const csv = leadsToCSV(rows), name = `power-up-crm-${today()}.csv`;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }), url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      track('crm_export', { rows: rows.length });
      const s = root?.querySelector('.crm-export-note'); if (s) s.textContent = `Downloaded ${rows.length} lead${rows.length === 1 ? '' : 's'}. On your computer, open VaultCRM, go to Sales pipeline and tap Import CSV.`;
      return csv;
    }
    function shape(l, user) {
      return {
        name: clip(l.name, 120), phone: clip(l.phone, 40), email: clip(l.email, 160).toLowerCase(),
        address: clip(l.address, 250), city: clip(l.city, 80), zip: clip(l.zip, 12), recordKey: clip(l.recordKey, 250),
        market: ['rocklin', 'stockton', 'lincoln'].includes(l.market) ? l.market : '',
        stage: STAGES.includes(l.stage) ? l.stage : 'New lead',
        projectStage: l.stage === 'Sold' ? (STEPS.includes(l.projectStage) ? l.projectStage : 'Contract') : '',
        systemKw: num(l.systemKw), value: num(l.value), source: SOURCES.includes(l.source) ? l.source : 'Other',
        nextFollowUp: /^\d{4}-\d{2}-\d{2}$/.test(l.nextFollowUp || '') ? l.nextFollowUp : '',
        // Only the owner can hand a lead to another rep; a rep's leads stay assigned to them.
        assignedTo: isOwner() ? clip(l.assignedTo, 160).toLowerCase() : (l.id ? (l.assignedTo || '') : user.email),
        notes: (l.notes || []).slice(-300).map(n => ({ text: clip(n.text, 2000), by: clip(n.by, 160), at: +n.at || 0 })),
        soldAt: l.stage === 'Sold' ? (l.soldAt || Date.now()) : null,
        createdBy: l.createdBy || user.email, createdAt: l.createdAt || serverTimestamp(),
        updatedBy: user.email, updatedByName: clip(user.displayName || user.email, 150), updatedAt: serverTimestamp()
      };
    }
    async function save(l) {
      const user = getUser(); if (!user) throw new Error('Sign in first');
      const isNew = !l.id, ref = isNew ? doc(collection(db, 'crmLeads')) : doc(db, 'crmLeads', l.id);
      const data = shape(l, user), wasSold = !isNew && leads.get(l.id)?.stage === 'Sold';
      await setDoc(ref, data);
      if (isNew) track('generate_lead', { lead_source: data.source, market: data.market || 'unknown' });
      if (data.stage === 'Sold' && !wasSold) track('close_convert_lead', { value: data.value || 0, currency: 'USD' });
      return ref.id;
    }
    function note(by, text) { return { text, by, at: Date.now() }; }
    async function move(id, dir, project) {
      const l = leads.get(id); if (!l) return;
      const next = { ...l };
      if (project) {
        const i = Math.max(0, STEPS.indexOf(l.projectStage || 'Contract')), j = Math.min(STEPS.length - 1, Math.max(0, i + dir));
        if (i === j) return; next.projectStage = STEPS[j];
      } else {
        const i = STAGES.indexOf(l.stage), j = i + dir;
        if (i < 0 || j < 0 || j > 4) return;
        next.stage = STAGES[j];
        if (next.stage === 'Sold') next.projectStage = 'Contract';
      }
      next.notes = [...(l.notes || []), note(getUser()?.email || '', project ? `Project step: ${next.projectStage}` : `Stage: ${next.stage}`)];
      try { await save(next); } catch (e) { alertSave(e); }
    }
    function alertSave(e) {
      const msg = e && e.code === 'permission-denied' ? 'Firebase refused the save. The owner needs to publish the CRM rules.' : 'Could not save. Check your connection and try again.';
      const s = root?.querySelector('.crm-status'); if (s) s.textContent = msg; else if (typeof alert === 'function') alert(msg);
    }
    function readForm(f) {
      const v = n => f.elements[n] ? f.elements[n].value : undefined;
      const out = { ...editing };
      for (const k of ['name', 'phone', 'email', 'address', 'city', 'zip', 'stage', 'nextFollowUp', 'value', 'systemKw', 'source', 'assignedTo', 'projectStage']) if (v(k) !== undefined) out[k] = v(k);
      if (out.stage === 'Sold' && !out.projectStage) out.projectStage = 'Contract';
      const n = (v('note') || '').trim();
      if (n) out.notes = [...(out.notes || []), note(getUser()?.email || '', n)];
      return out;
    }
    async function onSubmit(ev) {
      ev.preventDefault();
      const f = ev.target, s = f.querySelector('.crm-status');
      const l = readForm(f);
      if (!clip(l.name, 120) && !clip(l.address, 250)) { if (s) s.textContent = 'Add a name or an address first.'; return; }
      if (s) s.textContent = 'Saving…';
      try { await save(l); editing = null; paint(); onChange && onChange(); } catch (e) { alertSave(e); }
    }
    function onInput(ev) {
      if (ev.target.classList.contains('crm-search')) {
        query = ev.target.value;
        const b = root.querySelector('.crm-body'); if (b) b.innerHTML = body();
      }
    }
    async function onClick(ev) {
      const el = ev.target.closest('[data-act]'); if (!el || !root.contains(el)) return;
      const act = el.dataset.act, id = el.dataset.id;
      if (act === 'close') return close();
      if (act === 'export') { if (leads.size) exportCSV(); else { const s = root.querySelector('.crm-export-note'); if (s) s.textContent = 'Add a lead first, then download.'; } return; }
      if (act === 'tab') { tab = el.dataset.tab; enter = true; paint(); enter = false; return; }
      if (act === 'new') { editing = blank(); return paint(); }
      if (act === 'edit') { const l = leads.get(id); if (l) { editing = { ...l }; paint(); } return; }
      if (act === 'cancel') { editing = null; return paint(); }
      if (act === 'call') { const l = leads.get(id); track('call_homeowner', { stage: l?.stage || '' }); return; }
      if (act === 'next' || act === 'back') return move(id, act === 'next' ? 1 : -1, false);
      if (act === 'pnext' || act === 'pback') return move(id, act === 'pnext' ? 1 : -1, true);
      if (act === 'activity') {
        const f = root.querySelector('.crm-form'); if (!f) return;
        const text = el.dataset.text, to = (ACTIVITIES.find(a => a[0] === text) || [])[1];
        editing = readForm(f);
        editing.notes = [...(editing.notes || []), note(getUser()?.email || '', text)];
        if (to) editing.stage = to;
        if (to === 'Follow-up' && !editing.nextFollowUp) { const d = new Date(Date.now() + 2 * 86400000); editing.nextFollowUp = d.toISOString().slice(0, 10); }
        return paint();
      }
      if (act === 'delete') {
        if (!editing?.id || !isOwner()) return;
        if (typeof confirm === 'function' && !confirm('Delete this lead for the whole team? This can\'t be undone.')) return;
        try { await deleteDoc(doc(db, 'crmLeads', editing.id)); editing = null; paint(); onChange && onChange(); } catch (e) { alertSave(e); }
      }
    }
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('keydown', e => { if (e.key === 'Escape' && root) { if (editing) { editing = null; paint(); } else close(); } });

    return { start, stop, open, close, openForStop, leadFor, stopButton, toCSV: () => leadsToCSV([...leads.values()]), get state() { return state; }, get size() { return leads.size; } };
  }
  globalThis.PowerUpCRM = { create, STAGES, STEPS, leadsToCSV, CSV_HEADERS };
})();
