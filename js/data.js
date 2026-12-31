// Champion ratings are STARTER VALUES written by hand for patch 26.20. Full 173-champion list checked against Riot Data Dragon 16.24.1; added champions carry priority 1 until match data rates them.
// Swap them for GRID / patch data before real use: this is the only file to edit.
// Row: name | roles (main first) | damage | power peak 1 early 2 mid 3 late | tags | priority 1-3
const ROWS = `
Ambessa|top|AD|2|dive|3
Rumble|top,jungle,mid|AP|2|clear|3
Gnar|top|AD|2|engage,front|2
Jayce|top,mid|AD|1|poke|2
Camille|top|AD|3|dive,engage|2
Kled|top|AD|1|dive,engage|1
Olaf|top,jungle|AD|1|dive,front|1
Renekton|top,mid|AD|1|dive,front|2
Zaahen|top,jungle|AD|3|dive,front|2
K'Sante|top|AD|2|engage,front,tank|3
Kennen|top|AP|2|engage|2
Jax|top,jungle|AD|3|dive|2
Vayne|top,bot|AD|3|core,antitank|2
Sion|top|AD|3|engage,front,tank|1
Ornn|top|AP|3|engage,front,tank|2
Gwen|top,jungle|AP|3|antitank|2
Aatrox|top|AD|2|dive,front|2
Yorick|top|AD|2|clear|1
Malphite|top|AP|2|engage,front,tank|1
Irelia|top,mid|AD|2|dive|1
Aurora|mid,top|AP|2|pick|2
Lee Sin|jungle|AD|1|dive,engage|2
Xin Zhao|jungle|AD|1|dive,engage,front|2
Vi|jungle|AD|2|dive,engage,front|3
Wukong|jungle,top|AD|2|engage,front|2
Naafiri|jungle,mid|AD|2|dive|2
Jarvan IV|jungle|AD|2|dive,engage,front|3
Qiyana|jungle,mid|AD|2|dive,engage|3
Sejuani|jungle|AP|2|engage,front,tank|2
Trundle|jungle,top|AD|2|front,antitank|2
Lillia|jungle|AP|3|engage|2
Nocturne|jungle,top|AD|2|dive,engage|3
Skarner|jungle,top|AD|2|engage,front,tank|2
Pantheon|jungle,support,top|AD|1|dive,engage|2
Maokai|jungle,support|AP|2|engage,front,tank|2
Poppy|jungle,support,top|AD|2|antidash,front,peel|2
Kindred|jungle|AD|3|core|1
Kha'Zix|jungle|AD|2|dive,pick|1
Ivern|jungle|AP|2|peel|1
Nidalee|jungle|AP|1|poke|1
Viego|jungle|AD|2|dive|1
Syndra|mid|AP|3|pick,still|2
Locke|mid|AP|2|dive|3
Cassiopeia|mid,bot|AP|3|core,antidash,antitank,still|2
Akali|mid,top|AP|2|dive|2
Anivia|mid|AP|3|clear,still|1
Annie|mid|AP|2|engage,still|2
Orianna|mid|AP|3|engage,clear,still|3
Sylas|mid|AP|2|dive|2
Ahri|mid|AP|2|pick|2
Yone|mid,top|AD|3|core,dive,engage|2
Viktor|mid|AP|3|clear,still|3
LeBlanc|mid|AP|1|pick|1
Galio|mid|AP|2|engage,front,peel|2
Lissandra|mid|AP|2|engage|1
Ryze|mid|AP|3|core,clear|2
Taliyah|mid,jungle|AP|2|antidash,clear,pick|2
Twisted Fate|mid|AP|2|pick|1
Azir|mid|AP|3|core,clear|2
Zoe|mid|AP|2|poke|1
Katarina|mid|AP|2|dive|1
Vex|mid|AP|2|antidash,clear|1
Hwei|mid|AP|3|clear,poke,still|1
Miss Fortune|bot|AD|2|still|2
Ezreal|bot|AD|2|poke|3
Varus|bot|AD|2|poke,engage,still|3
Kalista|bot|AD|1|dive|3
Lucian|bot|AD|1|poke|2
Jhin|bot|AD|2|pick,still|2
Xayah|bot|AD|3|core,peel|2
Yunara|bot|AD|3|core|3
Kai'Sa|bot|AD|3|core,dive|2
Ziggs|bot,mid|AP|3|clear,poke,still|2
Caitlyn|bot|AD|3|core,poke|3
Aphelios|bot|AD|3|core,still|2
Draven|bot|AD|1|core|1
Smolder|bot|AD|3|core,poke|1
Kog'Maw|bot|AD|3|core,antitank,still|1
Ashe|bot|AD|2|engage,still|2
Corki|bot,mid|AD|3|poke,clear|2
Jinx|bot|AD|3|core,clear,still|2
Sivir|bot|AD|3|clear|2
Tristana|bot,mid|AD|3|core|1
Zeri|bot|AD|3|core|1
Nautilus|support|AP|2|engage,front,tank|3
Karma|support,mid|AP|1|poke,peel|3
Vel'Koz|support,mid|AP|2|poke,still|1
Renata Glasc|support|AP|2|peel|2
Nami|support|AP|2|peel|2
Alistar|support|AP|2|engage,front,tank,peel|2
Rakan|support|AP|2|engage,peel|2
Lulu|support|AP|3|peel|3
Rell|support|AP|2|engage,front,tank|2
Shen|support,top|AD|2|front,tank,peel|1
Seraphine|support,bot,mid|AP|3|clear,peel,engage|3
Leona|support|AP|2|engage,front,tank|2
Bard|support|AP|2|pick,engage|2
Milio|support|AP|3|peel|2
Neeko|support,mid|AP|2|engage|2
Braum|support|AD|2|front,tank,peel|2
Thresh|support|AP|2|pick,peel,engage|1
Akshan|mid,bot|AD|2|dive|1
Amumu|jungle,support|AP|2|engage,front,tank|1
Aurelion Sol|mid|AP|3|core,clear,still|1
Bel'Veth|jungle|AD|3|core,dive|1
Blitzcrank|support|AP|1|pick,engage|1
Brand|support,jungle|AP|2|poke|1
Briar|jungle|AD|2|dive,engage|1
Cho'Gath|top,mid|AP|3|front,tank,engage|1
Darius|top|AD|1|front|1
Diana|jungle,mid|AP|2|dive,engage|1
Dr. Mundo|top,jungle|AD|3|front,tank|1
Ekko|jungle,mid|AP|2|dive,pick|1
Elise|jungle|AP|1|pick,dive|1
Evelynn|jungle|AP|2|pick,dive|1
Fiddlesticks|jungle,support|AP|2|engage|1
Fiora|top|AD|3|dive|1
Fizz|mid|AP|2|dive,pick|1
Gangplank|top|AD|3|poke,clear|1
Garen|top|AD|2|front|1
Gragas|top,jungle|AP|2|engage,peel,front|1
Graves|jungle|AD|2|dive|1
Hecarim|jungle|AD|2|dive,engage,front|1
Heimerdinger|bot,top|AP|2|poke,clear,still|1
Illaoi|top|AD|2|front|1
Janna|support|AP|2|peel|1
Karthus|jungle,bot|AP|3|core,clear,still|1
Kassadin|mid|AP|3|dive|1
Kayle|top|AP|3|core,peel|1
Kayn|jungle|AD|2|dive|1
Lux|support,mid|AP|2|pick,poke,still|1
Malzahar|mid|AP|3|clear,pick,still|1
Master Yi|jungle|AD|3|core,dive|1
Mel|mid,support|AP|3|poke,still|1
Mordekaiser|top,jungle|AP|2|front,dive|1
Morgana|support,mid|AP|2|pick,peel|1
Nasus|top|AD|3|front|1
Nilah|bot|AD|3|core,dive|1
Nunu & Willump|jungle|AP|1|engage,front,tank|1
Pyke|support|AD|1|pick,engage|1
Quinn|top|AD|1|poke,pick|1
Rammus|jungle|AD|2|engage,front,tank|1
Rek'Sai|jungle|AD|1|dive,engage|1
Rengar|jungle,top|AD|1|pick,dive|1
Riven|top|AD|2|dive|1
Samira|bot|AD|2|core,dive|1
Senna|support,bot|AD|3|poke,peel|1
Sett|top,support|AD|1|engage,front|1
Shaco|jungle,support|AD|1|pick|1
Shyvana|jungle,top|AP|3|front,engage|1
Singed|top|AP|2|front|1
Sona|support|AP|3|peel,engage|1
Soraka|support|AP|2|peel|1
Swain|support,mid,bot|AP|3|front,engage|1
Tahm Kench|support,top|AP|2|front,tank,peel|1
Talon|mid,jungle|AD|1|pick,dive|1
Taric|support|AP|2|peel,front|1
Teemo|top|AP|2|poke|1
Tryndamere|top|AD|3|dive|1
Twitch|bot|AD|3|core|1
Udyr|jungle,top|AD|2|front,engage|1
Urgot|top|AD|2|front|1
Veigar|mid,bot|AP|3|pick,still|1
Vladimir|mid,top|AP|3|core|1
Volibear|jungle,top|AD|1|dive,engage,front|1
Warwick|jungle,top|AD|2|pick,engage,front|1
Xerath|support,mid|AP|3|poke,still|1
Yasuo|mid,bot|AD|3|core,dive|1
Yuumi|support|AP|3|peel|1
Zac|jungle,top|AP|2|engage,front,tank|1
Zed|mid|AD|1|pick,dive|1
Zilean|support,mid|AP|3|peel,pick|1
Zyra|support,jungle|AP|2|poke,engage|1
`;

