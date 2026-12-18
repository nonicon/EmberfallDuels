// Emberfall Duels — entry point. Owns the match state, input (mouse and
// keyboard), the Courtier's animated turn, and wiring engine events to
// sound and flourishes. Rules live in engine.js, decisions in ai.js,
// drawing in render.js.

import { CARD_BY_ID, SUITS } from './cards.js';
import {
  attack, attackTargets, canAfford, createMatch, findCreature, playCard,
  spellNeedsTarget, spellTargets, startTurn,
} from './engine.js';
import { computeIntent, momentum, nextAiAction } from './ai.js';
import {
  renderBanner, renderBoard, renderEnemyHand, renderGameOver, renderHelp,
  renderHero, renderIntent, renderLog, renderPlayerHand, renderResonance, renderTitle,
} from './render.js';
import { burst, confetti, floatText, isMuted, setMuted, shakeStage, sfx } from './effects.js';
import { makeRng } from './random.js';
import { lossScene, tableScene, winScene } from './shots.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let rng = makeRng((Date.now() % 2147483647) || 7);
let state = null;
const ui = {
  screen: 'title', // title | help | game | over
  phase: 'title', // player | enemy | over | title
  difficulty: 'standard',
  selectedHand: null,
  selectedAttacker: null,
  targets: null,
  justPlayed: new Set(),
  lunging: null,
  banner: null,
  bannerClass: '',
  busy: false,
  helpFrom: 'title',
};

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  $('stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function hint() {
  if (ui.phase === 'enemy') return 'The Ashen Courtier is playing…';
  if (ui.phase !== 'player') return '';
  if (ui.selectedHand !== null) {
    const card = CARD_BY_ID[state.player.hand[ui.selectedHand]];
    return card && spellNeedsTarget(card) ? `Choose a target for ${card.name} (Esc cancels)` : '';
  }
  if (ui.selectedAttacker !== null) {
    const creature = findCreature(state, ui.selectedAttacker);
    return creature ? `${creature.name} attacks — click an enemy creature or the Courtier (Esc cancels)` : '';
  }
  const ready = state.player.board.some((c) => c.attacksLeft > 0);
  return ready ? 'Play cards, attack with Ready creatures, then end your turn.' : 'Play cards, then end your turn.';
}

function render() {
  if (!state) return;
  $('enemy-hero').innerHTML = renderHero(state, 'enemy', ui);
  $('player-hero').innerHTML = renderHero(state, 'player', ui);
  $('enemy-hand').innerHTML = renderEnemyHand(state);
  $('enemy-board').innerHTML = renderBoard(state, 'enemy', ui);
  $('player-board').innerHTML = renderBoard(state, 'player', ui);
  $('player-hand').innerHTML = renderPlayerHand(state, ui);
  $('intent-slot').innerHTML = renderIntent(state);
  $('resonance-slot').innerHTML = renderResonance(state);
  $('log-slot').innerHTML = renderLog(state);
  $('turn-label').textContent =
    ui.phase === 'player' ? `Your turn ${state.turn}` :
    ui.phase === 'enemy' ? "The Courtier's turn" : 'Emberfall Duels';
  $('hint-label').textContent = hint();
  $('end-turn').disabled = ui.phase !== 'player' || ui.busy;
  $('mute-btn').textContent = isMuted() ? '♪ Sound off' : '♪ Sound on';
  $('banner-slot').innerHTML = renderBanner(ui);
  $('overlay').innerHTML =
    ui.screen === 'title' ? renderTitle(ui) :
    ui.screen === 'help' ? renderHelp() :
    ui.screen === 'over' ? renderGameOver(state) : '';
}

async function showBanner(text, enemy = false) {
  ui.banner = text;
  ui.bannerClass = enemy ? 'enemy-banner' : '';
  render();
  await wait(1050);
  ui.banner = null;
  render();
}

function anchorFor(target) {
  if (!target) return null;
  if (target.kind === 'hero') return $(`hero-${target.owner}`);
  return $(`creature-${target.uid}`);
}

