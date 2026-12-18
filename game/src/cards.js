// Card catalog for Emberfall Duels: four suits, each told apart by colour and
// shape, twenty-four original cards. A card is data only; engine.js owns rules.
//
// Suits:
//   ember  orange triangle — aggression, swift attackers and direct flame
//   tide   blue circle     — wards, healing and card draw
//   thorn  green diamond   — guards, thorns and growing the whole board
//   star   violet star     — fate, draw engines and the great eclipse dragon
//
// Keywords a creature may carry:
//   swift  may attack the turn it is played
//   guard  enemy creatures must attack this one before any other target
//   ward   the first damage it would take is prevented, then the ward breaks
//   leech  damage it deals also heals its hero
//   thorns an attacker that strikes it takes this much damage back
//   blast  deals this much damage to the enemy hero when played
//   draw   its hero draws this many cards when it is played
//   summon a token creature joins the board beside it when played

export const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff7a3c', deep: '#7a2d10', motto: 'Strike first, burn bright' },
  tide: { name: 'Tide', glyph: '●', color: '#3fa9f5', deep: '#123f63', motto: 'Bend, mend, outlast' },
  thorn: { name: 'Thorn', glyph: '◆', color: '#58c96b', deep: '#1c4d27', motto: 'Roots remember every wound' },
  star: { name: 'Star', glyph: '★', color: '#b78cff', deep: '#3d2466', motto: 'Fate is a card you keep' },
};

