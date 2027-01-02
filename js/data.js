// All 173 champions, checked against Riot Data Dragon 16.24.1. Champion types are not here: they are rules over js/classes.js.
// Row: name | roles, most played by pros first | main damage | matchup notes of our own | priority 1-3, written by hand, only breaks ties in the repeat-ban list
const ROWS = `
Ambessa|top,jungle|AD||3
Rumble|top,jungle,mid|AP||3
Gnar|top|AD||2
Jayce|top,jungle,mid|AD||2
Camille|top|AD||2
Kled|top|AD||1
Olaf|top,jungle|AD||1
Renekton|top,mid|AD||2
Zaahen|jungle,top|AD||2
K'Sante|top|AD||3
Kennen|top|AP||2
Jax|top,jungle|AD||2
Vayne|top,bot|AD|antitank|2
Sion|top|AD||1
Ornn|top|AP||2
Gwen|top,jungle|AP|antitank|2
Aatrox|jungle,top|AD||2
Yorick|top|AD||1
Malphite|jungle,top|AP||1
Irelia|top,mid|AD||1
Aurora|mid,top|AP||2
Lee Sin|jungle|AD||2
Xin Zhao|jungle|AD||2
Vi|jungle|AD||3
Wukong|jungle,top|AD||2
Naafiri|jungle,mid|AD||2
Jarvan IV|jungle|AD||3
Qiyana|jungle,mid|AD||3
Sejuani|jungle|AP||2
Trundle|jungle,top|AD|antitank|2
Lillia|jungle|AP||2
Nocturne|jungle,top|AD||3
Skarner|jungle,top|AD||2
Pantheon|jungle,support,top|AD||2
Maokai|jungle,support|AP||2
Poppy|jungle,top,support|AD|antidash|2
Kindred|jungle|AD||1
Kha'Zix|jungle|AD||1
Ivern|jungle|AP||1
Nidalee|jungle|AP||1
Viego|jungle|AD||1
Syndra|mid|AP||2
Locke|mid|AP||3
Cassiopeia|mid,bot|AP|antidash,antitank|2
Akali|mid,top|AP||2
Anivia|mid,top,support|AP||1
Annie|mid|AP||2
Orianna|mid|AP||3
Sylas|mid|AP||2
Ahri|mid|AP||2
Yone|mid,top|AD||2
Viktor|mid,bot|AP||3
LeBlanc|mid|AP||1
Galio|mid,top|AP||2
Lissandra|mid|AP||1
Ryze|mid,top|AP||2
Taliyah|mid,jungle|AP|antidash|2
Twisted Fate|mid,top|AP||1
Azir|mid|AP||2
Zoe|mid|AP||1
Katarina|mid|AP||1
Vex|mid|AP|antidash|1
Hwei|mid|AP||1
Miss Fortune|bot|AD||2
Ezreal|bot|AD||3
Varus|bot,top|AD||3
Kalista|bot|AD||3
Lucian|bot|AD||2
Jhin|bot|AD||2
Xayah|bot|AD||2
Yunara|bot|AD||3
Kai'Sa|bot|AD||2
Ziggs|bot,mid|AP||2
Caitlyn|bot|AD||3
Aphelios|bot|AD||2
Draven|bot|AD||1
Smolder|bot|AD||1
Kog'Maw|bot|AD|antitank|1
Ashe|bot|AD||2
Corki|bot,mid|AD||2
Jinx|bot|AD||2
Sivir|bot|AD||2
Tristana|bot,mid|AD||1
Zeri|bot|AD||1
Nautilus|support|AP||3
Karma|support,mid|AP||3
Vel'Koz|support,mid|AP||1
Renata Glasc|support|AP||2
Nami|support|AP||2
Alistar|support|AP||2
Rakan|support|AP||2
Lulu|support|AP||3
Rell|support|AP||2
Shen|top,support,jungle|AD||1
Seraphine|support,bot,mid|AP||3
Leona|support|AP||2
Bard|support|AP||2
Milio|support|AP||2
Neeko|support,mid|AP||2
Braum|support|AD||2
Thresh|support|AP||1
Akshan|mid,bot|AD||1
Amumu|jungle,support|AP||1
Aurelion Sol|mid|AP||1
Bel'Veth|jungle|AD||1
Blitzcrank|support|AP||1
Brand|support,jungle|AP||1
Briar|jungle|AD||1
Cho'Gath|top,mid|AP||1
Darius|top|AD||1
Diana|jungle,mid|AP||1
Dr. Mundo|jungle,top|AD||1
Ekko|jungle,mid|AP||1
Elise|jungle,support|AP||1
Evelynn|jungle|AP||1
Fiddlesticks|jungle,support|AP||1
Fiora|top|AD||1
Fizz|mid|AP||1
Gangplank|top|AD||1
Garen|top|AD||1
Gragas|top,jungle|AP||1
Graves|jungle|AD||1
Hecarim|jungle|AD||1
Heimerdinger|bot,top|AP||1
Illaoi|top|AD||1
Janna|support|AP||1
Karthus|jungle,bot|AP||1
Kassadin|mid|AP||1
Kayle|top|AP||1
Kayn|jungle|AD||1
Lux|support,mid|AP||1
Malzahar|mid|AP||1
Master Yi|jungle|AD||1
Mel|mid,bot,support|AP||1
Mordekaiser|top,jungle|AP||1
Morgana|support,mid|AP||1
Nasus|top|AD||1
Nilah|bot|AD||1
Nunu & Willump|jungle|AP||1
Pyke|support|AD||1
Quinn|top|AD||1
Rammus|jungle|AD||1
Rek'Sai|top,jungle|AD||1
Rengar|jungle,top|AD||1
Riven|top|AD||1
Samira|bot|AD||1
Senna|bot,support|AD||1
Sett|top,support|AD||1
Shaco|jungle,support|AD||1
Shyvana|jungle,top|AP||1
Singed|top|AP||1
Sona|support|AP||1
Soraka|support|AP||1
Swain|support,mid,bot|AP||1
Tahm Kench|support,top|AP||1
Talon|mid,jungle|AD||1
Taric|support|AP||1
Teemo|top|AP||1
Tryndamere|top|AD||1
Twitch|bot|AD||1
Udyr|jungle,top|AD||1
Urgot|top|AD||1
Veigar|mid,bot|AP||1
Vladimir|mid,top|AP||1
Volibear|jungle,top|AD||1
Warwick|jungle,top|AD||1
Xerath|support,mid|AP||1
Yasuo|mid,bot,top|AD||1
Yuumi|support|AP||1
Zac|jungle,top|AP||1
Zed|mid|AD||1
Zilean|support,mid|AP||1
Zyra|support,jungle|AP||1
`;

