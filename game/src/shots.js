// Deterministic showcase scenes for screenshots: ?shot=table|title|win|loss
// builds a rich, readable mid-duel (or end screen) from the game's own state
// and render code, so every screenshot is a real render of this game.

import { createMatch, makeCreature, startTurn } from './engine.js';
import { makeRng } from './random.js';

function place(state, who, cardId, tweak = {}) {
  const creature = makeCreature(cardId, who);
  Object.assign(creature, tweak);
  creature.summonedTurn = state.turn - 1;
  state[who].board.push(creature);
  return creature;
}

/** A turn-6 table: three creatures a side, a full hand, Resonance lit. */
export function tableScene() {
  const state = createMatch(makeRng(20261218), 'standard');
  state.phase = 'player';
  state.turn = 5;
  state.player.life = 17;
  state.enemy.life = 14;
  state.player.maxEnergy = 5;
  state.enemy.maxEnergy = 6;
  state.player.hand = ['phoenix-herald', 'kindling-bolt', 'vine-warden', 'fate-twist', 'river-serpent'];
  state.enemy.hand = ['eclipse-dragon', 'wildfire', 'ash-hound', 'renewing-rain'];
  state.player.deck = state.player.deck.slice(0, 14);
  state.enemy.deck = state.enemy.deck.slice(0, 13);

  place(state, 'enemy', 'vine-warden', { hp: 4 });
  place(state, 'enemy', 'comet-rider', { hp: 2 });
  place(state, 'enemy', 'mist-sprite', {});
  const hound = place(state, 'player', 'ash-hound', { atk: 4, hp: 3, maxHp: 3 });
  hound.attacksLeft = 1;
  const serpent = place(state, 'player', 'river-serpent', { hp: 3 });
  serpent.attacksLeft = 1;
  const oracle = place(state, 'player', 'astral-oracle', {});
  oracle.attacksLeft = 1;

  startTurn(state, 'player');
  // startTurn drew a card; restore the exact showcase hand and energy.
  state.player.hand = ['phoenix-herald', 'kindling-bolt', 'vine-warden', 'fate-twist', 'river-serpent'];
  state.player.energy = 4;
  state.player.lastSuit = 'ember';
  state.player.chain = 2;
  state.intent = {
    kind: 'strike', icon: '⚔', label: 'Strike', suit: 'star', suitName: 'Star', glyph: '★',
    hint: 'A heavy attacker is coming. Raise a Guard or freeze it.',
  };
  state.log = [
    'The Courtier plays Comet Rider (Resonance ×2).',
    'Comet Rider strikes Ash Hound.',
    '— Your turn 6 —',
    'You play Cinder Imp.',
    'You play Ash Hound (Resonance ×2) — it arrives +1/+1.',
    'Resonance chain lit: another Ember card gains +2/+2.',
  ];
  state.stats = { damageDealt: 10, cardsPlayed: 9, bestChain: 2, creaturesSlain: 3 };
  return state;
}

/** The victory screen over a finished duel. */
export function winScene() {
  const state = tableScene();
  state.phase = 'over';
  state.winner = 'player';
  state.enemy.life = 0;
  state.player.life = 9;
  state.turn = 9;
  state.stats = { damageDealt: 27, cardsPlayed: 16, bestChain: 3, creaturesSlain: 7 };
  return state;
}

/** The defeat screen over a finished duel. */
export function lossScene() {
  const state = tableScene();
  state.phase = 'over';
  state.winner = 'enemy';
  state.player.life = 0;
  state.enemy.life = 6;
  state.turn = 8;
  state.stats = { damageDealt: 18, cardsPlayed: 13, bestChain: 2, creaturesSlain: 5 };
  return state;
}
