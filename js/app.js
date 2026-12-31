import { CHAMPS, MID_TYPES, POOLS, ROLES, TEAMS } from './data.js';
import { LEAGUE, TEAM_REFERENCE } from './map-reference.js';
import { MAP_DEFAULTS, MID_TYPE_NOTES, ORDER, REPEAT_BAN_EVIDENCE, ROLE_TYPES, decide, effectivePatch, exposed, flip, gamePlan, habits, loadSeries, other, plan, poolLeft, rank, readState, realActions, repeatBans, seriesBrief, unavailableReason } from './engine.js';
import { SERIES } from './data.js';

const $ = id => document.getElementById(id), KEY = 'one-call-v6';
const cap = s => s[0].toUpperCase() + s.slice(1);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const raw = t => S.names?.[t] || TEAMS[t].name;
const tname = t => esc(raw(t));
const fresh = () => {
  const games = loadSeries();
  games[3].actions = []; // opens before Game 4 bans: repeat-ban guesses hit 3 of 3
  return { games, g: 3, you: 'KC', pools: structuredClone(POOLS), role: 'all', q: '', names: { C9: 'Cloud9', KC: 'Karmine Corp' }, demo: true, plan: 'none', midType: 'any', roleTypes: {}, side: 'blue' };
};
let S = fresh();
const valid = x => x && Array.isArray(x.games) && x.games.length === 5 && x.pools && TEAMS[x.you]
  && x.games.every(m => Array.isArray(m.actions) && m.actions.every(a => a && (a.champ === null ? a.type === 'ban' : CHAMPS[a.champ])));
const boot = data => {
  let saved = data && data.S;
  if (!saved) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage may be blocked */ }
  if (valid(saved)) S = saved;
  drawPools(); fillPatchInputs(); draw();
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* fine without it */ } };
const resetBrief = () => {
  $('copy-brief').textContent = 'Copy brief';
  $('brief-status').textContent = '';
  $('brief-text').hidden = true;
};

const real = () => realActions(SERIES.games[S.g]);
const onScript = () => S.games[S.g].actions.every((a, i) => real()[i].champ === a.champ);
function act(champ, role) {
  const st = readState(S);
  if (st.done) return;
  resetBrief();
  S.games[S.g].actions.push({ team: st.turn.team, type: st.turn.type, champ, role });
  S.q = ''; $('q').value = ''; draw();
}
const seg = (id, items, now, pick) => {
  $(id).innerHTML = items.map(([v, t]) => `<button data-v="${v}" aria-pressed="${v === String(now)}">${t}</button>`).join('');
  $(id).onclick = e => { const b = e.target.closest('button'); if (b) { if (id === 'games' || id === 'you') resetBrief(); pick(b.dataset.v); draw(); $(id).querySelector(`[data-v="${b.dataset.v}"]`)?.focus(); } };
};

const patch = () => effectivePatch(S.patch, S.demo);
const patchLabel = c => { const p=patch(); if(!p) return ''; if(p.buffed?.includes(c)) return ' (buffed)'; if(p.nerfed?.includes(c)) return ' (nerfed)'; if(p.adjusted?.includes(c)) return ' (adjusted)'; return ''; };
function fillPatchInputs() { const p = patch();
  $('patch-name').value = p?.name || ''; $('patch-buffed').value = (p?.buffed || []).join(', ');
  $('patch-nerfed').value = (p?.nerfed || []).join(', '); $('patch-adjusted').value = (p?.adjusted || []).join(', ');
  $('patch-bans').value = (p?.bans || []).join(', '); }