export const ROLES = ['top', 'jungle', 'mid', 'bot', 'support'];

export const CHAMPS = Object.fromEntries(ROWS.trim().split('\n').map(line => {
  const [name, roles, dmg, tags, prio] = line.split('|');
  return [name, { name, roles: roles.split(','), dmg, tags: tags ? tags.split(',') : [], prio: +prio }];
}));

// Roles that pros played fewer than 3 times in the 452 LEC and LCS games of 2026, for champions they picked 10 times or more.
// The coach can still draft them there. A suggestion that needs one goes to the end of the list.
export const RARE_ROLES = {
  Rumble: ['jungle', 'mid'],
  Jayce: ['mid'],
  Renekton: ['mid'],
  Jax: ['jungle'],
  Vayne: ['bot'],
  Gwen: ['jungle'],
  Wukong: ['top'],
  Naafiri: ['mid'],
  Qiyana: ['mid'],
  Trundle: ['top'],
  Nocturne: ['top'],
  Skarner: ['top'],
  Pantheon: ['support', 'top'],
  Cassiopeia: ['bot'],
  Taliyah: ['jungle'],
  Corki: ['mid'],
  Karma: ['mid'],
  Seraphine: ['bot', 'mid'],
  Neeko: ['mid'],
  'Dr. Mundo': ['top'],
  Mel: ['support'],
  "Rek'Sai": ['jungle'],
  Senna: ['support'],
};

// Who answers whom. src: "cast" = said on the Caedrel co-stream of this series,
// "soloq" = Master+ win rates, "starter" = general matchup knowledge to verify.
const ANSWERS = `
Syndra<Locke:cast
Orianna<Locke:cast,Galio:cast
Sylas<Syndra:cast,Annie:cast,Akali:cast
Cassiopeia<Akali:cast,Viktor:cast,Orianna:cast
Qiyana<Lee Sin:cast,Vi:cast,Galio:cast
Jarvan IV<Lucian:cast,Naafiri:cast,Poppy:starter
Trundle<Ivern:cast,Lillia:cast
Renekton<Kennen:cast,Vayne:starter
Vi<Poppy:cast
Rell<Poppy:cast
Yone<Poppy:cast,Vex:starter
Kalista<Varus:cast
Renata Glasc<Vel'Koz:cast
Yunara<Ziggs:cast
Lucian<Jhin:cast
Nami<Alistar:cast,Bard:cast
Karma<Nautilus:cast
Ezreal<Kai'Sa:cast,Nautilus:cast
Lee Sin<Skarner:cast,Poppy:starter
Olaf<Jax:cast,Kled:cast,Trundle:cast
K'Sante<Trundle:cast,Vayne:starter,Gwen:starter
Rakan<Lulu:cast
Kindred<Kha'Zix:cast
Ivern<Kha'Zix:cast
Camille<Jayce:cast
Ahri<Lissandra:cast
Locke<Irelia:soloq,Zoe:soloq,Katarina:soloq,LeBlanc:soloq,Sylas:soloq
Ambessa<Poppy:starter
Naafiri<Poppy:starter
Akali<Galio:starter
Sion<Vayne:starter,Gwen:starter
Ornn<Vayne:starter,Gwen:starter
Xayah<Caitlyn:starter
Jinx<Nocturne:starter
Aphelios<Nocturne:starter
Ziggs<Nocturne:starter,Vi:starter
Anivia<Sylas:starter
Annie<Orianna:starter
`;
export const COUNTERS = Object.fromEntries(ANSWERS.trim().split('\n').map(line => {
  const [name, list] = line.split('<');
  return [name, list.split(',').map(x => { const [by, src] = x.split(':'); return { by, src }; })];
}));

