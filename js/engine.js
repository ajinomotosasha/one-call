// Draft engine: pure functions, no DOM, so every rule can be tested.
import { CHAMPS, COUNTERS, DEFAULT_PATCH, RARE_ROLES, ROLES, SACRIFICE, SERIES, TEAMS } from './data.js';
import { PRO_BANS, PRO_GAMES, PRO_PICKS } from './pro-picks.js';
import { CLASSES } from './classes.js';
import { PHASE_WARDS } from './map-wards.js';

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

const isRare = (champ, role) => !!RARE_ROLES[champ]?.includes(role);

// Best legal role assignment for a set of picks, or null when they cannot fit five roles. Rare roles come last.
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
      walk(i + 1, used, cost + rank + (!p.role && isRare(p.champ, role) ? 100 : 0), out);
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
  // Going back to an earlier game: a champion picked in a later game cannot be picked here too. It can still be banned.
  const later = {};
  if (ORDER[step]?.type === 'pick') games.slice(g + 1).forEach((x, i) => x.actions.forEach(a => {
    if (a.type === 'pick' && !locked[a.champ]) { later[a.champ] ??= g + i + 2; gone.add(a.champ); }
  }));
  const picks = { C9: [], KC: [] }, bans = { C9: [], KC: [] };
  actions.forEach(a => (a.type === 'pick' ? picks : bans)[a.team].push(a));
  const roles = { C9: assignRoles(picks.C9) || {}, KC: assignRoles(picks.KC) || {} };
  const openRoles = t => ROLES.filter(r => !Object.values(roles[t]).includes(r));
  return { game, actions, step, done: step >= ORDER.length, locked, later, gone, picks, bans, roles, openRoles, pools, you, games, g,
    turn: step < ORDER.length ? { team: teamAt(game.first, step), type: ORDER[step].type } : null };
}

// Can this team still fit the champion into a free role? A flex pick already
// drafted (Ziggs bot/mid) must move aside: try every role for the new champion
// and reassign the rest, instead of locking earlier picks to their first role.
// Roles come back with the ones that have to be stretched: a pick in a role pros almost never play it in.
const roleFit = (st, team, champ) => {
  const mine = st.picks[team], roles = CHAMPS[champ].roles;
  let best = null;
  for (const role of roles) {
    const all = assignRoles([...mine, { champ, role }], true);
    if (!all) continue;
    const rare = Object.keys(all).filter(n => isRare(n, all[n]) && !mine.some(p => p.champ === n && (p.role || st.roles[team][n] === all[n])));
    if (!best || rare.length < best.rare.length) best = { role, all, rare };
  }
  if (best) return best;
  if (assignRoles(mine, true)) return null;
  const role = roles.find(r => st.openRoles(team).includes(r));
  return role ? { role, all: {}, rare: isRare(champ, role) ? [champ] : [] } : null;
};
const roleFor = (st, team, champ) => roleFit(st, team, champ)?.role || null;

// Why a champion cannot be picked now, in plain words for the picker.
export function unavailableReason(st, team, champ) {
  if (st.locked[champ]) return `used G${st.locked[champ]}`;
  if (st.later?.[champ]) return `used G${st.later[champ]}`;
  if (st.gone.has(champ)) return 'taken';
  if (st.done) return '';
  const roles = CHAMPS[champ].roles;
  if (!roleFor(st, team, champ)) return `${roles.join('/')} already filled`;
  return '';
}
// Can the move at this index be changed to another champion? Empty text means yes, otherwise the reason.
export function whyNotChange(st, index, champ) {
  const move = st.actions[index];
  if (champ === move.champ) return 'no change';
  if (st.locked[champ]) return `used G${st.locked[champ]}`;
  if (st.actions.some((a, i) => i !== index && a.champ === champ)) return 'taken';
  if (move.type !== 'pick') return '';
  const later = st.games.findIndex((x, i) => i > st.g && x.actions.some(a => a.type === 'pick' && a.champ === champ));
  if (later >= 0) return `used G${later + 1}`;
  return '';
}
const openAnswers = (st, champ, enemy) => (COUNTERS[champ] || [])
  .filter(c => !st.gone.has(c.by) && c.by !== champ && roleFit(st, enemy, c.by)?.rare.length === 0);
const inPool = (st, team, champ, role) => (st.pools[team][role] || []).includes(champ);

