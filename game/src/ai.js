// The Ashen Courtier: an opponent whose plan you can read and counter.
// At the start of your turn the Courtier telegraphs an intent — the suit and
// shape of its strongest affordable play next turn — so you can hold a ward,
// raise a guard, or race it down before the blow lands. Its decisions score
// every legal play and attack; on Story it sometimes picks a lesser line,
// on Nightmare it also hunts lethal and preserves its best creatures.

import { CARD_BY_ID, SUITS } from './cards.js';
import { attackTargets, boardScore, canAfford, findCreature, spellNeedsTarget, spellTargets } from './engine.js';

const INTENT_KINDS = {
  strike: { icon: '⚔', label: 'Strike', hint: 'A heavy attacker is coming. Raise a Guard or freeze it.' },
  guard: { icon: '⛨', label: 'Guard', hint: 'A wall is coming. Save removal or go wide.' },
  hex: { icon: '✦', label: 'Hex', hint: 'A damaging spell is coming. Ward up or trade first.' },
  grow: { icon: '❧', label: 'Grow', hint: 'It means to draw and build. Press the attack now.' },
  mend: { icon: '✚', label: 'Mend', hint: 'It means to heal. Burst it down before it recovers.' },
};

function cardValue(card) {
  if (card.kind === 'creature') {
    const k = card.keywords ?? {};
    return card.atk * 1.2 + card.hp + (k.guard ? 2 : 0) + (k.ward ? 1.5 : 0) + (k.swift ? 1 : 0)
      + (k.leech ? 1.5 : 0) + (k.thorns ?? 0) + (k.blast ?? 0) + (k.draw ?? 0) * 2 + (k.summon ? 2 : 0);
  }
  const spell = card.spell;
  if (spell.type === 'damage') return spell.amount * 1.6;
  if (spell.type === 'damageAllEnemyCreatures') return spell.amount * 2.4;
  if (spell.type === 'healDraw') return 5;
  if (spell.type === 'draw') return spell.amount * 2.2;
  if (spell.type === 'buffAll') return 6;
  return 3.5;
}

/** What the Courtier means to do next turn, shown to the player as a telegraph. */
export function computeIntent(state) {
  const enemy = state.enemy;
  const budget = Math.min(8, enemy.maxEnergy + 1);
  const affordable = enemy.hand
    .map((id) => CARD_BY_ID[id])
    .filter((card) => card.cost <= budget)
    .sort((a, b) => cardValue(b) - cardValue(a));
  const top = affordable[0];
  if (!top) return { kind: 'grow', ...INTENT_KINDS.grow, suit: null };
  let kind = 'grow';
  if (top.kind === 'creature' && top.keywords?.guard) kind = 'guard';
  else if (top.kind === 'creature' && top.atk >= 4) kind = 'strike';
  else if (top.kind === 'spell' && (top.spell.type === 'damage' || top.spell.type === 'damageAllEnemyCreatures' || top.spell.type === 'freeze')) kind = 'hex';
  else if (top.kind === 'spell' && top.spell.type === 'healDraw') kind = 'mend';
  else if (top.kind === 'creature') kind = 'strike';
  return { kind, ...INTENT_KINDS[kind], suit: top.suit, suitName: SUITS[top.suit].name, glyph: SUITS[top.suit].glyph };
}

function bestSpellTarget(state, card) {
  const targets = spellTargets(state, 'enemy', card);
  if (targets.length === 0) return null;
  if (card.spell.type === 'freeze') {
    const creatures = targets
      .map((t) => ({ t, c: findCreature(state, t.uid) }))
      .filter(({ c }) => c && !c.frozen)
      .sort((a, b) => b.c.atk - a.c.atk);
    return creatures[0]?.t ?? null;
  }
  // Damage: take lethal on the hero, else kill the most valuable creature it can.
  if (state.player.life <= card.spell.amount) return { kind: 'hero', owner: 'player' };
  const killable = targets
    .filter((t) => t.kind === 'creature' && t.owner === 'player')
    .map((t) => ({ t, c: findCreature(state, t.uid) }))
    .filter(({ c }) => c && !c.wardUp && c.hp <= card.spell.amount)
    .sort((a, b) => (b.c.atk + b.c.hp) - (a.c.atk + a.c.hp));
  if (killable.length > 0) return killable[0].t;
  const biggest = targets
    .filter((t) => t.kind === 'creature' && t.owner === 'player')
    .map((t) => ({ t, c: findCreature(state, t.uid) }))
    .sort((a, b) => b.c.atk - a.c.atk);
  if (biggest.length > 0 && biggest[0].c.atk >= 4) return biggest[0].t;
  return { kind: 'hero', owner: 'player' };
}

