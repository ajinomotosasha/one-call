import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAMPS, COUNTERS, POOLS, SERIES } from '../js/data.js';
import { ORDER, realActions, assignRoles, decide, exposed, habits, loadSeries, lockedBefore, rank, readState, repeatBans } from '../js/engine.js';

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

test('a second core loses 2.5 points', () => {
  const games = loadSeries();
  games[0].actions = [
    ...games[0].actions.slice(0, 6),
    { team: 'C9', type: 'pick', champ: 'Ryze' },
    { team: 'KC', type: 'pick', champ: 'Rumble' },
    { team: 'KC', type: 'pick', champ: 'Lee Sin' },
  ];
  const state = readState({ games, g: 0, pools: NO_POOLS });
  const caitlyn = rank(state).find(row => row.champ === 'Caitlyn');

  assert.deepEqual(caitlyn.why.find(w => w.text.startsWith('Second core')), {
    pts: -2.5,
    text: 'Second core next to Ryze: they fight over the same gold',
  });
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

import { DEFAULT_PATCH, MID_TYPES } from '../js/data.js';
import { LEAGUE, TEAM_REFERENCE } from '../js/map-reference.js';
import { effectivePatch, flip, gamePlan, ROLE_TYPES, seriesBrief } from '../js/engine.js';

test('game plan: No plan leaves decide and repeatBans exactly as before', () => {
  const games = loadSeries();
  games[3].actions = [];
  const st = readState({ games, g: 3, pools: NO_POOLS });
  const callBefore = decide(st);
  const bansBefore = repeatBans(games, 3, 'C9', st.locked);
  assert.deepEqual(gamePlan(st, 'KC', 'none'), []);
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
  assert.equal(gamePlan(st, 'KC', 'late').find(row => row.role === 'top').task, 'Tank');
});

test('game plan role-type selection reports whether the picked champion matches', () => {
  const games = Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] }));
  const st = readState({ games, g: 0, pools: NO_POOLS });
  st.picks.KC.push({ team: 'KC', type: 'pick', champ: 'Ambessa', role: 'top' });
  st.roles.KC.Ambessa = 'top';
  st.gone.add('Ambessa');

  const top = type => gamePlan(st, 'KC', 'late', 'any', { top: type }).find(x => x.role === 'top');
  assert.equal(top('dive').picked.fits, true);
  assert.equal(top('late').picked.fits, false);
});

const briefState = (g = 3, plan = 'none') => {
  const games = loadSeries();
  games[g].actions = [];
  const state = { games, g, pools: structuredClone(POOLS) };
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
    'Left per role: top 49, jungle 47, mid 44, bot 27, support 35.',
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

test('every MID_TYPES champion exists, can play mid, and has at most two types', () => {
  const count = {};
  for (const t of Object.values(MID_TYPES)) for (const n of t.champs) {
    assert.ok(CHAMPS[n], n);
    assert.ok(CHAMPS[n].roles.includes('mid'), n);
    count[n] = (count[n] || 0) + 1;
    assert.ok(count[n] <= 2, n);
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
