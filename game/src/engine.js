// The rules engine of Emberfall Duels. Pure state transitions, no DOM:
// main.js renders what this returns and ai.js decides the opponent's moves.
//
// A match: two heroes at 24 life, five cards in hand, four board slots each.
// Energy starts at 3 and grows by one each of your turns, up to 8. Playing a
// card of the same suit as the previous card you played this turn builds
// Resonance: a creature arrives with +1/+1 per chain step, a spell draws a
// card at chain 2 or more. Sequencing a hand is the heart of the game.

import { CARD_BY_ID, deckList } from './cards.js';
import { shuffle } from './random.js';

export const HERO_LIFE = 24;
export const BOARD_SLOTS = 4;
export const HAND_LIMIT = 8;
export const MAX_ENERGY = 8;

let uidCounter = 1;
export function nextUid() {
  return uidCounter++;
}

export function makeCreature(cardId, owner) {
  const card = CARD_BY_ID[cardId];
  return {
    uid: nextUid(),
    cardId,
    owner,
    name: card.name,
    suit: card.suit,
    art: card.art,
    atk: card.atk,
    hp: card.hp,
    maxHp: card.hp,
    keywords: { ...(card.keywords ?? {}) },
    wardUp: Boolean(card.keywords?.ward),
    frozen: false,
    summonedTurn: -1,
    attacksLeft: 0,
  };
}

function makeToken(spec, suit, art, owner) {
  return {
    uid: nextUid(),
    cardId: null,
    owner,
    name: spec.name,
    suit,
    art,
    atk: spec.atk,
    hp: spec.hp,
    maxHp: spec.hp,
    keywords: {},
    wardUp: false,
    frozen: false,
    summonedTurn: -1,
    attacksLeft: 0,
  };
}

function makeSide(name, title, rng, lifeBonus = 0) {
  return {
    name,
    title,
    life: HERO_LIFE + lifeBonus,
    maxLife: HERO_LIFE + lifeBonus,
    deck: shuffle(deckList(), rng),
    hand: [],
    board: [],
    energy: 0,
    maxEnergy: 2,
    fatigue: 0,
    lastSuit: null,
    chain: 0,
  };
}

export function createMatch(rng, difficulty = 'standard') {
  const enemyLife = difficulty === 'nightmare' ? 6 : difficulty === 'story' ? -4 : 0;
  const state = {
    turn: 0,
    active: 'player',
    phase: 'title',
    difficulty,
    player: makeSide('You', 'Lanternbearer of the Vale', rng),
    enemy: makeSide('The Ashen Courtier', 'Keeper of the Ninth Lantern', rng, enemyLife),
    log: [],
    stats: { damageDealt: 0, cardsPlayed: 0, bestChain: 0, creaturesSlain: 0 },
    winner: null,
    intent: null,
  };
  for (let i = 0; i < 5; i++) {
    drawCard(state, 'player', true);
    drawCard(state, 'enemy', true);
  }
  return state;
}

export function sideOf(state, who) {
  return who === 'player' ? state.player : state.enemy;
}