// What a draft has, from the official classes and labels. Facts, not warnings: nothing here is called missing.
export function plan(st, team) {
  const names = st.picks[team].map(p => p.champ);
  const find = f => names.filter(n => f(CHAMPS[n]));
  const ad = find(c => c.dmg === 'AD').length;
  return {
    anchor: names[0] || null, hyper: find(isHyper), engage: find(isEngage), solid: find(isSolid),
    marksman: find(c => isClass(c, 'Marksman')),
    ad, ap: names.length - ad, count: names.length,
  };
}


export function patchWhy(st, champ) {
  const p = st.patch; if (!p) return null;
  if (p.buffed?.includes(champ)) return { pts: 1, text: `Buffed in ${p.name}` };
  if (p.nerfed?.includes(champ)) return { pts: -1, text: `Nerfed in ${p.name}` };
  if (p.adjusted?.includes(champ)) return { pts: 0, text: `Adjusted in ${p.name}` };
  return null;
}

export function scorePick(st, team, champ) {
  const c = CHAMPS[champ], enemy = other(team), mine = st.picks[team], theirs = st.picks[enemy];
  const fit = roleFit(st, team, champ), role = fit?.role;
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
    if (open.length) add(-Math.min(3, open.length * 1.1), `Leaves ${open.map(x => x.by).join(', ')} open as ${open.length > 1 ? 'answers' : 'an answer'}`);
  }

  const flex = c.roles.filter(r => !isRare(champ, r));
  if (!mine.length) add((flex.length - 1) * 0.7, `First pick can flex between ${flex.slice(0, -1).join(', ')} and ${flex.at(-1)}`);
  if (isHyper(c)) p.hyper.length ? add(-2.5, `Second hypercarry next to ${p.hyper[0]}`) : add(0.8 + 1.6 * late, 'Adds a hypercarry');
  if (isEngage(c) && !p.engage.length) add(0.6 + 1.6 * late, 'Adds an initiator or diver');
  if (isSolid(c) && !p.solid.length) add(0.6 + 1.6 * late, 'Adds a tank or bruiser');
  if (mine.length >= 2) {
    if (!p[c.dmg.toLowerCase()]) add(0.8 + 1.2 * late, `First ${c.dmg} damage, breaks single-resist stacking`);
    else if (mine.length >= 3 && !p[c.dmg === 'AD' ? 'ap' : 'ad']) add(-2, `Team stays all ${c.dmg}`);
  }

  const dive = theirs.filter(t => isDiver(CHAMPS[t.champ])).length;
  const tanks = theirs.filter(t => isTank(CHAMPS[t.champ]));
  if (dive >= 2 && (has(champ, 'antidash') || isGuard(c))) add(1.4, `Protects against ${dive} divers`);
  if (dive >= 2 && !isMobile(c) && !isSolid(c) && !isGuard(c) && rated(c, 'mobility') === 1) add(-1.4, `Low mobility into ${dive} divers`);
  if (tanks.length && has(champ, 'antitank')) add(Math.min(2.4, 1.2 * tanks.length), `Shreds ${tanks.map(t => t.champ).join(' and ')}`);

  const pw = patchWhy(st, champ); if (pw) why.push(pw);
  return finish(champ, role, why, fit);
}

export function scoreBan(st, team, champ) {
  const c = CHAMPS[champ], enemy = other(team);
  const fit = roleFit(st, enemy, champ), role = fit?.role;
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
  if (missing.count >= 3 && !missing.engage.length && isEngage(c)) add(1, 'They have no initiator or diver yet');
  if (missing.count >= 3 && !missing.hyper.length && isHyper(c)) add(1, 'They have no hypercarry yet');
  const pw = patchWhy(st, champ); if (pw) why.push(pw);
  return finish(champ, role, why, fit);
}

function finish(champ, role, why, { all, rare }) {
  why.sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts));
  if (rare.length) why.unshift({ pts: 0, text: `Only fits with ${rare.map(n => `${n} in ${all[n] || role}`).join(' and ')}, which pros rarely play` });
  return { champ, role, why, score: why.reduce((s, w) => s + w.pts, 0), rare: rare.length };
}

