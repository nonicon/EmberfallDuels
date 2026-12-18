// Card artwork: small original vector scenes drawn in code, one per card,
// tinted by suit. No image files — every card face is generated SVG, so the
// game loads nothing and every suit reads by colour and silhouette at once.

import { SUITS } from './cards.js';

const SCENES = {
  imp: '<circle cx="50" cy="46" r="17"/><path d="M36 34 L28 16 L44 28 Z"/><path d="M64 34 L72 16 L56 28 Z"/><circle cx="43" cy="44" r="3.4" fill="#fff"/><circle cx="57" cy="44" r="3.4" fill="#fff"/><path d="M42 58 Q50 64 58 58" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  hound: '<ellipse cx="48" cy="56" rx="26" ry="15"/><circle cx="74" cy="42" r="12"/><path d="M66 34 L60 18 L76 28 Z"/><path d="M24 50 Q10 40 14 26" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="34" y="66" width="7" height="16" rx="3"/><rect x="58" y="66" width="7" height="16" rx="3"/><circle cx="78" cy="40" r="2.6" fill="#fff"/>',
  brute: '<rect x="28" y="34" width="44" height="40" rx="10"/><circle cx="50" cy="26" r="13"/><rect x="14" y="38" width="14" height="34" rx="7"/><rect x="72" y="38" width="14" height="34" rx="7"/><circle cx="44" cy="25" r="2.8" fill="#fff"/><circle cx="56" cy="25" r="2.8" fill="#fff"/><rect x="40" y="48" width="20" height="5" rx="2.5" fill="#fff" opacity=".85"/>',
  phoenix: '<path d="M50 30 Q30 8 12 16 Q26 34 40 40 Q24 40 14 52 Q34 58 46 52 L50 78 L54 52 Q66 58 86 52 Q76 40 60 40 Q74 34 88 16 Q70 8 50 30Z"/><circle cx="50" cy="36" r="7"/><path d="M50 28 L56 20 L58 30Z"/>',
  bolt: '<path d="M56 6 L30 52 L47 52 L40 88 L72 40 L54 40 Z"/>',
  wildfire: '<path d="M50 8 Q62 30 74 42 Q86 58 76 76 Q66 90 50 90 Q34 90 24 76 Q14 58 26 42 Q34 30 40 20 Q42 34 50 40 Q46 24 50 8Z"/><path d="M50 48 Q60 60 56 74 Q52 82 46 78 Q38 70 44 58 Q47 52 50 48Z" fill="#fff" opacity=".8"/>',
  sprite: '<circle cx="50" cy="42" r="15"/><path d="M36 40 Q14 26 10 44 Q24 54 36 50Z" opacity=".75"/><path d="M64 40 Q86 26 90 44 Q76 54 64 50Z" opacity=".75"/><path d="M42 56 Q50 84 58 56 Q54 50 50 50 Q46 50 42 56Z"/><circle cx="44" cy="41" r="2.6" fill="#fff"/><circle cx="56" cy="41" r="2.6" fill="#fff"/>',
  caller: '<circle cx="42" cy="30" r="11"/><path d="M30 82 Q34 46 44 42 Q56 46 58 82Z"/><path d="M56 48 Q78 40 84 22" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M70 66 Q82 58 92 66 M64 78 Q80 68 96 78" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>',
  serpent: '<path d="M16 78 Q40 44 58 58 Q76 72 66 44 Q60 26 78 20" stroke-width="13" fill="none" stroke-linecap="round"/><circle cx="80" cy="19" r="9"/><path d="M86 14 L96 8 M86 22 L97 24" stroke-width="3" stroke-linecap="round"/><circle cx="82" cy="17" r="2.4" fill="#fff"/><path d="M10 88 Q30 80 50 88 Q70 96 90 88" stroke-width="4" fill="none" opacity=".7"/>',
  leviathan: '<ellipse cx="50" cy="56" rx="36" ry="22"/><path d="M16 52 L4 34 Q20 34 26 46Z"/><path d="M40 36 Q50 20 62 36Z"/><circle cx="70" cy="50" r="3.4" fill="#fff"/><path d="M62 66 Q76 70 86 62" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8 88 Q28 80 48 88 Q68 96 92 88" stroke-width="4" fill="none" opacity=".7"/>',
  rain: '<ellipse cx="50" cy="34" rx="28" ry="16"/><ellipse cx="34" cy="40" rx="18" ry="12"/><ellipse cx="66" cy="40" rx="18" ry="12"/><path d="M30 58 L24 76 M50 60 L44 80 M70 58 L64 76" stroke-width="5" stroke-linecap="round"/>',
  undertow: '<path d="M50 50 m-34 0 a34 34 0 1 1 34 34 a26 26 0 1 0 -26 -26 a17 17 0 1 1 17 17 a9 9 0 1 0 -9 -9" stroke-width="7" fill="none" stroke-linecap="round"/>',
  cub: '<circle cx="50" cy="52" r="24"/><circle cx="32" cy="34" r="10"/><circle cx="68" cy="34" r="10"/><path d="M50 24 L44 10 L54 18 L58 8 L62 22Z"/><circle cx="41" cy="50" r="3.2" fill="#fff"/><circle cx="59" cy="50" r="3.2" fill="#fff"/><ellipse cx="50" cy="62" rx="7" ry="5" fill="#fff" opacity=".9"/>',
  keeper: '<circle cx="50" cy="28" r="12"/><path d="M34 86 Q38 48 50 44 Q62 48 66 86Z"/><path d="M50 58 Q50 44 42 38 M50 52 Q58 42 66 42" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="40" cy="36" rx="8" ry="5" transform="rotate(-30 40 36)"/><ellipse cx="68" cy="40" rx="8" ry="5" transform="rotate(24 68 40)"/>',
  warden: '<rect x="44" y="46" width="12" height="40" rx="5"/><circle cx="50" cy="34" r="26"/><circle cx="30" cy="46" r="16"/><circle cx="70" cy="46" r="16"/><circle cx="43" cy="32" r="3" fill="#fff"/><circle cx="57" cy="32" r="3" fill="#fff"/><path d="M42 44 Q50 50 58 44" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>',
  elder: '<ellipse cx="50" cy="58" rx="30" ry="22"/><circle cx="78" cy="48" r="12"/><path d="M30 42 L22 24 L38 34 M48 38 L44 18 L58 32 M64 42 L66 22 L76 36" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="81" cy="46" r="2.6" fill="#fff"/><rect x="34" y="74" width="8" height="14" rx="3"/><rect x="58" y="74" width="8" height="14" rx="3"/>',
  overgrowth: '<path d="M50 90 Q50 50 50 26" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="34" cy="44" rx="16" ry="9" transform="rotate(-32 34 44)"/><ellipse cx="66" cy="34" rx="16" ry="9" transform="rotate(28 66 34)"/><ellipse cx="36" cy="66" rx="14" ry="8" transform="rotate(-24 36 66)"/><ellipse cx="64" cy="58" rx="14" ry="8" transform="rotate(22 64 58)"/><circle cx="50" cy="18" r="8"/>',
  roots: '<path d="M50 10 L50 34 M50 34 Q30 44 22 70 M50 34 Q50 58 44 84 M50 34 Q72 44 80 68 M50 34 Q38 56 30 62 M50 34 Q64 54 72 60" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="18" rx="12" ry="7" transform="rotate(-26 36 18)"/><ellipse cx="64" cy="16" rx="12" ry="7" transform="rotate(24 64 16)"/>',
  acolyte: '<path d="M50 12 Q72 30 70 58 L78 88 L22 88 L30 58 Q28 30 50 12Z"/><circle cx="50" cy="42" r="13" fill="#14101f"/><circle cx="45" cy="41" r="2.4" fill="#fff"/><circle cx="55" cy="41" r="2.4" fill="#fff"/><path d="M50 60 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1Z" fill="#fff" opacity=".9"/>',
  oracle: '<circle cx="50" cy="44" r="24" opacity=".92"/><circle cx="50" cy="44" r="24" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/><path d="M50 28 l4 10 11 1 -8 7 2 11 -9 -6 -9 6 2 -11 -8 -7 11 -1Z" fill="#fff"/><path d="M28 84 Q50 72 72 84 L78 92 L22 92Z"/>',
  comet: '<circle cx="66" cy="34" r="15"/><path d="M56 44 L14 84 M62 50 L30 88 M50 38 L8 62" stroke-width="6" stroke-linecap="round" opacity=".85"/><circle cx="61" cy="30" r="3" fill="#fff"/>',
  dragon: '<path d="M38 62 Q20 40 8 44 Q20 26 38 34 Q34 18 48 12 Q46 28 56 34 Q74 22 90 34 Q74 40 70 54 Q84 62 80 78 Q64 68 52 74 L46 90 L40 74 Q24 76 16 88 Q18 70 38 62Z"/><circle cx="52" cy="44" r="3" fill="#fff"/><circle cx="66" cy="46" r="3" fill="#fff"/>',
  fate: '<circle cx="50" cy="50" r="34" fill="none" stroke-width="6"/><path d="M50 22 L58 44 L80 50 L58 56 L50 78 L42 56 L20 50 L42 44Z"/><circle cx="50" cy="50" r="6" fill="#fff"/>',
  starfall: '<path d="M62 10 l5 14 15 1 -12 9 4 15 -12 -9 -12 9 4 -15 -12 -9 15 -1Z"/><path d="M44 52 L16 86 M56 56 L38 90 M34 46 L8 70" stroke-width="6" stroke-linecap="round" opacity=".85"/>',
  sprout: '<path d="M50 88 Q50 58 50 44" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="40" rx="15" ry="8" transform="rotate(-30 36 40)"/><ellipse cx="64" cy="34" rx="15" ry="8" transform="rotate(26 64 34)"/><circle cx="50" cy="70" r="4" fill="#fff"/>',
};

