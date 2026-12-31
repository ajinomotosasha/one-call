import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAMPS, COUNTERS, SERIES } from '../js/data.js';
import { ORDER, realActions, assignRoles, decide, exposed, habits, loadSeries, lockedBefore, rank, readState, repeatBans } from '../js/engine.js';

const NO_POOLS = { C9: {}, KC: {} };
const at = (g, step, pools = NO_POOLS) => {
  const games = loadSeries();
  games[g].actions = games[g].actions.slice(0, step);
  return readState({ games, g, pools });
};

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

test('a full auto-draft gives each team exactly one core and late insurance', () => {
  for (let g = 0; g < 5; g++) {
    const games = loadSeries(); games[g].actions = [];
    while (games[g].actions.length < 20) {
      const st = readState({ games, g, pools: NO_POOLS }), call = decide(st);
      games[g].actions.push({ team: st.turn.team, type: st.turn.type, champ: call.champ });
    }
    const end = readState({ games, g, pools: NO_POOLS });
    for (const t of ['C9', 'KC']) {
      const names = end.picks[t].map(p => p.champ);
      assert.equal(names.filter(n => CHAMPS[n].tags.includes('core')).length, 1, `G${g + 1} ${t} ${names}`);
      assert.ok(names.some(n => CHAMPS[n].peak === 3), `G${g + 1} ${t} ${names}`);
    }
  }
});

test('ban phase protects your own picks: with Rell and Ambessa drafted, call is Poppy', () => {
  const call = decide(at(4, 13)); // Game 5, first KC ban of phase two
  assert.equal(call.champ, 'Poppy');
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