function playScore(state, card) {
  let score = cardValue(card) - card.cost * 0.4;
  // Resonance sequencing: prefer continuing the suit chain.
  if (state.enemy.lastSuit === card.suit) score += 2.5;
  if (card.kind === 'creature' && state.enemy.board.length >= 4) return -Infinity;
  if (card.kind === 'spell') {
    if (card.spell.type === 'buffAll' && state.enemy.board.length === 0) return -Infinity;
    if (card.spell.type === 'damageAllEnemyCreatures' && state.player.board.length === 0) return -Infinity;
    if (card.spell.type === 'healDraw' && state.enemy.life > state.enemy.maxLife - 3) score -= 3;
    if (spellNeedsTarget(card) && !bestSpellTarget(state, card)) return -Infinity;
  }
  return score;
}

function attackScore(state, attacker, target) {
  if (target.kind === 'hero') {
    if (state.player.life <= attacker.atk) return 1000;
    return attacker.atk * 1.35 + (attacker.keywords.leech ? 2 : 0);
  }
  const defender = findCreature(state, target.uid);
  if (!defender) return -Infinity;
  const kills = !defender.wardUp && defender.hp <= attacker.atk;
  const dies = !attacker.wardUp && attacker.hp <= defender.atk + (defender.keywords.thorns ?? 0);
  let score = kills ? defender.atk * 1.2 + defender.hp : attacker.atk * 0.5;
  if (dies) score -= attacker.atk * 1.1 + attacker.hp * 0.6;
  if (defender.keywords.guard) score += 1;
  if (state.difficulty === 'nightmare' && dies && !kills) score -= 4;
  return score;
}

/**
 * The Courtier's next single action, or {type:'end'}. main.js calls this
 * repeatedly with a pause between actions so the player can watch the turn.
 */
export function nextAiAction(state, rng) {
  const enemy = state.enemy;
  if (state.winner) return { type: 'end' };

  // Lethal first: every ready attacker to the hero if it ends the game.
  const ready = enemy.board.filter((c) => c.attacksLeft > 0);
  const faceDamage = ready.reduce((sum, c) => sum + c.atk, 0);
  const guardsUp = state.player.board.some((c) => c.keywords.guard);
  if (!guardsUp && faceDamage >= state.player.life && ready.length > 0) {
    return { type: 'attack', uid: ready[0].uid, target: { kind: 'hero', owner: 'player' } };
  }

  // Play the best affordable card while energy remains, if it is worth it.
  const plays = enemy.hand
    .map((id, handIndex) => ({ card: CARD_BY_ID[id], handIndex }))
    .filter(({ card }) => canAfford(state, 'enemy', card.id))
    .map((entry) => ({ ...entry, score: playScore(state, entry.card) }))
    .filter((entry) => entry.score > 0.5)
    .sort((a, b) => b.score - a.score);
  if (plays.length > 0) {
    const chosen = state.difficulty === 'story' && plays.length > 1 && rng() < 0.35 ? plays[1] : plays[0];
    const target = spellNeedsTarget(chosen.card) ? bestSpellTarget(state, chosen.card) : null;
    if (!spellNeedsTarget(chosen.card) || target) {
      return { type: 'play', handIndex: chosen.handIndex, target };
    }
  }

  // Then attack with each ready creature at its best target.
  for (const attacker of ready) {
    const options = attackTargets(state, 'enemy')
      .map((target) => ({ target, score: attackScore(state, attacker, target) }))
      .sort((a, b) => b.score - a.score);
    if (options.length > 0 && options[0].score > -2) {
      return { type: 'attack', uid: attacker.uid, target: options[0].target };
    }
    attacker.attacksLeft = 0; // holds back rather than trading into a wall
  }

  return { type: 'end' };
}

/** A one-line read of who is ahead, for the Courtier's taunts. */
export function momentum(state) {
  const diff = boardScore(state.enemy) - boardScore(state.player) + (state.enemy.life - state.player.life) * 0.4;
  if (diff > 6) return 'winning';
  if (diff < -6) return 'losing';
  return 'even';
}
