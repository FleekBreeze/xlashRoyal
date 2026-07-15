/**
 * npcs.js
 * ------------------------------------------------------------
 * Ficheiro dedicado à definição das tropas (NPCs).
 * Para adicionar uma tropa nova basta acrescentar uma entrada
 * ao objeto NPC_TYPES — o resto do jogo (loja, IA, combate)
 * lê tudo a partir daqui, não é preciso mexer noutros ficheiros.
 *
 * Campos de cada tropa:
 *   symbol       -> letra/símbolo mostrado no tabuleiro e na carta
 *   name         -> nome apresentado na interface
 *   combat       -> 'melee' (corpo a corpo) ou 'ranged' (dispara '*')
 *   target       -> para onde a tropa se dirige por defeito:
 *                     'troops'  -> só se interessa por tropas inimigas
 *                     'towers'  -> ignora tropas, vai direta às torres
 *                     'nearest' -> ataca o que estiver mais perto
 *                                  (tropa ou torre, o que for mais próximo)
 *   cost         -> custo em mana para a colocar
 *   speed        -> velocidade de deslocação (pixels / segundo)
 *   damage       -> dano por ataque
 *   health       -> vida total
 *   range        -> alcance de ataque em pixels (melee = curto)
 *   attackSpeed  -> ataques por segundo
 *   projectileSpeed -> (só ranged) velocidade do projétil '*'
 *   radius       -> raio do círculo desenhado no tabuleiro
 *   color        -> cor de preenchimento (o jogo tinge por equipa)
 */

const NPC_TYPES = {
  g: {
    kind: "troop",
    symbol: "g",
    name: "Goblin",
    description: "Fraco e barato. Precisa de estar perto do inimigo para bater.",
    combat: "melee",
    target: "nearest",
    cost: 2,
    speed: 85,
    damage: 14,
    health: 70,
    range: 26,
    attackSpeed: 1.4,
    radius: 14,
    color: "#7fb069",
  },

  G: {
    kind: "troop",
    symbol: "G",
    name: "Goblin Grande",
    description: "Versão maior do goblin: mais dano e mais vida, um pouco mais lento.",
    combat: "melee",
    target: "nearest",
    cost: 4,
    speed: 65,
    damage: 26,
    health: 170,
    range: 28,
    attackSpeed: 1.0,
    radius: 18,
    color: "#4c8c4a",
  },

  C: {
    kind: "troop",
    symbol: "C",
    name: "Cowboy",
    description: "Rápido e ignora tropas — vai sempre direto às torres.",
    combat: "melee",
    target: "towers",
    cost: 4,
    speed: 120,
    damage: 22,
    health: 150,
    range: 26,
    attackSpeed: 1.1,
    radius: 16,
    color: "#c98a3a",
  },

  a: {
    kind: "troop",
    symbol: "a",
    name: "Arqueiro",
    description: "Ataque à distância, dispara '*' contra o inimigo mais próximo.",
    combat: "ranged",
    target: "nearest",
    cost: 3,
    speed: 60,
    damage: 11,
    health: 55,
    range: 165,
    attackSpeed: 1.2,
    projectileSpeed: 340,
    radius: 13,
    color: "#4aa3c9",
  },

  A: {
    kind: "troop",
    symbol: "A",
    name: "Arqueiro Grande",
    description: "Arqueiro melhorado: mais dano, mais vida e maior alcance.",
    combat: "ranged",
    target: "nearest",
    cost: 5,
    speed: 55,
    damage: 18,
    health: 100,
    range: 185,
    attackSpeed: 1.15,
    projectileSpeed: 360,
    radius: 17,
    color: "#2f6f96",
  },
};

// Lista auxiliar (ordem fixa) — útil para menus e para a IA percorrer o deck
const NPC_LIST = Object.keys(NPC_TYPES);

// Exporta para uso nos outros ficheiros (script normal, sem módulos ES,
// para poder abrir o index.html diretamente sem servidor)
if (typeof window !== "undefined") {
  window.NPC_TYPES = NPC_TYPES;
  window.NPC_LIST = NPC_LIST;
}
