/* Theatersport Scoreboard · ungefähr daneben · 19.12.26
   Plain JS, no dependencies, no network after first load. */
'use strict';
(() => {
  // ---------- Constants ----------
  const PALETTE = [
    { hex: '#FFC94A', name: 'Gold' },
    { hex: '#E86981', name: 'Flammenpink' },
    { hex: '#FFF4D6', name: 'Warmweiss' },
    { hex: '#8FD8F2', name: 'Eisblau' },
    { hex: '#FEA47D', name: 'Pfirsich' },
    { hex: '#FF8978', name: 'Koralle' },
  ];
  const DEFAULT_TEAMS = [
    { id: 't1', name: 'Zweierlei', color: '#FFC94A', logo: 'zweierlei' },
    { id: 't2', name: 'Feuer & Flamme', color: '#E86981', logo: 'feuer-und-flamme' },
    { id: 't3', name: 'ungefähr daneben', color: '#FFF4D6', logo: 'ungefaehr-daneben' },
  ];
  const LOGO_URL = (key) => `assets/logos/${key}.png`;
  const GLOVES_URL = 'assets/gloves.png';

  // Tree light slots in viewBox units (300 × 424), generated once by tools/gen-tree.js
  // with a seeded PRNG. The array order IS the seeded order: each new point takes
  // the first free slot in it.
  const VB_W = 300, VB_H = 424;
  const SLOTS = [[81.1,354.9],[149.4,333.7],[236.4,272.6],[162.6,331],[260.9,356.6],[124.8,154.4],[153.4,135.7],[195.1,170],[163.4,343.3],[173.2,266.2],[106.2,208.1],[176.4,287],[201.6,250.6],[68.1,256.8],[94,249.1],[139.3,245.5],[195.4,236.6],[55.5,338.7],[169.1,116.4],[175.7,306.3],[189.7,296.3],[79.8,300.6],[198.4,306.6],[69,306.1],[110.8,330.5],[112,195.1],[200.6,185.3],[134.3,217.1],[105.2,259.6],[215.1,265.2],[225,347.7],[157.3,101.7],[217.1,334.6],[183.4,331.6],[108.6,245.1],[152,199.6],[128.7,101.8],[124.5,136.3],[161.4,297.6],[134.1,232.4],[83.4,192.4],[122.4,339.6],[209.9,233.2],[122.4,326.9],[188.9,254.3],[211.6,349.6],[96.1,312.9],[251,361.9],[138.3,322.2],[110,157.5],[201.6,268.9],[82.4,315.7],[57.2,359.2],[116.5,232.1],[153.7,322.6],[174.7,248.3],[81.8,254.8],[185.6,319.4],[180.3,200.4],[242.1,354.6],[124.5,201.8],[233,338.5],[144.7,295.5],[190.2,222.8],[216.7,200.1],[205.2,337.6],[98.1,273.7],[224.9,301.4],[67.7,272.6],[194.3,360.5],[124.1,354.2],[151.1,307.4],[99.6,229.4],[142.2,125.3],[193.3,127.1],[174.6,339.8],[224.2,251.3],[84.8,272.9],[101.7,173.2],[172.4,134.1],[118.2,215.3],[56.6,321.1],[157.2,171.1],[163.7,218.8],[160,240.8],[165.9,201.9],[216.1,361.6],[142.7,108.6],[98.4,343.2],[113.5,302.5],[165.5,313.3],[177.5,216.4],[88.7,288.3],[186.8,271.4],[126,248.9],[135.9,183.3],[164.1,277.8],[87.9,237.1],[249.4,281.9],[211.6,312.4],[272.3,361.8],[237.7,327.8],[150.1,222.3],[42.3,347.6],[175.6,230.5],[90.8,331],[136,307.6],[179.4,172.1],[202.7,216],[175.9,352.4],[34.5,355.8],[122.3,176.9],[117.2,279.1],[125.9,298.5],[140,146.8],[229.1,358.7],[165.2,357.9],[112.9,353.1],[152.1,344.8],[188.2,350.1],[144.6,92.3],[148.4,357],[135.4,259],[54.4,277.5],[209.9,293.9],[207.1,325.4],[100.3,355],[115.6,120.8],[23.6,361.7],[183.5,185.9],[67,341.4],[149.8,268.8],[133,278.8],[258.9,344.5],[195.7,284.4],[46,360.3],[195.6,328.2],[210.1,278.3],[231.1,316.4],[199.9,350.3],[71.9,329.4],[115.5,317.4],[134.7,334.3],[124.8,267.8],[96.8,188.7],[220,322.1],[137,356.5],[160.3,154.8],[193.6,339.8],[172.5,323.8],[138.3,201.5],[138.4,163.7],[193,206.2],[166,185.1],[179.4,149.6],[152,281.4],[86.7,344.4],[150.7,75.3],[140.6,345.3],[156.8,256.6],[94.9,300.8],[247.8,337.3],[69.3,360.4],[149.7,185.8],[105.1,292.3]];

  const MIN_SCORE = -999, MAX_SCORE = 9999, UNDO_MAX = 50, MAX_TEAMS = 4, MIN_TEAMS = 2, NAME_MAX = 20;
  const HOLD_REVEAL_MS = 1500, HOLD_PEEK_MS = 1000;

  const params = new URLSearchParams(location.search);
  const DEMO = params.has('demo');
  const STORE_KEY = DEMO ? 'theatersport-scoreboard-demo' : 'theatersport-scoreboard';

  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const els = {
    rows: $('rows'), lights: $('lights'), star: $('star'), starFill: $('starFill'),
    undo: $('undoBtn'), reveal: $('revealBtn'), hideAgain: $('hideAgainBtn'), exitStage: $('exitStageBtn'),
    newGame: $('newGameBtn'), addTeam: $('addTeamBtn'), swap: $('swapBtn'), settingsBtn: $('settingsBtn'),
    fs: $('fsBtn'), stage: $('stageBtn'), countdown: $('countdown'), cdGroup: $('cdGroup'),
    cdBack: $('cdBack'), cdFront: $('cdFront'), banner: $('banner'), bannerTitle: $('bannerTitle'),
    bannerName: $('bannerName'), toast: $('toast'), settings: $('settings'), teamList: $('teamList'),
    cdValue: $('cdValue'), peekBtn: $('peekBtn'), peekOut: $('peekOut'), snow: $('snow'), fx: $('fx'),
    ornament: $('ornament'), gloves: $('gloves'), demoBar: $('demoBar'), version: $('versionOut'),
  };

  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v) => Math.max(MIN_SCORE, Math.min(MAX_SCORE, v));
  const fmt = (n) => (n < 0 ? '−' + Math.abs(n) : String(n));
  const fmtDelta = (d) => (d > 0 ? '+' + d : '−' + Math.abs(d));

  // ---------- State ----------
  function freshState() {
    return {
      v: 1,
      teams: DEFAULT_TEAMS.map((t) => ({ ...t, score: 0, lights: [] })),
      revealed: false,
      settings: { hide: true, decoy: false, snow: false, countdown: 10 },
      stage: false,
      nextId: 4,
      undo: [],
    };
  }

  function validState(s) {
    return s && s.v === 1 && Array.isArray(s.teams) && s.teams.length >= MIN_TEAMS && s.teams.length <= MAX_TEAMS &&
      s.teams.every((t) => typeof t.id === 'string' && typeof t.name === 'string' && Number.isFinite(t.score) && Array.isArray(t.lights)) &&
      s.settings && Array.isArray(s.undo);
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (validState(s)) {
          const base = freshState();
          s.settings = { ...base.settings, ...s.settings };
          return s;
        }
      }
    } catch (e) { /* corrupted storage: start fresh */ }
    return freshState();
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      // Storage full: drop the oldest half of the undo history and try once more.
      try {
        state.undo.splice(0, Math.ceil(state.undo.length / 2));
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
      } catch (e2) { /* nothing more we can do */ }
    }
  }

  const team = (id) => state.teams.find((t) => t.id === id);
  const isHidden = () => state.settings.hide && !state.revealed;

  // ---------- Undo ----------
  function snapshot(label) {
    state.undo.push({
      label,
      revealed: state.revealed,
      teams: state.teams.map((t) => ({ ...t, lights: t.lights.map((l) => l.slice()) })),
    });
    if (state.undo.length > UNDO_MAX) state.undo.splice(0, state.undo.length - UNDO_MAX);
  }

  function undo() {
    if (seq.active) return;
    const s = state.undo.pop();
    if (!s) { toast('Nichts rückgängig zu machen'); return; }
    // Renaming and recolouring are not undoable: keep the current name and colour.
    const current = new Map(state.teams.map((t) => [t.id, t]));
    state.teams = s.teams.map((t) => {
      const c = current.get(t.id);
      return c ? { ...t, name: c.name, color: c.color } : t;
    });
    state.revealed = s.revealed;
    ensureDistinctColours();
    commit({ animate: true });
    lastLeader = liveLeaderId();
    toast('Rückgängig: ' + s.label);
  }

  function ensureDistinctColours() {
    const used = new Set();
    for (const t of state.teams) {
      if (used.has(t.color)) t.color = PALETTE.find((p) => !used.has(p.hex)).hex;
      used.add(t.color);
    }
  }

  // ---------- Lights ----------
  function occupiedSlots() {
    const set = new Set();
    for (const t of state.teams) for (const [s] of t.lights) set.add(s);
    return set;
  }

  // Keeps lights <= max(0, score); adds at most `added` new lights (one per point).
  function syncLights(t, added) {
    const target = Math.max(0, t.score);
    while (t.lights.length > target) t.lights.pop();
    if (added > 0) {
      const occ = occupiedSlots();
      let n = Math.min(added, target - t.lights.length);
      for (let s = 0; s < SLOTS.length && n > 0; s++) {
        if (occ.has(s)) continue;
        t.lights.push([s, Math.round(Math.random() * 1000) / 1000]);
        n--;
      }
    }
  }

  function decoyActive() {
    return state.settings.decoy && state.settings.hide && (!state.revealed || seq.keepDecoy);
  }

  function lightColour(t, r) {
    if (!decoyActive()) return t.color;
    const byId = state.teams.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
    return byId[Math.min(byId.length - 1, Math.floor(r * byId.length))].color;
  }

  const lightEls = new Map(); // slot -> element

  function renderLights(animate) {
    const want = new Map();
    for (const t of state.teams) for (const [s, r] of t.lights) want.set(s, { t, r });

    for (const [s, el] of lightEls) {
      if (want.has(s)) continue;
      lightEls.delete(s);
      el.classList.remove('pop', 'pulse');
      el.classList.add('off');
      setTimeout(() => el.remove(), 320);
    }
    for (const [s, w] of want) {
      let el = lightEls.get(s);
      if (!el) {
        el = document.createElement('i');
        el.className = 'light';
        const [x, y] = SLOTS[s];
        el.style.left = (x / VB_W * 100).toFixed(3) + '%';
        el.style.top = (y / VB_H * 100).toFixed(3) + '%';
        el.style.setProperty('--d', (-((s * 0.618) % 1) * 2.8).toFixed(2) + 's');
        el.style.setProperty('--c', lightColour(w.t, w.r));
        if (animate && !reducedMotion()) {
          el.classList.add('pop');
          setTimeout(() => el.classList.remove('pop'), 600);
        }
        els.lights.appendChild(el);
        lightEls.set(s, el);
      }
      el.dataset.team = w.t.id;
      if (!seq.lockColours) el.style.setProperty('--c', lightColour(w.t, w.r));
    }
  }

  // ---------- Star ----------
  function setStar(colours) {
    const lit = colours && colours.length > 0;
    els.star.classList.toggle('lit', !!lit);
    if (!lit) return;
    const key = colours.join(',');
    if (els.starFill.dataset.key === key) return;
    els.starFill.dataset.key = key;
    // Hard stops: one colour = solid, a tie = equal vertical bands (half/half for two).
    let html = '';
    colours.forEach((c, i) => {
      html += `<stop offset="${i / colours.length}" stop-color="${c}"/><stop offset="${(i + 1) / colours.length}" stop-color="${c}"/>`;
    });
    els.starFill.innerHTML = html;
  }

  function topTeams() {
    const max = Math.max(...state.teams.map((t) => t.score));
    return state.teams.filter((t) => t.score === max);
  }

  // Unique live leader (only meaningful when scores are visible).
  function liveLeaderId() {
    const top = topTeams();
    return top.length === 1 && top[0].score > 0 ? top[0].id : null;
  }

  function renderStar() {
    if (seq.active) { setStar(seq.starColours); return; }
    if (state.revealed) { setStar(topTeams().map((t) => t.color)); return; }
    if (!state.settings.hide) {
      const top = topTeams();
      const allEqual = top.length === state.teams.length;
      setStar(top[0].score > 0 && !allEqual ? top.map((t) => t.color) : null);
      return;
    }
    setStar(null);
  }

  // ---------- Assets (optional logos and gloves) ----------
  const assetsOk = new Set();
  async function detectAssets() {
    if (!('caches' in window) || !('serviceWorker' in navigator)) return;
    try {
      await navigator.serviceWorker.ready;
      const urls = [GLOVES_URL, ...DEFAULT_TEAMS.map((t) => LOGO_URL(t.logo))];
      for (const u of urls) {
        const r = await caches.match(u);
        if (r && r.ok) assetsOk.add(u);
      }
      const keys = await caches.keys();
      els.version.textContent = 'Version: ' + (keys.filter((k) => k.startsWith('theatersport-')).join(', ') || '–');
    } catch (e) { /* offline helpers unavailable */ }
    if (assetsOk.has(GLOVES_URL)) {
      els.gloves.src = GLOVES_URL;
      els.ornament.hidden = false;
    }
    rowsKey = '';
    render();
  }

  // ---------- Rows ----------
  let rowsKey = '';

  function buildRows() {
    els.rows.textContent = '';
    for (const t of state.teams) {
      const row = document.createElement('article');
      row.className = 'row';
      row.dataset.id = t.id;
      row.style.setProperty('--tc', t.color);
      const logoUrl = t.logo ? LOGO_URL(t.logo) : null;
      const logo = logoUrl && assetsOk.has(logoUrl) ? `<img class="logo" src="${logoUrl}" alt="">` : '';
      row.innerHTML = `
        <div class="row-in">
          <div class="r-head">
            <span class="dot"><i></i></span>${logo}
            <span class="name"></span>
            <span class="badge" hidden></span>
            <span class="pops"></span>
            <button class="r-x" aria-label="Team entfernen" ${state.teams.length <= MIN_TEAMS ? 'hidden' : ''}>×</button>
          </div>
          <div class="r-btns">
            <button data-d="2">+2</button><button data-d="3">+3</button><button data-d="4">+4</button><button data-d="5">+5</button>
            <button data-d="-1" class="minus" aria-label="minus 1">−1</button>
          </div>
          <div class="r-score"><span class="num"></span></div>
        </div>`;
      row.querySelector('.name').textContent = t.name;
      els.rows.appendChild(row);
    }
  }

  function scoreVisible(t) {
    if (seq.active) return seq.shown.has(t.id) || seq.counting.has(t.id);
    return !state.settings.hide || state.revealed;
  }

  function digitScale(text) {
    const n = text.length;
    return n <= 2 ? 1 : n === 3 ? 0.7 : n === 4 ? 0.54 : 0.44;
  }

  function renderRows() {
    const key = state.teams.map((t) => `${t.id}|${t.name}|${t.color}`).join(';') + '|' + [...assetsOk].join(',');
    if (key !== rowsKey && !editing) { buildRows(); rowsKey = key; }
    const leader = !state.settings.hide && !state.revealed && !seq.active ? liveLeaderId() : null;
    const winners = state.revealed && !seq.active ? topTeams().map((t) => t.id) : [];
    for (const row of els.rows.children) {
      const t = team(row.dataset.id);
      if (!t) continue;
      const visible = scoreVisible(t);
      const num = row.querySelector('.num');
      const text = visible ? fmt(seq.counting.has(t.id) ? seq.counting.get(t.id) : t.score) : '?';
      if (num.textContent !== text) num.textContent = text;
      num.style.setProperty('--k', visible ? digitScale(text) : 1);
      row.classList.toggle('hidden-score', !visible);
      const badge = row.querySelector('.badge');
      const label = t.id === leader ? 'Führt' : winners.includes(t.id) ? (winners.length > 1 ? 'Gleichstand' : 'Sieger') : '';
      badge.hidden = !label;
      badge.textContent = label;
      row.querySelector('.r-x').hidden = state.teams.length <= MIN_TEAMS;
    }
  }

  // ---------- Render ----------
  function render(opts = {}) {
    body.classList.toggle('stage', !!state.stage);
    body.classList.toggle('revealed', state.revealed);
    body.classList.toggle('big', state.revealed);
    renderRows();
    renderLights(!!opts.animate);
    renderStar();
    els.undo.disabled = state.undo.length === 0;
    els.reveal.hidden = state.revealed;
    els.hideAgain.hidden = !state.revealed;
    els.addTeam.disabled = state.teams.length >= MAX_TEAMS;
    renderSnow();
    if (!els.settings.hidden) renderSettings();
  }

  function commit(opts) {
    save();
    render(opts);
  }

  // ---------- Actions ----------
  let lastLeader = null;

  function addPoints(id, delta) {
    if (seq.active) return;
    const t = team(id);
    if (!t) return;
    const before = t.score;
    const after = clamp(before + delta);
    if (after === before) return;
    const firstPoint = state.teams.every((x) => x.score === 0 && x.lights.length === 0);
    const d = after - before;
    snapshot(`${fmtDelta(d)} ${t.name}`);
    t.score = after;
    syncLights(t, Math.max(0, d));
    if (firstPoint && d > 0 && !state.stage) state.stage = true;
    commit({ animate: true });
    showPop(id, d);
    checkLeadChange();
  }

  function checkLeadChange() {
    if (state.settings.hide || state.revealed) { lastLeader = null; return; }
    const now = liveLeaderId();
    if (now && now !== lastLeader) {
      const row = els.rows.querySelector(`[data-id="${now}"]`);
      if (row && !reducedMotion()) {
        row.classList.remove('flash');
        void row.offsetWidth;
        row.classList.add('flash');
      }
      if (!reducedMotion()) {
        els.star.classList.remove('ignite');
        void els.star.getBoundingClientRect();
        els.star.classList.add('ignite');
      }
    }
    lastLeader = now;
  }

  function newGame() {
    if (seq.active) return;
    snapshot('Neues Spiel');
    for (const t of state.teams) { t.score = 0; t.lights = []; }
    state.revealed = false;
    commit();
    toast('Neues Spiel');
  }

  function swapSides() {
    if (seq.active) return;
    snapshot('Seiten tauschen');
    state.teams.reverse();
    commit();
  }

  function moveTeam(id, dir) {
    const i = state.teams.findIndex((t) => t.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.teams.length) return;
    snapshot('Reihenfolge');
    [state.teams[i], state.teams[j]] = [state.teams[j], state.teams[i]];
    commit();
  }

  function addTeam() {
    if (seq.active || state.teams.length >= MAX_TEAMS) return;
    snapshot('Team hinzugefügt');
    const used = new Set(state.teams.map((t) => t.color));
    const colour = PALETTE.find((p) => !used.has(p.hex)).hex;
    // Restore a removed default team's name and logo if it is missing, otherwise "Team N".
    const missing = DEFAULT_TEAMS.find((d) => !state.teams.some((t) => t.id === d.id));
    const id = missing ? missing.id : 't' + state.nextId++;
    state.teams.push({
      id,
      name: missing ? missing.name : 'Team ' + (state.teams.length + 1),
      color: missing && !used.has(missing.color) ? missing.color : colour,
      logo: missing ? missing.logo : null,
      score: 0,
      lights: [],
    });
    commit();
  }

  function removeTeam(id) {
    if (seq.active || state.teams.length <= MIN_TEAMS) return;
    const t = team(id);
    snapshot('Team entfernt (' + t.name + ')');
    state.teams = state.teams.filter((x) => x.id !== id);
    commit();
    toast(t.name + ' entfernt · Rückgängig möglich');
  }

  function renameTeam(id, name) {
    const t = team(id);
    const clean = name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
    if (!t || !clean || clean === t.name) return;
    t.name = clean;
    commit();
  }

  function setColour(id, hex) {
    const t = team(id);
    if (!t || state.teams.some((x) => x.id !== id && x.color === hex)) return;
    t.color = hex;
    commit();
  }

  function hideAgain() {
    if (seq.active || !state.revealed) return;
    snapshot('Wieder verdecken');
    state.revealed = false;
    commit();
  }

  function toggleStage() {
    if (seq.active) return;
    state.stage = !state.stage;
    commit();
  }

  function resultLine() {
    return state.teams.map((t) => `${t.name} ${t.score}`).join(' · ');
  }

  async function copyResult() {
    const text = resultLine();
    try {
      await navigator.clipboard.writeText(text);
      toast('Resultat kopiert');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { /* unsupported */ }
      ta.remove();
      toast(ok ? 'Resultat kopiert' : 'Kopieren nicht möglich');
    }
  }

  // ---------- Feedback ----------
  function showPop(id, d) {
    const row = els.rows.querySelector(`[data-id="${id}"]`);
    if (!row) return;
    const pops = row.querySelector('.pops');
    const el = document.createElement('span');
    el.className = 'pop';
    el.textContent = fmtDelta(d);
    pops.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }

  let toastTimer = 0;
  function toast(text) {
    els.toast.textContent = text;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1800);
  }

  // ---------- Row input (taps) ----------
  let editing = false;
  const downs = new Map(); // pointerId -> {x, y, target}

  els.rows.addEventListener('pointerdown', (e) => {
    if (seq.active || editing) return;
    const btn = e.target.closest('.r-btns button');
    if (btn) btn.classList.add('down');
    downs.set(e.pointerId, { x: e.clientX, y: e.clientY, target: e.target, btn });
  });
  const clearDown = (e) => {
    const d = downs.get(e.pointerId);
    if (d && d.btn) d.btn.classList.remove('down');
    downs.delete(e.pointerId);
    return d;
  };
  els.rows.addEventListener('pointercancel', clearDown);
  els.rows.addEventListener('pointerup', (e) => {
    const d = clearDown(e);
    if (!d || seq.active || editing) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return; // a scroll, not a tap
    const row = d.target.closest('.row');
    if (!row) return;
    const id = row.dataset.id;
    if (d.target.closest('.r-x')) { removeTeam(id); return; }
    if (d.btn) { addPoints(id, Number(d.btn.dataset.d)); return; }
    if (!state.stage && d.target.closest('.name')) { startRename(row); return; }
    addPoints(id, 1);
  });

  function startRename(row) {
    const t = team(row.dataset.id);
    const name = row.querySelector('.name');
    const input = document.createElement('input');
    input.className = 'name-input';
    input.maxLength = NAME_MAX;
    input.value = t.name;
    input.setAttribute('enterkeyhint', 'done');
    input.setAttribute('aria-label', 'Teamname');
    editing = true;
    name.replaceWith(input);
    input.focus();
    input.select();
    let done = false;
    const finish = (keep) => {
      if (done) return;
      done = true;
      editing = false;
      rowsKey = '';
      if (keep) renameTeam(t.id, input.value);
      render();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('blur', () => finish(true));
  }

  // ---------- Hold-to-activate helper ----------
  function holdButton(btn, ms, { onStart, onFire, onCancel }) {
    let timer = 0, fired = false, active = false;
    btn.addEventListener('pointerdown', (e) => {
      if (btn.disabled) return;
      active = true;
      fired = false;
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      onStart && onStart();
      timer = setTimeout(() => { fired = true; onFire(); }, ms);
    });
    const end = (e) => {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      onCancel && onCancel(fired, e.type === 'pointerup');
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('lostpointercapture', end);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('click', (e) => e.preventDefault());
  }

  holdButton(els.reveal, HOLD_REVEAL_MS, {
    onStart: () => {
      if (seq.active || state.revealed) return;
      els.reveal.classList.remove('holding');
      void els.reveal.offsetWidth;
      els.reveal.classList.add('holding');
    },
    onFire: () => {
      els.reveal.classList.remove('holding');
      startReveal();
    },
    onCancel: (fired, wasUp) => {
      els.reveal.classList.remove('holding');
      if (!fired && wasUp) toast('Gedrückt halten');
    },
  });

  holdButton(els.peekBtn, HOLD_PEEK_MS, {
    onStart: () => els.peekBtn.classList.add('down'),
    onFire: () => {
      els.peekOut.textContent = state.teams.map((t) => `${t.name} ${fmt(t.score)}`).join(' · ');
      els.peekOut.hidden = false;
    },
    onCancel: () => {
      els.peekBtn.classList.remove('down');
      els.peekOut.hidden = true;
      els.peekOut.textContent = '';
    },
  });

  // ---------- Reveal sequence ----------
  const seq = {
    active: false,
    shown: new Set(),
    counting: new Map(),
    starColours: null,
    keepDecoy: false,
    lockColours: false,
    cancelCountdown: null,
  };

  function lightsOf(id) {
    return [...lightEls.values()].filter((el) => el.dataset.team === id);
  }

  // Bottom-to-top wave: callback per light, delayed by its height on the tree.
  function wave(duration, fn) {
    const all = [...lightEls.entries()];
    all.forEach(([s, el], i) => {
      const y = SLOTS[s][1];
      const delay = ((VB_H - 40 - y) / (VB_H - 100)) * duration;
      setTimeout(() => fn(el, i, s), Math.max(0, delay));
    });
    return sleep(duration + 60);
  }

  function runCountdown(seconds) {
    return new Promise((resolve) => {
      let n = seconds;
      let timer = 0;
      const total = seconds;
      const show = () => {
        els.cdBack.textContent = els.cdFront.textContent = String(n);
        els.cdGroup.classList.remove('tick');
        void els.cdGroup.getBoundingClientRect();
        els.cdGroup.classList.add('tick');
        // Twinkle speeds up towards zero.
        const frac = n / total;
        const tw = n <= 1 ? 0.18 : n <= 3 ? 0.35 : frac < 0.5 ? 0.8 : 1.6;
        els.lights.style.setProperty('--tw', tw + 's');
      };
      const finish = (ok) => {
        clearTimeout(timer);
        els.countdown.removeEventListener('pointerdown', onTap);
        els.countdown.classList.remove('on');
        els.lights.style.removeProperty('--tw');
        seq.cancelCountdown = null;
        resolve(ok);
      };
      const onTap = (e) => { e.preventDefault(); finish(false); };
      const step = () => {
        n--;
        if (n <= 0) { finish(true); return; }
        show();
        timer = setTimeout(step, 1000);
      };
      seq.cancelCountdown = () => finish(false);
      els.countdown.addEventListener('pointerdown', onTap);
      els.countdown.classList.add('on');
      show();
      timer = setTimeout(step, 1000);
    });
  }

  function countUp(teams, ms) {
    return new Promise((resolve) => {
      if (reducedMotion()) {
        for (const t of teams) { seq.counting.delete(t.id); seq.shown.add(t.id); }
        renderRows();
        for (const t of teams) {
          const num = els.rows.querySelector(`[data-id="${t.id}"] .num`);
          if (num) { num.classList.remove('fadein'); void num.offsetWidth; num.classList.add('fadein'); }
        }
        setTimeout(resolve, 1200);
        return;
      }
      const start = performance.now();
      const frame = (now) => {
        const p = Math.min(1, (now - start) / ms);
        const e = 1 - Math.pow(1 - p, 3);
        for (const t of teams) seq.counting.set(t.id, Math.round(t.score * e));
        renderRows();
        if (p < 1) requestAnimationFrame(frame);
        else {
          for (const t of teams) { seq.counting.delete(t.id); seq.shown.add(t.id); }
          renderRows();
          resolve();
        }
      };
      for (const t of teams) seq.counting.set(t.id, 0);
      renderRows();
      requestAnimationFrame(frame);
    });
  }

  // Groups of equal score, from last place to first.
  function rankingGroups(teams) {
    const scores = [...new Set(teams.map((t) => t.score))].sort((a, b) => a - b);
    return scores.map((s) => teams.filter((t) => t.score === s));
  }

  async function startReveal() {
    if (seq.active || state.revealed) return;
    seq.active = true;
    seq.shown = new Set();
    seq.counting = new Map();
    seq.starColours = null;
    seq.keepDecoy = true;
    closeSettings();
    body.classList.add('seq');
    render();

    const ok = await runCountdown(Math.max(3, Math.min(30, state.settings.countdown | 0)));
    if (!ok) {
      endSequence();
      toast('Auflösung abgebrochen');
      return;
    }

    // Committed from here on: a relaunch now shows the revealed state.
    snapshot('Auflösung');
    state.revealed = true;
    save();
    body.classList.add('big');
    rowsKey = '';
    renderRows();
    const rm = reducedMotion();

    // Lights that were showing decoy colours move to their true teams, bottom to top.
    if (state.settings.decoy && state.settings.hide) {
      seq.keepDecoy = false;
      if (rm) {
        renderLights(false);
        await sleep(600);
      } else {
        seq.lockColours = true;
        const colourOf = new Map();
        for (const t of state.teams) for (const [s] of t.lights) colourOf.set(s, t.color);
        await wave(1100, (el, i, s) => el.style.setProperty('--c', colourOf.get(s)));
        seq.lockColours = false;
        await sleep(300);
      }
    }
    seq.keepDecoy = false;

    const groups = rankingGroups(state.teams);
    for (const g of groups) {
      const rows = g.map((t) => els.rows.querySelector(`[data-id="${t.id}"]`)).filter(Boolean);
      rows.forEach((r) => r.classList.add('spot'));
      if (!rm) g.forEach((t) => lightsOf(t.id).forEach((el) => {
        el.classList.remove('pulse');
        void el.offsetWidth;
        el.classList.add('pulse');
      }));
      await countUp(g, 2000);
      await sleep(650);
      rows.forEach((r) => r.classList.remove('spot'));
      g.forEach((t) => lightsOf(t.id).forEach((el) => el.classList.remove('pulse')));
      await sleep(150);
    }

    // Winner(s).
    const top = groups[groups.length - 1];
    const colours = top.map((t) => t.color);
    seq.starColours = colours;
    renderStar();
    showBanner(top);
    if (!rm) {
      els.star.classList.remove('ignite');
      void els.star.getBoundingClientRect();
      els.star.classList.add('ignite');
      fireworks(colours, state.teams.map((t) => t.color));
      seq.lockColours = true;
      await sleep(500);
      await wave(1500, (el, i) => el.style.setProperty('--c', colours[i % colours.length]));
      await sleep(2600);
      // Lights slowly return to their own colours.
      els.lights.classList.add('slow');
      seq.lockColours = false;
      const own = new Map();
      for (const t of state.teams) for (const [s] of t.lights) own.set(s, t.color);
      await wave(2200, (el, i, s) => el.style.setProperty('--c', own.get(s)));
      await sleep(1500);
      els.lights.classList.remove('slow');
    } else {
      seq.lockColours = true;
      els.lights.classList.add('slow');
      for (const [, el] of lightEls) el.style.setProperty('--c', colours[0]);
      await sleep(3200);
      seq.lockColours = false;
      renderLights(false);
      await sleep(2500);
      els.lights.classList.remove('slow');
    }
    hideBanner();
    await sleep(400);
    endSequence();
  }

  function endSequence() {
    seq.active = false;
    seq.counting.clear();
    seq.shown.clear();
    seq.starColours = null;
    seq.keepDecoy = false;
    seq.lockColours = false;
    body.classList.remove('seq');
    els.lights.classList.remove('slow');
    for (const el of lightEls.values()) el.classList.remove('pulse');
    for (const r of els.rows.children) r.classList.remove('spot');
    render();
  }

  function showBanner(top) {
    els.bannerName.textContent = '';
    if (top.length > 1) {
      els.bannerTitle.textContent = 'Unentschieden!';
      for (const t of top) {
        const s = document.createElement('span');
        s.className = 'tie-name';
        s.textContent = t.name;
        els.bannerName.appendChild(s);
      }
    } else {
      els.bannerTitle.textContent = 'Sieger:';
      els.bannerName.textContent = top[0].name;
    }
    els.banner.classList.add('show');
  }
  function hideBanner() { els.banner.classList.remove('show'); }

  // ---------- Fireworks (canvas) ----------
  const fx = { ctx: els.fx.getContext('2d'), parts: [], running: false, dpr: 1 };

  function sizeFx() {
    fx.dpr = Math.min(2, window.devicePixelRatio || 1);
    els.fx.width = Math.round(innerWidth * fx.dpr);
    els.fx.height = Math.round(innerHeight * fx.dpr);
  }

  function burst(x, y, colours, count, speed, gravity = 0.06, size = 3) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const v = speed * (0.45 + Math.random() * 0.55);
      fx.parts.push({
        x, y, px: x, py: y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 1, decay: 0.011 + Math.random() * 0.012,
        g: gravity, size: size * (0.7 + Math.random() * 0.6),
        c: colours[i % colours.length],
      });
    }
    if (!fx.running) { fx.running = true; requestAnimationFrame(fxFrame); }
  }

  function fxFrame() {
    const { ctx, dpr } = fx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const parts = fx.parts;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.px = p.x; p.py = p.y;
      p.vx *= 0.975; p.vy = p.vy * 0.975 + p.g;
      p.x += p.vx; p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
      const r = Math.max(0.6, p.size * p.life);
      ctx.globalAlpha = Math.min(1, p.life * 1.6);
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#0D0408';
      ctx.lineWidth = r * 2 + 1.2;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.strokeStyle = p.c;
      ctx.lineWidth = r * 2;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(fxFrame);
    else { fx.running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  function fireworks(winnerColours, allColours) {
    sizeFx();
    const sr = els.star.getBoundingClientRect();
    const sx = sr.left + sr.width / 2, sy = sr.top + sr.height / 2;
    // Sparks from the star.
    burst(sx, sy, winnerColours.concat(['#FFF4D6']), 70, 7, 0.08, 3.4);
    // Fireworks in all team colours across the screen.
    const W = innerWidth, H = innerHeight;
    const shots = 9;
    for (let i = 0; i < shots; i++) {
      setTimeout(() => {
        const x = W * (0.12 + Math.random() * 0.76);
        const y = H * (0.12 + Math.random() * 0.42);
        const c = allColours[i % allColours.length];
        burst(x, y, [c, c, winnerColours[0]], 72, 5.5 + Math.random() * 2.5, 0.06, 4.6);
      }, 250 + i * 420 + Math.random() * 200);
    }
  }

  // ---------- Snow ----------
  let snowOn = false;
  function renderSnow() {
    const want = !!state.settings.snow;
    if (want === snowOn) return;
    snowOn = want;
    els.snow.textContent = '';
    if (!want) return;
    for (let i = 0; i < 32; i++) {
      const f = document.createElement('i');
      f.className = 'flake';
      const size = 3 + Math.random() * 4;
      f.style.width = f.style.height = size + 'px';
      f.style.left = (Math.random() * 100).toFixed(2) + '%';
      f.style.opacity = (0.5 + Math.random() * 0.4).toFixed(2);
      f.style.setProperty('--dx', ((Math.random() - 0.5) * 80).toFixed(0) + 'px');
      const dur = 16 + Math.random() * 14;
      f.style.animationDuration = dur.toFixed(1) + 's';
      f.style.animationDelay = (-Math.random() * dur).toFixed(1) + 's';
      els.snow.appendChild(f);
    }
  }

  // ---------- Settings ----------
  function openSettings() {
    if (seq.active) return;
    els.settings.hidden = false;
    renderSettings();
  }
  function closeSettings() {
    if (document.activeElement && els.settings.contains(document.activeElement)) document.activeElement.blur();
    els.settings.hidden = true;
  }

  function renderSettings() {
    for (const sw of els.settings.querySelectorAll('.switch')) {
      sw.setAttribute('aria-checked', String(!!state.settings[sw.dataset.setting]));
    }
    els.cdValue.textContent = state.settings.countdown + ' s';
    if (els.teamList.contains(document.activeElement)) return; // don't rebuild while typing
    els.teamList.textContent = '';
    state.teams.forEach((t, i) => {
      const li = document.createElement('li');
      li.className = 'team-item';
      li.dataset.id = t.id;
      li.innerHTML = `
        <div class="order">
          <button class="btn" data-move="-1" aria-label="Nach oben" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="btn" data-move="1" aria-label="Nach unten" ${i === state.teams.length - 1 ? 'disabled' : ''}>↓</button>
        </div>
        <input type="text" maxlength="${NAME_MAX}" aria-label="Teamname" enterkeyhint="done" autocomplete="off" spellcheck="false">
        <button class="btn remove" aria-label="Team entfernen" ${state.teams.length <= MIN_TEAMS ? 'disabled' : ''}>×</button>
        <div class="swatches">${PALETTE.map((p) => {
          const taken = state.teams.some((x) => x.id !== t.id && x.color === p.hex);
          return `<button class="swatch" style="--sw:${p.hex}" data-colour="${p.hex}" aria-label="${p.name}" aria-pressed="${t.color === p.hex}" ${taken ? 'disabled' : ''}><i></i></button>`;
        }).join('')}</div>`;
      const input = li.querySelector('input');
      input.value = t.name;
      input.addEventListener('change', () => renameTeam(t.id, input.value));
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
      els.teamList.appendChild(li);
    });
  }

  els.teamList.addEventListener('click', (e) => {
    const li = e.target.closest('.team-item');
    if (!li) return;
    const id = li.dataset.id;
    const mv = e.target.closest('[data-move]');
    if (mv) { moveTeam(id, Number(mv.dataset.move)); return; }
    if (e.target.closest('.remove')) { removeTeam(id); return; }
    const sw = e.target.closest('.swatch');
    if (sw) setColour(id, sw.dataset.colour);
  });

  els.settings.addEventListener('click', (e) => {
    const sw = e.target.closest('.switch');
    if (!sw) return;
    const k = sw.dataset.setting;
    state.settings[k] = !state.settings[k];
    commit();
    lastLeader = liveLeaderId();
  });
  $('cdMinus').addEventListener('click', () => { state.settings.countdown = Math.max(3, state.settings.countdown - 1); commit(); });
  $('cdPlus').addEventListener('click', () => { state.settings.countdown = Math.min(30, state.settings.countdown + 1); commit(); });
  $('closeSettings').addEventListener('click', closeSettings);
  $('copyBtn').addEventListener('click', copyResult);
  $('newGameBtn2').addEventListener('click', () => { newGame(); });
  $('addTeamBtn2').addEventListener('click', addTeam);

  // ---------- Toolbar ----------
  els.undo.addEventListener('click', undo);
  els.newGame.addEventListener('click', newGame);
  els.addTeam.addEventListener('click', addTeam);
  els.swap.addEventListener('click', swapSides);
  els.settingsBtn.addEventListener('click', openSettings);
  els.stage.addEventListener('click', toggleStage);
  els.exitStage.addEventListener('click', toggleStage);
  els.hideAgain.addEventListener('click', hideAgain);

  // ---------- Fullscreen (Safari tab on iPad) ----------
  const docEl = document.documentElement;
  const fsSupported = !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen) &&
    !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const isStandalone = () => navigator.standalone === true ||
    matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function updateFsButton() { els.fs.hidden = !fsSupported || isStandalone() || isFullscreen(); }
  els.fs.addEventListener('click', () => {
    try {
      const p = docEl.requestFullscreen ? docEl.requestFullscreen() : docEl.webkitRequestFullscreen();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* refused */ }
  });
  document.addEventListener('fullscreenchange', updateFsButton);
  document.addEventListener('webkitfullscreenchange', updateFsButton);

  // ---------- Landscape only ----------
  // The TV mirrors the iPad, so the scoreboard is only shown with the device held
  // landscape. Uses the device orientation, not the window shape, so a narrow
  // Split View window on a landscape iPad still works.
  // Both must agree, so a wrong report can never block a landscape screen mid-show.
  function devicePortrait() {
    if (!matchMedia('(orientation: portrait)').matches) return false;
    const t = screen.orientation && screen.orientation.type;
    if (t) return t.startsWith('portrait');
    if (typeof window.orientation === 'number') return window.orientation % 180 === 0;
    return true;
  }
  function updateOrientation() { body.classList.toggle('device-portrait', devicePortrait()); }
  if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', updateOrientation);
  window.addEventListener('orientationchange', updateOrientation);
  window.addEventListener('resize', updateOrientation);
  updateOrientation();
  // Best effort; iPadOS ignores it, Android/desktop browsers may honour it.
  try { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => {}); } catch (e) { /* unsupported */ }

  // ---------- Wake lock ----------
  let wakeLock = null;
  async function keepAwake() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch (e) { wakeLock = null; }
  }
  document.addEventListener('visibilitychange', keepAwake);
  document.addEventListener('pointerdown', keepAwake, { passive: true });

  // ---------- Keyboard ----------
  document.addEventListener('keydown', (e) => {
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
    if (e.key === 'Escape' && !els.settings.hidden) { closeSettings(); return; }
    if (seq.active) return;
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      if (!e.repeat) undo();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
    if (m) {
      const t = state.teams[Number(m[1]) - 1];
      if (t) { e.preventDefault(); addPoints(t.id, e.shiftKey ? -1 : 1); }
      return;
    }
    if (e.code === 'KeyB' && !e.shiftKey) { e.preventDefault(); toggleStage(); }
  });

  // ---------- iOS gesture hygiene ----------
  document.addEventListener('touchstart', () => {}, { passive: true }); // enables :active on iOS
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input')) e.preventDefault(); });
  window.addEventListener('resize', () => { if (fx.running) sizeFx(); });

  // ---------- Demo (?demo) ----------
  function demoFill(kind) {
    const keep = state.settings;
    const teams = state.teams.map((t) => ({ ...t, score: 0, lights: [] }));
    state = freshState();
    state.settings = keep;
    state.teams = teams;
    state.stage = true;
    const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    let scores = teams.map(() => r(3, 32));
    if (kind === 'tiefirst' && teams.length >= 2) {
      const top = r(18, 32);
      scores = teams.map((_, i) => (i < 2 ? top : r(3, top - 1)));
    } else if (kind === 'tielast' && teams.length >= 2) {
      const low = r(3, 12);
      scores = teams.map((_, i) => (i < 2 ? low : r(low + 1, 32)));
    }
    // Shuffle which teams get the tie so it isn't always the first rows.
    for (let i = scores.length - 1; i > 0; i--) { const j = r(0, i); [scores[i], scores[j]] = [scores[j], scores[i]]; }
    // Hand out points one by one in random order so the lights mix on the tree.
    const queue = [];
    teams.forEach((t, i) => { for (let k = 0; k < scores[i]; k++) queue.push(t.id); });
    for (let i = queue.length - 1; i > 0; i--) { const j = r(0, i); [queue[i], queue[j]] = [queue[j], queue[i]]; }
    for (const id of queue) { const t = team(id); t.score++; syncLights(t, 1); }
    for (const [s, el] of lightEls) { el.remove(); lightEls.delete(s); }
    rowsKey = '';
    commit();
    toast('Demo: Zufallspunkte verteilt, Punkte verdeckt');
  }

  if (DEMO) {
    els.demoBar.hidden = false;
    els.demoBar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-demo]');
      if (!b || seq.active) return;
      if (b.dataset.demo === 'exit') { location.href = location.pathname; return; }
      demoFill(b.dataset.demo);
    });
  }

  // ---------- Boot ----------
  // A relaunch with a game in progress opens straight into Bühnenmodus.
  if (state.teams.some((t) => t.score !== 0)) state.stage = true;
  lastLeader = liveLeaderId();
  updateFsButton();
  render();
  if (DEMO) demoFill(params.get('demo') || 'random');
  keepAwake();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    detectAssets();
  }

  // Test hook for automated checks (harmless in production).
  window.__scoreboard = { get state() { return state; }, addPoints, undo, newGame, swapSides, removeTeam, addTeam, startReveal, seq, rankingGroups, demoFill };
})();
