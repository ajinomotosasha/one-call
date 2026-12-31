// Compares the engine's call with what the teams really did, move by move.
// In-sample: many counter notes come from commentary on these same games, so this is a sanity check, not proof.
import { POOLS } from '../js/data.js';
import { loadSeries, rank, readState } from '../js/engine.js';
const NONE = { C9: {}, KC: {} };
for (const [label, pools] of [['no pools', NONE], ['seed pools', POOLS]]) {
  const hit = { pick: [0, 0, 0, 0], ban: [0, 0, 0, 0] };
  for (let g = 0; g < 5; g++) for (let s = 0; s < 20; s++) {
    const games = loadSeries(), real = games[g].actions[s];
    games[g].actions = games[g].actions.slice(0, s);
    const list = rank(readState({ games, g, pools })), pos = list.findIndex(r => r.champ === real.champ) + 1;
    const h = hit[real.type]; h[0]++; if (pos === 1) h[1]++; if (pos && pos <= 5) h[2]++; if (pos && pos <= 10) h[3]++;
    if (label === 'seed pools') console.log(`G${g + 1} ${String(s + 1).padStart(2)} ${real.team} ${real.type.padEnd(4)} real ${real.champ.padEnd(13)} #${String(pos || '-').padEnd(3)} call ${list[0].champ} (${list[0].score.toFixed(1)}; next ${list[1].champ} ${list[1].score.toFixed(1)})`);
  }
  for (const t of ['pick', 'ban']) console.log(label, t, `n=${hit[t][0]} top1=${hit[t][1]} top5=${hit[t][2]} top10=${hit[t][3]}`);
}
