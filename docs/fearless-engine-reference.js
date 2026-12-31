// Fearless Draft engine — patch-agnostic skeleton for Cloud9 Category 2 practice.
// Rules: 20-step pro draft (ban 3+3, pick 3+3, ban 2+2, pick 2+2).
// Hard Fearless: a champion PICKED in an earlier game is locked for BOTH
// teams for the rest of the series. Bans do NOT carry over.

export const DRAFT_ORDER = [
  // Phase 1 bans
  { type: "ban", side: "blue" }, { type: "ban", side: "red" },
  { type: "ban", side: "blue" }, { type: "ban", side: "red" },
  { type: "ban", side: "blue" }, { type: "ban", side: "red" },
  // Phase 1 picks: B1, R1 R2, B2 B3, R3
  { type: "pick", side: "blue" },
  { type: "pick", side: "red" }, { type: "pick", side: "red" },
  { type: "pick", side: "blue" }, { type: "pick", side: "blue" },
  { type: "pick", side: "red" },
  // Phase 2 bans (red opens)
  { type: "ban", side: "red" }, { type: "ban", side: "blue" },
  { type: "ban", side: "red" }, { type: "ban", side: "blue" },
  // Phase 2 picks: R4, B4 B5, R5 (counterpick)
  { type: "pick", side: "red" },
  { type: "pick", side: "blue" }, { type: "pick", side: "blue" },
  { type: "pick", side: "red" },
];

export class Series {
  constructor({ bestOf = 5, fearless = "hard" } = {}) {
    this.bestOf = bestOf;
    this.fearless = fearless; // "hard" | "soft" | "off"
    this.games = []; // finished games: { blue: {picks, bans}, red: {picks, bans}, winner }
    this.current = null;
    this.startGame();
  }

  startGame() {
    this.current = {
      step: 0,
      blue: { picks: [], bans: [] },
      red: { picks: [], bans: [] },
      winner: null,
    };
    return this.current;
  }

  // Champions locked by Fearless, with the game they were picked in.
  lockedChampions() {
    const locked = new Map(); // championId -> { game, side }
    if (this.fearless === "off") return locked;
    this.games.forEach((g, i) => {
      for (const side of ["blue", "red"]) {
        for (const champ of g[side].picks) locked.set(champ, { game: i + 1, side });
      }
    });
    return locked;
  }

  isAvailable(championId, side) {
    const g = this.current;
    if (!g || g.step >= DRAFT_ORDER.length) return { ok: false, reason: "draft selesai" };
    const used = [...g.blue.picks, ...g.red.picks, ...g.blue.bans, ...g.red.bans];
    if (used.includes(championId)) return { ok: false, reason: "sudah dipakai di game ini" };
    const lock = this.lockedChampions().get(championId);
    if (lock) {
      if (this.fearless === "hard") {
        return { ok: false, reason: `terkunci Fearless, dipakai game ${lock.game}` };
      }
      if (this.fearless === "soft" && lock.side === side) {
        return { ok: false, reason: `terkunci Soft Fearless buat tim ini, game ${lock.game}` };
      }
    }
    return { ok: true };
  }

  currentTurn() {
    const g = this.current;
    if (!g || g.step >= DRAFT_ORDER.length) return null;
    return { step: g.step + 1, ...DRAFT_ORDER[g.step] };
  }

  act(championId) {
    const turn = this.currentTurn();
    if (!turn) throw new Error("draft sudah selesai");
    const check = this.isAvailable(championId, turn.side);
    if (!check.ok) throw new Error(check.reason);
    this.current[turn.side][turn.type === "pick" ? "picks" : "bans"].push(championId);
    this.current.step += 1;
    return this.currentTurn();
  }

  finishGame(winner) {
    const g = this.current;
    if (g.step < DRAFT_ORDER.length) throw new Error("draft belum selesai");
    g.winner = winner;
    this.games.push(g);
    const wins = { blue: 0, red: 0 };
    for (const game of this.games) wins[game.winner] += 1;
    const needed = Math.floor(this.bestOf / 2) + 1;
    const seriesWinner = wins.blue >= needed ? "blue" : wins.red >= needed ? "red" : null;
    if (!seriesWinner) this.startGame();
    else this.current = null;
    return { wins, seriesWinner };
  }
}
