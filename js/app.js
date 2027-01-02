import { CHAMPS, ROLES, TEAMS } from './data.js';
import { LEAGUE, TEAM_REFERENCE } from './map-reference.js';
import { PRO_UNTIL } from './pro-picks.js';
import { PHASE_CATCHES } from './map-phases.js';
import { PHASE_WARDS } from './map-wards.js';
import { MAP_PHASES, MID_TYPES, MID_TYPE_NOTES, ORDER, PLAN_PICKS, ROLE_TYPES, autoPlan, catchShare, decide, effectivePatch, exposed, flip, gamePlan, habits, loadSeries, lockedBefore, other, plan, poolLeft, rank, readState, realActions, repeatBans, seriesBrief, unavailableReason, whyNotChange } from './engine.js';
import { SERIES } from './data.js';

const $ = id => document.getElementById(id), KEY = 'one-call-v6';
const cap = s => s[0].toUpperCase() + s.slice(1);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const raw = t => S.names?.[t] || TEAMS[t].name;
const tname = t => esc(raw(t));
// A demo saved by an older version starts again, so old test moves do not stay on the board. Your own series is always kept.
const VERSION = 2;
const fresh = () => {
  const games = loadSeries();
  games[3].actions = []; // opens before Game 4 bans: repeat-ban guesses hit 3 of 3
  games[4].actions = []; // Game 5 comes after it, so a champion drafted in Game 4 is really gone there
  return { games, g: 3, you: 'KC', pools: { C9: {}, KC: {} }, role: 'all', q: '', names: { C9: 'Cloud9', KC: 'Karmine Corp' }, demo: true, v: VERSION, plan: 'auto', midType: 'any', roleTypes: {}, side: 'blue' };
};
let S = fresh();
// Saved data can be damaged or come from an older version. A draft that does not add up is dropped, missing settings get their default.
const valid = x => x && Array.isArray(x.games) && x.games.length === 5 && TEAMS[x.you]
  && x.games.every(m => m && TEAMS[m.first] && Array.isArray(m.actions) && m.actions.length <= ORDER.length
    && m.actions.every((a, i) => a && TEAMS[a.team] && a.type === ORDER[i].type && (a.champ === null ? a.type === 'ban' : CHAMPS[a.champ])));
const isSquare = sq => /^[A-H][1-8]$/.test(sq);
const goodMap = m => m && typeof m === 'object' ? Object.fromEntries(Object.entries(m).filter(([k, v]) => { const [phase, stance] = k.split('/');
  return MAP_PHASES[phase]?.[stance] && [v?.main, v?.wards].every(l => Array.isArray(l) && l.every(isSquare)) && Array.isArray(v.objectives) && v.objectives.every(o => Array.isArray(o) && isSquare(o[0])); })) : undefined;
const repair = x => ({ ...x, q: '', demo: !!x.demo, side: x.side === 'red' ? 'red' : 'blue', map: goodMap(x.map),
  role: 'all', plan: ['dive', 'late'].includes(x.plan) ? x.plan : 'auto',
  phase: ['early', 'mid', 'late'].includes(x.phase) ? x.phase : undefined, stance: ['attack', 'defend'].includes(x.stance) ? x.stance : undefined,
  // A type that an older version had is dropped, so the plan goes back to "any".
  midType: MID_TYPES[x.midType] ? x.midType : 'any', roleTypes: Object.fromEntries(Object.entries(x.roleTypes || {}).filter(([r, k]) => ROLE_TYPES[r]?.[k])),
  g: [0, 1, 2, 3, 4].includes(x.g) ? x.g : 0, pools: { C9: x.pools?.C9 || {}, KC: x.pools?.KC || {} },
  names: { C9: x.names?.C9 || (x.demo ? 'Cloud9' : 'Team A'), KC: x.names?.KC || (x.demo ? 'Karmine Corp' : 'Team B') } });
const goodPatch = p => { if (!p || typeof p !== 'object') return undefined;
  const list = k => (Array.isArray(p[k]) ? p[k] : []).filter(n => CHAMPS[n]);
  return { name: String(p.name || 'new patch'), buffed: list('buffed'), nerfed: list('nerfed'), adjusted: list('adjusted'), bans: list('bans') }; };
const boot = data => {
  let saved = data && data.S;
  if (!saved) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage may be blocked */ }
  if (valid(saved) && !(saved.demo && saved.v !== VERSION)) { S = repair(saved); if (S.patch) S.patch = goodPatch(S.patch); }
  drawPools(); fillPatchInputs(); draw();
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* fine without it */ } };
// Index of the move being changed on the board, or null. Every other move, game or series change drops it.
// The plan, the map, the patch and the comfort picks do not.
let editing = null;
const stopEditing = () => { editing = null; resetBrief(); };
// The moves that Reset just took away, so Undo can bring them back. The next move anywhere drops it.
let cleared = null;
const resetBrief = () => {
  $('copy-brief').textContent = 'Copy brief';
  $('brief-status').textContent = '';
  $('brief-text').hidden = true;
};

const real = () => realActions(SERIES.games[S.g]);
const onScript = () => S.games[S.g].first === SERIES.games[S.g].first && S.games[S.g].actions.every((a, i) => real()[i].champ === a.champ);
function act(champ, role) {
  const st = readState(S);
  if (st.done || (champ && st.gone.has(champ))) return;
  stopEditing(); cleared = null;
  S.games[S.g].actions.push({ team: st.turn.team, type: st.turn.type, champ, role });
  S.q = ''; S.role = 'all'; $('q').value = ''; $('quick').value = ''; draw();
}
// Another game is another map: own squares stay with the game they were placed for.
function goTo(g) { if (g !== S.g) { S.map = S.stance = undefined; squaresShownFor = null; S.role = 'all'; } S.g = g; }
// Tap a filled slot on the board to change it, without undoing everything after it.
function change(champ) {
  const i = editing, moves = S.games[S.g].actions, { team, type } = moves[i];
  moves[i] = { team, type, champ };
  stopEditing(); cleared = null; $('quick').value = ''; draw(); backToSlot(i);
}
// The change started at a box on the board, so the page goes back to that box and shows the result.
const backToSlot = i => { $('quick').blur(); $('board').querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'center' }); };
const choose = champ => editing === null ? act(champ) : change(champ);
// What people really type: no apostrophes, short names, small spelling mistakes.
const NICKNAMES = { mf: 'Miss Fortune', tf: 'Twisted Fate', xz: 'Xin Zhao', tk: 'Tahm Kench', j4: 'Jarvan IV', lb: 'LeBlanc', gp: 'Gangplank',
  ww: 'Warwick', asol: 'Aurelion Sol', mundo: 'Dr. Mundo', yi: 'Master Yi', voli: 'Volibear', morde: 'Mordekaiser', trynd: 'Tryndamere', heimer: 'Heimerdinger' };