export const ROLES = ['top', 'jungle', 'mid', 'bot', 'support'];

export const CHAMPS = Object.fromEntries(ROWS.trim().split('\n').map(line => {
  const [name, roles, dmg, peak, tags, prio] = line.split('|');
  return [name, { name, roles: roles.split(','), dmg, peak: +peak, tags: tags.split(','), prio: +prio }];
}));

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
  C9: { name: 'Cloud9', players: { top: 'Thanatos', jungle: 'Blaber', mid: 'Loki', bot: 'Tactical', support: 'Vulcan' } },
  KC: { name: 'Karmine Corp', players: { top: 'Canna', jungle: 'Yike', mid: 'kyeahoo', bot: 'Caliste', support: 'Busio' } },
};

// Seed pools: only comfort picks named on the broadcast. Edit them in the app.
export const POOLS = {
  C9: { top: [], jungle: [], mid: ['Locke', 'Sylas', 'Akali', 'Yone'], bot: [], support: ['Alistar'] },
  KC: { top: ['Ambessa'], jungle: [], mid: ['Anivia'], bot: [], support: ['Nami', "Vel'Koz"] },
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

// Mid types for the Game plan. One champion may have at most two types.
export const MID_TYPES = {
  flex: { label: 'In and out', champs: ['Ahri', 'Akali', 'Aurora', 'Ekko', 'Fizz', 'Kassadin', 'Katarina', 'LeBlanc', 'Locke', 'Yone', 'Zed'] },
  burst: { label: 'Burst', champs: ['Annie', 'Fizz', 'LeBlanc', 'Locke', 'Lux', 'Qiyana', 'Syndra', 'Talon', 'Veigar', 'Vex', 'Zed', 'Zoe'] },
  sacrifice: { label: 'Sacrifice', champs: ['Diana', 'Galio', 'Lissandra', 'Malzahar', 'Naafiri', 'Qiyana', 'Renekton', 'Sylas'] },
  scaling: { label: 'Scaling', champs: ['Azir', 'Cassiopeia', 'Corki', 'Hwei', 'Orianna', 'Ryze', 'Syndra', 'Viktor'] },
  late: { label: 'Late game', champs: ['Aurelion Sol', "Cho'Gath", 'Kassadin', 'Tristana', 'Veigar', 'Vladimir', 'Yasuo', 'Yone'] },
  area: { label: 'Area damage', champs: ['Anivia', 'Aurelion Sol', 'Galio', 'Hwei', 'Neeko', 'Orianna', 'Rumble', 'Seraphine', 'Swain', 'Taliyah', 'Viktor', 'Ziggs'] },
  long: { label: 'Long fight', champs: ['Azir', 'Cassiopeia', 'Irelia', 'Ryze', 'Swain', 'Sylas', 'Vladimir', 'Yasuo'] },
  poke: { label: 'Poke', champs: ['Jayce', 'Karma', 'Lux', 'Mel', "Vel'Koz", 'Xerath', 'Ziggs', 'Zoe'] },
};

// Patch input shipped with the app, e.g.
// { name: '27.1', buffed: [], nerfed: [], adjusted: [], bans: [] }
// Used for a new series only, never for the C9 vs KC demo (patch 26.20),
// and only until the coach enters their own patch input.
export const DEFAULT_PATCH = null;
