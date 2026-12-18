// Rendering Emberfall Duels: the table, both hands, both boards, hero
// portraits with life totals, the Courtier's telegraphed intent, the
// Resonance chain, and the title / victory / defeat screens. Pure view —
// main.js owns state and input; every clickable thing carries data-action.

import { CARD_BY_ID, SUITS, keywordLine } from './cards.js';
import { BOARD_SLOTS } from './engine.js';
import { cardArt, cardBack } from './art.js';

function esc(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

export function heroPortrait(who) {
  if (who === 'enemy') {
    return `<svg viewBox="0 0 100 100" class="portrait-svg" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#2b1d3d"/>
      <path d="M50 8 Q76 26 74 54 L82 92 L18 92 L26 54 Q24 26 50 8Z" fill="#4a3570"/>
      <circle cx="50" cy="44" r="17" fill="#171021"/>
      <circle cx="43" cy="43" r="3" fill="#f5c65b"/><circle cx="57" cy="43" r="3" fill="#f5c65b"/>
      <path d="M40 58 Q50 63 60 58" stroke="#f5c65b" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="78" r="7" fill="#f5c65b"/><circle cx="50" cy="78" r="3.6" fill="#ffe9a8"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 100 100" class="portrait-svg" aria-hidden="true">
    <circle cx="50" cy="50" r="48" fill="#173a2e"/>
    <path d="M50 10 Q74 28 72 54 L80 92 L20 92 L28 54 Q26 28 50 10Z" fill="#256b52"/>
    <circle cx="50" cy="44" r="16" fill="#f2c99a"/>
    <circle cx="44" cy="43" r="2.6" fill="#26302a"/><circle cx="56" cy="43" r="2.6" fill="#26302a"/>
    <path d="M43 54 Q50 59 57 54" stroke="#26302a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="78" r="7" fill="#f5c65b"/><circle cx="50" cy="78" r="3.6" fill="#ffe9a8"/>
  </svg>`;
}

function energyPips(side) {
  let pips = '';
  for (let i = 0; i < 8; i++) {
    const cls = i < side.energy ? 'pip full' : i < side.maxEnergy ? 'pip spent' : 'pip locked';
    pips += `<span class="${cls}"></span>`;
  }
  return pips;
}

export function renderHero(state, who, ui) {
  const side = state[who];
  const targetable = ui.targets?.some((t) => t.kind === 'hero' && t.owner === who);
  const hurt = side.life <= 8;
  return `<div class="hero ${who} ${targetable ? 'targetable' : ''}" data-action="hero" data-owner="${who}" id="hero-${who}">
    <div class="hero-portrait">${heroPortrait(who)}<div class="hero-life ${hurt ? 'hurt' : ''}">♥ ${side.life}</div></div>
    <div class="hero-info">
      <div class="hero-name">${esc(side.name)}</div>
      <div class="hero-title">${esc(side.title)}</div>
      <div class="hero-meta"><span class="energy-label">⚡ ${side.energy}/${side.maxEnergy}</span><span class="pips">${energyPips(side)}</span></div>
      <div class="hero-meta dim">Deck ${side.deck.length} · Hand ${side.hand.length}</div>
    </div>
  </div>`;
}

export function renderIntent(state) {
  const intent = state.intent;
  if (!intent) return '<div class="intent empty"><div class="intent-head">Courtier intent</div><div class="intent-body">—</div></div>';
  const suit = intent.suit ? SUITS[intent.suit] : null;
  return `<div class="intent" ${suit ? `style="--suit:${suit.color}"` : ''}>
    <div class="intent-head">The Courtier intends</div>
    <div class="intent-body"><span class="intent-icon">${intent.icon}</span>
      <span class="intent-label">${intent.label}${suit ? ` · <span style="color:${suit.color}">${suit.glyph} ${suit.name}</span>` : ''}</span></div>
    <div class="intent-hint">${esc(intent.hint)}</div>
  </div>`;
}

export function renderResonance(state) {
  const side = state.player;
  if (side.chain < 1 || !side.lastSuit) {
    return `<div class="resonance"><div class="resonance-head">Resonance</div>
      <div class="resonance-body dim">Play two cards of one suit in a turn to chain: creatures arrive +1/+1, spells draw.</div></div>`;
  }
  const suit = SUITS[side.lastSuit];
  return `<div class="resonance lit" style="--suit:${suit.color}">
    <div class="resonance-head">Resonance ×${side.chain}</div>
    <div class="resonance-body"><span style="color:${suit.color}">${suit.glyph} ${suit.name}</span> chain — play another ${suit.name} card for +${side.chain}/+${side.chain} or a draw.</div>
  </div>`;
}

function creatureCard(creature, ui) {
  const suit = SUITS[creature.suit];
  const card = creature.cardId ? CARD_BY_ID[creature.cardId] : null;
  const ready = creature.owner === 'player' && creature.attacksLeft > 0 && ui.phase === 'player';
  const selected = ui.selectedAttacker === creature.uid;
  const targetable = ui.targets?.some((t) => t.kind === 'creature' && t.uid === creature.uid);
  const justPlayed = ui.justPlayed?.has(creature.uid);
  const lunging = ui.lunging === creature.uid;
  const keywords = card ? keywordLine(card) : '';
  const damaged = creature.hp < creature.maxHp;
  return `<div class="creature ${creature.owner} ${ready ? 'ready' : ''} ${selected ? 'selected' : ''} ${targetable ? 'targetable' : ''} ${justPlayed ? 'deal-in' : ''} ${lunging ? 'lunge' : ''} ${creature.frozen ? 'frozen' : ''}"
      style="--suit:${suit.color};--deep:${suit.deep}" data-action="creature" data-uid="${creature.uid}" data-owner="${creature.owner}" id="creature-${creature.uid}">
    <div class="creature-art">${cardArt(creature.art, creature.suit)}${creature.wardUp ? '<div class="ward-ring" title="Ward"></div>' : ''}${creature.frozen ? '<div class="frozen-tag">❄ Frozen</div>' : ''}</div>
    <div class="creature-name"><span class="suit-glyph" style="color:${suit.color}">${suit.glyph}</span> ${esc(creature.name)}</div>
    ${keywords ? `<div class="creature-keywords">${esc(keywords)}</div>` : '<div class="creature-keywords dim">—</div>'}
    <div class="creature-stats"><span class="stat atk" title="Attack">⚔ ${creature.atk}</span><span class="stat hp ${damaged ? 'damaged' : ''}" title="Health">♥ ${creature.hp}</span></div>
    ${ready ? '<div class="ready-tag">Ready</div>' : ''}
  </div>`;
}

export function renderBoard(state, who, ui) {
  const side = state[who];
  let slots = '';
  for (let i = 0; i < BOARD_SLOTS; i++) {
    const creature = side.board[i];
    slots += creature ? creatureCard(creature, ui) : `<div class="slot-empty"><span>${SUITS[Object.keys(SUITS)[i]].glyph}</span></div>`;
  }
  return `<div class="board ${who}">${slots}</div>`;
}

export function renderEnemyHand(state) {
  const backs = state.enemy.hand.map((_, i) =>
    `<div class="hand-back" style="--tilt:${(i - (state.enemy.hand.length - 1) / 2) * 4}deg">${cardBack()}</div>`).join('');
  return `<div class="enemy-hand">${backs}</div>`;
}

function handCard(cardId, index, state, ui) {
  const card = CARD_BY_ID[cardId];
  const suit = SUITS[card.suit];
  const affordable = card.cost <= state.player.energy && ui.phase === 'player';
  const selected = ui.selectedHand === index;
  const chainBonus = state.player.lastSuit === card.suit && state.player.chain >= 1;
  const tilt = (index - (state.player.hand.length - 1) / 2) * 2.2;
  const keywords = card.kind === 'creature' ? keywordLine(card) : 'Spell';
  return `<div class="hand-card ${affordable ? 'playable' : 'unplayable'} ${selected ? 'selected' : ''} ${chainBonus ? 'chain-bonus' : ''}"
      style="--suit:${suit.color};--deep:${suit.deep};--tilt:${tilt}deg;z-index:${selected ? 30 : index + 1}"
      data-action="hand" data-index="${index}" id="hand-${index}" title="${esc(card.name)}">
    <div class="hand-cost">${card.cost}</div>
    <div class="hand-name"><span class="suit-glyph" style="color:${suit.color}">${suit.glyph}</span> ${esc(card.name)}</div>
    <div class="hand-art">${cardArt(card.art, card.suit)}</div>
    <div class="hand-kind">${suit.name} · ${keywords}</div>
    <div class="hand-text">${esc(card.text)}</div>
    ${card.kind === 'creature'
      ? `<div class="hand-stats"><span class="stat atk">⚔ ${card.atk}</span><span class="stat hp">♥ ${card.hp}</span></div>`
      : '<div class="hand-stats spell-tag">✦ Spell</div>'}
    ${chainBonus ? `<div class="chain-tag">Resonance +${state.player.chain}</div>` : ''}
    <div class="hand-key">${index + 1}</div>
  </div>`;
}

export function renderPlayerHand(state, ui) {
  if (state.player.hand.length === 0) return '<div class="player-hand empty-hand">Your hand is empty — end the turn to draw.</div>';
  return `<div class="player-hand">${state.player.hand.map((id, i) => handCard(id, i, state, ui)).join('')}</div>`;
}

export function renderLog(state) {
  const lines = state.log.slice(-9).map((line) => `<div class="log-line">${esc(line)}</div>`).join('');
  return `<div class="log"><div class="log-head">Duel log</div>${lines}</div>`;
}

export function renderBanner(ui) {
  if (!ui.banner) return '';
  return `<div class="banner ${ui.bannerClass ?? ''}">${esc(ui.banner)}</div>`;
}

export function renderTitle(ui) {
  const suits = Object.values(SUITS).map((suit) =>
    `<div class="title-suit" style="--suit:${suit.color}"><span class="title-suit-glyph">${suit.glyph}</span>
     <span class="title-suit-name">${suit.name}</span><span class="title-suit-motto">${suit.motto}</span></div>`).join('');
  const diff = (id, label, blurb) =>
    `<button class="diff-btn ${ui.difficulty === id ? 'chosen' : ''}" data-action="difficulty" data-value="${id}">${label}<small>${blurb}</small></button>`;
  return `<div class="screen title-screen">
    <div class="title-lanterns"><span></span><span></span><span></span><span></span><span></span></div>
    <h1 class="game-title">EMBERFALL</h1>
    <div class="game-subtitle">— Duels of the Four Courts —</div>
    <p class="title-blurb">A lantern-lit card duel against the Ashen Courtier. Chain cards of one suit to build
      <b>Resonance</b>, read the Courtier's telegraphed intent, and burn its 24 life to ash before yours goes out.</p>
    <div class="title-suits">${suits}</div>
    <div class="diff-row">${diff('story', 'Story', 'Courtier at 20 life, gentler lines')}${diff('standard', 'Standard', 'A fair duel at 24 life')}${diff('nightmare', 'Nightmare', 'Courtier at 30 life, hunts lethal')}</div>
    <button class="big-btn" data-action="start">⚔ &nbsp;Begin the duel</button>
    <button class="ghost-btn" data-action="help">How to play</button>
    <div class="title-controls">Mouse: click a card, click a target &nbsp;·&nbsp; Keys: 1–8 select card, E end turn, Esc cancel, M mute</div>
  </div>`;
}

export function renderHelp() {
  return `<div class="screen help-screen">
    <h2>How to play Emberfall Duels</h2>
    <div class="help-columns">
      <div>
        <h3>The duel</h3>
        <p>Both heroes start at <b>24 life</b> with five cards. Energy grows by one each of your turns (3 up to 8) and refills. Draw a card each turn. Reduce the Ashen Courtier to 0 life first.</p>
        <h3>Playing cards</h3>
        <p>Click a glowing card in your hand to play it. Creatures take one of four board slots and can attack from next turn — <b>Swift</b> creatures attack at once. Spells with a target ask you to click one.</p>
        <h3>Attacking</h3>
        <p>Click a <b>Ready</b> creature, then click an enemy creature or the Courtier. Both creatures deal their ⚔ to each other. <b>Guard</b> creatures must be attacked first.</p>
      </div>
      <div>
        <h3>Resonance — the heart of the game</h3>
        <p>Play a card of the <b>same suit</b> as your previous card this turn to build a chain. A chained creature arrives with <b>+1/+1 per chain step</b>; a chained spell <b>draws a card</b>. Sequencing your hand matters more than any single card.</p>
        <h3>Read the Courtier</h3>
        <p>Its <b>intent</b> panel telegraphs next turn's strongest play and its suit. Raise a Guard before a Strike, hold a Ward before a Hex, race it when it means to Grow.</p>
        <h3>Keywords</h3>
        <p><b>Ward</b> prevents the first damage. <b>Leech</b> heals its hero. <b>Thorns</b> bite attackers back. <b>Blast</b> scorches the enemy hero on arrival. Frozen creatures skip an attack. An empty deck burns you with growing fatigue.</p>
      </div>
    </div>
    <button class="big-btn" data-action="close-help">Back</button>
  </div>`;
}

export function renderGameOver(state) {
  const won = state.winner === 'player';
  const draw = state.winner === 'draw';
  const stats = state.stats;
  const heading = draw ? 'Mutual Ashes' : won ? '🏆 Victory — the lanterns flare!' : '💀 Defeat — your lantern gutters out';
  const line = draw
    ? 'Both heroes fall together. The Courtier bows to an equal.'
    : won
      ? 'The Ashen Courtier folds its hand and the Ninth Lantern passes to you.'
      : 'The Courtier gathers the ashes. Shuffle, breathe, and duel again.';
  return `<div class="screen over-screen ${won ? 'won' : 'lost'}">
    <h2 class="over-heading">${heading}</h2>
    <p class="over-line">${line}</p>
    <div class="over-score"><span>You ♥ ${Math.max(0, state.player.life)}</span><span class="over-vs">—</span><span>Courtier ♥ ${Math.max(0, state.enemy.life)}</span></div>
    <div class="over-stats">
      <div><b>${state.turn}</b><small>turns</small></div>
      <div><b>${stats.damageDealt}</b><small>damage dealt</small></div>
      <div><b>${stats.cardsPlayed}</b><small>cards played</small></div>
      <div><b>×${Math.max(1, stats.bestChain)}</b><small>best Resonance</small></div>
      <div><b>${stats.creaturesSlain}</b><small>creatures slain</small></div>
    </div>
    <button class="big-btn" data-action="again">↻ &nbsp;Duel again</button>
    <button class="ghost-btn" data-action="to-title">Title screen</button>
  </div>`;
}
