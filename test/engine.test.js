import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAMPS, COUNTERS, RARE_ROLES, SERIES } from '../js/data.js';
import { ORDER, realActions, assignRoles, decide, exposed, habits, loadSeries, lockedBefore, rank, readState, repeatBans, plan } from '../js/engine.js';

const NO_POOLS = { C9: {}, KC: {} };
const at = (g, step, pools = NO_POOLS) => {
  const games = loadSeries();
  games[g].actions = games[g].actions.slice(0, step);
  return readState({ games, g, pools });
};

test('objective rates appear in the box and README', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const box = html.match(/<section id="gp-window">([\s\S]*?)<\/section>/)?.[1];

  assert.ok(box, 'objective box exists');
  for (const rate of ['37%', '22%', '13%']) {
    assert.ok(box.includes(rate), `objective box includes ${rate}`);
    assert.ok(readme.includes(rate), `README includes ${rate}`);
  }
});

test('every name in the counter table and the series exists', () => {
  for (const [name, list] of Object.entries(COUNTERS)) for (const n of [name, ...list.map(x => x.by)]) assert.ok(CHAMPS[n], n);
  for (const game of SERIES.games) for (const t of ['C9', 'KC']) {
    assert.equal(game.picks[t].length, 5); assert.equal(game.bans[t].length, 5);
    for (const x of [...game.picks[t], ...game.bans[t]]) assert.ok(CHAMPS[x.split(':')[0]], x);
  }
});

test('draft has 10 bans and 10 picks, five each per team', () => {
  assert.equal(ORDER.length, 20);
  for (const who of 'FS') for (const type of ['ban', 'pick']) assert.equal(ORDER.filter(s => s.who === who && s.type === type).length, 5);
});

test('fearless: 40 different champions are locked before Game 5', () => {
  assert.equal(Object.keys(lockedBefore(loadSeries(), 4)).length, 40);
});

test('no real pick breaks the fearless rule', () => {
  const games = loadSeries();
  games.forEach((game, g) => {
    const locked = lockedBefore(games, g);
    game.actions.filter(a => a.type === 'pick').forEach(a => assert.ok(!locked[a.champ], `${a.champ} G${g + 1}`));
  });
});

test('never recommends a locked, banned or picked champion', () => {
  for (let g = 0; g < 5; g++) for (let s = 0; s < 20; s++) {
    const st = at(g, s);
    for (const r of rank(st)) assert.ok(!st.gone.has(r.champ));
  }
});

test('picks always leave a legal five-role team', () => {
  for (let g = 0; g < 5; g++) {
    const games = loadSeries(); games[g].actions = [];
    while (games[g].actions.length < 20) {
      const st = readState({ games, g, pools: NO_POOLS }), call = decide(st);
      assert.ok(call, `no call at G${g + 1} step ${games[g].actions.length}`);
      games[g].actions.push({ team: st.turn.team, type: st.turn.type, champ: call.champ });
    }
    const end = readState({ games, g, pools: NO_POOLS });
    for (const t of ['C9', 'KC']) assert.equal(new Set(Object.values(assignRoles(end.picks[t], true) || {})).size, 5);
  }
});

test('a second hypercarry loses 2.5 points', () => {
  const games = loadSeries();
  games[0].actions = [
    ...games[0].actions.slice(0, 6),
    { team: 'C9', type: 'pick', champ: 'Azir' },
    { team: 'KC', type: 'pick', champ: 'Rumble' },
    { team: 'KC', type: 'pick', champ: 'Lee Sin' },
  ];
  const state = readState({ games, g: 0, pools: NO_POOLS });
  const aphelios = rank(state).find(row => row.champ === 'Aphelios');

  assert.deepEqual(aphelios.why.find(w => w.text.startsWith('Second hypercarry')), {
    pts: -2.5,
    text: 'Second hypercarry next to Azir',
  });
});

