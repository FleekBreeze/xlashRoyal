/**
 * spells.js
 * ------------------------------------------------------------
 * Ficheiro dedicado aos feitiços — cartas que não colocam uma tropa,
 * fazem logo um efeito instantâneo numa área do tabuleiro (dano,
 * lentidão, etc). Segue o mesmo espírito do npcs.js: para adicionar
 * um feitiço novo basta acrescentar uma entrada a SPELL_TYPES.
 *
 * Campos de cada feitiço:
 *   kind          -> sempre "spell" (é assim que o jogo o distingue de uma tropa)
 *   symbol        -> letra mostrada na carta e no efeito visual no tabuleiro
 *   name          -> nome apresentado na interface
 *   description   -> texto curto explicativo no menu de escolha de deck
 *   cost          -> custo em mana
 *   radius        -> raio da área afetada (pixels)
 *   damage        -> dano causado a cada tropa/torre inimiga dentro da área
 *   slowFactor    -> (opcional) multiplicador de velocidade aplicado às tropas
 *                     afetadas (ex.: 0.5 = velocidade reduzida a metade)
 *   slowDuration  -> (opcional) duração da lentidão em segundos
 *   color         -> cor plana usada no efeito visual (sem brilho/neon)
 */

const SPELL_TYPES = {
  F: {
    kind: "spell",
    symbol: "F",
    name: "Bola de Fogo",
    description: "Dano de área instantâneo numa zona do mapa. Não afeta tropas próprias.",
    cost: 4,
    radius: 70,
    damage: 90,
    color: "#6b2a2a",
  },

  R: {
    kind: "spell",
    symbol: "R",
    name: "Raio de Gelo",
    description: "Dano ligeiro e lentifica as tropas inimigas na área por uns segundos.",
    cost: 3,
    radius: 65,
    damage: 20,
    slowFactor: 0.45,
    slowDuration: 3.5,
    color: "#3a5570",
  },
};

const SPELL_LIST = Object.keys(SPELL_TYPES);

if (typeof window !== "undefined") {
  window.SPELL_TYPES = SPELL_TYPES;
  window.SPELL_LIST = SPELL_LIST;
}