/** Inline SVG art window for a card, tinted by its suit. */
export function cardArt(art, suit) {
  const palette = SUITS[suit];
  const scene = SCENES[art] ?? SCENES.fate;
  return `<svg viewBox="0 0 100 96" class="card-art-svg" aria-hidden="true">`
    + `<defs><linearGradient id="g-${art}-${suit}" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="${palette.color}" stop-opacity=".55"/>`
    + `<stop offset="1" stop-color="${palette.deep}"/></linearGradient></defs>`
    + `<rect width="100" height="96" fill="url(#g-${art}-${suit})"/>`
    + `<circle cx="50" cy="48" r="34" fill="#ffffff" opacity=".10"/>`
    + `<g fill="${palette.color}" stroke="${palette.color}">${scene}</g></svg>`;
}

/** The patterned card back, with the four suit glyphs around a lantern. */
export function cardBack() {
  const glyphs = Object.values(SUITS)
    .map((suit, i) => {
      const angle = (i / 4) * Math.PI * 2 - Math.PI / 2;
      const x = 50 + Math.cos(angle) * 30;
      const y = 64 + Math.sin(angle) * 38;
      return `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" fill="${suit.color}">${suit.glyph}</text>`;
    })
    .join('');
  return `<svg viewBox="0 0 100 128" class="card-back-svg" aria-hidden="true">`
    + '<rect width="100" height="128" fill="#241a33"/>'
    + '<rect x="7" y="7" width="86" height="114" rx="8" fill="none" stroke="#c9a44c" stroke-width="2"/>'
    + '<circle cx="50" cy="64" r="17" fill="#f5c65b" opacity=".92"/>'
    + '<circle cx="50" cy="64" r="10" fill="#ffe9a8"/>'
    + '<rect x="42" y="40" width="16" height="5" rx="2" fill="#c9a44c"/>'
    + '<rect x="42" y="83" width="16" height="5" rx="2" fill="#c9a44c"/>'
    + glyphs
    + '</svg>';
}
