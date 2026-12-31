import { CHAMPS, POOLS, ROLES, TEAMS } from './data.js';
import { ORDER, REPEAT_BAN_EVIDENCE, decide, exposed, habits, loadSeries, other, plan, poolLeft, rank, readState, realActions, repeatBans } from './engine.js';
import { SERIES } from './data.js';

const $ = id => document.getElementById(id), KEY = 'one-call-v1';
const cap = s => s[0].toUpperCase() + s.slice(1);
const fresh = () => {
  const games = loadSeries();
  games[4].actions = games[4].actions.slice(0, 11); // opens mid-draft: Game 5, Cloud9 third pick
  return { games, g: 4, you: 'C9', pools: structuredClone(POOLS), role: 'all', q: '' };
};
let S = fresh();
const valid = x => x && Array.isArray(x.games) && x.games.length === 5 && x.pools && TEAMS[x.you]
  && x.games.every(m => Array.isArray(m.actions) && m.actions.every(a => CHAMPS[a.champ]));
const boot = data => {
  let saved = data && data.S;
  if (!saved) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage may be blocked */ }
  if (valid(saved)) S = saved;
  drawPools(); draw();
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* fine without it */ } };

const real = () => realActions(SERIES.games[S.g]);
const onScript = () => S.games[S.g].actions.every((a, i) => real()[i].champ === a.champ);
function act(champ, role) {
  const st = readState(S);
  if (st.done) return;
  S.games[S.g].actions.push({ team: st.turn.team, type: st.turn.type, champ, role });
  S.q = ''; $('q').value = ''; draw();
}
const seg = (id, items, now, pick) => {
  $(id).innerHTML = items.map(([v, t]) => `<button data-v="${v}" aria-pressed="${v === String(now)}">${t}</button>`).join('');
  $(id).onclick = e => { const b = e.target.closest('button'); if (b) { pick(b.dataset.v); draw(); $(id).querySelector(`[data-v="${b.dataset.v}"]`)?.focus(); } };
};