export function rank(st) {
  if (st.done) return [];
  const f = st.turn.type === 'pick' ? scorePick : scoreBan;
  const normal = Object.keys(CHAMPS).map(n => f(st, st.turn.team, n)).filter(Boolean)
    .sort((a, b) => a.rare - b.rare || b.score - a.score || a.champ.localeCompare(b.champ));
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
// which ends 13 October 2026 (UTC), before the Worlds patch. Not patch 26.20 rates.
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
// the drafted champion with its types, or up to three champions that can
// still be picked, ordered by the existing pick score.

// Which patch input applies: the coach's own if they entered (or cleared)
// one, otherwise the shipped default for a new series. The demo was played
// on patch 26.20, so the default never applies there.
export function effectivePatch(patch, demo, fallback = DEFAULT_PATCH) {
  if (patch !== undefined) return patch;
  return demo ? null : fallback;
}

export const midTypesOf = champ =>
  Object.entries(MID_TYPES).filter(([, t]) => t.champs.includes(champ)).map(([k]) => k);


// Types are rules over official facts (js/classes.js): Riot's classes, role tags, client labels and ratings, and attack range.
// The scores use the same rules. Only Sacrifice, a mid who trades with the enemy core, is a list made by a coach.
const isClass = (c, ...names) => CLASSES[c.name].classes.some(x => names.includes(x));
const rated = (c, what) => CLASSES[c.name].ratings[['damage', 'toughness', 'control', 'mobility', 'utility'].indexOf(what)];
const MAGES = ['Burst', 'Battlemage', 'Artillery'];
const isTank = c => isClass(c, 'Vanguard', 'Warden') || CLASSES[c.name].riot[0] === 'Tank';
const isBruiser = c => !isTank(c) && !isClass(c, ...MAGES) && CLASSES[c.name].riot.includes('Fighter')
  && rated(c, 'toughness') >= 2 && (!isClass(c, 'Skirmisher') || isClass(c, 'Diver', 'Juggernaut'));
const isLabel = (c, ...labels) => CLASSES[c.name].tags.some(t => labels.includes(t)); // Riot's own labels in the game client
const isDiver = c => isClass(c, 'Diver') || isLabel(c, 'Dive') || (!isTank(c) && isClass(c, 'Assassin', 'Skirmisher') && rated(c, 'mobility') >= 2);
const isRanged = c => isClass(c, 'Marksman', ...MAGES) || CLASSES[c.name].range >= 300
  || (isClass(c, 'Specialist') && rated(c, 'damage') === 3 && rated(c, 'toughness') === 1);
const isControl = c => rated(c, 'control') === 3 || isLabel(c, 'Crowd Control');
const isMobile = c => rated(c, 'mobility') === 3 || isLabel(c, 'Mobile');
const isHyper = c => isLabel(c, 'Hypercarry');
const isInitiator = c => isClass(c, 'Vanguard') || isLabel(c, 'Initiator');
const isSolid = c => isTank(c) || isBruiser(c);
const isEngage = c => isInitiator(c) || isClass(c, 'Diver') || isLabel(c, 'Dive');
const isGuard = c => isClass(c, 'Enchanter', 'Warden') || isLabel(c, 'Ally Protection');

const championsWith = (role, predicate) => Object.values(CHAMPS).filter(c => c.roles.includes(role) && predicate(c)).map(c => c.name);
const classText = name => `Class: ${CLASSES[name].classes.join(', ')}`;
const roleType = (role, label, predicate) => ({ label, champs: championsWith(role, predicate) });
export const ROLE_TYPES = {
  top: {
    tank: roleType('top', 'Tank', isTank),
    bruiser: roleType('top', 'Bruiser', isBruiser),
    duelist: roleType('top', 'Duelist', c => isClass(c, 'Skirmisher') || isLabel(c, 'Duelist')),
    dive: roleType('top', 'Dive', isDiver),
    control: roleType('top', 'Crowd control', isControl),
    ranged: roleType('top', 'Mage or ranged', isRanged),
    hyper: roleType('top', 'Hypercarry', isHyper),
  },
  jungle: {
    dive: roleType('jungle', 'Dive', isDiver),
    control: roleType('jungle', 'Crowd control', isControl),
    tank: roleType('jungle', 'Tank', isTank),
    bruiser: roleType('jungle', 'Bruiser', isBruiser),
    assassin: roleType('jungle', 'Assassin', c => isClass(c, 'Assassin')),
    duelist: roleType('jungle', 'Duelist', c => isClass(c, 'Skirmisher') || isLabel(c, 'Duelist')),
    ranged: roleType('jungle', 'Mage or ranged', isRanged),
    hyper: roleType('jungle', 'Hypercarry', isHyper),
  },
  bot: {
    hyper: roleType('bot', 'Hypercarry', isHyper),
    attack: roleType('bot', 'Auto-attack', c => isLabel(c, 'Auto-attack')),
    burst: roleType('bot', 'Burst', c => isLabel(c, 'Burst')),
    mobile: roleType('bot', 'High mobility', isMobile),
    long: roleType('bot', 'Long range', c => isLabel(c, 'Long Range') || isClass(c, 'Artillery') || CLASSES[c.name].range >= 600),
    area: roleType('bot', 'Area damage', c => isLabel(c, 'AoE')),
    control: roleType('bot', 'Crowd control', isControl),
    utility: roleType('bot', 'Helps the team', c => rated(c, 'utility') >= 2 || isGuard(c)),
    mage: roleType('bot', 'Mage', c => CLASSES[c.name].riot[0] === 'Mage'),
  },
  support: {
    engage: roleType('support', 'Initiator', isInitiator),
    pick: roleType('support', 'Catcher', c => isClass(c, 'Catcher')),
    peel: roleType('support', 'Ally protection', isGuard),
    control: roleType('support', 'Crowd control', isControl),
    mage: roleType('support', 'Mage', c => CLASSES[c.name].riot[0] === 'Mage'),
    fighter: roleType('support', 'Fighter or assassin', c => isClass(c, 'Diver', 'Juggernaut', 'Assassin')),
  },
};

export const MID_TYPES = {
  flex: roleType('mid', 'In and out', isMobile),
  burst: roleType('mid', 'Burst', c => isClass(c, 'Burst', 'Assassin') || isLabel(c, 'Burst')),
  sacrifice: { label: 'Sacrifice', champs: SACRIFICE },
  hyper: roleType('mid', 'Hypercarry', isHyper),
  steady: roleType('mid', 'Sustained damage', c => isLabel(c, 'Sustained Damage')),
  area: roleType('mid', 'Area damage', c => isLabel(c, 'AoE')),
  long: roleType('mid', 'Long fight', c => isClass(c, 'Battlemage', 'Skirmisher', 'Juggernaut') || isLabel(c, 'Battlecaster')),
  poke: roleType('mid', 'Poke', c => isClass(c, 'Artillery') || isLabel(c, 'Long Range')),
  control: roleType('mid', 'Crowd control', isControl),
};
const typesFor = role => role === 'mid' ? MID_TYPES : ROLE_TYPES[role];
// What is this champion in this role? Labels only.
export const typesOf = (champ, role) => Object.values(typesFor(role)).filter(t => t.champs.includes(champ)).map(t => t.label);

export const MID_TYPE_NOTES = {
  sacrifice: 'Needs a second carry to finish the fight.',
  long: 'Needs a frontline and peel.',
  hyper: 'Needs a safe early game.',
  poke: 'Needs protection from hard engage.',
};

const PLAN_MID_TYPES = {
  dive: ['flex', 'burst', 'sacrifice'],
  late: ['hyper', 'steady', 'area', 'long', 'poke'],
};

// task: what the role must do. fits: does a champion meet the plan need?
const inType = (role, key, n) => ROLE_TYPES[role][key].champs.includes(n);
const PLAN_NEEDS = {
  dive: {
    top: { task: 'Dive with the team', fits: n => inType('top', 'dive', n) },
    jungle: { task: 'Dive or crowd control', fits: n => inType('jungle', 'dive', n) || inType('jungle', 'control', n) },
    mid: { task: 'In-and-out, burst, or sacrifice mid', fits: n => midTypesOf(n).some(t => PLAN_MID_TYPES.dive.includes(t)) },
    bot: { task: 'High mobility, to follow the dive', fits: n => inType('bot', 'mobile', n) },
    support: { task: 'Initiator or catcher with crowd control', fits: n => inType('support', 'control', n) && (inType('support', 'engage', n) || inType('support', 'pick', n)) },
  },
  late: {
    top: { task: 'Tank or hypercarry', fits: n => inType('top', 'tank', n) || inType('top', 'hyper', n) },
    jungle: { task: 'Tank or hypercarry', fits: n => inType('jungle', 'tank', n) || inType('jungle', 'hyper', n) },
    mid: { task: 'Hypercarry, sustained or area damage, long-fight, or poke mid', fits: n => midTypesOf(n).some(t => PLAN_MID_TYPES.late.includes(t)) },
    bot: { task: 'Hypercarry or auto-attack carry', fits: n => inType('bot', 'hyper', n) || inType('bot', 'attack', n) },
    support: { task: 'Protect the carry', fits: n => inType('support', 'peel', n) },
  },
};

// How many of the picks so far fit each plan, and the plan that fits best. A tie names no plan, and neither do one or
// two picks: in 196 Worlds 2026 drafts the plan read from one pick turned into the other one 21% of the time, from three 8%.
export const PLAN_PICKS = 3;
export function autoPlan(st, team) {
  const names = st.picks[team].map(p => p.champ), fit = plan => names.filter(n => PLAN_NEEDS[plan][st.roles[team][n]]?.fits(n)).length;
  const dive = fit('dive'), late = fit('late');
  return { dive, late, picks: names.length, plan: names.length < PLAN_PICKS || dive === late ? 'none' : dive > late ? 'dive' : 'late' };
}

// A role that is already picked shows that champion and its types. An open role shows who is still pickable:
// for the plan, for the type the coach asks for, or simply the best left when there is no plan.
export function gamePlan(st, team, planName, midType = 'any', roleTypes = {}) {
  const needs = PLAN_NEEDS[planName];
  return ROLES.map(role => {
    const need = needs?.[role], types = typesFor(role);
    const champ = st.picks[team].map(p => p.champ).find(n => st.roles[team][n] === role);
    if (champ) { const list = typesOf(champ, role);
      return { role, task: need?.task ?? '', suggestions: [], picked: { champ, fits: !!need?.fits(champ), types: list.length ? list : [classText(champ)] } }; }
    const asked = roleTypes?.[role] ?? (role === 'mid' ? midType : 'any'), type = types[asked];
    const fits = n => type ? type.champs.includes(n) : need ? need.fits(n) : true;
    const suggestions = Object.keys(CHAMPS)
      .filter(n => CHAMPS[n].roles.includes(role) && !st.gone.has(n) && fits(n))
      .map(n => scorePick(st, team, n))
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.champ.localeCompare(b.champ))
      .slice(0, 3)
      .map(x => x.champ);
    return { role, task: type?.label ?? need?.task ?? '', suggestions, picked: null };
  });
}