test('what a draft has comes from official classes: Ashe is a marksman, Vi and Alistar hold the front', () => {
  const games = loadSeries();
  games[0].actions = [...games[0].actions.slice(0, 6), ...['Vi', 'Ambessa', 'Anivia', 'Syndra', 'Alistar', 'Jarvan IV'].map((champ, i) => ({ team: ['C9', 'KC', 'KC', 'C9', 'C9', 'KC'][i], type: 'pick', champ })),
    ...['KC', 'C9', 'KC', 'C9'].map(team => ({ team, type: 'ban', champ: null })), ...['Rakan', 'Camille', 'Ashe', "Kai'Sa"].map((champ, i) => ({ team: ['KC', 'C9', 'C9', 'KC'][i], type: 'pick', champ }))];
  const st = readState({ games, g: 0, pools: NO_POOLS }), c9 = plan(st, 'C9'), kc = plan(st, 'KC');

  assert.deepEqual(c9.marksman, ['Ashe']);
  assert.deepEqual(kc.marksman, ["Kai'Sa"]);
  for (const n of ['Vi', 'Alistar', 'Camille']) assert.ok(c9.solid.includes(n), n);
});

test('ban phase protects your own picks: Poppy is in the first two with the Rell reason', () => {
  const rows = rank(at(4, 13)); // Game 5, first KC ban of phase two
  const poppy = rows.find(row => row.champ === 'Poppy');

  assert.ok(rows.slice(0, 2).some(row => row.champ === 'Poppy'));
  assert.ok(poppy.why.some(w => w.text === 'Protects your Rell'));
});

test('Game 4 call is Nocturne when coaching KC before any moves', () => {
  const games = loadSeries();
  games[3].actions = [];
  const state = readState({ games, g: 3, pools: NO_POOLS, you: 'KC' });

  assert.equal(decide(state).champ, 'Nocturne');
});

test('after Game 4 first ban, call follows the opponent repeat-ban list', () => {
  const games = loadSeries();
  games[3].actions = games[3].actions.slice(0, 1);
  const state = readState({ games, g: 3, pools: NO_POOLS, you: 'KC' });
  const call = decide(state);

  assert.equal(call.champ, 'Seraphine');
  assert.equal(call.guess, 1);
  assert.deepEqual([call.champ, ...call.next.map(row => row.champ)], [
    'Seraphine', 'Caitlyn', 'Qiyana', 'Viktor',
  ]);
});

test('Game 4 state without a coached team has no repeat-ban guess', () => {
  const games = loadSeries();
  games[3].actions = games[3].actions.slice(0, 1);
  const state = readState({ games, g: 3, pools: NO_POOLS });

  assert.equal(decide(state).guess, undefined);
});

test('new-series first ban ranks Nocturne, Cassiopeia, and Vi by pro counts', () => {
  const games = [{ first: 'C9', winner: null, actions: [] }];
  const state = readState({ games, g: 0, pools: NO_POOLS, you: 'C9' });

  assert.deepEqual(rank(state).slice(0, 3).map(({ champ, score }) => [champ, score]), [
    ['Nocturne', 51], ['Cassiopeia', 50], ['Vi', 45],
  ]);
});

test('a banned answer is no longer listed as exposed', () => {
  assert.ok(exposed(at(4, 13), 'KC').some(x => x.by === 'Poppy'));
  assert.ok(!exposed(at(4, 14), 'KC').some(x => x.by === 'Poppy'));
});

test('habits only use games already played', () => {
  const games = loadSeries();
  assert.equal(habits(games, 0, 'KC').rows.length, 0);
  const g5 = habits(games, 4, 'KC');
  assert.deepEqual([g5.games, g5.rows[0].champ, g5.rows[0].n], [4, "K'Sante", 4]);
});

test('a skipped ban completes the game without counting as a champion ban', () => {
  const games = loadSeries();
  const firstBan = games[0].actions.findIndex(a => a.type === 'ban');
  const skipped = games[0].actions[firstBan];
  const otherEarlyBans = games[0].actions.slice(0, 6)
    .filter(a => a.team === skipped.team && a.type === 'ban' && a.champ && a !== skipped)
    .map(a => a.champ);
  games[0].actions[firstBan] = { ...skipped, champ: null };

  assert.equal(readState({ games, g: 0, pools: NO_POOLS }).done, true);
  assert.equal(habits(games, 1, skipped.team).rows.some(row => row.champ === null), false);
  const nextGameBans = repeatBans(games, 1, skipped.team, lockedBefore(games, 1));
  for (const champ of otherEarlyBans) assert.ok(nextGameBans.rows.some(row => row.champ === champ && row.used === 1), champ);
});

