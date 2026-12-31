// Champion ratings are STARTER VALUES written by hand for patch 26.20.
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
