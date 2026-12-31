// Draft engine: pure functions, no DOM, so every rule can be tested.
import { CHAMPS, COUNTERS, DEFAULT_PATCH, MID_TYPES, ROLES, SERIES, TEAMS } from './data.js';
import { PRO_BANS, PRO_GAMES, PRO_PICKS } from './pro-picks.js';

// F = team with first pick, S = the other team. Standard 20-step tournament draft.
export const ORDER = ('F.b S.b F.b S.b F.b S.b F.p S.p S.p F.p F.p S.p ' +
  'S.b F.b S.b F.b S.p F.p F.p S.p').split(' ').map(x => ({ who: x[0], type: x[2] === 'b' ? 'ban' : 'pick' }));

export const other = team => (team === 'C9' ? 'KC' : 'C9');
export const teamAt = (first, i) => (ORDER[i].who === 'F' ? first : other(first));
const has = (name, tag) => CHAMPS[name].tags.includes(tag);
const SRC_WEIGHT = { cast: 1, soloq: 0.8, starter: 0.6 };

// Real game -> 20 ordered actions.
export function realActions(game) {
  const n = { C9: { ban: 0, pick: 0 }, KC: { ban: 0, pick: 0 } };
  return ORDER.map((step, i) => {
    const team = teamAt(game.first, i);
    const raw = (step.type === 'ban' ? game.bans : game.picks)[team][n[team][step.type]++];
    const [champ, role] = raw.split(':');
    return { team, type: step.type, champ, role };
  });
}

// Fearless: every champion picked in an earlier game is gone for both teams.
export function lockedBefore(games, g) {
  const locked = {};
  games.slice(0, g).forEach((game, i) => game.actions.forEach(a => {
    if (a.type === 'pick') locked[a.champ] = i + 1;
  }));
  return locked;
}

// Best legal role assignment for a set of picks, or null when they cannot fit five roles.
export function assignRoles(picks, strict = false) {
  let best = null;
  const walk = (i, used, cost, out) => {
    if (best && cost >= best.cost) return;
    if (i === picks.length) { best = { cost, roles: { ...out } }; return; }
    const p = picks[i];
    const options = p.role ? [p.role] : CHAMPS[p.champ].roles;
    options.forEach((role, rank) => {
      if (used.has(role)) return;
      used.add(role); out[p.champ] = role;
      walk(i + 1, used, cost + rank, out);
      used.delete(role); delete out[p.champ];
    });
  };
  walk(0, new Set(), 0, {});
  if (best) return best.roles;
  if (strict) return null;
  // Role clash (real drafts do this): nearest assignment, board keeps moving.
  const out = {}, used = new Set();
  picks.forEach(p => {
    const role = (p.role ? [p.role] : CHAMPS[p.champ].roles).find(r => !used.has(r))
      || ROLES.find(r => !used.has(r)) || CHAMPS[p.champ].roles[0];
    out[p.champ] = role; used.add(role);
  });
  return out;
}

export function readState({ games, g, pools, you }) {
  const game = games[g], actions = game.actions, step = actions.length;
  const locked = lockedBefore(games, g);
  const gone = new Set([...Object.keys(locked), ...actions.map(a => a.champ).filter(Boolean)]);
  const picks = { C9: [], KC: [] }, bans = { C9: [], KC: [] };
  actions.forEach(a => (a.type === 'pick' ? picks : bans)[a.team].push(a));
  const roles = { C9: assignRoles(picks.C9) || {}, KC: assignRoles(picks.KC) || {} };
  const openRoles = t => ROLES.filter(r => !Object.values(roles[t]).includes(r));
  return { game, actions, step, done: step >= ORDER.length, locked, gone, picks, bans, roles, openRoles, pools, you, games, g,
    turn: step < ORDER.length ? { team: teamAt(game.first, step), type: ORDER[step].type } : null };
}