test('repeat bans put series memory first and respect fearless locks', () => {
  const games = loadSeries();
  const g5 = repeatBans(games, 4, 'KC', lockedBefore(games, 4));
  assert.equal(g5.rows[0].champ, "K'Sante");
  assert.equal(g5.rows[0].used, 3);
  assert.ok(g5.rows.every(r => !lockedBefore(games, 4)[r.champ]));
  const g1 = repeatBans(games, 0, 'KC', {});
  assert.equal(g1.games, 0);
  assert.ok(g1.rows.every(r => r.used === 0));
});

test('repeat-ban output matches the GRID backtest on the C9 vs KC series', () => {
  const games = loadSeries();
  const names = (g, team) => repeatBans(games, g, team, lockedBefore(games, g)).rows.map(r => [r.champ, r.used]);
  assert.deepEqual(names(3, 'C9'), [['Seraphine', 3], ['Caitlyn', 2], ['Qiyana', 2], ['Nocturne', 1], ['Viktor', 1]]);
  assert.deepEqual(names(4, 'KC'), [["K'Sante", 3], ['Nocturne', 2], ['Pantheon', 1], ['Skarner', 1], ['Ryze', 0]]);
  assert.deepEqual(names(0, 'C9').map(x => x[0]), ['Cassiopeia', 'Nocturne', 'Vi', 'Olaf', 'Lee Sin']);
  assert.deepEqual(names(0, 'KC').map(x => x[0]), ['Cassiopeia', 'Nocturne', 'Vi', 'Olaf', 'Lee Sin']);
});

test('new series: empty games, chosen first pick, fearless and repeat bans work', () => {
  const games = Array.from({ length: 5 }, () => ({ first: 'KC', winner: null, actions: [] }));
  games[0].actions = realActions(SERIES.games[0]).map(a => ({ ...a }));
  const st = readState({ games, g: 1, pools: NO_POOLS });
  assert.equal(st.turn.team, 'KC');
  assert.equal(Object.keys(st.locked).length, 10);
  const rb = repeatBans(games, 1, 'C9', st.locked);
  assert.ok(rb.rows.length > 0);
});

test('all 98 Worlds drafts can be entered to step 20', async () => {
  const { readFileSync } = await import('node:fs');
  const lines = readFileSync(new URL('../worlds-test/drafts.csv', import.meta.url), 'utf8').trim().split('\n').slice(1);
  assert.equal(lines.length, 98);
  for (const line of lines) {
    const cols = line.split(',');
    const steps = cols.slice(6, 26);
    assert.equal(steps.length, 20);
    const games = [{ first: 'C9', winner: null, actions: [] }];
    steps.forEach((champ, i) => {
      const st = readState({ games, g: 0, pools: NO_POOLS });
      assert.ok(CHAMPS[champ], champ);
      assert.ok(!st.gone.has(champ), champ);
      games[0].actions.push({ team: st.turn.team, type: st.turn.type, champ });
    });
    assert.equal(readState({ games, g: 0, pools: NO_POOLS }).done, true);
  }
});

test('empty patch input gives same repeatBans output', () => {
  const games = loadSeries();
  assert.deepEqual(repeatBans(games, 3, 'C9', {}, 5, undefined), repeatBans(games, 3, 'C9', {}));
});
test('buff label does not change repeatBans order', () => {
  const games = loadSeries();
  const a = repeatBans(games, 3, 'C9', {});
  const b = repeatBans(games, 3, 'C9', {}, 5, undefined);
  assert.deepEqual(a.rows.map(r=>r.champ), b.rows.map(r=>r.champ));
});

import { DEFAULT_PATCH } from '../js/data.js';
import { LEAGUE, TEAM_REFERENCE } from '../js/map-reference.js';
import { MID_TYPES, autoPlan, effectivePatch, flip, gamePlan, ROLE_TYPES, seriesBrief } from '../js/engine.js';