export function seriesBrief(state, you) {
  const { games, g, plan: planName = 'none' } = state;
  const them = other(you), locked = lockedBefore(games, g);
  const bans = repeatBans(games, g, them, locked, 5, state.patchBans?.length ? state.patchBans : undefined);
  const left = poolLeft(locked);
  const rows = PLAN_NEEDS[planName] ? gamePlan(state, you, planName, state.midType ?? 'any', state.roleTypes ?? {}) : [];
  const teamName = team => state.names?.[team] || TEAMS[team]?.name || team;
  const lines = [
    `One Call brief: ${teamName(you)} vs ${teamName(them)}, before Game ${g + 1}`,
    `First pick: ${teamName(games[g].first)}`,
    '',
    `Bans ${teamName(them)} are likely to ${bans.games ? 'repeat' : `use in Game ${g + 1}`}:`,
    ...bans.rows.map((row, i) => `${i + 1}. ${row.champ} (${row.why.toLowerCase().replace(/^1 of 1 games$/, '1 of 1 game')})`),
    '',
    `Fearless has locked ${Object.keys(locked).length} champions.`,
    `Left per role: ${left.map(row => `${row.role} ${row.left}`).join(', ')}.`,
  ];
  if (rows.length) {
    const labels = { dive: 'Dive', late: 'Play for late game' };
    lines.push('', `Game plan: ${labels[planName] || planName}`,
      ...rows.map(row => `${row.role[0].toUpperCase()}${row.role.slice(1)}: ${row.task}. ${row.picked ? `Picked: ${row.picked.champ}` : `Still pickable: ${row.suggestions.join(', ') || 'None'}`}`));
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

// Three phases, and two ways to play each one.
// Red squares: where LEC and LCS teams caught a lone opponent in that phase (js/map-phases.js).
// Early: the top square of each lane. Mid: both side lanes and both river corners. Late: no square
// stands out, so there are none. Defend shows the same squares from the other side.
// Ward squares: where pros put Control Wards when 1,500+ gold ahead (attack) or behind (defend),
// from js/map-wards.js. Counts of what pros did, not proof that it wins.
const OBJECTIVES = [['C6', 'Baron'], ['F3', 'Dragon']];
const phase = (key, label, minutes, targets) => ({
  label, minutes,
  attack: { label: 'Target', main: targets, wards: PHASE_WARDS[key].attack.top, objectives: OBJECTIVES },
  defend: { label: 'Danger', main: targets.map(flip), wards: PHASE_WARDS[key].defend.top, objectives: OBJECTIVES },
});
export const MAP_PHASES = {
  early: phase('early', 'Early game', 'before minute 14', ['C8', 'E5', 'H3']),
  mid: phase('mid', 'Mid game', 'from minute 14 to 25', ['C8', 'H3', 'B7', 'G2']),
  late: phase('late', 'Late game', 'after minute 25', []),
};

// How many of the phase's catches happened on these squares?
export function catchShare(catches, squares, stance) {
  const seen = squares.map(sq => stance === 'defend' ? flip(sq) : sq);
  const n = seen.reduce((sum, sq) => sum + (catches.squares[sq] || 0), 0);
  return { n, total: catches.total, percent: Math.round(100 * n / catches.total) };
}
