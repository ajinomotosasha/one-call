// Written by tools/catches.py. Counts only, no raw GRID data.
// A1 is the corner of the team's own base, H8 the enemy base. Lanes keep their side for both teams.
// LEC and LCS 2026, before minute 25.
export const LEAGUE = {"games": 452, "made": 1273, "madeTop": [["C8", 150], ["E5", 116], ["H3", 113], ["B7", 85], ["B8", 85]], "caught": 1273, "caughtTop": [["A6", 150], ["D4", 116], ["F1", 113], ["A7", 85], ["B7", 85]]};

export const TEAM_REFERENCE = {
  "Cloud9 Kia": {"games": 78, "made": 124, "madeTop": [["C8", 18], ["E5", 16], ["B8", 13], ["H3", 11], ["H2", 7]], "caught": 95, "caughtTop": [["F1", 13], ["B7", 11], ["D4", 11], ["A6", 8], ["A7", 5]]},
  "Karmine Corp": {"games": 73, "made": 114, "madeTop": [["C8", 12], ["B7", 9], ["H3", 9], ["E5", 8], ["B8", 6]], "caught": 97, "caughtTop": [["A6", 16], ["B7", 9], ["D4", 7], ["F1", 6], ["G1", 6]]},
  "LYON": {"games": 61, "made": 83, "madeTop": [["C8", 12], ["H3", 8], ["B7", 7], ["B8", 7], ["E5", 5]], "caught": 93, "caughtTop": [["A6", 19], ["D4", 12], ["F1", 8], ["A7", 6], ["B7", 5]]},
  "G2 Esports": {"games": 58, "made": 108, "madeTop": [["C8", 11], ["H3", 11], ["H2", 8], ["E5", 7], ["H4", 7]], "caught": 70, "caughtTop": [["F1", 10], ["A6", 7], ["B8", 6], ["B7", 4], ["D4", 4]]},
  "Team Liquid Alienware": {"games": 57, "made": 80, "madeTop": [["C8", 12], ["E5", 9], ["H3", 7], ["A7", 5], ["B7", 4]], "caught": 60, "caughtTop": [["A7", 8], ["A6", 6], ["D4", 5], ["F1", 5], ["B7", 4]]},
  "Movistar KOI": {"games": 54, "made": 86, "madeTop": [["E5", 8], ["B8", 6], ["C8", 6], ["H3", 6], ["D5", 5]], "caught": 88, "caughtTop": [["D4", 12], ["A6", 11], ["A7", 7], ["B7", 5], ["F1", 5]]},
  "Disguised": {"games": 48, "made": 56, "madeTop": [["E5", 7], ["C8", 6], ["H3", 4], ["B8", 3], ["H5", 3]], "caught": 67, "caughtTop": [["B7", 8], ["A6", 5], ["D4", 5], ["B8", 4], ["F1", 4]]},
  "FlyQuest": {"games": 47, "made": 55, "madeTop": [["E5", 9], ["B7", 7], ["B8", 5], ["C8", 4], ["H2", 4]], "caught": 62, "caughtTop": [["A6", 10], ["F1", 10], ["D4", 6], ["G1", 5], ["A7", 4]]},
  "GIANTX": {"games": 47, "made": 68, "madeTop": [["C8", 11], ["B8", 8], ["A7", 5], ["B7", 5], ["E5", 5]], "caught": 65, "caughtTop": [["F1", 9], ["A6", 7], ["D4", 7], ["A7", 5], ["B7", 5]]},
  "Team Vitality": {"games": 46, "made": 74, "madeTop": [["C8", 10], ["E5", 9], ["B7", 7], ["H3", 6], ["B8", 5]], "caught": 80, "caughtTop": [["A6", 11], ["B7", 6], ["A5", 5], ["D4", 5], ["E1", 5]]},
  "Natus Vincere": {"games": 45, "made": 66, "madeTop": [["C8", 10], ["B7", 7], ["H3", 4], ["B8", 3], ["E5", 3]], "caught": 53, "caughtTop": [["A6", 7], ["D4", 5], ["A7", 3], ["B7", 3], ["B8", 3]]},
  "Sentinels": {"games": 43, "made": 61, "madeTop": [["H3", 12], ["E5", 7], ["C8", 6], ["B7", 4], ["A7", 3]], "caught": 54, "caughtTop": [["A6", 10], ["D4", 8], ["A7", 5], ["F1", 5], ["B7", 3]]},
  "Fnatic": {"games": 38, "made": 50, "madeTop": [["A7", 6], ["C8", 5], ["H3", 5], ["B7", 4], ["A6", 3]], "caught": 40, "caughtTop": [["A6", 5], ["A7", 5], ["E1", 3], ["F1", 3], ["B7", 2]]},
  "Shifters": {"games": 33, "made": 40, "madeTop": [["H3", 6], ["C8", 4], ["B8", 3], ["H2", 3], ["A7", 2]], "caught": 48, "caughtTop": [["D4", 5], ["A7", 4], ["F1", 4], ["B7", 3], ["H4", 3]]},
  "SK Gaming": {"games": 32, "made": 42, "madeTop": [["E5", 7], ["C8", 5], ["H3", 4], ["B8", 3], ["E4", 3]], "caught": 69, "caughtTop": [["A7", 9], ["F1", 5], ["B8", 4], ["D5", 4], ["A6", 3]]},
  "Team Heretics": {"games": 32, "made": 29, "madeTop": [["B8", 4], ["A7", 3], ["C8", 3], ["B7", 2], ["F3", 2]], "caught": 48, "caughtTop": [["A6", 7], ["F1", 5], ["B7", 4], ["D4", 4], ["A7", 3]]},
  "Shopify Rebellion": {"games": 30, "made": 38, "madeTop": [["H3", 5], ["E5", 4], ["B7", 3], ["C8", 3], ["H2", 3]], "caught": 53, "caughtTop": [["D4", 6], ["A6", 5], ["A7", 5], ["B6", 3], ["B7", 3]]},
  "Dignitas": {"games": 27, "made": 31, "madeTop": [["C8", 7], ["E5", 5], ["F2", 3], ["H3", 3], ["B7", 2]], "caught": 44, "caughtTop": [["D4", 8], ["F1", 6], ["A6", 5], ["G1", 3], ["G2", 3]]},
};