test('game plan: No plan leaves decide and repeatBans exactly as before', () => {
  const games = loadSeries();
  games[3].actions = [];
  const st = readState({ games, g: 3, pools: NO_POOLS });
  const callBefore = decide(st);
  const bansBefore = repeatBans(games, 3, 'C9', st.locked);
  for (const r of gamePlan(st, 'KC', 'none')) assert.ok(r.task === '' && r.suggestions.length === 3, r.role);
  assert.deepEqual(decide(st), callBefore);
  assert.deepEqual(repeatBans(games, 3, 'C9', st.locked), bansBefore);
  for (const p of ['dive', 'late']) {
    const rows = gamePlan(st, 'KC', p);
    assert.equal(rows.length, 5);
    for (const r of rows) {
      assert.ok(r.suggestions.length <= 3);
      for (const n of r.suggestions) assert.ok(!st.gone.has(n), n);
    }
  }
  const mid = gamePlan(st, 'KC', 'late', 'poke').find(r => r.role === 'mid');
  for (const n of mid.suggestions) assert.ok(MID_TYPES.poke.champs.includes(n), n);
});

test('role-type catalogs contain champions that can play their declared role', () => {
  for (const [role, types] of Object.entries(ROLE_TYPES)) {
    assert.ok(Object.keys(types).length > 0, role);
    for (const [type, info] of Object.entries(types)) {
      assert.ok(info.champs.length > 0, `${role} ${type}`);
      for (const name of info.champs) {
        assert.ok(CHAMPS[name], name);
        assert.ok(CHAMPS[name].roles.includes(role), `${name} is not a ${role}`);
      }
    }
  }
});

test('game plan role-type selections constrain suggestions for every role', () => {
  const games = Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] }));
  const st = readState({ games, g: 0, pools: NO_POOLS });
  for (const [role, types] of Object.entries(ROLE_TYPES)) for (const [type, info] of Object.entries(types)) {
    const row = gamePlan(st, 'KC', 'late', 'any', { [role]: type }).find(x => x.role === role);
    assert.ok(row, `${role} ${type} row`);
    assert.ok(row.suggestions.length > 0, `${role} ${type} suggestions`);
    for (const name of row.suggestions) assert.ok(info.champs.includes(name), `${role} ${type}: ${name}`);
  }
});

test('game plan task follows the selected role type and stays the plan task for any', () => {
  const games = Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] }));
  const st = readState({ games, g: 0, pools: NO_POOLS });
  const top = planName => gamePlan(st, 'KC', planName, 'any', { top: 'dive' }).find(row => row.role === 'top');

  assert.equal(top('late').task, 'Dive');
  assert.equal(gamePlan(st, 'KC', 'late').find(row => row.role === 'top').task, 'Tank or hypercarry');
});

test('game plan fills a picked role from the draft, whatever type was asked for', () => {
  const games = Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] }));
  const st = readState({ games, g: 0, pools: NO_POOLS });
  st.picks.KC.push({ team: 'KC', type: 'pick', champ: 'Ambessa', role: 'top' });
  st.roles.KC.Ambessa = 'top';
  st.gone.add('Ambessa');

  const top = (plan, type) => gamePlan(st, 'KC', plan, 'any', { top: type }).find(x => x.role === 'top').picked;
  assert.deepEqual(top('dive', 'tank'), top('dive', 'any'));
  assert.equal(top('dive').fits, true);
  assert.equal(top('late').fits, false);
  assert.equal(top('none').fits, false);
  assert.ok(top('none').types.includes('Dive'));
  assert.deepEqual(autoPlan(st, 'KC'), { dive: 1, late: 0, picks: 1, plan: 'none' }); // one pick says too little
  for (const [champ, role] of [['Vi', 'jungle'], ['Yunara', 'bot']]) { st.picks.KC.push({ team: 'KC', type: 'pick', champ, role }); st.roles.KC[champ] = role; }
  assert.deepEqual(autoPlan(st, 'KC'), { dive: 2, late: 1, picks: 3, plan: 'dive' });
  assert.equal(autoPlan(st, 'C9').plan, 'none');
});

const briefState = (g = 3, plan = 'none') => {
  const games = loadSeries();
  games[g].actions = [];
  const state = { games, g, pools: NO_POOLS };
  return {
    ...state, ...readState(state), names: { C9: 'Cloud9', KC: 'Karmine Corp' },
    plan, midType: 'any', roleTypes: {}, demo: true,
  };
};