// Can this team still fit the champion into a free role? A flex pick already
// drafted (Ziggs bot/mid) must move aside: try every role for the new champion
// and reassign the rest, instead of locking earlier picks to their first role.
const roleFor = (st, team, champ) => {
  const mine = st.picks[team], roles = CHAMPS[champ].roles;
  const fit = roles.find(role => assignRoles([...mine, { champ, role }], true));
  if (fit) return fit;
  if (assignRoles(mine, true)) return null;
  return roles.find(r => st.openRoles(team).includes(r)) || null;
};

// Why a champion cannot be picked now, in plain words for the picker.
export function unavailableReason(st, team, champ) {
  if (st.locked[champ]) return `used G${st.locked[champ]}`;
  if (st.gone.has(champ)) return 'taken';
  if (st.done) return '';
  const roles = CHAMPS[champ].roles;
  if (!roleFor(st, team, champ)) return `${roles.join('/')} already filled`;
  return '';
}
const openAnswers = (st, champ, enemy) => (COUNTERS[champ] || [])
  .filter(c => !st.gone.has(c.by) && c.by !== champ && roleFor(st, enemy, c.by));
const inPool = (st, team, champ, role) => (st.pools[team][role] || []).includes(champ);

// Plan checks: anchor, one core, late insurance, engage, frontline, damage mix.
export function plan(st, team) {
  const names = st.picks[team].map(p => p.champ);
  const find = f => names.filter(f);
  const core = find(n => has(n, 'core'));
  const late = find(n => CHAMPS[n].peak === 3);
  const ad = find(n => CHAMPS[n].dmg === 'AD').length;
  return {
    anchor: names[0] || null, core, late,
    engage: find(n => has(n, 'engage')), front: find(n => has(n, 'front')),
    ad, ap: names.length - ad, count: names.length,
  };
}


export function patchWhy(st, champ) {
  const p = st.patch; if (!p) return null;
  if (p.buffed?.includes(champ)) return { pts: 1, text: `Buffed in ${p.name} (your input)` };
  if (p.nerfed?.includes(champ)) return { pts: -1, text: `Nerfed in ${p.name} (your input)` };
  if (p.adjusted?.includes(champ)) return { pts: 0, text: `Adjusted in ${p.name}` };
  return null;
}

export function scorePick(st, team, champ) {
  const c = CHAMPS[champ], enemy = other(team), mine = st.picks[team], theirs = st.picks[enemy];
  const role = roleFor(st, team, champ);
  if (st.gone.has(champ) || !role) return null;
  const why = [], add = (pts, text) => { if (pts) why.push({ pts, text }); };
  const p = plan(st, team), late = (mine.length + 1) / 5;
  const enemyLeft = 5 - theirs.length;

  const picked = PRO_PICKS[champ]?.[role] || 0;
  why.push({ pts: picked, text: `Picked ${picked}x as ${role} in the last ${PRO_GAMES} LEC and LCS games` });
  if (inPool(st, team, champ, role)) add(3, `Comfort pick for the ${role} player`);

  theirs.forEach(t => {
    const hit = (COUNTERS[t.champ] || []).find(x => x.by === champ);
    if (hit) add(3 * SRC_WEIGHT[hit.src], `Answers their ${t.champ}`);
  });
  (COUNTERS[champ] || []).forEach(x => {
    if (theirs.some(t => t.champ === x.by)) add(-3.5 * SRC_WEIGHT[x.src], `Walks into their ${x.by}`);
  });
  if (enemyLeft > 0) {
    const open = openAnswers(st, champ, enemy);
    if (!COUNTERS[champ]) add(-1, 'No counter notes yet: exposure unknown');
    if (open.length) add(-Math.min(3, open.length * 1.1), `Leaves ${open.map(x => x.by).join(', ')} open as an answer`);
  }

  if (!mine.length) add((c.roles.length - 1) * 0.7, `Anchor can flex between ${c.roles.join(' and ')}`);
  if (has(champ, 'core')) p.core.length ? add(-2.5, `Second core next to ${p.core[0]}: they fight over the same gold`)
    : add(0.8 + 1.6 * late, 'Gives the team its one core');
  if (c.peak === 3 && !p.late.length) add(0.8 + 1.6 * late, 'Late-game insurance');
  if (has(champ, 'engage') && !p.engage.length) add(0.6 + 1.6 * late, 'Adds the missing engage');
  if (has(champ, 'front') && !p.front.length) add(0.6 + 1.6 * late, 'Adds the missing frontline');
  if (mine.length >= 2) {
    if (!p[c.dmg.toLowerCase()]) add(0.8 + 1.2 * late, `First ${c.dmg} damage, breaks single-resist stacking`);
    else if (mine.length >= 3 && !p[c.dmg === 'AD' ? 'ap' : 'ad']) add(-2, `Team stays all ${c.dmg}`);
  }

  const dive = theirs.filter(t => has(t.champ, 'dive')).length;
  const tanks = theirs.filter(t => has(t.champ, 'tank'));
  if (dive >= 2 && (has(champ, 'antidash') || has(champ, 'peel'))) add(1.4, `Protects against ${dive} divers`);
  if (dive >= 2 && has(champ, 'still')) add(-1.4, `Immobile into ${dive} divers`);
  if (tanks.length && has(champ, 'antitank')) add(Math.min(2.4, 1.2 * tanks.length), `Shreds ${tanks.map(t => t.champ).join(' and ')}`);

  const pw = patchWhy(st, champ); if (pw) why.push(pw);
  return finish(champ, role, why);
}

