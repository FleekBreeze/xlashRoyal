/**
 * avatars.js
 * ------------------------------------------------------------
 * Avatares que o jogador pode escolher no ecrã de Perfil. Cada um é um
 * SVG simples, em estilo "pixel", desenhado só com retângulos — sem
 * fotos nem gradientes, para condizer com o resto do visual do jogo.
 *
 * Para adicionar um avatar novo, basta acrescentar uma entrada a AVATARS
 * com um id único, um nome, e o markup SVG (viewBox 0 0 32 32).
 */

const AVATARS = [
  {
    id: "guarda",
    name: "Guarda",
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="9" y="3" width="14" height="9" fill="#223d66"/>
      <rect x="7" y="9" width="18" height="3" fill="#223d66"/>
      <rect x="10" y="12" width="12" height="10" fill="#e8c8a0"/>
      <rect x="12" y="17" width="2" height="2" fill="#1a1a1a"/>
      <rect x="18" y="17" width="2" height="2" fill="#1a1a1a"/>
      <rect x="13" y="21" width="6" height="1" fill="#8a5a3a"/>
      <rect x="8" y="23" width="16" height="6" fill="#3a5570"/>
      <rect x="8" y="23" width="16" height="2" fill="#c9a24a"/>
    </svg>`,
  },
  {
    id: "mago",
    name: "Mago",
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="14" y="2" width="4" height="4" fill="#6b2a2a"/>
      <rect x="11" y="6" width="10" height="4" fill="#6b2a2a"/>
      <rect x="8" y="10" width="16" height="3" fill="#6b2a2a"/>
      <rect x="10" y="13" width="12" height="9" fill="#e8c8a0"/>
      <rect x="12" y="18" width="2" height="2" fill="#1a1a1a"/>
      <rect x="18" y="18" width="2" height="2" fill="#1a1a1a"/>
      <rect x="9" y="22" width="14" height="1" fill="#c9c9c9"/>
      <rect x="8" y="23" width="16" height="6" fill="#4a2f5c"/>
      <rect x="14" y="23" width="4" height="6" fill="#c9a24a"/>
    </svg>`,
  },
  {
    id: "robo",
    name: "Robô",
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect x="15" y="2" width="2" height="4" fill="#555"/>
      <rect x="13" y="1" width="6" height="2" fill="#6b551f"/>
      <rect x="8" y="6" width="16" height="16" fill="#9a9a9a"/>
      <rect x="8" y="6" width="16" height="16" fill="none" stroke="#555" stroke-width="1"/>
      <rect x="11" y="11" width="4" height="4" fill="#6b551f"/>
      <rect x="17" y="11" width="4" height="4" fill="#6b551f"/>
      <rect x="11" y="18" width="10" height="2" fill="#555"/>
      <rect x="8" y="24" width="16" height="5" fill="#707070"/>
    </svg>`,
  },
];

if (typeof window !== "undefined") {
  window.AVATARS = AVATARS;
}