test('series brief matches the exact demo text before Game 4', () => {
  assert.equal(seriesBrief(briefState(), 'KC'), [
    'One Call brief: Karmine Corp vs Cloud9, before Game 4',
    'First pick: Karmine Corp',
    '',
    'Bans Cloud9 are likely to repeat:',
    '1. Seraphine (3 of 3 games)',
    '2. Caitlyn (2 of 3 games)',
    '3. Qiyana (2 of 3 games)',
    '4. Nocturne (1 of 3 games)',
    '5. Viktor (1 of 3 games)',
    '',
    'Fearless has locked 30 champions.',
    'Left per role: top 54, jungle 51, mid 44, bot 29, support 36.',
    '',
    'The ban list was tested on Worlds 2026. Everything else is a reference. Staff and players decide.',
  ].join('\n'));
});

test('series brief lists all five game-plan roles without recommending fearless-locked champions', () => {
  const state = briefState(3, 'dive');
  const locked = lockedBefore(state.games, state.g);
  const brief = seriesBrief(state, 'KC');
  const lines = brief.split('\n').filter(line => /^(Top|Jungle|Mid|Bot|Support):/.test(line));

  assert.equal(lines.length, 5);
  assert.ok(lines.includes('Top: Dive with the team. Still pickable: Ambessa, Pantheon, Nocturne'));
  for (const line of lines) for (const champ of Object.keys(locked)) assert.ok(!line.includes(champ), `${champ} in ${line}`);
});

test('Game 1 series brief names the patch list as its ban source', () => {
  const state = briefState(0);
  state.names = { C9: 'Team A', KC: 'Team B' };
  const brief = seriesBrief(state, 'C9');

  assert.match(brief, /Bans Team B are likely to use in Game 1:/);
  assert.match(brief, /\(patch list\)/);
  assert.doesNotMatch(brief, /\(\d+ of \d+ games\)/);
});

test('flip mirrors squares between the two bases', () => {
  assert.equal(flip('F1'), 'H3'); // bot stays bot
  assert.equal(flip('A6'), 'C8'); // top stays top
  assert.equal(flip('D4'), 'E5'); // mid stays mid
  assert.equal(flip('C6'), 'C6'); // Baron does not move
  assert.equal(flip('F3'), 'F3'); // Dragon does not move
  assert.equal(flip('A1'), 'H8');
  for (const c of 'ABCDEFGH') for (let r = 1; r <= 8; r++)
    assert.equal(flip(flip(c + r)), c + r);
});

test('every mid type holds real mid champions', () => {
  for (const t of Object.values(MID_TYPES)) {
    assert.ok(t.champs.length >= 3, t.label);
    for (const n of t.champs) assert.ok(CHAMPS[n]?.roles.includes('mid'), n);
  }
});

test('every square in map-reference.js is a map square', () => {
  const all = [LEAGUE, ...Object.values(TEAM_REFERENCE)];
  for (const t of all) for (const key of ['madeTop', 'caughtTop'])
    for (const [sq] of t[key]) assert.match(sq, /^[A-H][1-8]$/, sq);
});

test('DEFAULT_PATCH never changes demo suggestions', () => {
  const shipped = { name: '27.1', buffed: ['Ahri'], nerfed: [], adjusted: [], bans: ['Ahri'] };
  assert.equal(effectivePatch(undefined, true, shipped), null);
  assert.equal(effectivePatch(undefined, false, shipped), shipped);
  assert.equal(effectivePatch(null, false, shipped), null);
  assert.ok(DEFAULT_PATCH === null || typeof DEFAULT_PATCH.name === 'string');
  const games = loadSeries();
  games[3].actions = [];
  const st = readState({ games, g: 3, pools: NO_POOLS });
  const before = decide(st);
  st.patch = effectivePatch(undefined, true, shipped);
  assert.deepEqual(decide(st), before);
});

import { MAP_PHASES, catchShare, unavailableReason } from '../js/engine.js';
import { PHASE_CATCHES } from '../js/map-phases.js';
import { PHASE_WARDS } from '../js/map-wards.js';