export function scoreBan(st, team, champ) {
  const c = CHAMPS[champ], enemy = other(team);
  const role = roleFor(st, enemy, champ);
  if (st.gone.has(champ) || !role) return null; // never waste a ban on a filled role
  const why = [], add = (pts, text) => { if (pts) why.push({ pts, text }); };
  const bans = PRO_BANS[champ] || [0, 0];
  const banCount = st.step <= 5 ? bans[0] : bans[0] + bans[1];
  const picked = PRO_PICKS[champ]?.[role] || 0;
  why.push({ pts: banCount, text: `Banned ${banCount}x${st.step <= 5 ? ' early' : ''} in the last ${PRO_GAMES} LEC and LCS games` });
  why.push({ pts: picked, text: `Picked ${picked}x as ${role} in the last ${PRO_GAMES} LEC and LCS games` });
  st.picks[team].forEach(p => {
    const hit = (COUNTERS[p.champ] || []).find(x => x.by === champ);
    if (hit) add(3 * SRC_WEIGHT[hit.src], `Protects your ${p.champ}`);
  });
  if (inPool(st, enemy, champ, role)) add(1.6, `Comfort pick for their ${role} player`);
  const missing = plan(st, enemy);
  if (missing.count >= 3 && !missing.engage.length && has(champ, 'engage')) add(1, 'They still need engage');
  if (missing.count >= 3 && !missing.late.length && c.peak === 3) add(1, 'They still need late game');
  const pw = patchWhy(st, champ); if (pw) why.push(pw);
  return finish(champ, role, why);
}

function finish(champ, role, why) {
  why.sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts));
  return { champ, role, why, score: why.reduce((s, w) => s + w.pts, 0) };
}

export function rank(st) {
  if (st.done) return [];
  const f = st.turn.type === 'pick' ? scorePick : scoreBan;
  const normal = Object.keys(CHAMPS).map(n => f(st, st.turn.team, n)).filter(Boolean)
    .sort((a, b) => b.score - a.score || a.champ.localeCompare(b.champ));
  if (st.turn.type !== 'ban' || st.step > 5 || !st.you || st.turn.team === st.you) return normal;

  const repeats = repeatBans(st.games, st.g, st.turn.team, st.locked, 5,
    st.patch?.bans?.length ? st.patch.bans : undefined);
  const byName = new Map(normal.map(row => [row.champ, row]));
  const guesses = repeats.rows
    .map((row, i) => ({ ...row, guess: i + 1, ranked: byName.get(row.champ) }))
    .filter(row => row.ranked)
    .map(row => {
      const text = row.used
        ? `Banned early in ${row.used} of ${row.of} games of this series`
        : 'On the patch ban list';
      return {
        ...row.ranked,
        guess: row.guess,
        why: [{ pts: 0, guess: row.guess, text }, ...row.ranked.why],
      };
    });
  const guessed = new Set(guesses.map(row => row.champ));
  return [...guesses, ...normal.filter(row => !guessed.has(row.champ))];
}

