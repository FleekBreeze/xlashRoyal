/**
 * npc-icons.js
 * ------------------------------------------------------------
 * Ícones SVG das tropas, no mesmo estilo "pixel" dos avatares de perfil
 * — sem fotos, só retângulos com cores planas. Usados nas cartas (deck
 * builder e mão) e no próprio tabuleiro, em vez da letra do NPC.
 *
 * Para adicionar o ícone de uma tropa nova, acrescenta uma entrada a
 * NPC_ICONS com a mesma chave/símbolo usado em npcs.js (viewBox 0 0 32 32).
 * Se uma tropa não tiver ícone aqui, o jogo volta a mostrar a letra dela.
 */

const NPC_ICONS = {
  // g — Goblin: pequeno, orelhas grandes, cara simples
  g: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
    <rect x="6" y="14" width="4" height="6" fill="#5a8a4a"/>
    <rect x="22" y="14" width="4" height="6" fill="#5a8a4a"/>
    <rect x="9" y="10" width="14" height="14" fill="#7fb069"/>
    <rect x="12" y="16" width="3" height="3" fill="#1a1a1a"/>
    <rect x="17" y="16" width="3" height="3" fill="#1a1a1a"/>
    <rect x="13" y="21" width="6" height="2" fill="#3a5a2f"/>
  </svg>`,

  // G — Goblin Grande: maior, mais escuro, com presas
  G: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
    <rect x="4" y="12" width="5" height="9" fill="#356b2e"/>
    <rect x="23" y="12" width="5" height="9" fill="#356b2e"/>
    <rect x="7" y="8" width="18" height="16" fill="#4c8c4a"/>
    <rect x="10" y="15" width="4" height="4" fill="#0f0f0f"/>
    <rect x="18" y="15" width="4" height="4" fill="#0f0f0f"/>
    <rect x="11" y="21" width="10" height="3" fill="#274d20"/>
    <rect x="12" y="21" width="2" height="4" fill="#eeeeee"/>
    <rect x="18" y="21" width="2" height="4" fill="#eeeeee"/>
  </svg>`,

  // C — Cowboy: chapéu, bandana, bigode
  C: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
    <rect x="5" y="8" width="22" height="4" fill="#8a5a2a"/>
    <rect x="10" y="3" width="12" height="6" fill="#a8702f"/>
    <rect x="9" y="13" width="14" height="13" fill="#e8c8a0"/>
    <rect x="12" y="18" width="3" height="2" fill="#1a1a1a"/>
    <rect x="17" y="18" width="3" height="2" fill="#1a1a1a"/>
    <rect x="11" y="21" width="10" height="2" fill="#6b4423"/>
    <rect x="9" y="24" width="14" height="4" fill="#c9302c"/>
  </svg>`,

  // a — Arqueiro: capuz verde, arco
  a: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
    <rect x="9" y="6" width="14" height="8" fill="#3a6b3a"/>
    <rect x="11" y="12" width="10" height="10" fill="#e0b088"/>
    <rect x="13" y="17" width="2" height="2" fill="#1a1a1a"/>
    <rect x="17" y="17" width="2" height="2" fill="#1a1a1a"/>
    <rect x="9" y="20" width="14" height="8" fill="#2f5a2f"/>
    <rect x="24" y="8" width="2" height="18" fill="#6b4423"/>
  </svg>`,

  // A — Arqueiro Grande: capuz azul, arco maior
  A: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
    <rect x="8" y="5" width="16" height="9" fill="#254a72"/>
    <rect x="11" y="12" width="10" height="10" fill="#e0b088"/>
    <rect x="13" y="17" width="2" height="2" fill="#1a1a1a"/>
    <rect x="17" y="17" width="2" height="2" fill="#1a1a1a"/>
    <rect x="8" y="20" width="16" height="9" fill="#1c3d5c"/>
    <rect x="26" y="4" width="2" height="24" fill="#6b4423"/>
    <rect x="24" y="4" width="2" height="2" fill="#c9a24a"/>
    <rect x="24" y="26" width="2" height="2" fill="#c9a24a"/>
  </svg>`,
};

if (typeof window !== "undefined") {
  window.NPC_ICONS = NPC_ICONS;
}