test('the map has an early, mid and late phase, each to attack and to defend', () => {
  assert.deepEqual(Object.keys(MAP_PHASES), ['early', 'mid', 'late']);
  for (const p of Object.values(MAP_PHASES)) {
    assert.deepEqual(p.defend.main, p.attack.main.map(flip));
    for (const m of [p.attack, p.defend]) {
      assert.ok(m.wards.length >= 3);
      assert.ok(m.wards.every(sq => /^[A-H][1-8]$/.test(sq) && !m.main.includes(sq)));
    }
  }
});

test('red squares say how much of the phase they cover, the same from both sides', () => {
  const share = (p, s) => catchShare(PHASE_CATCHES[p], MAP_PHASES[p][s].main, s);
  assert.deepEqual(share('early', 'attack'), { n: 221, total: 587, percent: 38 });
  assert.deepEqual(share('mid', 'attack'), { n: 187, total: 686, percent: 27 });
  assert.equal(share('late', 'attack').total, 416);
  for (const p of ['early', 'mid', 'late']) assert.deepEqual(share(p, 'attack'), share(p, 'defend'));
  // Together they are the catches that tools/catches.py counted before minute 25.
  assert.equal(PHASE_CATCHES.early.total + PHASE_CATCHES.mid.total, 1273);
});

test('ward squares are the four squares pros used most, without the other half of the map', () => {
  const steps = sq => 'ABCDEFGH'.indexOf(sq[0]) + Number(sq[1]) - 1;
  for (const [key, p] of Object.entries(MAP_PHASES)) for (const stance of ['attack', 'defend']) {
    const data = PHASE_WARDS[key][stance];
    const allowed = Object.entries(data.squares).filter(([sq]) => stance === 'attack' ? steps(sq) >= 7 : steps(sq) <= 7);
    const best = allowed.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 4).map(x => x[0]);
    assert.deepEqual(p[stance].wards, best);
    assert.equal(Object.values(data.squares).reduce((a, b) => a + b, 0), data.total);
  }
  // Teams that are ahead ward deeper as the game goes on. Teams behind stay on their own side.
  const sides = stance => ['early', 'mid', 'late'].map(k => PHASE_WARDS[k][stance].side);
  assert.deepEqual(sides('attack'), [22, 37, 52]);
  assert.deepEqual(sides('defend'), [57, 67, 71]);
});

test('a pick from a later game cannot be picked in an earlier one, but can still be banned there', () => {
  const games = Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] }));
  const pools = { C9: {}, KC: {} };
  games[2].actions = [{ team: 'C9', type: 'pick', champ: 'Jax', role: 'top' }];
  const before = readState({ games, g: 1, pools, you: 'C9' });
  assert.equal(before.turn.type, 'ban');
  assert.ok(!before.gone.has('Jax'));
  games[1].actions = Array.from({ length: 6 }, (_, i) => ({ team: i % 2 ? 'KC' : 'C9', type: 'ban', champ: null }));
  const pick = readState({ games, g: 1, pools, you: 'C9' });
  assert.equal(pick.turn.type, 'pick');
  assert.ok(pick.gone.has('Jax'));
  assert.equal(unavailableReason(pick, 'C9', 'Jax'), 'used G3');
  assert.ok(!rank(pick).some(x => x.champ === 'Jax'));
});

import { typesOf } from '../js/engine.js';
import { CLASSES } from '../js/classes.js';
import { PRO_PICKS } from '../js/pro-picks.js';

test('every champion that pros picked in a role has a type in that role', () => {
  const none = [];
  for (const [champ, roles] of Object.entries(PRO_PICKS)) for (const [role, n] of Object.entries(roles))
    if (n && CHAMPS[champ].roles.includes(role) && !typesOf(champ, role).length) none.push(`${champ} ${role} ${n}`);
  assert.deepEqual(none, []);
});