function draw() {
  const st = readState(S), call = decide(st), you = S.you, them = other(you), step = st.step;
  seg('games', S.games.map((_, i) => [String(i), `G${i + 1}`]), S.g, v => { S.g = +v; });
  seg('you', Object.entries(TEAMS).map(([k]) => [k, `Coach ${k}`]), you, v => { S.you = v; });
  seg('roles', [['all', 'All'], ...ROLES.map(r => [r, cap(r)])], S.role, v => { S.role = v; });

  // The call
  if (call) {
    const t = st.turn, mine = t.team === you, n = st[t.type === 'pick' ? 'picks' : 'bans'][t.team].length + 1;
    $('turn').textContent = `${TEAMS[t.team].name}, ${t.type} ${n} of 5${mine ? '' : ': their most dangerous move'}`;
    $('big').textContent = `${mine ? cap(t.type) : 'Expect'} ${call.champ}`;
    $('firm').textContent = `${cap(call.role)}. ${call.firm}, ${call.gap.toFixed(1)} points ahead of ${call.next[0]?.champ ?? 'nothing else'}.`;
    $('why').innerHTML = call.why.slice(0, 5).map(w => `<li class="${w.pts < 0 ? 'neg' : ''}"><b>${w.pts > 0 ? '+' : '−'}${Math.abs(w.pts).toFixed(1)}</b><span>${w.text}</span></li>`).join('');
    $('acts').innerHTML = [call, ...call.next].map((c, i) => `<button class="${i ? '' : 'go'}" data-c="${c.champ}">${i ? c.champ : `Lock in ${c.champ}`}</button>`).join('');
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
    const bans = Array.from({ length: 5 }, (_, i) => `<span class="${turn && st.turn.type === 'ban' && i === nb ? 'now' : ''}">${st.bans[t][i]?.champ ?? ''}</span>`).join('');
    const picks = Array.from({ length: 5 }, (_, i) => { const p = st.picks[t][i];
      return `<div class="slot ${turn && st.turn.type === 'pick' && i === np ? 'now' : ''}">${p ? `<b>${p.champ}</b><small>${TEAMS[t].players[st.roles[t][p.champ]]}, ${st.roles[t][p.champ]}</small>` : `<small>Pick ${i + 1}</small>`}</div>`; }).join('');
    return `<div class="team ${t === you ? 'us' : ''}"><h3>${TEAMS[t].name}</h3><div class="bans">${bans}</div>${picks}</div>`;
  }).join('');
  const script = onScript(), r = real()[step];
  $('back').disabled = !step; $('clear').disabled = !step; $('next').disabled = !script || !r;
  if (!script) $('stage').textContent = 'You have left the real draft. Go back, or clear the game and replay it.';
  else if (r) { const pos = rank(st).findIndex(x => x.champ === r.champ) + 1;
    $('stage').textContent = `On stage, ${TEAMS[r.team].name} ${r.type === 'ban' ? 'banned' : 'picked'} ${r.champ} here. This board ranks it ${pos ? `number ${pos}` : 'as wasted'}.`; }
  else $('stage').textContent = `On stage, ${TEAMS[SERIES.games[S.g].winner].name} won this game.`;

  // Plan checks
  $('pa').textContent = you; $('pb').textContent = them;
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
  const scored = new Map(rank(st).map(x => [x.champ, x])), q = S.q.trim().toLowerCase();
  const list = Object.values(CHAMPS).filter(c => (S.role === 'all' || c.roles.includes(S.role)) && c.name.toLowerCase().includes(q))
    .sort((a, b) => (scored.get(b.name)?.score ?? -99) - (scored.get(a.name)?.score ?? -99) || a.name.localeCompare(b.name));
  $('grid').innerHTML = list.map(c => { const x = scored.get(c.name);
    const why = x ? x.score.toFixed(1) : st.locked[c.name] ? `used G${st.locked[c.name]}` : st.gone.has(c.name) ? 'taken' : st.done ? '' : 'no role';
    return `<button data-c="${c.name}" ${x ? '' : 'disabled'}>${c.name}<span>${why}</span></button>`; }).join('') || '<p>No champion matches.</p>';

  // Repeat bans: the headline feature. Series memory first, patch list after.
  const rb = repeatBans(S.games, S.g, them, st.locked);
  const ev = S.g === 1 ? REPEAT_BAN_EVIDENCE.g2 : REPEAT_BAN_EVIDENCE.g35;
  $('hh').textContent = rb.games
    ? `Bans ${them} are likely to repeat`
    : `Bans ${them} are likely to use in Game 1`;
  $('hs').textContent = rb.games
    ? `Their early bans from earlier games in this series come first, then the patch list. This rule found ${ev.rule}% of early bans in five guesses, against ${ev.base}% for the patch list alone (${ev.bans} bans). ${REPEAT_BAN_EVIDENCE.note}`
    : `No earlier game in this series yet, so this is the patch list only. ${REPEAT_BAN_EVIDENCE.note}`;
  $('habits').innerHTML = rb.rows.map(x => `<div class="row"><b>${x.champ}</b><div class="track hot"><i style="width:${rb.games ? 100 * x.used / rb.games : 0}%"></i></div><span>${x.why}</span></div>`).join('');

  // Fearless pool
  const left = poolLeft(st.locked), gone = Object.keys(st.locked).length;
  $('fh').textContent = gone ? `Fearless has locked ${gone} champions` : 'The full pool is open';
  $('left').innerHTML = left.map(x => `<div class="row"><b>${cap(x.role)}</b><div class="track"><i style="width:${100 * x.left / x.total}%"></i></div><span>${x.left} of ${x.total} left</span></div>`).join('');
  save();
}

function drawPools() {
  $('pools').innerHTML = ROLES.flatMap(r => ['C9', 'KC'].map(t => `<label>${TEAMS[t].players[r]} (${t}, ${r})<input id="p-${t}-${r}" data-t="${t}" data-r="${r}"></label>`)).join('');
  document.querySelectorAll('#pools input').forEach(i => { i.value = (S.pools[i.dataset.t][i.dataset.r] || []).join(', '); });
}

const byLower = Object.fromEntries(Object.keys(CHAMPS).map(n => [n.toLowerCase(), n]));
$('pools').addEventListener('change', e => {
  const i = e.target, names = i.value.split(',').map(x => x.trim()).filter(Boolean);
  const bad = names.filter(n => !byLower[n.toLowerCase()]);
  S.pools[i.dataset.t][i.dataset.r] = names.map(n => byLower[n.toLowerCase()]).filter(Boolean);
  $('perr').textContent = bad.length ? `Not in the champion list: ${bad.join(', ')}` : '';
  draw();
});
$('acts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) { S.g++; draw(); } else act(b.dataset.c); });
$('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) act(b.dataset.c); });
$('q').addEventListener('input', e => { S.q = e.target.value; draw(); });
$('back').addEventListener('click', () => { S.games[S.g].actions.pop(); draw(); });
$('next').addEventListener('click', () => { const r = real()[S.games[S.g].actions.length]; if (r) act(r.champ, r.role); });
$('clear').addEventListener('click', () => { S.games[S.g].actions = []; draw(); });

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