// One call, never a list. The gap to second place says how firm it is.
export function decide(st) {
  const list = rank(st);
  if (!list.length) return null;
  const gap = list.length > 1 ? list[0].score - list[1].score : 9;
  return { ...list[0], gap, firm: gap >= 5 ? 'Clear call' : gap >= 2 ? 'Lean' : 'Coin flip', next: list.slice(1, 4) };
}

// Holes the enemy can still use against you.
export function exposed(st, team) {
  return st.picks[team].flatMap(p => openAnswers(st, p.champ, other(team)).map(x => ({ mine: p.champ, by: x.by, src: x.src })));
}

// Opponent habits, using only games already played (no peeking ahead).
export function habits(games, g, team) {
  const count = {}, sum = games.slice(0, g).filter(x => x.actions.length === ORDER.length);
  sum.forEach((game, i) => game.actions.forEach((a, k) => {
    if (!a.champ || a.team !== team || a.type !== 'ban') return;
    const row = (count[a.champ] ||= { champ: a.champ, n: 0, early: 0, last: 0 });
    row.n++; row.last = i + 1; if (k < 6) row.early++;
  }));
  return { games: sum.length, rows: Object.values(count).sort((a, b) => b.n - a.n || b.last - a.last) };
}

// Repeat-ban rule, backtested walk-forward on GRID data (tools/analyze.py):
// bans the opponent already used early in this series first, then the patch
// list. Found 66% of Game 2 early bans in 5 guesses vs 52% for the patch
// list alone (2026, LEC+LCS); 61% vs 48% in Games 3-5. Same pattern in 2025.
export const REPEAT_BAN_EVIDENCE = {
  g2: { rule: 66, base: 52, bans: 786 }, g35: { rule: 61, base: 48, bans: 585 },
  note: 'Five guesses, LEC and LCS 2026. Same pattern in 2025. Game 1 uses the patch list only.',
};

// Early-ban rates from the last 60 regular-season games in the GRID data,
// which ends 12 October, before the Worlds patch. Not patch 26.20 rates.
export const PATCH_BAN_LIST = ['Cassiopeia', 'Nocturne', 'Vi', 'Olaf', 'Lee Sin', 'Ryze'];
const patchRank = champ => {
  const i = PATCH_BAN_LIST.indexOf(champ);
  return i === -1 ? -CHAMPS[champ].prio : PATCH_BAN_LIST.length - i;
};

export function repeatBans(games, g, team, locked = {}, size = 5, patchList = PATCH_BAN_LIST) {
  const before = games.slice(0, g).filter(x => x.actions.length === ORDER.length);
  const used = {};
  before.forEach(game => game.actions.slice(0, 6).forEach(a => {
    if (a.team === team && a.type === 'ban') used[a.champ] = (used[a.champ] || 0) + 1;
  }));
  const gone = new Set(Object.keys(locked));
  // Only series memory and the patch list may be suggested. When both run
  // out, show fewer than five names instead of inventing filler.
  const names = Object.keys(CHAMPS).filter(n => !gone.has(n) && (used[n] || patchList.includes(n)));
  const rankOf = c => { const i = patchList.indexOf(c); return i === -1 ? -CHAMPS[c].prio : patchList.length - i; };
  const ranked = names.sort((a, b) =>
    (used[b] || 0) - (used[a] || 0) || rankOf(b) - rankOf(a) || a.localeCompare(b));
  return {
    games: before.length,
    rows: ranked.slice(0, size).map(champ => ({
      champ, used: used[champ] || 0, of: before.length,
      why: used[champ] ? `${used[champ]} of ${before.length} games` : 'Patch list',
    })),
  };
}