test('types agree with the champion classes, and a plan asks for the same champions as its type', () => {
  assert.deepEqual(Object.keys(CLASSES).sort(), Object.keys(CHAMPS).sort());
  for (const [name, c] of Object.entries(CHAMPS)) {
    const is = (...x) => CLASSES[name].classes.some(k => x.includes(k));
    for (const role of c.roles) {
      const t = typesOf(name, role);
      if (['top', 'jungle'].includes(role)) {
        assert.equal(is('Vanguard', 'Warden') && !t.includes('Tank'), false, `${name} ${role} should be a tank`);
        assert.equal(is('Diver') && !t.includes('Dive'), false, `${name} ${role} should dive`);
        assert.equal(is('Skirmisher') && !t.includes('Duelist'), false, `${name} ${role} should be a duelist`);
      }
      if (role === 'support') assert.equal(is('Enchanter', 'Warden') && !t.includes('Ally protection'), false, `${name} should protect`);
    }
  }
  assert.deepEqual(typesOf('Wukong', 'jungle'), ['Dive', 'Bruiser']);
  assert.deepEqual(typesOf('Gnar', 'top'), ['Bruiser', 'Crowd control']);
  const games = Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] }));
  const st = readState({ games, g: 0, pools: NO_POOLS });
  for (const [role, champ] of [['top', 'Poppy'], ['jungle', 'Poppy']]) {
    st.picks.KC = [{ team: 'KC', type: 'pick', champ, role }]; st.roles.KC = { [champ]: role };
    const row = gamePlan(st, 'KC', 'late').find(x => x.role === role);
    assert.equal(row.task, 'Tank or hypercarry'); assert.equal(row.picked.fits, true);
  }
  // A label that names a plan must fit that plan: a hypercarry is never dark in the late-game plan.
  for (const c of Object.values(CHAMPS)) for (const role of c.roles) {
    st.picks.KC = [{ team: 'KC', type: 'pick', champ: c.name, role }]; st.roles.KC = { [c.name]: role };
    const fit = autoPlan(st, 'KC'), t = typesOf(c.name, role).join();
    if (/hypercarry/i.test(t)) assert.equal(fit.late, 1, `${c.name} ${role}`);
    if (/dive/i.test(t)) assert.equal(fit.dive, 1, `${c.name} ${role}`);
  }
});

import { whyNotChange } from '../js/engine.js';

test('a move on the board can be changed to a legal champion only', () => {
  const games = Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] }));
  const mv = (team, type, champ) => ({ team, type, champ });
  games[0].actions = [mv('C9', 'pick', 'Ahri')];
  games[1].actions = [mv('C9', 'ban', null), mv('KC', 'ban', 'Vi'), mv('C9', 'pick', 'Jinx'), mv('C9', 'pick', 'Lulu'), mv('KC', 'pick', 'Jax')];
  games[2].actions = [mv('KC', 'pick', 'Azir')];
  const st = readState({ games, g: 1, pools: NO_POOLS, you: 'C9' });
  assert.equal(whyNotChange(st, 0, 'Nocturne'), '');            // a skipped ban becomes a real one
  assert.equal(whyNotChange(st, 0, 'Azir'), '');                // picked in Game 3, so it can still be banned here
  assert.equal(whyNotChange(st, 0, 'Vi'), 'taken');
  assert.equal(whyNotChange(st, 0, 'Ahri'), 'used G1');
  assert.equal(whyNotChange(st, 2, 'Azir'), 'used G3');
  assert.equal(whyNotChange(st, 2, 'Jinx'), 'no change');
  assert.equal(whyNotChange(st, 2, 'Aphelios'), '');
  assert.equal(whyNotChange(st, 3, 'Aphelios'), '');             // two bot champions: unusual, but the coach records what happened
});

import { unavailableReason as whyNot } from '../js/engine.js';

test('random series with undo, changes and jumps between games never break a draft rule', () => {
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = list => list[Math.floor(rnd() * list.length)], names = Object.keys(CHAMPS);
  for (let n = 0; n < 25; n++) {
    const S = { games: Array.from({ length: 5 }, () => ({ first: pick(['C9', 'KC']), winner: null, actions: [] })), g: 0, you: 'C9', pools: NO_POOLS };
    for (let k = 0; k < 130; k++) {
      if (readState(S).done) S.g = rnd() < 0.75 && S.g < 4 ? S.g + 1 : Math.floor(rnd() * 5);
      const st = readState(S), moves = S.games[S.g].actions, chance = rnd();
      if (chance < 0.1 && moves.length) moves.pop();
      else if (chance < 0.2 && moves.length) {
        const i = Math.floor(rnd() * moves.length), { team, type } = moves[i], legal = names.filter(c => !whyNotChange(st, i, c));
        if (legal.length) moves[i] = { team, type, champ: pick(legal) };
      } else if (!st.done) {
        const call = decide(st);
        assert.ok(call, `no suggestion in game ${S.g + 1}, step ${st.step + 1}`);
        for (const c of [call, ...call.next]) {
          assert.ok(!st.gone.has(c.champ), `${c.champ} is gone`);
          if (st.turn.type === 'pick') assert.equal(whyNot(st, st.turn.team, c.champ), '');
        }
        moves.push({ team: st.turn.team, type: st.turn.type, champ: rnd() < 0.6 ? call.champ : pick(rank(st)).champ });
      }
      const picked = S.games.flatMap(g => g.actions.filter(a => a.type === 'pick').map(a => a.champ));
      assert.equal(new Set(picked).size, picked.length, 'a champion was picked twice in the series');
      const game = moves.map(a => a.champ).filter(Boolean);
      assert.equal(new Set(game).size, game.length, 'a champion appears twice in one game');
    }
  }
});

