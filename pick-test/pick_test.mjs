// How often is the real move among the app's four names? Worlds 2026, public drafts from worlds-test/.
// Usage: node pick-test/pick_test.mjs            (this version)
//        node pick-test/pick_test.mjs ../old-copy (any other copy of the repo, for comparison)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(process.argv[2] || path.join(here, '..'));
const { rank, readState } = await import(pathToFileURL(path.join(root, 'js/engine.js')));
const [head, ...lines] = fs.readFileSync(path.join(here, '../worlds-test/drafts.csv'), 'utf8').trim().split(/\r?\n/).map(l => l.split(','));
const rows = lines.map(l => Object.fromEntries(head.map((h, i) => [h, l[i]]))).filter(r => r.excluded !== '1');
const bySeries = Map.groupBy ? Map.groupBy(rows, r => r.series) : rows.reduce((m, r) => m.set(r.series, [...(m.get(r.series) || []), r]), new Map());
export const moves = [];
for (const [series, list] of bySeries) {
  list.sort((a, b) => a.game - b.game);
  const slot = {}, games = Array.from({ length: 5 }, () => ({ first: 'C9', winner: null, actions: [] }));
  list.forEach((r, g) => {
    for (const t of [r.first_pick, r.second_pick]) slot[t] ||= Object.keys(slot).length ? 'KC' : 'C9';
    games[g].first = slot[r.first_pick];
    for (let i = 1; i <= 20; i++) {
      const base = { games, g, pools: { C9: {}, KC: {} } }, { turn, step } = readState(base), real = r[`step${i}`];
      const place = you => { const k = rank(readState({ ...base, you })).findIndex(x => x.champ === real); return k < 0 ? 999 : k; };
      const other = turn.team === 'C9' ? 'KC' : 'C9';
      moves.push({ series, kind: turn.type === 'pick' ? 'pick' : step < 6 ? 'early ban' : 'late ban', own: place(turn.team), expect: place(other) });
      games[g].actions.push({ team: turn.team, type: turn.type, champ: real });
    }
  });
}
const pct = (m, k, n) => `${(100 * m.filter(x => x[k] < n).length / m.length).toFixed(1)}%`;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const [name, m, k] of [
  ['Picks', moves.filter(x => x.kind === 'pick'), 'own'],
  ['All bans, seen by the opponent', moves.filter(x => x.kind !== 'pick'), 'expect'],
  ['First three bans, seen by the opponent', moves.filter(x => x.kind === 'early ban'), 'expect'],
]) console.log(`${name}: n=${m.length}, first name ${pct(m, k, 1)}, four names ${pct(m, k, 4)}, ten names ${pct(m, k, 10)}`);