export function poolLeft(locked) {
  return ROLES.map(role => {
    const all = Object.values(CHAMPS).filter(c => c.roles.includes(role));
    return { role, total: all.length, left: all.filter(c => !locked[c.name]).length };
  });
}

export const loadSeries = () => SERIES.games.map(game => ({ first: game.first, winner: game.winner, actions: realActions(game) }));

// --- Game plan -------------------------------------------------------------
// A plan never changes scores or the main call. It only lists, per role,
// what the plan needs, whether the drafted champion fits, and up to three
// champions that can still be picked, ordered by the existing pick score.

// Which patch input applies: the coach's own if they entered (or cleared)
// one, otherwise the shipped default for a new series. The demo was played
// on patch 26.20, so the default never applies there.
export function effectivePatch(patch, demo, fallback = DEFAULT_PATCH) {
  if (patch !== undefined) return patch;
  return demo ? null : fallback;
}

export const midTypesOf = champ =>
  Object.entries(MID_TYPES).filter(([, t]) => t.champs.includes(champ)).map(([k]) => k);

const championsWith = (role, predicate) => Object.values(CHAMPS)
  .filter(champ => champ.roles.includes(role) && predicate(champ))
  .map(champ => champ.name);
const roleType = (role, label, predicate) => ({ label, champs: championsWith(role, predicate) });
const tagged = (champ, tag) => champ.tags.includes(tag);

export const ROLE_TYPES = {
  top: {
    tank: roleType('top', 'Tank', c => tagged(c, 'tank')),
    dive: roleType('top', 'Dive', c => tagged(c, 'dive')),
    late: roleType('top', 'Late carry', c => c.peak === 3 && !tagged(c, 'tank')),
  },
  jungle: {
    engage: roleType('jungle', 'Engage', c => tagged(c, 'dive') && tagged(c, 'engage')),
    tank: roleType('jungle', 'Tank', c => tagged(c, 'tank')),
    late: roleType('jungle', 'Late carry', c => c.peak === 3 && !tagged(c, 'tank')),
  },
  bot: {
    core: roleType('bot', 'Late core', c => tagged(c, 'core') && c.peak === 3),
    poke: roleType('bot', 'Poke', c => tagged(c, 'poke')),
    dive: roleType('bot', 'Dive', c => tagged(c, 'dive')),
  },
  support: {
    engage: roleType('support', 'Engage', c => tagged(c, 'engage') && tagged(c, 'front')),
    peel: roleType('support', 'Peel', c => tagged(c, 'peel')),
    pick: roleType('support', 'Pick', c => tagged(c, 'pick')),
  },
};

export const MID_TYPE_NOTES = {
  sacrifice: 'Needs a second carry to finish the fight.',
  long: 'Needs a frontline and peel.',
  late: 'Needs a safe early game.',
  poke: 'Needs protection from hard engage.',
};

const PLAN_MID_TYPES = {
  dive: ['flex', 'burst', 'sacrifice'],
  late: ['scaling', 'late', 'area', 'long', 'poke'],
};

// task: what the role must do. fits: does a champion meet the plan need?
const PLAN_NEEDS = {
  dive: {
    top: { task: 'Dive with the team', fits: n => has(n, 'dive') },
    jungle: { task: 'Dive and engage', fits: n => has(n, 'dive') && has(n, 'engage') },
    mid: { task: 'In-and-out, burst, or sacrifice mid', fits: n => midTypesOf(n).some(t => PLAN_MID_TYPES.dive.includes(t)) },
    bot: { task: 'Dive in with the team', fits: n => has(n, 'dive') },
    support: { task: 'Engage and frontline', fits: n => has(n, 'engage') && has(n, 'front') },
  },
  late: {
    top: { task: 'Tank', fits: n => has(n, 'tank') },
    jungle: { task: 'Tank', fits: n => has(n, 'tank') },
    mid: { task: 'Scaling, late, area, long-fight, or poke mid', fits: n => midTypesOf(n).some(t => PLAN_MID_TYPES.late.includes(t)) },
    bot: { task: 'Late-game core', fits: n => has(n, 'core') && CHAMPS[n].peak === 3 },
    support: { task: 'Peel for the core', fits: n => has(n, 'peel') },
  },
};