export const TEAMS = {
  C9: { name: 'Cloud9' },
  KC: { name: 'Karmine Corp' },
};

// Worlds 2026 Play-In round 1, 15 Oct 2026, patch 26.20. Picks and bans: gol.gg.
// Order inside a double pick is not published, and Game 2 pick order comes from the broadcast.
export const SERIES = {
  title: 'Cloud9 vs Karmine Corp, Worlds 2026 Play-In',
  games: [
    { first: 'C9', winner: 'C9',
      bans: { C9: ['Seraphine', 'Nocturne', 'Qiyana', 'Jhin', 'Akali'], KC: ['Vi', "K'Sante", 'Skarner', 'Orianna', 'Sylas'] },
      picks: { C9: ['Karma:support', 'Ezreal:bot', 'Gnar:top', 'Locke:mid', 'Xin Zhao:jungle'], KC: ['Rumble:top', 'Lee Sin:jungle', 'Nautilus:support', 'Syndra:mid', 'Miss Fortune:bot'] } },
    { first: 'KC', winner: 'KC',
      bans: { C9: ['Seraphine', 'Caitlyn', 'Qiyana', 'Lucian', 'Rakan'], KC: ['Nocturne', "K'Sante", 'Lulu', 'Olaf', 'Jarvan IV'] },
      picks: { C9: ['Kalista:bot', 'Renata Glasc:support', 'Akali:mid', 'Wukong:jungle', 'Camille:top'], KC: ['Vi:jungle', 'Cassiopeia:mid', 'Jayce:top', 'Varus:bot', "Vel'Koz:support"] } },
    { first: 'C9', winner: 'C9',
      bans: { C9: ['Seraphine', 'Caitlyn', 'Viktor', 'Vayne', 'Sylas'], KC: ['Orianna', 'Lulu', 'Qiyana', "K'Sante", 'Aurora'] },
      picks: { C9: ['Jarvan IV:jungle', 'Jhin:bot', 'Alistar:support', 'Annie:mid', 'Olaf:top'], KC: ['Lucian:bot', 'Nami:support', 'Naafiri:jungle', 'Anivia:mid', 'Kled:top'] } },
    { first: 'KC', winner: 'KC',
      bans: { C9: ['Seraphine', 'Caitlyn', 'Viktor', 'Aphelios', 'Draven'], KC: ['Nocturne', "K'Sante", 'Pantheon', 'Vayne', 'Skarner'] },
      picks: { C9: ['Yunara:bot', 'Lulu:support', 'Sylas:mid', 'Zaahen:top', 'Sejuani:jungle'], KC: ['Qiyana:jungle', 'Orianna:mid', 'Renekton:top', 'Xayah:bot', 'Rakan:support'] } },
    { first: 'KC', winner: 'KC',
      bans: { C9: ['Seraphine', 'Caitlyn', 'Vayne', 'LeBlanc', "Kha'Zix"], KC: ['Nocturne', 'Maokai', 'Pantheon', 'Poppy', 'Kindred'] },
      picks: { C9: ["K'Sante:top", 'Ziggs:bot', 'Yone:mid', 'Shen:support', 'Lillia:jungle'], KC: ['Ambessa:top', "Kai'Sa:bot", 'Rell:support', 'Ahri:mid', 'Trundle:jungle'] } },
  ],
};

// A mid who goes in to trade with the enemy core. Our own idea, so this list is made by a coach.
export const SACRIFICE = ['Diana', 'Galio', 'Lissandra', 'Malzahar', 'Naafiri', 'Qiyana', 'Renekton', 'Sylas'];

// Patch input shipped with the app, e.g.
// { name: '27.1', buffed: [], nerfed: [], adjusted: [], bans: [] }
// Used for a new series only, never for the C9 vs KC demo (patch 26.20),
// and only until the coach enters their own patch input.
export const DEFAULT_PATCH = null;