export function foeOf(who) {
  return who === 'player' ? 'enemy' : 'player';
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

/** Draw one card; an empty deck burns the hero for growing fatigue damage. */
export function drawCard(state, who, silent = false) {
  const side = sideOf(state, who);
  if (side.deck.length === 0) {
    side.fatigue += 1;
    damageHero(state, who, side.fatigue, 'fatigue');
    if (!silent) logLine(state, `${side.name} has no cards left — fatigue ${side.fatigue}.`);
    return null;
  }
  const cardId = side.deck.pop();
  if (side.hand.length >= HAND_LIMIT) {
    if (!silent) logLine(state, `${side.name}'s hand is full; a card burns away.`);
    return null;
  }
  side.hand.push(cardId);
  return cardId;
}

export function startTurn(state, who) {
  const side = sideOf(state, who);
  state.active = who;
  if (who === 'player') state.turn += 1;
  side.maxEnergy = Math.min(MAX_ENERGY, side.maxEnergy + 1);
  side.energy = side.maxEnergy;
  side.lastSuit = null;
  side.chain = 0;
  for (const creature of side.board) {
    creature.attacksLeft = creature.frozen ? 0 : 1;
    creature.frozen = false;
  }
  drawCard(state, who);
  logLine(state, who === 'player' ? `— Your turn ${state.turn} —` : `— The Courtier's turn —`);
}

export function canAfford(state, who, cardId) {
  return CARD_BY_ID[cardId].cost <= sideOf(state, who).energy;
}

export function spellNeedsTarget(card) {
  return card.kind === 'spell' && (card.spell.type === 'damage' || card.spell.type === 'freeze');
}

/** Legal targets for a targeted spell. Freeze only ever hits enemy creatures. */
export function spellTargets(state, who, card) {
  const foe = sideOf(state, foeOf(who));
  if (card.spell.type === 'freeze') return foe.board.map((c) => ({ kind: 'creature', uid: c.uid, owner: foeOf(who) }));
  const targets = [
    { kind: 'hero', owner: 'player' },
    { kind: 'hero', owner: 'enemy' },
  ];
  for (const c of state.player.board) targets.push({ kind: 'creature', uid: c.uid, owner: 'player' });
  for (const c of state.enemy.board) targets.push({ kind: 'creature', uid: c.uid, owner: 'enemy' });
  return targets;
}

export function findCreature(state, uid) {
  return state.player.board.find((c) => c.uid === uid) ?? state.enemy.board.find((c) => c.uid === uid) ?? null;
}

/**
 * Play a card from hand. `target` is {kind:'hero'|'creature', owner, uid?}
 * for targeted spells. Returns a list of event objects the UI animates:
 * {type:'summon'|'damage'|'heal'|'draw'|'freeze'|'buff'|'chain', ...}.
 */
export function playCard(state, who, handIndex, target = null) {
  const side = sideOf(state, who);
  const cardId = side.hand[handIndex];
  const card = CARD_BY_ID[cardId];
  const events = [];
  if (!card || card.cost > side.energy) return events;
  if (card.kind === 'creature' && side.board.length >= BOARD_SLOTS) return events;

  side.hand.splice(handIndex, 1);
  side.energy -= card.cost;
  if (who === 'player') state.stats.cardsPlayed += 1;

  // Resonance: same suit as the previous card played this turn.
  side.chain = side.lastSuit === card.suit ? side.chain + 1 : 1;
  side.lastSuit = card.suit;
  if (who === 'player') state.stats.bestChain = Math.max(state.stats.bestChain, side.chain);
  const resonance = side.chain - 1;
  if (resonance > 0) events.push({ type: 'chain', who, chain: side.chain, suit: card.suit });

  logLine(state, `${side.name} plays ${card.name}${resonance > 0 ? ` (Resonance ×${side.chain})` : ''}.`);

  if (card.kind === 'creature') {
    const creature = makeCreature(cardId, who);
    creature.summonedTurn = state.turn;
    creature.attacksLeft = creature.keywords.swift ? 1 : 0;
    if (resonance > 0) {
      creature.atk += resonance;
      creature.hp += resonance;
      creature.maxHp += resonance;
    }
    side.board.push(creature);
    events.push({ type: 'summon', uid: creature.uid, who });
    if (creature.keywords.blast) {
      damageHero(state, foeOf(who), creature.keywords.blast, card.name);
      events.push({ type: 'damage', target: { kind: 'hero', owner: foeOf(who) }, amount: creature.keywords.blast });
    }
    if (creature.keywords.draw) {
      for (let i = 0; i < creature.keywords.draw; i++) drawCard(state, who);
      events.push({ type: 'draw', who, count: creature.keywords.draw });
    }
    if (creature.keywords.summon && side.board.length < BOARD_SLOTS) {
      const token = makeToken(creature.keywords.summon, card.suit, 'sprout', who);
      token.summonedTurn = state.turn;
      side.board.push(token);
      events.push({ type: 'summon', uid: token.uid, who });
    }
  } else {
    events.push(...resolveSpell(state, who, card, target));
    if (resonance >= 1) {
      drawCard(state, who);
      events.push({ type: 'draw', who, count: 1 });
      logLine(state, `Resonance draws ${side.name} a card.`);
    }
  }
  sweepDead(state, events);
  checkWinner(state);
  return events;
}

function resolveSpell(state, who, card, target) {
  const events = [];
  const side = sideOf(state, who);
  const foe = sideOf(state, foeOf(who));
  const spell = card.spell;
  if (spell.type === 'damage' && target) {
    if (target.kind === 'hero') {
      damageHero(state, target.owner, spell.amount, card.name);
    } else {
      const creature = findCreature(state, target.uid);
      if (creature) damageCreature(state, creature, spell.amount, events);
    }
    events.push({ type: 'damage', target, amount: spell.amount });
  } else if (spell.type === 'damageAllEnemyCreatures') {
    for (const creature of [...foe.board]) {
      damageCreature(state, creature, spell.amount, events);
      events.push({ type: 'damage', target: { kind: 'creature', uid: creature.uid, owner: foeOf(who) }, amount: spell.amount });
    }
  } else if (spell.type === 'healDraw') {
    const healed = Math.min(spell.amount, side.maxLife - side.life);
    side.life += healed;
    drawCard(state, who);
    events.push({ type: 'heal', who, amount: healed }, { type: 'draw', who, count: 1 });
  } else if (spell.type === 'draw') {
    for (let i = 0; i < spell.amount; i++) drawCard(state, who);
    events.push({ type: 'draw', who, count: spell.amount });
  } else if (spell.type === 'buffAll') {
    for (const creature of side.board) {
      creature.atk += spell.amount;
      creature.hp += spell.amount;
      creature.maxHp += spell.amount;
      events.push({ type: 'buff', uid: creature.uid, amount: spell.amount });
    }
  } else if (spell.type === 'freeze' && target) {
    const creature = findCreature(state, target.uid);
    if (creature) {
      creature.frozen = true;
      creature.attacksLeft = 0;
      if (spell.amount > 0) damageCreature(state, creature, spell.amount, events);
      events.push({ type: 'freeze', uid: creature.uid });
      logLine(state, `${creature.name} is frozen solid.`);
    }
  }
  return events;
}

export function damageHero(state, who, amount, source = '') {
  const side = sideOf(state, who);
  side.life -= amount;
  if (who === 'enemy') state.stats.damageDealt += amount;
  if (source) logLine(state, `${side.name} takes ${amount} damage${source !== 'fatigue' ? ` from ${source}` : ''}.`);
  checkWinner(state);
}

/** Damage a creature, honouring ward. Deaths are swept by sweepDead. */
export function damageCreature(state, creature, amount, events = []) {
  if (amount <= 0) return;
  if (creature.wardUp) {
    creature.wardUp = false;
    events.push({ type: 'wardBreak', uid: creature.uid });
    logLine(state, `${creature.name}'s ward shatters and absorbs the blow.`);
    return;
  }
  creature.hp -= amount;
}

/** Legal attack targets for a creature: guards first, else anything hostile. */
export function attackTargets(state, who) {
  const foe = sideOf(state, foeOf(who));
  const guards = foe.board.filter((c) => c.keywords.guard);
  if (guards.length > 0) return guards.map((c) => ({ kind: 'creature', uid: c.uid, owner: foeOf(who) }));
  return [
    { kind: 'hero', owner: foeOf(who) },
    ...foe.board.map((c) => ({ kind: 'creature', uid: c.uid, owner: foeOf(who) })),
  ];
}

/** One creature attacks a target. Both sides of a creature clash deal damage. */
export function attack(state, who, attackerUid, target) {
  const events = [];
  const attacker = findCreature(state, attackerUid);
  if (!attacker || attacker.owner !== who || attacker.attacksLeft <= 0) return events;
  attacker.attacksLeft -= 1;

  if (target.kind === 'hero') {
    damageHero(state, target.owner, attacker.atk, attacker.name);
    events.push({ type: 'damage', target, amount: attacker.atk });
    if (attacker.keywords.leech) healHero(state, who, attacker.atk, events);
  } else {
    const defender = findCreature(state, target.uid);
    if (!defender) return events;
    logLine(state, `${attacker.name} strikes ${defender.name}.`);
    const dealt = defender.wardUp ? 0 : attacker.atk;
    damageCreature(state, defender, attacker.atk, events);
    events.push({ type: 'damage', target, amount: attacker.atk });
    if (attacker.keywords.leech && dealt > 0) healHero(state, who, dealt, events);
    // The defender strikes back, and thorns bite on top.
    damageCreature(state, attacker, defender.atk, events);
    if (defender.keywords.thorns) {
      damageCreature(state, attacker, defender.keywords.thorns, events);
      events.push({ type: 'thorns', uid: attacker.uid, amount: defender.keywords.thorns });
    }
  }
  sweepDead(state, events);
  checkWinner(state);
  return events;
}

function healHero(state, who, amount, events) {
  const side = sideOf(state, who);
  const healed = Math.min(amount, side.maxLife - side.life);
  if (healed > 0) {
    side.life += healed;
    events.push({ type: 'heal', who, amount: healed });
  }
}

/** Remove creatures at or below zero health, logging each fall. */
export function sweepDead(state, events = []) {
  for (const who of ['player', 'enemy']) {
    const side = sideOf(state, who);
    const fallen = side.board.filter((c) => c.hp <= 0);
    for (const creature of fallen) {
      logLine(state, `${creature.name} falls.`);
      events.push({ type: 'death', uid: creature.uid, who });
      if (who === 'enemy') state.stats.creaturesSlain += 1;
    }
    side.board = side.board.filter((c) => c.hp > 0);
  }
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.enemy.life <= 0 && state.player.life <= 0) state.winner = 'draw';
  else if (state.enemy.life <= 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'enemy';
  if (state.winner) state.phase = 'over';
  return state.winner;
}

/** Board strength estimate the AI and the intent telegraph both reason with. */
export function boardScore(side) {
  return side.board.reduce((sum, c) => sum + c.atk * 1.2 + c.hp + (c.keywords.guard ? 2 : 0) + (c.wardUp ? 1.5 : 0), 0);
}