/** Turn engine events into sound, floating numbers and sparks. */
function presentEvents(events, actor) {
  for (const event of events) {
    if (event.type === 'summon') {
      ui.justPlayed.add(event.uid);
      sfx.play();
      const el = $(`creature-${event.uid}`);
      const creature = findCreature(state, event.uid);
      if (el && creature) burst(el, SUITS[creature.suit].color, 10);
    } else if (event.type === 'damage') {
      const el = anchorFor(event.target);
      floatText(el, `-${event.amount}`);
      if (event.target.kind === 'hero') { sfx.hit(); shakeStage(); } else sfx.attack();
    } else if (event.type === 'heal' && event.amount > 0) {
      floatText($(`hero-${event.who}`), `+${event.amount} ♥`, 'heal');
      sfx.heal();
    } else if (event.type === 'chain') {
      floatText($(`hero-${event.who}`), `Resonance ×${event.chain}!`, 'chain');
      sfx.chain(event.chain);
    } else if (event.type === 'freeze') {
      floatText($(`creature-${event.uid}`), '❄ Frozen', 'buff');
      sfx.freeze();
    } else if (event.type === 'buff') {
      floatText($(`creature-${event.uid}`), `+${event.amount}/+${event.amount}`, 'buff');
    } else if (event.type === 'wardBreak') {
      floatText($(`creature-${event.uid}`), 'Ward breaks!', 'buff');
    } else if (event.type === 'thorns') {
      floatText($(`creature-${event.uid}`), `Thorns -${event.amount}`);
    } else if (event.type === 'death') {
      sfx.death();
    } else if (event.type === 'draw' && event.who === 'player') {
      sfx.draw();
    }
  }
  if (actor === 'enemy' && events.some((e) => e.type === 'summon')) sfx.play();
}

function clearSelection() {
  ui.selectedHand = null;
  ui.selectedAttacker = null;
  ui.targets = null;
}

async function afterAction(events, actor) {
  render();
  presentEvents(events, actor);
  await wait(430);
  ui.justPlayed.clear();
  render();
  if (state.winner) await finishMatch();
}

async function finishMatch() {
  if (ui.screen === 'over') return;
  ui.phase = 'over';
  clearSelection();
  await wait(650);
  ui.screen = 'over';
  render();
  if (state.winner === 'player') {
    sfx.win();
    confetti(Object.values(SUITS).map((s) => s.color));
  } else if (state.winner === 'enemy') {
    sfx.lose();
  }
}

function newMatch() {
  rng = makeRng((Date.now() % 2147483647) || 7);
  state = createMatch(rng, ui.difficulty);
  state.phase = 'player';
  ui.screen = 'game';
  ui.phase = 'player';
  ui.busy = false;
  clearSelection();
  startTurn(state, 'player');
  state.intent = computeIntent(state);
  render();
  showBanner('Your turn');
  sfx.turn();
}

async function playerPlayCard(handIndex, target = null) {
  const card = CARD_BY_ID[state.player.hand[handIndex]];
  if (!card) return;
  if (card.kind === 'spell') sfx.spell();
  clearSelection();
  const events = playCard(state, 'player', handIndex, target);
  await afterAction(events, 'player');
}

async function playerAttack(attackerUid, target) {
  ui.lunging = attackerUid;
  clearSelection();
  render();
  sfx.attack();
  await wait(300);
  ui.lunging = null;
  const events = attack(state, 'player', attackerUid, target);
  await afterAction(events, 'player');
}

async function endPlayerTurn() {
  if (ui.phase !== 'player' || ui.busy || state.winner) return;
  clearSelection();
  ui.busy = true;
  ui.phase = 'enemy';
  startTurn(state, 'enemy');
  render();
  await showBanner("The Courtier's turn", true);
  await wait(320);

  // The Courtier acts one visible step at a time.
  for (let step = 0; step < 24 && !state.winner; step++) {
    const action = nextAiAction(state, rng);
    if (action.type === 'end') break;
    if (action.type === 'play') {
      const card = CARD_BY_ID[state.enemy.hand[action.handIndex]];
      if (card?.kind === 'spell') sfx.spell();
      const events = playCard(state, 'enemy', action.handIndex, action.target);
      render();
      presentEvents(events, 'enemy');
      await wait(720);
      ui.justPlayed.clear();
      render();
    } else if (action.type === 'attack') {
      ui.lunging = action.uid;
      render();
      sfx.attack();
      await wait(320);
      ui.lunging = null;
      const events = attack(state, 'enemy', action.uid, action.target);
      render();
      presentEvents(events, 'enemy');
      await wait(560);
      render();
    }
    if (state.winner) break;
  }

  ui.busy = false;
  if (state.winner) {
    await finishMatch();
    return;
  }
  const mood = momentum(state);
  if (mood === 'winning' && rng() < 0.6) state.log.push('The Courtier smiles behind the lantern light.');
  if (mood === 'losing' && rng() < 0.6) state.log.push('The Courtier\'s smile thins. "Interesting."');
  ui.phase = 'player';
  startTurn(state, 'player');
  state.intent = computeIntent(state);
  sfx.turn();
  render();
  await showBanner(`Your turn ${state.turn}`);
}