function draw() {
  const st = readState(S); st.patch = patch(); const call = decide(st), you = S.you, them = other(you), step = st.step;
  seg('games', S.games.map((_, i) => [String(i), `G${i + 1}`]), S.g, v => { S.g = +v; });
  seg('you', ['C9','KC'].map(k => [k, `Coach ${tname(k)}`]), you, v => { S.you = v; });
  const fp = $('firstpick'); if (fp) { fp.innerHTML = ['C9','KC'].map(k => `<option value="${k}">${tname(k)} first pick</option>`).join(''); fp.value = S.games[S.g].first; fp.disabled = !!S.games[S.g].actions.length; }
  seg('roles', [['all', 'All'], ...ROLES.map(r => [r, cap(r)])], S.role, v => { S.role = v; });

  // The call
  if (call) {
    const t = st.turn, mine = t.team === you, n = st[t.type === 'pick' ? 'picks' : 'bans'][t.team].length + 1;
    $('turn').textContent = `${raw(t.team)}, ${t.type} ${n} of 5${mine ? '' : ': their most likely move'}`;
    $('big').textContent = `${mine ? cap(t.type) : 'Expect'} ${call.champ}`;
    $('firm').textContent = call.guess
      ? `${cap(call.role)}. Guess ${call.guess} of 5 on the repeat-ban list.`
      : `${cap(call.role)}. ${call.firm}, ${call.gap.toFixed(1)} points ahead of ${call.next[0]?.champ ?? 'nothing else'}.`;
    $('why').innerHTML = call.why.slice(0, 5).map(w => `<li class="${w.pts < 0 ? 'neg' : ''}"><b>${w.guess ? `#${w.guess}` : w.pts === 0 ? '0' : `${w.pts > 0 ? '+' : '−'}${Math.abs(w.pts).toFixed(1)}`}</b><span>${esc(w.text)}</span></li>`).join('');
    const skip = t.type === 'ban' ? '<button data-skip="1">Skip ban</button>' : '';
    $('acts').innerHTML = [call, ...call.next].map((c, i) => `<button class="${i ? '' : 'go'}" data-c="${c.champ}">${i ? c.champ : `Lock in ${c.champ}`}</button>`).join('') + skip;
  } else {
    $('turn').textContent = `Game ${S.g + 1} draft complete`;
    $('big').textContent = 'Draft done';
    $('firm').textContent = S.g < 4 ? 'Its ten picks are now locked for the rest of the series.' : 'That was the last game of the series.';
    $('why').innerHTML = ''; $('acts').innerHTML = S.g < 4 ? '<button class="go" data-go="1">Go to next game</button>' : '';
  }

  // Board
  $('bh').textContent = `Game ${S.g + 1}, step ${Math.min(step + 1, 20)} of 20`;
  $('board').innerHTML = [you, them].map(t => {
    const turn = st.turn?.team === t, nb = st.bans[t].length, np = st.picks[t].length;
    const bans = Array.from({ length: 5 }, (_, i) => {
      const ban = st.bans[t][i], skipped = ban?.champ === null;
      return `<span class="${turn && st.turn.type === 'ban' && i === nb ? 'now ' : ''}${skipped ? 'skipped' : ''}">${ban ? skipped ? 'No ban' : ban.champ : ''}</span>`;
    }).join('');
    const picks = Array.from({ length: 5 }, (_, i) => { const p = st.picks[t][i];
      return `<div class="slot ${turn && st.turn.type === 'pick' && i === np ? 'now' : ''}">${p ? `<b>${p.champ}</b><small>${S.demo ? TEAMS[t].players[st.roles[t][p.champ]] + ', ' : ''}${st.roles[t][p.champ]}</small>` : `<small>Pick ${i + 1}</small>`}</div>`; }).join('');
    return `<div class="team ${t === you ? 'us' : ''}"><h3>${tname(t)}</h3><div class="bans">${bans}</div>${picks}</div>`;
  }).join('');
  const script = onScript(), r = real()[step];
  $('back').disabled = !step; $('clear').disabled = !step; $('next').disabled = !S.demo || !script || !r; $('next').style.display = S.demo ? '' : 'none';
  if (!S.demo) $('stage').textContent = '';
  else if (!script) $('stage').textContent = 'You have left the real draft. Go back, or clear the game and replay it.';
  else if (r) { const pos = rank(st).findIndex(x => x.champ === r.champ) + 1;
    $('stage').textContent = `On stage, ${raw(r.team)} ${r.type === 'ban' ? 'banned' : 'picked'} ${r.champ} here. This board ranks it ${pos ? `number ${pos}` : 'as wasted'}.`; }
  else $('stage').textContent = `On stage, ${raw(SERIES.games[S.g].winner)} won this game.`;

  // Plan checks
  $('pa').textContent = raw(you); $('pb').textContent = raw(them);
  const P = { [you]: plan(st, you), [them]: plan(st, them) };
  const cell = (names, need, bad) => { const p = names.length ? names.join(', ') : 'Missing'; return `<td class="${bad || (need && !names.length) ? 'miss' : ''}">${need || names.length ? p : 'Not yet'}</td>`; };
  const rows = [
    ['Anchor (first pick)', p => cell(p.anchor ? [p.anchor] : [], false)],
    ['One core', p => cell(p.core, p.count >= 4, p.core.length > 1)],
    ['Late insurance', p => cell(p.late, p.count >= 4)],
    ['Engage', p => cell(p.engage, p.count >= 4)],
    ['Frontline', p => cell(p.front, p.count >= 4)],
    ['Damage', p => `<td class="${p.count >= 4 && (!p.ad || !p.ap) ? 'miss' : ''}">${p.count ? `${p.ad} AD, ${p.ap} AP` : 'Not yet'}</td>`],
  ];
  const holes = t => { const by = [...new Set(exposed(st, t).map(x => x.by))]; return `<td class="${by.length ? 'miss' : ''}">${by.length ? by.join(', ') : 'None known'}</td>`; };
  $('plan').innerHTML = rows.map(([n, f]) => `<tr><td>${n}</td>${f(P[you])}${f(P[them])}</tr>`).join('') + `<tr><td>Answers still open against them</td>${holes(you)}${holes(them)}</tr>`;

  // Champion picker
  const ranked = rank(st), scored = new Map(ranked.map(x => [x.champ, x]));
  const order = new Map(ranked.map((x, i) => [x.champ, i])), q = S.q.trim().toLowerCase();
  const list = Object.values(CHAMPS).filter(c => (S.role === 'all' || c.roles.includes(S.role)) && c.name.toLowerCase().includes(q))
    .sort((a, b) => (order.get(a.name) ?? Infinity) - (order.get(b.name) ?? Infinity) || a.name.localeCompare(b.name));
  $('grid').innerHTML = list.map(c => { const x = scored.get(c.name);
    const why = x ? x.guess ? `#${x.guess}` : x.score.toFixed(1) : unavailableReason(st, st.turn?.team ?? you, c.name);
    const blocked = st.done || st.gone.has(c.name);
    return `<button data-c="${c.name}" ${blocked ? 'disabled' : ''}>${c.name}<span>${why}</span></button>`; }).join('') || '<p>No champion matches.</p>';

  // Repeat bans: the headline feature. Series memory first, patch list after.
  const rb = repeatBans(S.games, S.g, them, st.locked, 5, patch()?.bans?.length ? patch().bans : undefined);
  const ev = S.g === 1 ? REPEAT_BAN_EVIDENCE.g2 : REPEAT_BAN_EVIDENCE.g35;
  $('hh').textContent = rb.games
    ? `Bans ${raw(them)} are likely to repeat`
    : `Bans ${raw(them)} are likely to use in Game 1`;
  $('hs').textContent = rb.games
    ? 'Their early bans from this series come first, then the patch list. Worlds 2026 test, Games 2-5: 63% of early bans found in five guesses, against 52% for the patch list alone (288 bans).'
    : `No earlier game in this series yet, so this is the patch list only (${patch()?.bans?.length ? `Your list, ${patch().name}` : 'LEC and LCS, up to 12 October 2026'}).`;
  $('habits').innerHTML = rb.rows.map(x => `<div class="row"><b>${x.champ}${patchLabel(x.champ)}</b><div class="track hot"><i style="width:${rb.games ? 100 * x.used / rb.games : 0}%"></i></div><span>${x.why}</span></div>`).join('');

  // Fearless pool
  const left = poolLeft(st.locked), gone = Object.keys(st.locked).length;
  $('fh').textContent = gone ? `Fearless has locked ${gone} champions` : 'The full pool is open';
  $('left').innerHTML = left.map(x => `<div class="row"><b>${cap(x.role)}</b><div class="track"><i style="width:${100 * x.left / x.total}%"></i></div><span>${x.left} of ${x.total} left</span></div>`).join('');
  drawGamePlan(st, you, them);
  save();
}

function drawPools() {
  $('pools').innerHTML = ROLES.flatMap(r => ['C9', 'KC'].map(t => `<label>${S.demo ? `${TEAMS[t].players[r]} (${t}, ${r})` : `${tname(t)}, ${r}`}<input id="p-${t}-${r}" data-t="${t}" data-r="${r}"></label>`)).join('');
  document.querySelectorAll('#pools input').forEach(i => { i.value = (S.pools[i.dataset.t][i.dataset.r] || []).join(', '); });
}

const byLower = Object.fromEntries(Object.keys(CHAMPS).map(n => [n.toLowerCase(), n]));
$('pools').addEventListener('change', e => {
  const i = e.target, names = i.value.split(',').map(x => x.trim()).filter(Boolean);
  const bad = names.filter(n => !byLower[n.toLowerCase()]);
  resetBrief();
  S.pools[i.dataset.t][i.dataset.r] = names.map(n => byLower[n.toLowerCase()]).filter(Boolean);
  $('perr').textContent = bad.length ? `Not in the champion list: ${bad.join(', ')}` : '';
  draw();
});
$('acts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) { resetBrief(); S.g++; draw(); } else if (b.dataset.skip) act(null); else act(b.dataset.c); });
$('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.c); });
$('copy-brief')?.addEventListener('click', async () => {
  resetBrief();
  const briefState = { ...S, ...readState(S), patchBans: patch()?.bans };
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
$('q').addEventListener('input', e => { S.q = e.target.value; draw(); });
$('back').addEventListener('click', () => { resetBrief(); S.games[S.g].actions.pop(); draw(); });
$('next').addEventListener('click', () => { const r = real()[S.games[S.g].actions.length]; if (r) act(r.champ, r.role); });
$('clear').addEventListener('click', () => { resetBrief(); S.games[S.g].actions = []; draw(); });

$('newseries')?.addEventListener('click', () => {
  const a = $('team-a').value.trim() || 'Team A', b = $('team-b').value.trim() || 'Team B';
  resetBrief();
  S = { games: Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] })),
    g: 0, you: 'C9', pools: { C9: {}, KC: {} }, role: 'all', q: '', names: { C9: a, KC: b }, demo: false, plan: 'none', midType: 'any', roleTypes: {}, side: 'blue' };
  drawPools(); fillPatchInputs(); draw();
});
$('demo')?.addEventListener('click', () => { resetBrief(); S = fresh(); drawPools(); fillPatchInputs(); draw(); });
$('firstpick')?.addEventListener('change', e => {
  if (!S.games[S.g].actions.length) { resetBrief(); S.games[S.g].first = e.target.value; draw(); }
});

const parseNames = v => v.split(',').map(x=>x.trim()).filter(Boolean);
$('patch-apply')?.addEventListener('click', () => {
  const fields = { buffed: $('patch-buffed').value, nerfed: $('patch-nerfed').value, adjusted: $('patch-adjusted').value, bans: $('patch-bans').value };
  const out = {}, bad = [];
  for (const [k,v] of Object.entries(fields)) { const names = parseNames(v); bad.push(...names.filter(n=>!byLower[n.toLowerCase()])); out[k] = names.map(n=>byLower[n.toLowerCase()]).filter(Boolean); }
  out.bans = out.bans.slice(0,10);
  $('patch-err').textContent = bad.length ? `Not in the champion list: ${bad.join(', ')}` : '';
  S.patch = { name: $('patch-name').value.trim() || 'new patch', ...out };
  resetBrief();
  draw();
});
$('patch-clear')?.addEventListener('click', () => { resetBrief(); S.patch = null; $('patch-err').textContent=''; fillPatchInputs(); draw(); });

// --- Game plan, map, team reference ---------------------------------------
const DEMO_REF = { C9: 'Cloud9 Kia', KC: 'Karmine Corp' };
const refTeam = (saved, teamKey) => saved !== undefined ? saved : (S.demo ? DEMO_REF[teamKey] : '');
const disp = sq => S.side === 'red' ? flip(sq) : sq;
const mapSquares = () => {
  const d = MAP_DEFAULTS[S.plan];
  if (!d) return { label: '', main: [], wards: [], objectives: MAP_DEFAULTS.dive.objectives };
  const o = S.map?.[S.plan];
  return o ? { label: d.label, ...o } : d;
};
let squaresShownFor = null;
function fillSquareInputs() {
  const m = mapSquares();
  $('gp-main').value = m.main.map(disp).join(', ');
  $('gp-wards').value = m.wards.map(disp).join(', ');
  $('gp-obj').value = m.objectives.map(([sq]) => disp(sq)).join(', ');
  squaresShownFor = `${S.plan}/${S.side}`;
}
// The map is drawn as on the player's screen: blue base bottom left, red base top right.
const center = sq => { const s = disp(sq); return ['ABCDEFGH'.indexOf(s[0]) * 40 + 20, (8 - Number(s[1])) * 40 + 20]; };
function mapSvg(m) {
  const grid = Array.from({ length: 9 }, (_, i) =>
    `<path d="M${i * 40} 0V320M0 ${i * 40}H320" stroke="var(--line)"/>`).join('');
  const labels = 'ABCDEFGH'.split('').map((c, i) =>
    `<text x="${i * 40 + 4}" y="316">${c}</text>`).join('') +
    Array.from({ length: 8 }, (_, i) =>
    `<text x="4" y="${i * 40 + 14}">${8 - i}</text>`).join('');
  const marker = (sq, fill, r, text, ink = '#fff') => { const [x, y] = center(sq);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="0.85"/>` +
      (text ? `<text x="${x}" y="${y + 4}" text-anchor="middle" style="fill:${ink}">${text}</text>` : ''); };
  return `<svg viewBox="0 0 320 320" role="img" aria-label="Map squares A1 to H8, our base at ${disp('A1')}">
    <rect width="320" height="320" fill="var(--panel)"/>${grid}
    <polygon points="20,40 40,20 300,280 280,300" fill="var(--sky)" opacity="0.45"/>
    <path d="M21 300 L21 22 L299 22" fill="none" stroke="var(--soft)" stroke-width="5" opacity="0.6"/>
    <path d="M21 300 L299 300 L299 22" fill="none" stroke="var(--soft)" stroke-width="5" opacity="0.6"/>
    <path d="M21 300 L299 22" fill="none" stroke="var(--soft)" stroke-width="5" opacity="0.6"/>
    ${labels}
    ${m.objectives.map(([sq, name]) => { const [x, y] = center(sq);
      return `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" fill="none" stroke="var(--ink)" stroke-width="2"/>` +
        `<text x="${x}" y="${y - 17}" text-anchor="middle">${name} ${disp(sq)}</text>`; }).join('')}
    ${m.wards.map(sq => marker(sq, 'var(--sky)', 13, disp(sq), '#06202e')).join('')}
    ${m.main.map(sq => marker(sq, 'var(--red)', 14, disp(sq))).join('')}
    <text x="24" y="296">${S.side === 'red' ? 'Enemy' : 'Our'} base A1</text>
    <text x="296" y="36" text-anchor="end">${S.side === 'red' ? 'Our' : 'Enemy'} base H8</text>
  </svg>`;
}
function drawGamePlan(st, you, them) {
  S.plan ??= 'none'; S.midType ??= 'any'; S.side ??= 'blue';
  S.roleTypes ??= {};
  $('gp-plan').value = S.plan; $('gp-side').value = S.side;
  for (const [id, saved, key] of [['gp-us', S.refUs, you], ['gp-them', S.refThem, them]]) {
    const sel = $(id);
    if (!sel.options.length) sel.innerHTML = '<option value="">No team</option>' +
      Object.keys(TEAM_REFERENCE).map(n => `<option>${esc(n)}</option>`).join('');
    sel.value = refTeam(saved, key) || '';
  }
  const rows = gamePlan(st, you, S.plan, S.midType, S.roleTypes);
  const selectedType = role => S.roleTypes[role] ?? (role === 'mid' ? S.midType : 'any');
  $('gp-rows').innerHTML = rows.length ? rows.map(r => `<tr>
    <td>${cap(r.role)}<br><label>${cap(r.role)} type <select data-role-type="${r.role}" aria-label="${cap(r.role)} type">
      <option value="any">Any that fits the plan</option>
      ${Object.entries(r.role === 'mid' ? MID_TYPES : ROLE_TYPES[r.role]).map(([k, t]) => `<option value="${k}"${selectedType(r.role) === k ? ' selected' : ''}>${t.label}</option>`).join('')}
      </select></label></td>
    <td>${r.task}</td>
    <td>${r.picked ? `${r.picked.champ} <span class="${r.picked.fits ? 'fits' : 'nofit'}">${r.picked.fits ? 'fits' : 'does not fit'}</span>` : '—'}</td>
    <td>${r.suggestions.join(', ') || '—'}</td></tr>`).join('')
    : '<tr><td colspan="4">No plan chosen. Pick Dive or Late game to see what each role needs.</td></tr>';
  $('gp-note').textContent = [MID_TYPE_NOTES[S.midType],
    'Ordered by how often pros picked them in that role in the last 60 LEC and LCS games.'].filter(Boolean).join(' ');

  const m = mapSquares();
  $('gp-map').innerHTML = mapSvg(m);
  $('gp-legend').innerHTML = [
    ...(m.main.length ? [`<span>${m.label}: ${m.main.map(disp).join(', ')}</span>`] : []),
    ...(m.wards.length ? [`<span>Ward: ${m.wards.map(disp).join(', ')}</span>`] : []),
    ...m.objectives.map(([sq, name]) => `<span>${name}: ${disp(sq)}</span>`),
  ].join('');
  const editing = ['gp-main', 'gp-wards', 'gp-obj'].includes(document.activeElement?.id);
  if (!editing && squaresShownFor !== `${S.plan}/${S.side}`) fillSquareInputs();
  for (const id of ['gp-main', 'gp-wards', 'gp-obj', 'gp-apply', 'gp-reset'])
    $(id).disabled = !MAP_DEFAULTS[S.plan];

  const us = TEAM_REFERENCE[refTeam(S.refUs, you)], opp = TEAM_REFERENCE[refTeam(S.refThem, them)];
  const line = (title, top, total, games, flipIt, noun) => top?.length
    ? `<p class="note">${title}: ${top.slice(0, 3).map(([sq, n]) =>
        `${disp(flipIt ? flip(sq) : sq)}: ${n} of ${total} ${noun}, ${games} games`).join('; ')}</p>` : '';
  $('gp-ref').innerHTML =
    line('Opponent often caught at', opp?.caughtTop, opp?.caught, opp?.games, true, 'catches') +
    line('Opponent often makes catches at', opp?.madeTop, opp?.made, opp?.games, true, 'catches made') +
    line('We are often caught at', us?.caughtTop, us?.caught, us?.games, false, 'catches') +
    line('League catches made at', LEAGUE.madeTop, LEAGUE.made, LEAGUE.games, false, 'catches made');
}
$('gp-plan')?.addEventListener('change', e => { resetBrief(); S.plan = e.target.value; squaresShownFor = null; draw(); });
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
  const parse = v => v.split(',').map(x => x.trim().toUpperCase()).filter(Boolean);
  const main = parse($('gp-main').value), wards = parse($('gp-wards').value), obj = parse($('gp-obj').value);
  const bad = [...main, ...wards, ...obj].filter(sq => !/^[A-H][1-8]$/.test(sq));
  if (bad.length || obj.length !== 2) {
    $('gp-err').textContent = bad.length ? `Not a map square: ${bad.join(', ')}` : 'Give exactly two objective squares: Baron, then Dragon.';
    return;
  }
  const canon = sq => S.side === 'red' ? flip(sq) : sq;
  S.map = { ...S.map, [S.plan]: { main: main.map(canon), wards: wards.map(canon),
    objectives: [[canon(obj[0]), 'Baron'], [canon(obj[1]), 'Dragon']] } };
  resetBrief(); $('gp-err').textContent = ''; squaresShownFor = null; draw();
});
$('gp-reset')?.addEventListener('click', () => {
  if (S.map) delete S.map[S.plan];
  resetBrief(); $('gp-err').textContent = ''; squaresShownFor = null; draw();
});

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