export const CARDS = [
  // ---- Ember: fast, fragile, furious -------------------------------------
  { id: 'cinder-imp', suit: 'ember', name: 'Cinder Imp', kind: 'creature', cost: 1, atk: 2, hp: 1,
    keywords: { swift: true }, art: 'imp', text: 'Swift. A spark with somewhere to be.' },
  { id: 'ash-hound', suit: 'ember', name: 'Ash Hound', kind: 'creature', cost: 2, atk: 3, hp: 2,
    keywords: {}, art: 'hound', text: 'It fetches only bad news.' },
  { id: 'forge-brute', suit: 'ember', name: 'Forge Brute', kind: 'creature', cost: 4, atk: 5, hp: 4,
    keywords: {}, art: 'brute', text: 'Hammered out of a fallen gate.' },
  { id: 'phoenix-herald', suit: 'ember', name: 'Phoenix Herald', kind: 'creature', cost: 6, atk: 6, hp: 5,
    keywords: { blast: 2 }, art: 'phoenix', text: 'Blast 2. Its arrival scorches the enemy hero.' },
  { id: 'kindling-bolt', suit: 'ember', name: 'Kindling Bolt', kind: 'spell', cost: 2, art: 'bolt',
    spell: { type: 'damage', amount: 3 }, text: 'Deal 3 damage to any creature or hero.' },
  { id: 'wildfire', suit: 'ember', name: 'Wildfire', kind: 'spell', cost: 5, art: 'wildfire',
    spell: { type: 'damageAllEnemyCreatures', amount: 2 }, text: 'Deal 2 damage to every enemy creature.' },

  // ---- Tide: wards, mending, deep water ----------------------------------
  { id: 'mist-sprite', suit: 'tide', name: 'Mist Sprite', kind: 'creature', cost: 1, atk: 1, hp: 3,
    keywords: { ward: true }, art: 'sprite', text: 'Ward. The first blow passes through fog.' },
  { id: 'tidecaller', suit: 'tide', name: 'Tidecaller', kind: 'creature', cost: 3, atk: 2, hp: 3,
    keywords: { draw: 1 }, art: 'caller', text: 'Draw a card when played.' },
  { id: 'river-serpent', suit: 'tide', name: 'River Serpent', kind: 'creature', cost: 3, atk: 3, hp: 4,
    keywords: { leech: true }, art: 'serpent', text: 'Leech. Its bite mends its hero.' },
  { id: 'deep-leviathan', suit: 'tide', name: 'Deep Leviathan', kind: 'creature', cost: 7, atk: 8, hp: 8,
    keywords: { guard: true }, art: 'leviathan', text: 'Guard. The harbour wall that swims.' },
  { id: 'renewing-rain', suit: 'tide', name: 'Renewing Rain', kind: 'spell', cost: 2, art: 'rain',
    spell: { type: 'healDraw', amount: 5 }, text: 'Heal your hero for 5. Draw a card.' },
  { id: 'undertow', suit: 'tide', name: 'Undertow', kind: 'spell', cost: 3, art: 'undertow',
    spell: { type: 'freeze', amount: 1 }, text: 'Freeze an enemy creature and deal 1 damage to it. Frozen creatures skip their next attack.' },

  // ---- Thorn: roots, guards, thorns --------------------------------------
  { id: 'bramble-cub', suit: 'thorn', name: 'Bramble Cub', kind: 'creature', cost: 1, atk: 1, hp: 2,
    keywords: { thorns: 1 }, art: 'cub', text: 'Thorns 1. Hug at your own risk.' },
  { id: 'seedling-keeper', suit: 'thorn', name: 'Seedling Keeper', kind: 'creature', cost: 2, atk: 2, hp: 2,
    keywords: { summon: { name: 'Sprout', atk: 1, hp: 1 } }, art: 'keeper', text: 'Summon a 1/1 Sprout when played.' },
  { id: 'vine-warden', suit: 'thorn', name: 'Vine Warden', kind: 'creature', cost: 3, atk: 2, hp: 6,
    keywords: { guard: true, thorns: 1 }, art: 'warden', text: 'Guard. Thorns 1.' },
  { id: 'thornback-elder', suit: 'thorn', name: 'Thornback Elder', kind: 'creature', cost: 5, atk: 4, hp: 7,
    keywords: { thorns: 2 }, art: 'elder', text: 'Thorns 2. Old bark, older grudges.' },
  { id: 'overgrowth', suit: 'thorn', name: 'Overgrowth', kind: 'spell', cost: 3, art: 'overgrowth',
    spell: { type: 'buffAll', amount: 2 }, text: 'Give every friendly creature +2/+2.' },
  { id: 'entangling-roots', suit: 'thorn', name: 'Entangling Roots', kind: 'spell', cost: 2, art: 'roots',
    spell: { type: 'freeze', amount: 0 }, text: 'Freeze an enemy creature. It skips its next attack.' },

  // ---- Star: fate and the eclipse ----------------------------------------
  { id: 'void-acolyte', suit: 'star', name: 'Void Acolyte', kind: 'creature', cost: 2, atk: 2, hp: 2,
    keywords: { draw: 1 }, art: 'acolyte', text: 'Draw a card when played.' },
  { id: 'astral-oracle', suit: 'star', name: 'Astral Oracle', kind: 'creature', cost: 3, atk: 1, hp: 4,
    keywords: { draw: 2 }, art: 'oracle', text: 'Draw 2 cards when played.' },
  { id: 'comet-rider', suit: 'star', name: 'Comet Rider', kind: 'creature', cost: 4, atk: 4, hp: 3,
    keywords: { swift: true }, art: 'comet', text: 'Swift. It arrives before its shadow.' },
  { id: 'eclipse-dragon', suit: 'star', name: 'Eclipse Dragon', kind: 'creature', cost: 8, atk: 9, hp: 7,
    keywords: { ward: true }, art: 'dragon', text: 'Ward. When it lands, the lamps go out.' },
  { id: 'fate-twist', suit: 'star', name: 'Fate Twist', kind: 'spell', cost: 2, art: 'fate',
    spell: { type: 'draw', amount: 2 }, text: 'Draw 2 cards.' },
  { id: 'starfall', suit: 'star', name: 'Starfall', kind: 'spell', cost: 4, art: 'starfall',
    spell: { type: 'damage', amount: 4 }, text: 'Deal 4 damage to any creature or hero.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]));

/** The 30-card duel deck: every card once, plus a second copy of the cheap
 *  openers so early turns always have a real choice. */
export function deckList() {
  const openers = ['cinder-imp', 'mist-sprite', 'bramble-cub', 'ash-hound', 'seedling-keeper', 'void-acolyte'];
  return [...CARDS.map((card) => card.id), ...openers];
}

/** Short keyword line shown on a creature card, e.g. "Guard · Thorns 1". */
export function keywordLine(card) {
  const k = card.keywords ?? {};
  const parts = [];
  if (k.swift) parts.push('Swift');
  if (k.guard) parts.push('Guard');
  if (k.ward) parts.push('Ward');
  if (k.leech) parts.push('Leech');
  if (k.thorns) parts.push(`Thorns ${k.thorns}`);
  if (k.blast) parts.push(`Blast ${k.blast}`);
  if (k.draw) parts.push(`Draw ${k.draw}`);
  if (k.summon) parts.push('Summon');
  return parts.join(' · ');
}