function onHandClick(index) {
  if (ui.phase !== 'player' || ui.busy) return;
  const cardId = state.player.hand[index];
  const card = CARD_BY_ID[cardId];
  if (!card) return;
  if (!canAfford(state, 'player', cardId)) {
    sfx.error();
    floatText($(`hand-${index}`), 'Not enough ⚡', 'buff');
    return;
  }
  if (card.kind === 'creature' && state.player.board.length >= 4) {
    sfx.error();
    floatText($(`hand-${index}`), 'Board is full', 'buff');
    return;
  }
  if (spellNeedsTarget(card)) {
    const targets = spellTargets(state, 'player', card);
    if (targets.length === 0) {
      sfx.error();
      floatText($(`hand-${index}`), 'No valid target', 'buff');
      return;
    }
    ui.selectedHand = index;
    ui.selectedAttacker = null;
    ui.targets = targets;
    sfx.select();
    render();
    return;
  }
  playerPlayCard(index);
}

function onCreatureClick(uid, owner) {
  if (ui.phase !== 'player' || ui.busy) return;
  // Resolving a targeted spell.
  if (ui.selectedHand !== null && ui.targets?.some((t) => t.kind === 'creature' && t.uid === uid)) {
    playerPlayCard(ui.selectedHand, { kind: 'creature', uid, owner });
    return;
  }
  // Resolving an attack.
  if (ui.selectedAttacker !== null && ui.targets?.some((t) => t.kind === 'creature' && t.uid === uid)) {
    playerAttack(ui.selectedAttacker, { kind: 'creature', uid, owner });
    return;
  }
  // Selecting one of your ready creatures to attack with.
  const creature = findCreature(state, uid);
  if (creature && creature.owner === 'player' && creature.attacksLeft > 0) {
    ui.selectedAttacker = ui.selectedAttacker === uid ? null : uid;
    ui.selectedHand = null;
    ui.targets = ui.selectedAttacker ? attackTargets(state, 'player') : null;
    sfx.select();
    render();
  }
}

function onHeroClick(owner) {
  if (ui.phase !== 'player' || ui.busy) return;
  if (ui.selectedHand !== null && ui.targets?.some((t) => t.kind === 'hero' && t.owner === owner)) {
    playerPlayCard(ui.selectedHand, { kind: 'hero', owner });
    return;
  }
  if (ui.selectedAttacker !== null && ui.targets?.some((t) => t.kind === 'hero' && t.owner === owner)) {
    playerAttack(ui.selectedAttacker, { kind: 'hero', owner });
  }
}

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) {
    if (ui.phase === 'player' && (ui.selectedHand !== null || ui.selectedAttacker !== null)) {
      clearSelection();
      render();
    }
    return;
  }
  const action = el.dataset.action;
  if (action === 'start' || action === 'again') newMatch();
  else if (action === 'to-title') { ui.screen = 'title'; ui.phase = 'title'; render(); }
  else if (action === 'difficulty') { ui.difficulty = el.dataset.value; sfx.select(); render(); }
  else if (action === 'help') { ui.helpFrom = ui.screen; ui.screen = 'help'; render(); }
  else if (action === 'close-help') { ui.screen = ui.helpFrom === 'game' ? 'game' : ui.helpFrom; render(); }
  else if (action === 'mute') { setMuted(!isMuted()); render(); }
  else if (action === 'concede') {
    if (ui.screen === 'game' && !state.winner) {
      state.winner = 'enemy';
      state.phase = 'over';
      state.log.push('You lower your lantern and concede.');
      finishMatch();
    }
  }
  else if (action === 'end-turn') endPlayerTurn();
  else if (action === 'hand') onHandClick(Number(el.dataset.index));
  else if (action === 'creature') onCreatureClick(Number(el.dataset.uid), el.dataset.owner);
  else if (action === 'hero') onHeroClick(el.dataset.owner);
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); render(); return; }
  if (ui.screen === 'title' && (key === 'enter' || key === ' ')) { newMatch(); return; }
  if (ui.screen === 'over' && key === 'enter') { newMatch(); return; }
  if (ui.screen !== 'game') return;
  if (key === 'escape') { clearSelection(); render(); }
  else if (key === 'e' || key === 'enter') endPlayerTurn();
  else if (/^[1-8]$/.test(key)) onHandClick(Number(key) - 1);
});

// ---- boot: title screen, or a deterministic screenshot scene --------------
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot === 'table' || shot === 'win' || shot === 'loss') {
  state = shot === 'table' ? tableScene() : shot === 'win' ? winScene() : lossScene();
  ui.screen = shot === 'table' ? 'game' : 'over';
  ui.phase = shot === 'table' ? 'player' : 'over';
  render();
} else if (shot === 'title') {
  state = tableScene();
  ui.screen = 'title';
  ui.phase = 'title';
  render();
} else {
  state = createMatch(makeRng(7), ui.difficulty);
  ui.screen = 'title';
  ui.phase = 'title';
  render();
}