const plain = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
// Letters to add, drop, change or swap to turn a into b.
function typos(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let k = 0; k <= b.length; k++) d[0][k] = k;
  for (let i = 1; i <= a.length; i++) for (let k = 1; k <= b.length; k++) {
    d[i][k] = Math.min(d[i - 1][k] + 1, d[i][k - 1] + 1, d[i - 1][k - 1] + (a[i - 1] !== b[k - 1]));
    if (i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) d[i][k] = Math.min(d[i][k], d[i - 2][k - 2] + 1);
  }
  return d[a.length][b.length];
}
// The first letters decide: "k" shows every name that begins with K, "kai" shows Kai'Sa.
// Only when no name begins that way: nicknames, a later word (mundo), letters inside, small mistakes.
function findNames(text) {
  const q = plain(text), names = Object.keys(CHAMPS); if (!q) return names;
  const rules = [n => plain(n).startsWith(q), n => NICKNAMES[q] === n, n => n.split(/[^A-Za-z']+/).some(w => plain(w).startsWith(q)), n => plain(n).includes(q)];
  if (q.length > 3) for (const most of q.length > 6 ? [1, 2] : [1])
    rules.push(n => [-1, 0, 1].some(d => typos(q, plain(n).slice(0, q.length + d)) <= most));
  for (const rule of rules) { const hits = names.filter(rule); if (hits.length) return hits; }
  return [];
}
// Null when nothing is typed.
let drawActs = () => {};
function quickMatches(st, text) {
  if (!plain(text)) return null;
  const order = new Map(rank(st).map((x, i) => [x.champ, i])), exact = n => plain(n) === plain(text);
  return findNames(text).map(name => ({ name, why: st.gone.has(name) ? unavailableReason(st, st.turn.team, name) : '' }))
    .sort((a, b) => exact(b.name) - exact(a.name) || !!a.why - !!b.why || (order.get(a.name) ?? 999) - (order.get(b.name) ?? 999) || a.name.localeCompare(b.name));
}
const aheadGame = st => st.done && S.g < 4 ? S.g + 1 : S.g;
const seg = (id, items, now, pick) => {
  $(id).innerHTML = items.map(([v, t, label]) => `<button type="button" data-v="${v}" aria-pressed="${v === String(now)}"${label ? ` aria-label="${label}"` : ''}>${t}</button>`).join('');
  $(id).onclick = e => { const b = e.target.closest('button'); if (b) { if (id === 'games' || id === 'you') { stopEditing(); $('quick').value = ''; } pick(b.dataset.v); draw(); if (!e.detail) $(id).querySelector(`[data-v="${b.dataset.v}"]`)?.focus(); } };
};

// The coach's patch input stays for every new series, until the next input or Clear. The demo was played on an old patch, so it shows none.
const PATCH_KEY = 'one-call-patch';
let savedPatch;
try { savedPatch = goodPatch(JSON.parse(localStorage.getItem(PATCH_KEY) ?? 'null')); } catch { savedPatch = undefined; }
function keepPatch(p) {
  S.patch = p; savedPatch = p || undefined;
  try { if (p) localStorage.setItem(PATCH_KEY, JSON.stringify(p)); else localStorage.removeItem(PATCH_KEY); } catch { /* fine without it */ }
}
const patch = () => savedPatch ? effectivePatch(S.patch, S.demo, savedPatch) : effectivePatch(S.patch, S.demo);
// Green arrow up for buffed, red arrow down for nerfed, grey dash for adjusted. The shape carries the meaning, not only the colour.
const MARKS = { buffed: ['up', 'M8 13V3M3.5 7.5 8 3l4.5 4.5'], nerfed: ['down', 'M8 3v10M3.5 8.5 8 13l4.5-4.5'], adjusted: ['same', 'M3 8h10'] };
const markOf = kind => `<span class="mark ${MARKS[kind][0]}" role="img" aria-label="${kind}" title="${cap(kind)} this patch"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${MARKS[kind][1]}"/></svg></span>`;
const mark = c => { const p = patch(), kind = p && Object.keys(MARKS).find(k => p[k]?.includes(c)); return kind ? markOf(kind) : ''; };
$('patch-key').innerHTML = `Shown next to the name everywhere: ${markOf('buffed')} buffed ${markOf('nerfed')} nerfed ${markOf('adjusted')} adjusted`;
function fillPatchInputs() { const p = patch();
  $('patch-name').value = p?.name || ''; $('patch-buffed').value = (p?.buffed || []).join(', ');
  $('patch-nerfed').value = (p?.nerfed || []).join(', '); $('patch-adjusted').value = (p?.adjusted || []).join(', ');
  $('patch-bans').value = (p?.bans || []).join(', '); }
function draw() {
  const st = readState(S); st.patch = patch(); const call = decide(st), you = S.you, them = other(you), step = st.step;
  seg('games', S.games.map((_, i) => [String(i), String(i + 1), `Game ${i + 1}`]), S.g, v => goTo(+v));
  seg('you', ['C9','KC'].map(k => [k, tname(k)]), you, v => { if (S.you !== v) { S.you = v; [S.refUs, S.refThem] = [S.refThem, S.refUs]; S.map = S.stance = undefined; squaresShownFor = null; } });
  $('first-now').textContent = `First pick: ${raw(S.games[S.g].first)}`;
  seg('roles', [['all', 'All'], ...ROLES.map(r => [r, cap(r)])], S.role, v => { S.role = v; });

  $('patch-now').textContent = st.patch ? `: ${st.patch.name}` : '';
  const ver = document.createElement('b'); ver.textContent = st.patch ? `Patch ${st.patch.name}` : S.demo ? 'Patch 26.20' : 'No patch set';
  $('ver').replaceChildren(ver, `${S.demo ? 'Demo from Worlds 2026. ' : ''}Pro data to ${PRO_UNTIL}`);
  $('open-start').textContent = !$('start').hidden ? 'Close' : S.demo ? 'Start your own series' : 'New series';
  $('start-warn').hidden = S.demo || !S.games.some(x => x.actions.length); $('demo').textContent = S.demo ? 'Reset the demo' : 'Open the demo';
  // Who picks first decides every turn, so the question stands next to the call until the first move.
  $('fp-row').hidden = !!S.demo || !!S.games[S.g].actions.length;
  seg('fp', ['C9', 'KC'].map(k => [k, tname(k)]), S.games[S.g].first, v => { stopEditing(); S.games[S.g].first = v; });

  const moving = editing === null ? null : st.actions[editing];
  const canUndo = !!step || cleared?.g === S.g;
  $('undo').hidden = !canUndo; $('reset').hidden = !step; $('reset').textContent = `Reset Game ${S.g + 1}`;
  $('back').hidden = !!moving || (!canUndo && !step);
  // Far from the suggestions: a skipped ban happened once in 5,500 pro bans, so it must not sit under the finger.
  $('skip').hidden = !!moving || st.turn?.type !== 'ban';
  // The call. A finished draft takes no more names, so the box is hidden.
  $('quick').hidden = st.done && !moving; $('acts').classList.remove('typing');
  if (st.done && !moving) { $('quick').value = ''; drawActs = () => {}; }
  if (moving) {
    const list = st[moving.type === 'pick' ? 'picks' : 'bans'][moving.team];
    $('turn').textContent = `${raw(moving.team)}, ${moving.type} ${list.indexOf(moving) + 1} of 5`;
    $('big').textContent = `Change ${moving.champ ?? 'this ban'}`;
    $('firm').textContent = 'Type the right champion and tap it. The rest of the draft stays.';
    $('why').innerHTML = '';
    drawActs = () => { const typed = plain($('quick').value); $('acts').classList.toggle('typing', !!typed); $('acts').scrollTop = 0;
      const names = typed ? findNames($('quick').value).map(name => ({ name, why: whyNotChange(st, editing, name) })).sort((a, b) => !!a.why - !!b.why || a.name.localeCompare(b.name)) : [];
      $('acts').innerHTML = typed ? names.map(x => `<button data-c="${x.name}" ${x.why ? 'disabled' : ''}>${x.name}${mark(x.name)}${x.why ? `<small>${x.why}</small>` : ''}</button>`).join('') || '<p>No champion matches. Check the spelling.</p>'
        : `<button data-keep="1">Cancel</button>${moving.type === 'ban' && moving.champ !== null ? '<button data-skip="1">Skip ban</button>' : ''}`; };
    drawActs();
  } else if (call) {
    const t = st.turn, mine = t.team === you, n = st[t.type === 'pick' ? 'picks' : 'bans'][t.team].length + 1;
    $('turn').textContent = `${raw(t.team)}, ${t.type} ${n} of 5${mine ? '' : ': their most likely move'}`;
    const words = call.champ.split(' '), last = words.pop();
    $('big').innerHTML = `${mine ? cap(t.type) : 'Expect'} ${words.map(w => `${w} `).join('')}<span class="keep">${last}${mark(call.champ)}</span>`;
    $('firm').textContent = call.guess
      ? `${cap(call.role)}. Guess ${call.guess} of 5 on the repeat-ban list.`
      : `${cap(call.role)}. ${call.firm}, ${call.gap < 0.05 ? 'level with' : `${call.gap.toFixed(1)} points ahead of`} ${call.next[0]?.champ ?? 'nothing else'}.`;
    $('why').innerHTML = call.why.slice(0, 5).map(w => `<li class="${w.pts < 0 ? 'neg' : ''}"><b>${w.guess ? `#${w.guess}` : w.pts === 0 ? '0' : `${w.pts > 0 ? '+' : '−'}${Math.abs(w.pts).toFixed(1)}`}</b><span>${esc(w.text)}</span></li>`).join('');
    const usual = [call, ...call.next].map((c, i) => `<button class="${i ? '' : 'go'}" data-c="${c.champ}">${i ? c.champ : `Lock in ${c.champ}`}${mark(c.champ)}</button>`).join('');
    drawActs = () => { const m = quickMatches(st, $('quick').value); $('acts').classList.toggle('typing', !!m); $('acts').scrollTop = 0; $('acts').innerHTML = m ? m.map(x => `<button data-c="${x.name}" ${x.why ? 'disabled' : ''}>${x.name}${mark(x.name)}${x.why ? `<small>${x.why}</small>` : ''}</button>`).join('') || '<p>No champion matches. Check the spelling, or use the full list below.</p>' : usual; };
    drawActs();
  } else {
    $('turn').textContent = `Game ${S.g + 1} draft complete`;
    $('big').textContent = 'Draft done';
    $('firm').textContent = S.g < 4 ? 'Its ten picks are now locked for the rest of the series.' : 'That was the last game of the series.';
    $('why').innerHTML = ''; $('acts').innerHTML = (S.g < 4 ? '<button class="go" data-go="1">Go to next game</button>' : '');
  }

  // Board
  $('bh').textContent = st.done ? `Game ${S.g + 1} draft` : `Game ${S.g + 1}, step ${step + 1} of 20`;
  $('board').innerHTML = [you, them].map(t => {
    const turn = st.turn?.team === t, nb = st.bans[t].length, np = st.picks[t].length;
    const bans = Array.from({ length: 5 }, (_, i) => {
      const ban = st.bans[t][i], skipped = ban?.champ === null;
      if (ban) return `<button type="button" data-i="${st.actions.indexOf(ban)}" class="${skipped ? 'skipped' : ''}${ban === moving ? ' now' : ''}" aria-label="Change ${skipped ? 'the skipped ban' : `the ban on ${ban.champ}`}">${skipped ? 'Skipped' : ban.champ}</button>`;
      return `<span class="${turn && st.turn.type === 'ban' && i === nb ? 'now' : ''}"></span>`;
    }).join('');
    const picks = Array.from({ length: 5 }, (_, i) => { const p = st.picks[t][i];
      return p ? `<button type="button" class="slot${p === moving ? ' now' : ''}" data-i="${st.actions.indexOf(p)}" aria-label="Change ${p.champ}"><b>${p.champ}</b><small>${st.roles[t][p.champ]}</small></button>`
        : `<div class="slot ${turn && st.turn.type === 'pick' && i === np ? 'now' : ''}"><small>Pick ${i + 1}</small></div>`; }).join('');
    return `<div class="team ${t === you ? 'us' : ''}"><h3>${tname(t)}</h3><div class="bans">${bans}</div>${picks}</div>`;
  }).join('');
  const script = onScript(), r = real()[step];
  $('next').disabled = !S.demo || !script || !r || st.gone.has(r.champ); $('next').style.display = S.demo && !st.done ? '' : 'none';
  if (!S.demo) $('stage').textContent = '';
  else if (!script) $('stage').textContent = 'You have left the real draft. Undo, or reset the game and replay it.';
  else if (r && st.gone.has(r.champ)) $('stage').textContent = `On stage, ${raw(r.team)} ${r.type === 'ban' ? 'banned' : 'picked'} ${r.champ} here. In your version it is already used.`;
  else if (r) { const pos = rank(st).findIndex(x => x.champ === r.champ) + 1;
    $('stage').textContent = `On stage, ${raw(r.team)} ${r.type === 'ban' ? 'banned' : 'picked'} ${r.champ} here. ${pos ? `This board ranks it number ${pos}.` : 'This board thinks that role is already filled.'}`; }
  else $('stage').textContent = `On stage, ${raw(SERIES.games[S.g].winner)} won this game.`;

  // What each draft has
  $('pa').textContent = raw(you); $('pb').textContent = raw(them);
  const P = { [you]: plan(st, you), [them]: plan(st, them) };
  // Facts only. A draft without one of these is not worse for it, so nothing here is called missing.
  const cell = (names, p) => `<td>${names.length ? names.join(', ') : p.count < 5 ? 'Not yet' : 'None'}</td>`;
  const rows = [
    ['First pick', p => cell(p.anchor ? [p.anchor] : [], p)],
    ['Marksman', p => cell(p.marksman, p)],
    ['Tank or bruiser', p => cell(p.solid, p)],
    ['Initiator or diver', p => cell(p.engage, p)],
    ['Hypercarry', p => cell(p.hyper, p)],
    ['Damage', p => `<td class="${p.count >= 4 && (!p.ad || !p.ap) ? 'miss' : ''}">${p.count ? `${p.ad} AD, ${p.ap} AP` : 'Not yet'}</td>`],
  ];
  const holes = t => { const by = [...new Set(exposed(st, t).map(x => x.by))]; return `<td class="${by.length ? 'miss' : ''}">${by.length ? by.join(', ') : 'None known'}</td>`; };
  $('plan').innerHTML = rows.map(([n, f]) => `<tr><td>${n}</td>${f(P[you])}${f(P[them])}</tr>`).join('') + `<tr><td>Answers still open against them</td>${holes(you)}${holes(them)}</tr>`;

  // Champion picker. A finished draft takes no more names, so the list goes away with the box above.
  $('pick').hidden = st.done || !!moving;
  const ranked = rank(st), scored = new Map(ranked.map(x => [x.champ, x]));
  const order = new Map(ranked.map((x, i) => [x.champ, i])), q = new Set(findNames(S.q));
  // A ban is about the other team, so a full role means a full role on their side.
  const side = !st.turn ? you : st.turn.type === 'ban' ? other(st.turn.team) : st.turn.team;
  const list = Object.values(CHAMPS).filter(c => (S.role === 'all' || c.roles.includes(S.role)) && q.has(c.name))
    .sort((a, b) => (order.get(a.name) ?? Infinity) - (order.get(b.name) ?? Infinity) || a.name.localeCompare(b.name));
  $('grid').innerHTML = list.map(c => { const x = scored.get(c.name);
    const why = x ? x.guess ? `#${x.guess}` : x.score.toFixed(1) : unavailableReason(st, side, c.name);
    const blocked = st.done || st.gone.has(c.name);
    return `<button data-c="${c.name}" ${blocked ? 'disabled' : ''}><span class="name">${c.name}${mark(c.name)}</span><span>${why}</span></button>`; }).join('') || '<p>No champion matches.</p>';

  // Repeat bans: the headline feature. Series memory first, patch list after.
  // After a finished draft the coach is preparing the next game, so the list, the pool and the brief look ahead.
  const ahead = aheadGame(st), locked = lockedBefore(S.games, ahead);
  const rb = repeatBans(S.games, ahead, them, locked, 5, patch()?.bans?.length ? patch().bans : undefined);
  $('likely').hidden = st.done && S.g === 4; // nothing left to prepare
  $('hh').textContent = rb.games
    ? `Bans ${raw(them)} are likely to repeat${ahead === S.g ? '' : ` in Game ${ahead + 1}`}`
    : `Bans ${raw(them)} are likely to use in Game ${ahead + 1}`;
  $('hs').textContent = rb.games
    ? 'Their early bans from this series come first, then the patch list. Worlds 2026 test, Games 2-5: 63% of early bans found in five guesses, against 52% for the patch list alone (288 bans).'
    : `No finished draft before this game yet, so this is the patch list only (${patch()?.bans?.length ? `Your list, ${patch().name}` : `LEC and LCS, up to ${PRO_UNTIL}`}).`;
  $('habits').innerHTML = rb.rows.map(x => `<div class="row"><b>${x.champ}${mark(x.champ)}</b><div class="track hot"><i style="width:${rb.games ? 100 * x.used / rb.games : 0}%"></i></div><span>${ahead === S.g && st.gone.has(x.champ) ? 'taken' : x.why.replace(/^1 of 1 games$/, '1 of 1 game')}</span></div>`).join('');

  // The same list in one line, next to the call, until the opponent has made their early bans.
  const open = rb.rows.filter(x => !st.gone.has(x.champ)).slice(0, 3);
  $('guess').hidden = st.done || !!moving || st.bans[them].length >= 3 || !open.length;
  $('guess').innerHTML = `Likely bans from ${tname(them)}: <strong>${open.map(x => `${x.champ}${mark(x.champ)}`).join(', ')}</strong> <a href="#likely">See why</a>`;

  // Fearless pool
  const left = poolLeft(locked), gone = Object.keys(locked).length;
  $('fh').textContent = gone ? `Fearless has locked ${gone} champions` : 'The full pool is open';
  $('left').innerHTML = left.map(x => `<div class="row"><b>${cap(x.role)}</b><div class="track"><i style="width:${100 * x.left / x.total}%"></i></div><span>${x.left} of ${x.total} left</span></div>`).join('');
  drawGamePlan(st, you, them);
  save();
}

function drawPools() {
  $('pools-note').textContent = 'Optional. Separate champions with commas.';
  $('pools').innerHTML = ROLES.flatMap(r => ['C9', 'KC'].map(t => `<label>${tname(t)}, ${r}<input id="p-${t}-${r}" data-t="${t}" data-r="${r}"></label>`)).join('');
  document.querySelectorAll('#pools input').forEach(i => { i.value = (S.pools[i.dataset.t][i.dataset.r] || []).join(', '); });
}

// A comma separated list of names. "kai" is enough when only one name begins that way.
function readNames(text) {
  const names = [], bad = [];
  for (const typed of text.split(',').map(x => x.trim()).filter(Boolean)) {
    const hits = findNames(typed), exact = hits.find(n => plain(n) === plain(typed));
    if (exact || hits.length === 1) names.push(exact || hits[0]);
    else bad.push(hits.length && plain(typed) ? `"${typed}" could be ${hits.slice(0, 4).join(', ')}${hits.length > 4 ? ' and others' : ''}` : `"${typed}" is not in the champion list`);
  }
  return { names: [...new Set(names)], error: bad.length ? `${bad.join('. ')}.` : '' };
}
$('pools').addEventListener('change', e => {
  const i = e.target, { names, error } = readNames(i.value);
  resetBrief();
  S.pools[i.dataset.t][i.dataset.r] = names;
  $('perr').textContent = error;
  if (!error) i.value = names.join(', ');
  draw();
});
// A tap low on the page also changes the blue part on top, which can grow or shrink. What was tapped stays under the finger.
let held = null;
document.addEventListener('click', e => { const b = e.target.closest('main button, main [data-sq]');
  held = b && !b.closest('#board') ? { b, box: b.closest('[id]:not(button)'), y: b.getBoundingClientRect().top, boxY: b.closest('[id]:not(button)')?.getBoundingClientRect().top } : null; }, true);
window.addEventListener('click', () => { if (!held) return;
  const on = held.b.isConnected && held.b.getClientRects().length, el = on ? held.b : held.box, was = on ? held.y : held.boxY; held = null;
  if (el?.isConnected && el.getClientRects().length) { const d = el.getBoundingClientRect().top - was; if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }); } });
// A double tap is one tap. The page changes after the first one, so the second would press something nobody chose.
// Pressing the same button or map square again still works, except where each press picks a champion.
let lastTap = null;
document.addEventListener('click', e => {
  if (!e.isTrusted || !(e.clientX || e.clientY)) return;
  const b = e.target.closest('button, [data-sq]'), last = lastTap;
  const tap = { at: e.timeStamp, x: e.clientX, y: e.clientY, key: b && (b.dataset.sq ?? `${b.closest('[id]')?.id} ${b.textContent}`) };
  if (b && last?.key && tap.at - last.at < 400 && Math.hypot(tap.x - last.x, tap.y - last.y) < 24
    && (tap.key !== last.key || b.closest('#acts, #grid'))) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  lastTap = tap;
}, true);
$('acts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) { stopEditing(); goTo(S.g + 1); draw(); } else if (b.dataset.keep) { const i = editing; stopEditing(); $('quick').value = ''; draw(); backToSlot(i); } else if (b.dataset.skip) choose(null); else choose(b.dataset.c); });
$('board').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; resetBrief(); editing = +b.dataset.i; $('quick').value = ''; draw(); $('turn').parentElement.scrollIntoView(); $('quick').focus({ preventScroll: true }); });
$('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.c); });
$('skip').addEventListener('click', () => act(null));
$('copy-brief')?.addEventListener('click', async () => {
  resetBrief();
  const at = { ...S, g: aheadGame(readState(S)) }, then = readState(at);
  const briefState = { ...at, ...then, plan: planFor(then), patchBans: patch()?.bans };
  const brief = seriesBrief(briefState, S.you), box = $('brief-text');
  try {
    await navigator.clipboard.writeText(brief);
    $('copy-brief').textContent = 'Copied';
    box.hidden = true;
  } catch {
    box.value = brief; box.hidden = false; box.focus(); box.select();
    $('brief-status').textContent = 'Clipboard unavailable. Copy the text from the read-only box above.';
  }
});
$('guess').addEventListener('click', e => { if (e.target.closest('a')) { e.preventDefault(); $('likely').scrollIntoView(); } });
// Undo keeps one fixed place: between the suggestions it moved, and the same tap could hit another button.
$('undo').addEventListener('click', () => { stopEditing(); if (cleared?.g === S.g) S.games[S.g] = cleared.game; else S.games[S.g].actions.pop(); cleared = null; draw(); });
$('quick').addEventListener('input', () => drawActs());
$('quick').addEventListener('keydown', e => { if (e.key !== 'Enter') return; const all = [...$('acts').querySelectorAll('button[data-c]')], typed = plain($('quick').value); if (!typed) return;
  // A full name means that champion and no other, also when it is already used.
  const b = all.find(x => plain(x.dataset.c) === typed) ?? all.find(x => !x.disabled); if (b && !b.disabled) choose(b.dataset.c); });
$('q').addEventListener('input', e => { S.q = e.target.value; draw(); });
$('next').addEventListener('click', () => { const r = real()[S.games[S.g].actions.length]; if (r) act(r.champ, r.role); });
$('reset').addEventListener('click', () => { stopEditing(); const game = S.games[S.g]; cleared = { g: S.g, game };
  S.games[S.g] = { ...game, first: S.demo ? SERIES.games[S.g].first : game.first, actions: [] }; draw(); });

const clearErrors = () => ['perr', 'gp-err', 'patch-err'].forEach(id => { $(id).textContent = ''; });
const showStart = on => { $('start').hidden = !on; $('open-start').setAttribute('aria-expanded', on); };
$('open-start').addEventListener('click', () => { showStart($('start').hidden); draw(); if (!$('start').hidden) $('team-a').focus(); });
$('start').addEventListener('submit', e => {
  e.preventDefault();
  const a = $('team-a').value.trim() || 'Team A', b = $('team-b').value.trim() || 'Team B';
  stopEditing(); clearErrors(); cleared = null;
  S = { games: Array.from({ length: 5 }, (_, i) => ({ first: i ? 'C9' : $('start-first').value, winner: null, actions: [] })),
    g: 0, you: 'C9', pools: { C9: {}, KC: {} }, role: 'all', q: '', names: { C9: a, KC: b }, demo: false, plan: 'auto', midType: 'any', roleTypes: {}, side: 'blue' };
  $('start').reset(); $('quick').value = ''; squaresShownFor = null; showStart(false); drawPools(); fillPatchInputs(); draw();
});
$('demo').addEventListener('click', () => { stopEditing(); clearErrors(); cleared = null; S = fresh(); $('quick').value = ''; squaresShownFor = null; showStart(false); drawPools(); fillPatchInputs(); draw(); });

$('patch-apply')?.addEventListener('click', () => {
  const fields = { buffed: $('patch-buffed').value, nerfed: $('patch-nerfed').value, adjusted: $('patch-adjusted').value, bans: $('patch-bans').value };
  const out = {}, errors = [];
  for (const [k, v] of Object.entries(fields)) { const { names, error } = readNames(v); out[k] = names; if (error) errors.push(error); }
  out.bans = out.bans.slice(0,10);
  const empty = !$('patch-name').value.trim() && !Object.values(out).some(l => l.length);
  $('patch-err').textContent = errors.join(' ') || (empty ? 'Type a patch name or a champion first.' : '');
  if (empty) return;
  keepPatch({ name: $('patch-name').value.trim() || 'new patch', ...out });
  if (!errors.length) fillPatchInputs();
  resetBrief();
  draw();
});
$('patch-clear')?.addEventListener('click', () => { resetBrief(); keepPatch(null); $('patch-err').textContent=''; fillPatchInputs(); draw(); });

// --- Game plan, map, team reference ---------------------------------------
// The reference teams follow the team names of the series, also when they are short. A choice in the list wins.
const TEAM_SHORT = { c9: 'Cloud9 Kia', kc: 'Karmine Corp', g2: 'G2 Esports', tl: 'Team Liquid Alienware', mkoi: 'Movistar KOI', koi: 'Movistar KOI', dsg: 'Disguised',
  fly: 'FlyQuest', gx: 'GIANTX', vit: 'Team Vitality', navi: 'Natus Vincere', sen: 'Sentinels', fnc: 'Fnatic', sk: 'SK Gaming', th: 'Team Heretics', sr: 'Shopify Rebellion', dig: 'Dignitas' };
const knownTeam = name => { const q = plain(name), all = Object.keys(TEAM_REFERENCE), part = q.length > 3 ? all.filter(n => plain(n).includes(q)) : [];
  return all.find(n => plain(n) === q) ?? TEAM_SHORT[q] ?? (part.length === 1 ? part[0] : ''); };
const refTeam = (saved, teamKey) => saved !== undefined ? saved : knownTeam(raw(teamKey));
// Automatic reads the plan from the picks. The coach can still choose one.
const planFor = st => S.plan === 'auto' ? autoPlan(st, S.you).plan : S.plan;
const disp = sq => S.side === 'red' ? flip(sq) : sq;
// The plan only sets where the map starts: late game defends, everything else attacks. A tap on the map or the buttons fixes it.
let planNow = 'none';
const stance = () => S.stance ?? (planNow === 'late' ? 'defend' : 'attack');
const mapKey = () => `${S.phase}/${stance()}`;
const mapSquares = () => {
  const d = MAP_PHASES[S.phase][stance()], o = S.map?.[mapKey()];
  return o ? { label: d.label, ...o } : d;
};
let squaresShownFor = null, mapMode = 'wards';
function fillSquareInputs() {
  const m = mapSquares();
  $('gp-main').value = m.main.map(disp).join(', ');
  $('gp-wards').value = m.wards.map(disp).join(', ');
  $('gp-obj').value = m.objectives.map(([sq]) => disp(sq)).join(', ');
  squaresShownFor = `${mapKey()}/${S.side}`;
}
// The map is drawn as on the player's screen: blue base bottom left, red base top right.
const center = sq => { const s = disp(sq); return ['ABCDEFGH'.indexOf(s[0]) * 40 + 20, (8 - Number(s[1])) * 40 + 20]; };
function mapSvg(m) {
  const grid = Array.from({ length: 9 }, (_, i) =>
    `<path d="M${i * 40} 0V320M0 ${i * 40}H320" stroke="var(--line)"/>`).join('');
  // Every square carries its own name, and a tap on it places or removes a square.
  const used = new Set([...m.main, ...m.wards].map(disp));
  const cells = 'ABCDEFGH'.split('').flatMap((c, x) => Array.from({ length: 8 }, (_, y) => {
    const name = `${c}${8 - y}`;
    return `<g class="cell" data-sq="${name}"><rect x="${x * 40}" y="${y * 40}" width="40" height="40"/>${used.has(name) ? '' : `<text x="${x * 40 + 4}" y="${y * 40 + 11}">${name}</text>`}</g>`;
  })).join('');
  const marker = (sq, fill, r, text, ink = '#fff') => { const [x, y] = center(sq);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="0.85"/>` +
      (text ? `<text x="${x}" y="${y + 4}" text-anchor="middle" style="fill:${ink}">${text}</text>` : ''); };
  return `<svg viewBox="0 -20 320 360" role="img" aria-label="Map squares A1 to H8, our base at ${disp('A1')}">
    <rect width="320" height="320" fill="var(--panel)"/>${grid}
    <polygon points="20,40 40,20 300,280 280,300" fill="var(--sky)" opacity="0.45"/>
    <path d="M21 300 L21 22 L299 22" fill="none" stroke="var(--soft)" stroke-width="5" opacity="0.6"/>
    <path d="M21 300 L299 300 L299 22" fill="none" stroke="var(--soft)" stroke-width="5" opacity="0.6"/>
    <path d="M21 300 L299 22" fill="none" stroke="var(--soft)" stroke-width="5" opacity="0.6"/>
    ${m.objectives.map(([sq, name]) => { const [x, y] = center(sq);
      return `<rect x="${x - 19}" y="${y - 19}" width="38" height="38" fill="none" stroke="var(--ink)" stroke-width="2"/>` +
        (used.has(disp(sq)) ? '' : `<text x="${x}" y="${y + 9}" text-anchor="middle">${name}</text>`); }).join('')}
    ${m.wards.map(sq => marker(sq, 'var(--sky)', 13, disp(sq), '#06202e')).join('')}
    ${m.main.map(sq => marker(sq, 'var(--red)', 14, disp(sq))).join('')}
    <text x="2" y="334">${S.side === 'red' ? 'Enemy' : 'Our'} base</text>
    <text x="318" y="-7" text-anchor="end">${S.side === 'red' ? 'Our' : 'Enemy'} base</text>
    ${cells}
  </svg>`;
}
function drawGamePlan(st, you, them) {
  S.midType ??= 'any'; S.side ??= 'blue'; S.roleTypes ??= {}; S.phase ??= 'early'; planNow = planFor(st);
  const auto = autoPlan(st, you);
  $('gp-plan').options[0].textContent = auto.picks < PLAN_PICKS ? `Automatic, after ${PLAN_PICKS} picks` : `Automatic: ${{ dive: 'Dive', late: 'Play for late game', none: 'no clear plan' }[auto.plan]}`;
  $('gp-plan').value = S.plan; $('gp-side').value = S.side;
  for (const [id, saved, key] of [['gp-us', S.refUs, you], ['gp-them', S.refThem, them]]) {
    const sel = $(id);
    if (!sel.options.length) sel.innerHTML = '<option value="">No team</option>' +
      Object.keys(TEAM_REFERENCE).map(n => `<option>${esc(n)}</option>`).join('');
    sel.value = refTeam(saved, key) || '';
  }
  const rows = gamePlan(st, you, planNow, S.midType, S.roleTypes);
  const selectedType = role => S.roleTypes[role] ?? (role === 'mid' ? S.midType : 'any');
  // A picked role fills itself in. Only an open role has a list, to look for a type that is still pickable.
  // The box of a pick that fits the plan lights up.
  $('gp-rows').innerHTML = rows.map(r => r.picked ? `<div class="role picked${r.picked.fits ? ' fit' : ''}"><b class="r">${cap(r.role)}</b>
    <p><b>${r.picked.champ}</b>${mark(r.picked.champ)}<small>${r.picked.types.join(', ')}</small></p></div>`
    : `<div class="role"><label><b class="r">${cap(r.role)}</b> <select data-role-type="${r.role}" aria-label="${cap(r.role)} type">
      <option value="any">${planNow === 'none' ? 'Any type' : 'Any that fits the plan'}</option>
      ${Object.entries(r.role === 'mid' ? MID_TYPES : ROLE_TYPES[r.role]).map(([k, t]) => `<option value="${k}"${selectedType(r.role) === k ? ' selected' : ''}>${t.label}</option>`).join('')}
      </select></label>${selectedType(r.role) === 'any' && r.task ? `<small>${r.task}</small>` : ''}
    <p><small>Still pickable</small>${r.suggestions.map(n => `${n}${mark(n)}`).join(', ') || 'None left'}</p></div>`).join('');
  const label = { dive: 'Dive', late: 'late game' }, rest = planNow === 'dive' ? 'late' : 'dive', of = n => `${n} of ${auto.picks}`, picks = auto.picks === 1 ? 'pick' : 'picks';
  $('gp-fit').textContent = auto.picks < (S.plan === 'auto' ? PLAN_PICKS : 1) ? '' : planNow === 'none' ? `No clear plan: ${of(auto.dive)} picks fit Dive, ${of(auto.late)} fit late game.`
    : `Blue = fits ${label[planNow]}: ${of(auto[planNow])} ${picks}.${auto[rest] > auto[planNow] ? ` Your picks fit ${label[rest]} better: ${of(auto[rest])}.` : ''}`;
  $('gp-note').textContent = [rows.some(r => r.role === 'mid' && !r.picked) && MID_TYPE_NOTES[S.midType],
    rows.some(r => !r.picked) && 'Open roles are in the same order as the main call.'].filter(Boolean).join(' ');

  const m = mapSquares(), ph = MAP_PHASES[S.phase], attack = stance() === 'attack';
  $('gp-map-title').textContent = `${ph.label}: ${attack ? 'attack' : 'defend'}`;
  // Another phase or stance is another map, so it always starts from the pro data. Own squares do not come back.
  const change = key => v => { if ((key === 'stance' ? stance() : S[key]) !== v) S.map = undefined; S[key] = v; squaresShownFor = null; $('gp-err').textContent = ''; };
  seg('gp-map-phase', [['early', 'Early'], ['mid', 'Mid'], ['late', 'Late']], S.phase, change('phase'));
  seg('gp-map-stance', [['attack', 'Attack'], ['defend', 'Defend']], stance(), change('stance'));
  seg('gp-map-mode', [['wards', 'Place wards'], ['main', 'Place red squares']], mapMode, v => { mapMode = v; });
  const share = catchShare(PHASE_CATCHES[S.phase], m.main, stance()), who = attack ? 'an opponent' : 'a player';
  // The late game has no red squares of its own, so the reason stands above the map, where they are missed.
  $('gp-map-help').textContent = `${S.phase === 'late' && !m.main.length ? `No red squares: ${ph.minutes}, pros caught ${who} alone all over the map, ${share.total} times. ` : ''}Tap a square to place, tap it again to undo. Another phase starts from the pro data again.`;
  $('gp-map-data').textContent = m.main.length ? `Red squares: ${share.percent}% of the ${share.total} times pros caught ${who} alone ${ph.minutes}.` : '';
  $('gp-ward-data').textContent = `Pros put Control Wards most at ${MAP_PHASES[S.phase][stance()].wards.map(disp).join(', ')} when 1,500+ gold ${attack ? 'ahead' : 'behind'}. ${PHASE_WARDS[S.phase][stance()].side}% of all their Control Wards were on ${attack ? 'the enemy' : 'their own'} side.`;
  $('gp-reset').hidden = !S.map?.[mapKey()]; // nothing of your own on the map, nothing to reset
  $('gp-map').innerHTML = mapSvg(m);
  $('gp-legend').innerHTML = [
    ...(m.main.length ? [`<span>${m.label}: ${m.main.map(disp).join(', ')}</span>`] : []),
    ...(m.wards.length ? [`<span>Ward: ${m.wards.map(disp).join(', ')}</span>`] : []),
    ...m.objectives.map(([sq, name]) => `<span>${name}: ${disp(sq)}</span>`),
  ].join('');
  const editing = ['gp-main', 'gp-wards', 'gp-obj'].includes(document.activeElement?.id);
  if (!editing && squaresShownFor !== `${mapKey()}/${S.side}`) fillSquareInputs();

  const us = TEAM_REFERENCE[refTeam(S.refUs, you)], opp = TEAM_REFERENCE[refTeam(S.refThem, them)];
  const line = (title, top, total, games, flipIt, noun) => top?.length
    ? `<p class="note">${title}: ${top.slice(0, 3).map(([sq, n]) =>
        `${disp(flipIt ? flip(sq) : sq)}: ${n} of ${total.toLocaleString('en-US')} ${noun}, ${games} games`).join('; ')}</p>` : '';
  $('gp-ref').innerHTML =
    line('Opponent often caught at', opp?.caughtTop, opp?.caught, opp?.games, true, 'catches') +
    line('Opponent often makes catches at', opp?.madeTop, opp?.made, opp?.games, true, 'catches made') +
    line('We are often caught at', us?.caughtTop, us?.caught, us?.games, false, 'catches') +
    line('League catches made at', LEAGUE.madeTop, LEAGUE.made, LEAGUE.games, false, 'catches made');
}
$('gp-plan')?.addEventListener('change', e => { resetBrief(); S.plan = e.target.value; S.roleTypes = {}; S.midType = 'any'; S.stance = undefined; S.map = undefined; squaresShownFor = null; draw(); });
$('gp-side')?.addEventListener('change', e => { resetBrief(); S.side = e.target.value; squaresShownFor = null; draw(); });
$('gp-us')?.addEventListener('change', e => { resetBrief(); S.refUs = e.target.value; draw(); });
$('gp-them')?.addEventListener('change', e => { resetBrief(); S.refThem = e.target.value; draw(); });
$('gp-rows')?.addEventListener('change', e => {
  const role = e.target.dataset.roleType;
  if (!role) return;
  resetBrief();
  if (role === 'mid') S.midType = e.target.value;
  else S.roleTypes[role] = e.target.value;
  draw();
});
$('gp-apply')?.addEventListener('click', () => {
  const parse = v => [...new Set(v.split(',').map(x => x.trim().toUpperCase()).filter(Boolean))];
  const main = parse($('gp-main').value), wards = parse($('gp-wards').value), obj = parse($('gp-obj').value);
  const bad = [...main, ...wards, ...obj].filter(sq => !/^[A-H][1-8]$/.test(sq));
  if (bad.length || obj.length !== 2) {
    $('gp-err').textContent = bad.length ? `Not a map square: ${bad.join(', ')}` : 'Give exactly two objective squares: Baron, then Dragon.';
    return;
  }
  const canon = sq => S.side === 'red' ? flip(sq) : sq; S.stance = stance();
  S.map = { ...S.map, [mapKey()]: { main: main.map(canon), wards: wards.filter(sq => !main.includes(sq)).map(canon),
    objectives: [[canon(obj[0]), 'Baron'], [canon(obj[1]), 'Dragon']] } };
  resetBrief(); $('gp-err').textContent = ''; squaresShownFor = null; draw();
});
$('gp-map')?.addEventListener('click', e => {
  const cell = e.target.closest('[data-sq]');
  if (!cell) return;
  const sq = S.side === 'red' ? flip(cell.dataset.sq) : cell.dataset.sq, now = mapSquares(), otherKind = mapMode === 'wards' ? 'main' : 'wards';
  S.stance = stance(); // own squares stay with the map they were placed on
  // The second tap takes the first one back: a ward put on a red square gives the red square back.
  const had = now[mapMode].includes(sq), without = list => (list ?? []).filter(x => x !== sq), covered = had ? now.under?.includes(sq) : now[otherKind].includes(sq);
  S.map = { ...S.map, [mapKey()]: { objectives: now.objectives, under: covered && !had ? [...without(now.under), sq] : without(now.under),
    [mapMode]: had ? without(now[mapMode]) : [...now[mapMode], sq],
    [otherKind]: had && covered ? [...now[otherKind], sq] : without(now[otherKind]) } };
  resetBrief(); $('gp-err').textContent = ''; squaresShownFor = null; draw();
});
$('gp-reset')?.addEventListener('click', () => {
  if (S.map) delete S.map[mapKey()];
  resetBrief(); $('gp-err').textContent = ''; squaresShownFor = null; draw();
});

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