test('brief names the right game when nothing was played before it, and a filled role shows the pick', () => {
  const S = { games: Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] })), g: 2, pools: NO_POOLS, names: { C9: 'A', KC: 'B' } };
  const brief = () => seriesBrief({ ...S, ...readState(S), plan: 'dive' }, 'C9');
  assert.match(brief(), /Bans B are likely to use in Game 3:/);

  S.games[2].actions = [...ORDER.slice(0, 6).map((o, i) => ({ team: i % 2 ? 'KC' : 'C9', type: 'ban', champ: null })), { team: 'C9', type: 'pick', champ: 'Vi' }];
  assert.match(brief(), /^Jungle: Dive or crowd control\. Picked: Vi$/m);
});

test('a type that no longer exists counts as any', () => {
  const S = { games: Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] })), g: 0, pools: NO_POOLS };
  assert.deepEqual(gamePlan(readState(S), 'C9', 'dive', 'gone', { top: 'gone' }), gamePlan(readState(S), 'C9', 'dive'));
});

test('every champion has a type in every role it plays, from the official labels', () => {
  for (const c of Object.values(CHAMPS)) for (const role of c.roles) assert.ok(typesOf(c.name, role).length, `${c.name} ${role}`);
  assert.ok(typesOf('Gnar', 'top').includes('Crowd control')); // 2 of 3 in the ratings, but Riot's own label says so
  assert.ok(typesOf('Vayne', 'top').includes('Hypercarry'));
  assert.ok(!typesOf('Camille', 'top').includes('Hypercarry'));
});

test('a suggestion never counts on a role that pros rarely play, but the coach can still draft it', () => {
  for (const [champ, roles] of Object.entries(RARE_ROLES)) {
    for (const role of roles) assert.ok(CHAMPS[champ].roles.includes(role), `${champ} ${role}`);
    assert.ok(roles.length < CHAMPS[champ].roles.length, `${champ} keeps a normal role`);
  }
  const S = { games: Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] })), g: 0, pools: NO_POOLS };
  S.games[0].actions = [...Array(6).fill(0).map((_, i) => ({ team: i % 2 ? 'KC' : 'C9', type: 'ban', champ: null })),
    { team: 'C9', type: 'pick', champ: 'Renekton' }, { team: 'KC', type: 'pick', champ: 'Vi' }, { team: 'KC', type: 'pick', champ: 'Ahri' }];
  const st = readState(S), rows = rank(st), second = rows.find(r => r.champ === 'Gnar');
  assert.equal(st.roles.C9.Renekton, 'top');
  assert.equal(second.rare, 1); // Gnar only plays top, so Renekton would have to go mid
  assert.equal(second.why[0].text, 'Only fits with Renekton in mid, which pros rarely play');
  assert.ok(rows.findIndex(r => r.rare) > rows.findLastIndex(r => !r.rare), 'stretched drafts come last');

  // Once the coach has drafted it, the board follows and does not repeat the warning.
  S.games[0].actions.push({ team: 'C9', type: 'pick', champ: 'Gnar' });
  const next = readState(S);
  assert.deepEqual(next.roles.C9, { Renekton: 'mid', Gnar: 'top' });
  assert.ok(rank({ ...next, turn: { team: 'C9', type: 'pick' } }).some(r => !r.rare));
});