export function gamePlan(st, team, planName, midType = 'any', roleTypes = {}) {
  const needs = PLAN_NEEDS[planName];
  if (!needs) return [];
  return ROLES.map(role => {
    const need = needs[role];
    const pickedName = st.picks[team].map(p => p.champ).find(n => st.roles[team][n] === role) || null;
    const type = roleTypes?.[role] ?? (role === 'mid' ? midType : 'any');
    const types = role === 'mid' ? MID_TYPES : ROLE_TYPES[role];
    const task = type === 'any' ? need.task : types[type]?.label ?? need.task;
    const fits = n => type !== 'any'
      ? types[type]?.champs.includes(n) ?? false
      : need.fits(n);
    const suggestions = Object.keys(CHAMPS)
      .filter(n => CHAMPS[n].roles.includes(role) && !st.gone.has(n) && fits(n))
      .map(n => scorePick(st, team, n))
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.champ.localeCompare(b.champ))
      .slice(0, 3)
      .map(x => x.champ);
    return {
      role, task, suggestions,
      picked: pickedName ? { champ: pickedName, fits: fits(pickedName) } : null,
    };
  });
}

export function seriesBrief(state, you) {
  const { games, g, plan: planName = 'none' } = state;
  const them = other(you), locked = lockedBefore(games, g);
  const bans = repeatBans(games, g, them, locked, 5, state.patchBans?.length ? state.patchBans : undefined);
  const left = poolLeft(locked);
  const rows = gamePlan(state, you, planName, state.midType ?? 'any', state.roleTypes ?? {});
  const teamName = team => state.names?.[team] || TEAMS[team]?.name || team;
  const lines = [
    `One Call brief: ${teamName(you)} vs ${teamName(them)}, before Game ${g + 1}`,
    `First pick: ${teamName(games[g].first)}`,
    '',
    `Bans ${teamName(them)} are likely to ${bans.games ? 'repeat' : 'use in Game 1'}:`,
    ...bans.rows.map((row, i) => `${i + 1}. ${row.champ} (${row.why.toLowerCase()})`),
    '',
    `Fearless has locked ${Object.keys(locked).length} champions.`,
    `Left per role: ${left.map(row => `${row.role} ${row.left}`).join(', ')}.`,
  ];
  if (rows.length) {
    const labels = { dive: 'Dive', late: 'Late game' };
    lines.push('', `Game plan: ${labels[planName] || planName}`,
      ...rows.map(row => `${row.role[0].toUpperCase()}${row.role.slice(1)}: ${row.task}. Still pickable: ${row.suggestions.join(', ') || 'None'}`));
  }
  lines.push('', 'The ban list was tested on Worlds 2026. Everything else is a reference. Staff and players decide.');
  return lines.join('\n');
}

// --- Map squares -----------------------------------------------------------
// Columns A-H left to right, rows 1-8 bottom to top. Squares are stored as if
// our base is A1. flip() mirrors along the river: it gives the same square seen
// from the other base. Top stays top, and Baron and Dragon keep their squares.
export function flip(square) {
  const col = 'ABCDEFGH'.indexOf(square[0]), row = Number(square[1]) - 1;
  return `${'ABCDEFGH'[7 - row]}${8 - col}`;
}

export const MAP_DEFAULTS = {
  dive: { label: 'Target', main: ['C8', 'E5', 'H3'], wards: ['D7', 'E6', 'G4'], objectives: [['C6', 'Baron'], ['F3', 'Dragon']] },
  late: { label: 'Danger', main: ['A6', 'D4', 'F1'], wards: ['B6', 'E4', 'F2'], objectives: [['C6', 'Baron'], ['F3', 'Dragon']] },
};
