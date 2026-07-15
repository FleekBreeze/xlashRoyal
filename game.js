/**
 * game.js
 * ------------------------------------------------------------
 * Motor principal do jogo: tabuleiro, torres, tropas, combate,
 * mana, deck builder e desenho em <canvas>.
 * A IA vive à parte em ai.js e comunica com este ficheiro através
 * do objeto global `window.Game` (ver o fim deste ficheiro).
 */

// ---------------------------------------------------------------
// CONSTANTES DO TABULEIRO
// ---------------------------------------------------------------
const CELL = 36;               // tamanho de cada célula (quadriculado)
const COLS = 12;
const ROWS = 14;
const BORDER = 32;              // margem exterior onde é desenhada a "muralha" de "#" e "."

// Linhas (no lado esquerdo/direito) onde a muralha tem um "." em vez de "#",
// só para dar a sensação visual de passagem, como no desenho original.
const BORDER_GAP_ROWS = new Set([6, 7]);

// O rio ocupa as linhas 6 e 7 (0-indexado). Só é atravessável nas pontes.
const RIVER_ROW_START = 6;
const RIVER_ROW_SPAN = 2;
const RIVER_TOP_Y = RIVER_ROW_START * CELL;            // 288
const RIVER_BOTTOM_Y = (RIVER_ROW_START + RIVER_ROW_SPAN) * CELL; // 384
const RIVER_CENTER_Y = (RIVER_TOP_Y + RIVER_BOTTOM_Y) / 2;

// Duas pontes, alinhadas com as torres laterais
const BRIDGES = [
  { colStart: 2, colSpan: 2 },
  { colStart: 8, colSpan: 2 },
];

const MAX_MANA = 10;
const MANA_PER_SECOND = 1; // "+1 a cada segundo real"

// ---------------------------------------------------------------
// ESTADO GLOBAL DO JOGO
// ---------------------------------------------------------------
const state = {
  running: false,
  over: false,
  lastTime: 0,
  idCounter: 0,
  difficulty: 1,
  towers: [],
  units: [],
  projectiles: [],
  spellEffects: [],
  hoverX: null,
  hoverY: null,
  player: { mana: 5, deck: [], selectedCard: null },
  enemy: { mana: 5, deck: [] },
};

// Junta tropas e feitiços num único mapa/lista, para o deck builder, a mão
// de cartas e a IA poderem tratar os dois tipos de carta de forma genérica.
const ALL_CARDS = Object.assign({}, NPC_TYPES, SPELL_TYPES);
const ALL_CARD_LIST = NPC_LIST.concat(SPELL_LIST);

// ---------------------------------------------------------------
// REFERÊNCIAS DOM
// ---------------------------------------------------------------
const welcomeScreen = document.getElementById("welcome-screen");
const homeScreen = document.getElementById("home-screen");
const profileScreen = document.getElementById("profile-screen");
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const cardPickerEl = document.getElementById("card-picker");
const deckCountEl = document.getElementById("deck-count");
const startBtn = document.getElementById("start-btn");
const difficultyOptionsEl = document.getElementById("difficulty-options");
const menuGreetingEl = document.getElementById("menu-greeting");
const backHomeFromDeckBtn = document.getElementById("back-home-from-deck");

const nameInput = document.getElementById("name-input");
const enterBtn = document.getElementById("enter-btn");

const homeAvatarEl = document.getElementById("home-avatar");
const homeGreetingEl = document.getElementById("home-greeting");
const btnGoProfile = document.getElementById("btn-go-profile");
const btnGoDeck = document.getElementById("btn-go-deck");
const btnGoTutorial = document.getElementById("btn-go-tutorial");

const profileNameEl = document.getElementById("profile-name");
const statMatchesEl = document.getElementById("stat-matches");
const statWinsEl = document.getElementById("stat-wins");
const statLossesEl = document.getElementById("stat-losses");
const avatarPickerEl = document.getElementById("avatar-picker");
const changeNameBtnProfile = document.getElementById("change-name-btn-profile");
const backHomeFromProfileBtn = document.getElementById("back-home-from-profile");

const seedTextarea = document.getElementById("seed-textarea");
const seedExportBtn = document.getElementById("seed-export-btn");
const seedImportBtn = document.getElementById("seed-import-btn");
const seedFeedback = document.getElementById("seed-feedback");

const tutorialOverlay = document.getElementById("tutorial-overlay");
const tutorialCloseBtn = document.getElementById("tutorial-close-btn");
const tutorialCloseX = document.getElementById("tutorial-close-x");
const tutorialBtnMenu = document.getElementById("tutorial-btn-menu");

const canvas = document.getElementById("board");
canvas.width = COLS * CELL + BORDER * 2;
canvas.height = ROWS * CELL + BORDER * 2;
const handEl = document.getElementById("hand");
const playerManaAscii = document.getElementById("player-mana-ascii");
const playerManaValue = document.getElementById("player-mana-value");
const enemyManaAscii = document.getElementById("enemy-mana-ascii");
const enemyManaValue = document.getElementById("enemy-mana-value");
const menuReturnBtn = document.getElementById("menu-return-btn");
const gameOverOverlay = document.getElementById("game-over-overlay");
const gameOverTitle = document.getElementById("game-over-title");
const gameOverText = document.getElementById("game-over-text");
const rematchBtn = document.getElementById("rematch-btn");
const backToMenuBtn = document.getElementById("back-to-menu-btn");

// Mostra só um dos ecrãs de cada vez (todos os outros ficam escondidos).
const ALL_SCREENS = [welcomeScreen, homeScreen, profileScreen, menuScreen, gameScreen];
function showScreen(screenEl) {
  ALL_SCREENS.forEach(s => s.classList.add("hidden"));
  screenEl.classList.remove("hidden");
}

// ---------------------------------------------------------------
// GEOMETRIA / HELPERS DE TABULEIRO
// ---------------------------------------------------------------
function makeTower(team, type, colStart, rowStart, colSpan, rowSpan, maxHealth, damage, range, attackSpeed) {
  const x = colStart * CELL, y = rowStart * CELL, w = colSpan * CELL, h = rowSpan * CELL;
  return {
    id: ++state.idCounter,
    team, type,
    colStart, rowStart, colSpan, rowSpan,
    x, y, w, h,
    cx: x + w / 2, cy: y + h / 2,
    health: maxHealth, maxHealth,
    damage, range, attackSpeed,
    cooldown: 0,
    alive: true,
    isTower: true,
    active: type === "king" ? false : true, // a torre-rei só ataca depois de "ativada"
  };
}

function buildTowers() {
  state.towers = [
    makeTower("enemy", "king", 5, 0, 2, 2, 2400, 70, 150, 0.7),
    makeTower("enemy", "princess", 1, 2, 2, 2, 1400, 50, 150, 0.9),
    makeTower("enemy", "princess", 9, 2, 2, 2, 1400, 50, 150, 0.9),
    makeTower("player", "king", 5, 12, 2, 2, 2400, 70, 150, 0.7),
    makeTower("player", "princess", 1, 10, 2, 2, 1400, 50, 150, 0.9),
    makeTower("player", "princess", 9, 10, 2, 2, 1400, 50, 150, 0.9),
  ];
}

function cellOverlapsAnyTower(col, row) {
  for (const t of state.towers) {
    if (col >= t.colStart && col < t.colStart + t.colSpan &&
        row >= t.rowStart && row < t.rowStart + t.rowSpan) return true;
  }
  return false;
}

function isValidPlayerDeployCell(col, row) {
  return row >= 8 && row <= 13 && col >= 0 && col < COLS && !cellOverlapsAnyTower(col, row);
}
function isValidEnemyDeployCell(col, row) {
  return row >= 0 && row <= 5 && col >= 0 && col < COLS && !cellOverlapsAnyTower(col, row);
}

function nearestBridgeX(x) {
  let best = BRIDGES[0], bd = Infinity;
  for (const b of BRIDGES) {
    const cx = (b.colStart + b.colSpan / 2) * CELL;
    const d = Math.abs(x - cx);
    if (d < bd) { bd = d; best = b; }
  }
  return (best.colStart + best.colSpan / 2) * CELL;
}

// ---------------------------------------------------------------
// ENTIDADES: posição / distância genéricas (torres têm cx/cy, tropas x/y)
// ---------------------------------------------------------------
function getEntityPos(e) { return e.isTower ? { x: e.cx, y: e.cy } : { x: e.x, y: e.y }; }
function getEntityRadius(e) { return e.isTower ? Math.min(e.w, e.h) / 2 : e.radius; }
function distance(a, b) {
  const pa = getEntityPos(a), pb = getEntityPos(b);
  return Math.hypot(pb.x - pa.x, pb.y - pa.y);
}
function moveToward(e, tx, ty, dt, speedOverride) {
  const speed = speedOverride !== undefined ? speedOverride : e.speed;
  const dx = tx - e.x, dy = ty - e.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) return;
  const step = Math.min(dist, speed * dt);
  e.x += (dx / dist) * step;
  e.y += (dy / dist) * step;
}

// ---------------------------------------------------------------
// CRIAÇÃO DE TROPAS
// ---------------------------------------------------------------
function spawnUnit(team, key, x, y) {
  const npc = NPC_TYPES[key];
  if (!npc) return null;
  const unit = {
    id: ++state.idCounter,
    team, key,
    x, y,
    health: npc.health, maxHealth: npc.health,
    speed: npc.speed, damage: npc.damage, range: npc.range, attackSpeed: npc.attackSpeed,
    combat: npc.combat, targetMode: npc.target,
    radius: npc.radius, color: npc.color, symbol: npc.symbol,
    projectileSpeed: npc.projectileSpeed || 300,
    cooldown: 0,
    target: null,
    alive: true,
    isTower: false,
    crossedRiver: false,
    bridgeX: nearestBridgeX(x),
    slowTimer: 0,
    slowFactor: 1,
  };
  state.units.push(unit);
  return unit;
}

function spawnUnitAtCell(team, key, col, row) {
  return spawnUnit(team, key, col * CELL + CELL / 2, row * CELL + CELL / 2);
}

// ---------------------------------------------------------------
// COMBATE
// ---------------------------------------------------------------
function fireProjectile(x, y, team, damage, speed, target) {
  state.projectiles.push({ x, y, team, damage, speed, target, dead: false });
}

function damageEntity(entity, dmg, attackerTeam) {
  if (!entity.alive) return;
  entity.health -= dmg;
  if (entity.health <= 0) {
    entity.health = 0;
    entity.alive = false;
    onEntityDeath(entity, attackerTeam);
  }
}

function onEntityDeath(entity, attackerTeam) {
  if (entity.isTower) {
    if (entity.type === "princess") {
      const king = state.towers.find(t => t.team === entity.team && t.type === "king");
      if (king) king.active = true; // regra clássica: torre-rei acorda quando uma lateral cai
    } else if (entity.type === "king") {
      endGame(attackerTeam);
    }
  }
}

function endGame(winnerTeam) {
  state.over = true;
  state.running = false;
  recordMatchResult(winnerTeam);
  showGameOverUI(winnerTeam);
}

// Atualiza e guarda o perfil do jogador com o resultado da partida —
// assim as estatísticas (e o último deck/dificuldade usados) sobrevivem
// a um refresh da página, graças ao localStorage (ver storage.js).
function recordMatchResult(winnerTeam) {
  currentProfile.stats.matches += 1;
  if (winnerTeam === "player") currentProfile.stats.wins += 1;
  else currentProfile.stats.losses += 1;
  currentProfile.lastDeck = state.player.deck.slice();
  currentProfile.lastDifficulty = state.difficulty;
  window.PlayerStorage.saveProfile(currentProfile);
}

// ---------------------------------------------------------------
// FEITIÇOS
// ---------------------------------------------------------------
// Aplica o efeito de um feitiço (dano de área e, opcionalmente, lentidão) a
// todas as tropas/torres do lado inimigo dentro de uma área QUADRADA,
// centrada em (x,y) — quadrado em vez de círculo, para condizer com o
// resto do tabuleiro quadriculado. Não é preciso alvo pré-selecionado.
function castSpell(team, key, x, y) {
  const spell = SPELL_TYPES[key];
  if (!spell) return;
  const enemyTeam = team === "player" ? "enemy" : "player";

  for (const u of state.units) {
    if (u.team !== enemyTeam || !u.alive) continue;
    if (Math.abs(u.x - x) <= spell.radius && Math.abs(u.y - y) <= spell.radius) {
      damageEntity(u, spell.damage, team);
      if (spell.slowFactor && u.alive) {
        u.slowFactor = spell.slowFactor;
        u.slowTimer = Math.max(u.slowTimer, spell.slowDuration);
      }
    }
  }
  for (const t of state.towers) {
    if (t.team !== enemyTeam || !t.alive) continue;
    if (Math.abs(t.cx - x) <= spell.radius && Math.abs(t.cy - y) <= spell.radius) {
      damageEntity(t, spell.damage, team);
    }
  }

  state.spellEffects.push(makeSpellEffect(x, y, spell));
}

// Caracteres usados na "explosão" — diferentes para fogo e para gelo.
function explosionChars(spell) {
  return spell.slowFactor ? ["*", "o", "."] : ["*", "x", "+"];
}

// Cria o efeito visual: um conjunto de partículas (caracteres) que nascem no
// centro e voam para fora até à borda do quadrado, desaparecendo no fim.
function makeSpellEffect(x, y, spell) {
  const chars = explosionChars(spell);
  const count = 14;
  const particles = [];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
    particles.push({
      angle,
      maxDist: spell.radius * (0.5 + Math.random() * 0.55),
      char: chars[Math.floor(Math.random() * chars.length)],
    });
  }
  return {
    x, y,
    radius: spell.radius,
    color: spell.color,
    symbol: spell.symbol,
    particles,
    timeLeft: 0.5,
    maxTime: 0.5,
  };
}

function updateSpellEffects(dt) {
  for (const s of state.spellEffects) s.timeLeft -= dt;
  state.spellEffects = state.spellEffects.filter(s => s.timeLeft > 0);
}

function findTarget(unit) {
  const enemyTeam = unit.team === "player" ? "enemy" : "player";
  const towers = state.towers.filter(t => t.team === enemyTeam && t.alive);
  const units = state.units.filter(u => u.team === enemyTeam && u.alive && u !== unit);

  let candidates;
  if (unit.targetMode === "towers") candidates = towers;
  else if (unit.targetMode === "troops") candidates = units;
  else candidates = towers.concat(units); // 'nearest'

  if (candidates.length === 0) return null;
  let best = null, bd = Infinity;
  for (const c of candidates) {
    const d = distance(unit, c);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

function updateUnit(unit, dt) {
  unit.cooldown = Math.max(0, unit.cooldown - dt);
  unit.slowTimer = Math.max(0, unit.slowTimer - dt);
  const effSpeed = unit.slowTimer > 0 ? unit.speed * unit.slowFactor : unit.speed;

  // Procura sempre um alvo, esteja ou não já do outro lado do rio — uma tropa
  // com um inimigo perto ataca imediatamente, não precisa de atravessar primeiro.
  if (!unit.target || !unit.target.alive) {
    unit.target = findTarget(unit);
  }

  if (unit.target) {
    const pos = getEntityPos(unit.target);
    const d = distance(unit, unit.target);
    const atkRange = unit.range + getEntityRadius(unit.target);
    if (d <= atkRange) {
      if (unit.cooldown <= 0) {
        if (unit.combat === "melee") {
          damageEntity(unit.target, unit.damage, unit.team);
        } else {
          fireProjectile(unit.x, unit.y, unit.team, unit.damage, unit.projectileSpeed, unit.target);
        }
        unit.cooldown = 1 / unit.attackSpeed;
      }
      return; // está a combater, não se move este frame
    }
  }

  // Sem alvo ao alcance: avança em direção ao objetivo.
  if (!unit.crossedRiver) {
    // Fase de travessia: vai pela ponte mais próxima. O ponto de destino fica
    // LOGO A SEGUIR ao rio (não no centro), para que o movimento leve a tropa
    // realmente para o outro lado em vez de parar a meio.
    const waypointY = unit.team === "player" ? RIVER_TOP_Y - 24 : RIVER_BOTTOM_Y + 24;
    moveToward(unit, unit.bridgeX, waypointY, dt, effSpeed);
    if (unit.team === "player" && unit.y <= RIVER_TOP_Y) unit.crossedRiver = true;
    if (unit.team === "enemy" && unit.y >= RIVER_BOTTOM_Y) unit.crossedRiver = true;
    return;
  }

  if (unit.target) {
    const pos = getEntityPos(unit.target);
    moveToward(unit, pos.x, pos.y, dt, effSpeed);
  } else {
    // Sem alvo visível (ex.: tropa focada em 'troops' sem inimigos por perto) -> avança
    const dir = unit.team === "player" ? -1 : 1;
    unit.y += dir * effSpeed * dt;
  }
}

// ---------------------------------------------------------------
// SEPARAÇÃO ENTRE TROPAS (evita que fiquem todas empilhadas no mesmo sítio)
// ---------------------------------------------------------------
function resolveUnitCollisions() {
  const units = state.units;
  const n = units.length;
  for (let i = 0; i < n; i++) {
    const a = units[i];
    if (!a.alive) continue;
    for (let j = i + 1; j < n; j++) {
      const b = units[j];
      if (!b.alive) continue;

      let dx = b.x - a.x, dy = b.y - a.y;
      let dist = Math.hypot(dx, dy);
      const minDist = (a.radius + b.radius) * 0.92; // pequena margem para poderem tocar-se em combate

      if (dist < minDist) {
        if (dist < 0.01) {
          // exatamente no mesmo ponto (ex.: acabaram de nascer na mesma célula) -> separa ao acaso
          const ang = Math.random() * Math.PI * 2;
          dx = Math.cos(ang); dy = Math.sin(ang); dist = 1;
        }
        const nx = dx / dist, ny = dy / dist;
        // corrige só metade do overlap por frame, para o afastamento ser suave e não "tremer"
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
      }
    }
  }
  // depois de empurradas, garante que nenhuma tropa saiu do tabuleiro
  for (const u of units) {
    if (!u.alive) continue;
    u.x = Math.max(u.radius, Math.min(COLS * CELL - u.radius, u.x));
    u.y = Math.max(u.radius, Math.min(ROWS * CELL - u.radius, u.y));
  }
}

function updateProjectiles(dt) {
  for (const p of state.projectiles) {
    if (p.dead) continue;
    if (!p.target || !p.target.alive) { p.dead = true; continue; }
    const pos = getEntityPos(p.target);
    moveToward(p, pos.x, pos.y, dt);
    const d = Math.hypot(pos.x - p.x, pos.y - p.y);
    if (d < 10) {
      damageEntity(p.target, p.damage, p.team);
      p.dead = true;
    }
  }
  state.projectiles = state.projectiles.filter(p => !p.dead);
}

function towersAttack(dt) {
  for (const t of state.towers) {
    if (!t.alive) continue;
    if (t.type === "king" && !t.active) continue;
    t.cooldown = Math.max(0, t.cooldown - dt);
    if (t.cooldown > 0) continue;

    const enemyTeam = t.team === "player" ? "enemy" : "player";
    let best = null, bd = Infinity;
    for (const u of state.units) {
      if (u.team !== enemyTeam || !u.alive) continue;
      const d = distance(t, u);
      if (d <= t.range && d < bd) { bd = d; best = u; }
    }
    if (best) {
      fireProjectile(t.cx, t.cy, t.team, t.damage, 380, best);
      t.cooldown = 1 / t.attackSpeed;
    }
  }
}

// ---------------------------------------------------------------
// LOOP PRINCIPAL
// ---------------------------------------------------------------
function update(dt) {
  state.player.mana = Math.min(MAX_MANA, state.player.mana + dt * MANA_PER_SECOND);
  state.enemy.mana = Math.min(MAX_MANA, state.enemy.mana + dt * MANA_PER_SECOND);

  for (const u of state.units) { if (u.alive) updateUnit(u, dt); }
  state.units = state.units.filter(u => u.alive);
  resolveUnitCollisions();

  updateProjectiles(dt);
  towersAttack(dt);
  updateSpellEffects(dt);

  updateManaUI();
  updateHandUI();

  if (window.AI) window.AI.update(dt);
}

function loop(ts) {
  if (!state.lastTime) state.lastTime = ts;
  let dt = (ts - state.lastTime) / 1000;
  state.lastTime = ts;
  if (dt > 0.05) dt = 0.05; // evita saltos grandes se o separador ficar em segundo plano

  if (state.running && !state.over) update(dt);
  render();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------
// DESENHO (CANVAS)
// ---------------------------------------------------------------
const MONO = "'Courier New', ui-monospace, Consolas, monospace";

// ---------------------------------------------------------------
// ÍCONES DAS TROPAS (pré-carregados como imagens para o <canvas>)
// ---------------------------------------------------------------
// Guardado atrás de "typeof Image" para não rebentar em ambientes sem
// DOM (ex.: testes automáticos em Node); no navegador funciona normalmente.
const NPC_ICON_IMAGES = {};
if (typeof Image !== "undefined" && typeof NPC_ICONS !== "undefined") {
  for (const key of Object.keys(NPC_ICONS)) {
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(NPC_ICONS[key]);
    NPC_ICON_IMAGES[key] = img;
  }
}

// Barra de vida/mana em texto puro, ex: "[####------]"
function asciiBar(pct, length) {
  const filled = Math.max(0, Math.min(length, Math.round(pct * length)));
  return "[" + "#".repeat(filled) + "-".repeat(length - filled) + "]";
}

function drawAsciiBorder(ctx) {
  ctx.font = "bold 11px " + MONO;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#16181b"; // tinta preta plana (canvas não lê variáveis CSS)

  // topo e fundo: padrão "#####." repetido (uma muralha com aberturas regulares)
  for (let c = 0; c < COLS; c++) {
    const ch = c % 6 === 5 ? "." : "#";
    const x = BORDER + c * CELL + CELL / 2;
    ctx.fillText(ch, x, BORDER / 2);
    ctx.fillText(ch, x, BORDER + ROWS * CELL + BORDER / 2);
  }
  // cantos, tal como no desenho original (um "." antes/depois da muralha)
  ctx.fillText(".", BORDER / 2, BORDER / 2);
  ctx.fillText(".", BORDER + COLS * CELL + BORDER / 2, BORDER / 2);
  ctx.fillText(".", BORDER / 2, BORDER + ROWS * CELL + BORDER / 2);
  ctx.fillText(".", BORDER + COLS * CELL + BORDER / 2, BORDER + ROWS * CELL + BORDER / 2);

  // laterais: "#" com "." nas linhas junto ao rio, a sugerir as passagens
  for (let r = 0; r < ROWS; r++) {
    const ch = BORDER_GAP_ROWS.has(r) ? "." : "#";
    const y = BORDER + r * CELL + CELL / 2;
    ctx.fillText(ch, BORDER / 2, y);
    ctx.fillText(ch, BORDER + COLS * CELL + BORDER / 2, y);
  }
}

function drawBoardBase(ctx) {
  // fundo tipo papel, quadriculado com linhas finas (sem cor viva)
  ctx.fillStyle = "#e9e6da";
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

  ctx.strokeStyle = "rgba(22,24,27,0.12)";
  ctx.lineWidth = 1;
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c * CELL, 0); ctx.lineTo(c * CELL, ROWS * CELL); ctx.stroke();
  }
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath(); ctx.moveTo(0, r * CELL); ctx.lineTo(COLS * CELL, r * CELL); ctx.stroke();
  }

  // rio: linhas de "~" ; pontes: linhas de "="
  ctx.font = "bold 12px " + MONO;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let r = RIVER_ROW_START; r < RIVER_ROW_START + RIVER_ROW_SPAN; r++) {
    for (let c = 0; c < COLS; c++) {
      const onBridge = BRIDGES.some(b => c >= b.colStart && c < b.colStart + b.colSpan);
      ctx.fillStyle = onBridge ? "#6b551f" : "#3a5570";
      ctx.fillText(onBridge ? "=" : "~", c * CELL + CELL / 2, r * CELL + CELL / 2);
    }
  }
}

function drawDeployOverlay(ctx) {
  if (!state.running || state.over || !state.player.selectedCard) return;
  const def = ALL_CARDS[state.player.selectedCard];

  if (def && def.kind === "spell") {
    if (state.hoverX == null || state.hoverY == null) return;
    if (state.hoverX < 0 || state.hoverX >= COLS * CELL || state.hoverY < 0 || state.hoverY >= ROWS * CELL) return;

    // pré-visualização encaixada na célula (é onde o feitiço vai cair de facto)
    const col = Math.floor(state.hoverX / CELL), row = Math.floor(state.hoverY / CELL);
    const cx = col * CELL + CELL / 2, cy = row * CELL + CELL / 2;

    ctx.fillStyle = "rgba(107,42,42,0.12)";
    ctx.fillRect(cx - def.radius, cy - def.radius, def.radius * 2, def.radius * 2);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(cx - def.radius, cy - def.radius, def.radius * 2, def.radius * 2);
    ctx.setLineDash([]);
    return;
  }

  ctx.font = "9px " + MONO;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(34,61,102,0.55)";
  for (let r = 8; r <= 13; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!cellOverlapsAnyTower(c, r)) ctx.fillText(":", c * CELL + CELL / 2, r * CELL + CELL / 2);
    }
  }
}

function drawTowers(ctx) {
  for (const t of state.towers) {
    if (!t.alive) continue;
    const ink = t.team === "player" ? "#223d66" : "#6b2a2a";

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(t.x + 2, t.y + 2, t.w - 4, t.h - 4);

    ctx.fillStyle = "#6b551f";
    ctx.font = "bold 11px " + MONO;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("$$$", t.cx, t.cy - 3);

    ctx.fillStyle = ink;
    ctx.font = "7px " + MONO;
    ctx.fillText(asciiBar(t.health / t.maxHealth, 8), t.cx, t.cy + 10);

    if (t.type === "king" && !t.active) {
      ctx.fillStyle = "#4a4d52";
      ctx.font = "6px " + MONO;
      ctx.fillText("(inativa)", t.cx, t.cy + 20);
    }
  }
}

function drawUnits(ctx) {
  for (const u of state.units) {
    if (!u.alive) continue;
    const ink = u.team === "player" ? "#223d66" : "#6b2a2a";
    const box = u.radius * 1.7;

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(u.x - box / 2, u.y - box / 2, box, box);

    const icon = NPC_ICON_IMAGES[u.key];
    if (icon && icon.complete && icon.naturalWidth > 0) {
      const iconSize = box - 4;
      ctx.drawImage(icon, u.x - iconSize / 2, u.y - iconSize / 2, iconSize, iconSize);
    } else {
      // reserva: mostra a letra enquanto o ícone não carregou (ou se não existir)
      ctx.fillStyle = ink;
      ctx.font = "bold 11px " + MONO;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(u.symbol, u.x, u.y + 1);
    }

    ctx.fillStyle = ink;
    ctx.font = "6px " + MONO;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(asciiBar(u.health / u.maxHealth, 6), u.x, u.y - box / 2 - 7);
  }
}

function drawProjectiles(ctx) {
  ctx.fillStyle = "#6b551f";
  ctx.font = "bold 11px " + MONO;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const p of state.projectiles) ctx.fillText("*", p.x, p.y);
}

function drawSpellEffects(ctx) {
  for (const s of state.spellEffects) {
    const progress = 1 - s.timeLeft / s.maxTime; // 0 no impacto -> 1 no fim
    const alpha = Math.max(0, s.timeLeft / s.maxTime);
    ctx.globalAlpha = alpha;

    // quadrado da área afetada (em vez de círculo)
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(s.x - s.radius, s.y - s.radius, s.radius * 2, s.radius * 2);

    // explosão: caracteres a voar do centro para fora
    ctx.fillStyle = s.color;
    ctx.font = "bold 12px " + MONO;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const p of s.particles) {
      const dist = p.maxDist * progress;
      const px = s.x + Math.cos(p.angle) * dist;
      const py = s.y + Math.sin(p.angle) * dist;
      ctx.fillText(p.char, px, py);
    }

    // símbolo do feitiço no centro, maior, também a desaparecer
    ctx.font = "bold 17px " + MONO;
    ctx.fillText(s.symbol, s.x, s.y);
    ctx.globalAlpha = 1;
  }
}

function render() {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#e9e6da";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawAsciiBorder(ctx);

  ctx.save();
  ctx.translate(BORDER, BORDER);
  drawBoardBase(ctx);
  drawDeployOverlay(ctx);
  drawTowers(ctx);
  drawUnits(ctx);
  drawProjectiles(ctx);
  drawSpellEffects(ctx);
  ctx.restore();
}

// ---------------------------------------------------------------
// UI: NAVEGAÇÃO (Início / Perfil / Deck / Tutorial)
// ---------------------------------------------------------------
let currentProfile = null;

function getAvatar(id) {
  return AVATARS.find(a => a.id === id) || AVATARS[0];
}

function goHome() {
  homeGreetingEl.textContent = `Bem-vindo, ${currentProfile.name}.`;
  homeAvatarEl.innerHTML = getAvatar(currentProfile.avatarId).svg;
  showScreen(homeScreen);
}

enterBtn.addEventListener("click", () => {
  const typed = nameInput.value.trim();
  currentProfile.name = (typed || "Jogador").slice(0, 18);
  currentProfile.__loadedFromStorage = true;
  window.PlayerStorage.saveProfile(currentProfile);
  goHome();
});

btnGoProfile.addEventListener("click", () => {
  renderProfileScreen();
  showScreen(profileScreen);
});

btnGoDeck.addEventListener("click", () => {
  menuGreetingEl.textContent = "Escolhe 3 cartas para o teu deck.";
  preselectDeckFromProfile(currentProfile);
  showScreen(menuScreen);
});

btnGoTutorial.addEventListener("click", () => openTutorial());

function openTutorial() { tutorialOverlay.classList.remove("hidden"); }
function closeTutorial() { tutorialOverlay.classList.add("hidden"); }
tutorialBtnMenu.addEventListener("click", openTutorial);
tutorialCloseBtn.addEventListener("click", closeTutorial);
tutorialCloseX.addEventListener("click", closeTutorial);

backHomeFromDeckBtn.addEventListener("click", goHome);
backHomeFromProfileBtn.addEventListener("click", goHome);

changeNameBtnProfile.addEventListener("click", () => {
  nameInput.value = currentProfile.name;
  showScreen(welcomeScreen);
  nameInput.focus();
});

// ---------------------------------------------------------------
// UI: PERFIL (estatísticas + avatar + seed)
// ---------------------------------------------------------------
function buildAvatarPicker() {
  avatarPickerEl.innerHTML = "";
  for (const avatar of AVATARS) {
    const div = document.createElement("div");
    div.className = "avatar-option";
    div.dataset.id = avatar.id;
    div.title = avatar.name;
    div.innerHTML = avatar.svg;
    div.addEventListener("click", () => {
      currentProfile.avatarId = avatar.id;
      window.PlayerStorage.saveProfile(currentProfile);
      [...avatarPickerEl.children].forEach(c => c.classList.toggle("selected", c.dataset.id === avatar.id));
      homeAvatarEl.innerHTML = avatar.svg;
    });
    avatarPickerEl.appendChild(div);
  }
}

function renderProfileScreen() {
  profileNameEl.textContent = currentProfile.name;
  statMatchesEl.textContent = currentProfile.stats.matches;
  statWinsEl.textContent = currentProfile.stats.wins;
  statLossesEl.textContent = currentProfile.stats.losses;
  [...avatarPickerEl.children].forEach(c => c.classList.toggle("selected", c.dataset.id === currentProfile.avatarId));
  seedTextarea.value = "";
  seedFeedback.textContent = "";
}

seedExportBtn.addEventListener("click", () => {
  const seed = window.PlayerStorage.exportSeed(currentProfile);
  seedTextarea.value = seed;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(seed)
      .then(() => { seedFeedback.textContent = "Seed copiada para a área de transferência!"; })
      .catch(() => { seedFeedback.textContent = "Seed gerada — copia o texto acima."; });
  } else {
    seedFeedback.textContent = "Seed gerada — copia o texto acima.";
  }
});

seedImportBtn.addEventListener("click", () => {
  const imported = window.PlayerStorage.importSeed(seedTextarea.value);
  if (!imported) {
    seedFeedback.textContent = "Seed inválida — verifica o texto colado.";
    return;
  }
  imported.__loadedFromStorage = true;
  currentProfile = imported;
  window.PlayerStorage.saveProfile(currentProfile);
  renderProfileScreen();
  homeGreetingEl.textContent = `Bem-vindo, ${currentProfile.name}.`;
  homeAvatarEl.innerHTML = getAvatar(currentProfile.avatarId).svg;
  seedFeedback.textContent = "Importado com sucesso!";
});

function preselectDeckFromProfile(profile) {
  selectedDeck = [];
  [...cardPickerEl.children].forEach(div => div.classList.remove("selected"));
  if (Array.isArray(profile.lastDeck)) {
    for (const key of profile.lastDeck) {
      if (!ALL_CARDS[key] || selectedDeck.length >= 3) continue;
      const div = [...cardPickerEl.children].find(d => d.dataset.key === key);
      if (div) { selectedDeck.push(key); div.classList.add("selected"); }
    }
  }
  deckCountEl.textContent = selectedDeck.length;
  startBtn.disabled = selectedDeck.length !== 3;

  const level = profile.lastDifficulty || 1;
  chosenDifficulty = level;
  difficultyOptionsEl.querySelectorAll(".diff-btn").forEach(b => {
    b.classList.toggle("selected", parseInt(b.dataset.level, 10) === level);
  });
}

// ---------------------------------------------------------------
// UI: MENU / DECK BUILDER
// ---------------------------------------------------------------
let selectedDeck = [];
let chosenDifficulty = 1;

// Mostra o ícone SVG da tropa (se existir) ou, como reserva, a letra —
// usado tanto no deck builder como na mão de cartas.
function cardGlyphHTML(key, def) {
  if (def.kind === "troop" && typeof NPC_ICONS !== "undefined" && NPC_ICONS[key]) {
    return NPC_ICONS[key];
  }
  return `<span class="glyph-letter">${def.symbol}</span>`;
}

function buildCardPicker() {
  cardPickerEl.innerHTML = "";
  for (const key of ALL_CARD_LIST) {
    const def = ALL_CARDS[key];
    const div = document.createElement("div");
    div.className = "pick-card";
    div.dataset.key = key;
    const stats = def.kind === "spell"
      ? `<span>⚡${def.cost}</span><span>⚔${def.damage}</span><span>◎${def.radius}</span>`
      : `<span>⚡${def.cost}</span><span>⚔${def.damage}</span><span>❤${def.health}</span>`;
    div.innerHTML = `
      <span class="glyph">${cardGlyphHTML(key, def)}</span>
      <span class="pname">${def.name}</span>
      <span class="pdesc">${def.description}</span>
      <div class="stats">${stats}</div>
    `;
    div.addEventListener("click", () => toggleDeckCard(key, div));
    cardPickerEl.appendChild(div);
  }
}

function toggleDeckCard(key, div) {
  const idx = selectedDeck.indexOf(key);
  if (idx >= 0) {
    selectedDeck.splice(idx, 1);
    div.classList.remove("selected");
  } else {
    if (selectedDeck.length >= 3) return;
    selectedDeck.push(key);
    div.classList.add("selected");
  }
  deckCountEl.textContent = selectedDeck.length;
  startBtn.disabled = selectedDeck.length !== 3;
}

difficultyOptionsEl.querySelectorAll(".diff-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    difficultyOptionsEl.querySelectorAll(".diff-btn").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    chosenDifficulty = parseInt(btn.dataset.level, 10);
  });
});

startBtn.addEventListener("click", () => {
  if (selectedDeck.length !== 3) return;
  showScreen(gameScreen);
  initGame(selectedDeck, chosenDifficulty);
});

function leaveGameToHome() {
  state.running = false;
  goHome();
}
menuReturnBtn.addEventListener("click", leaveGameToHome);
backToMenuBtn.addEventListener("click", leaveGameToHome);
rematchBtn.addEventListener("click", () => {
  showScreen(gameScreen);
  initGame(state.player.deck, state.difficulty);
});

// ---------------------------------------------------------------
// UI: JOGO (mão de cartas, mana, cliques no tabuleiro)
// ---------------------------------------------------------------
function renderHand() {
  handEl.innerHTML = "";
  for (const key of state.player.deck) {
    const def = ALL_CARDS[key];
    const div = document.createElement("div");
    div.className = "card";
    div.dataset.key = key;
    div.innerHTML = `<span class="glyph">${cardGlyphHTML(key, def)}</span><span class="cname">${def.name}</span><span class="cost">${def.cost}</span>`;
    div.addEventListener("click", () => selectCard(key));
    handEl.appendChild(div);
  }
}

function selectCard(key) {
  state.player.selectedCard = state.player.selectedCard === key ? null : key;
  [...handEl.children].forEach(c => c.classList.toggle("selected", c.dataset.key === state.player.selectedCard));
}

function updateHandUI() {
  for (const c of handEl.children) {
    const cost = ALL_CARDS[c.dataset.key].cost;
    c.classList.toggle("disabled", state.player.mana < cost);
  }
}

function updateManaUI() {
  playerManaAscii.textContent = asciiBar(state.player.mana / MAX_MANA, 10);
  playerManaValue.textContent = Math.floor(state.player.mana);
  enemyManaAscii.textContent = asciiBar(state.enemy.mana / MAX_MANA, 10);
  enemyManaValue.textContent = Math.floor(state.enemy.mana);
}

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width, scaleY = canvas.height / rect.height;
  state.hoverX = (e.clientX - rect.left) * scaleX - BORDER;
  state.hoverY = (e.clientY - rect.top) * scaleY - BORDER;
});
canvas.addEventListener("mouseleave", () => {
  state.hoverX = null;
  state.hoverY = null;
});

canvas.addEventListener("click", (e) => {
  if (!state.running || state.over || !state.player.selectedCard) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width, scaleY = canvas.height / rect.height;
  const x = (e.clientX - rect.left) * scaleX - BORDER;
  const y = (e.clientY - rect.top) * scaleY - BORDER;
  const col = Math.floor(x / CELL), row = Math.floor(y / CELL);

  const key = state.player.selectedCard;
  const def = ALL_CARDS[key];
  if (!def || state.player.mana < def.cost) return;

  if (def.kind === "spell") {
    // feitiços podem ser lançados em qualquer célula do tabuleiro, incluindo o lado inimigo
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
    state.player.mana -= def.cost;
    castSpell("player", key, col * CELL + CELL / 2, row * CELL + CELL / 2);
  } else {
    // tropas só podem ser colocadas no teu próprio lado do tabuleiro
    if (!isValidPlayerDeployCell(col, row)) return;
    state.player.mana -= def.cost;
    spawnUnitAtCell("player", key, col, row);
  }

  state.player.selectedCard = null;
  [...handEl.children].forEach(c => c.classList.remove("selected"));
});

function showGameOverUI(winnerTeam) {
  gameOverTitle.textContent = winnerTeam === "player" ? "Vitória!" : "Derrota...";
  const base = winnerTeam === "player"
    ? "Destruíste a torre principal inimiga."
    : "A tua torre principal foi destruída.";
  const s = currentProfile.stats;
  gameOverText.textContent = `${base} (Vitórias: ${s.wins} | Derrotas: ${s.losses})`;
  gameOverOverlay.classList.remove("hidden");
}

// ---------------------------------------------------------------
// INÍCIO / REINÍCIO DE PARTIDA
// ---------------------------------------------------------------
function initGame(deck, difficulty) {
  state.idCounter = 0;
  state.units = [];
  state.projectiles = [];
  state.spellEffects = [];
  state.player = { mana: 5, deck: deck.slice(), selectedCard: null };
  state.enemy = { mana: 5, deck: ALL_CARD_LIST.slice() }; // a IA tem acesso a todo o roster (tropas + feitiços)
  state.difficulty = difficulty;
  state.over = false;
  state.running = true;
  state.lastTime = 0;

  buildTowers();
  renderHand();
  gameOverOverlay.classList.add("hidden");
}

// ---------------------------------------------------------------
// API EXPOSTA PARA ai.js
// ---------------------------------------------------------------
window.Game = {
  get state() { return state; },
  CELL, COLS, ROWS,
  RIVER_TOP_Y, RIVER_BOTTOM_Y, RIVER_CENTER_Y,
  BRIDGES,
  ALL_CARDS, ALL_CARD_LIST,
  isValidEnemyDeployCell,
  isValidPlayerDeployCell,
  spawnUnitAtCell,
  castSpellAt: castSpell,
};

// ---------------------------------------------------------------
// ARRANQUE
// ---------------------------------------------------------------
buildAvatarPicker();
buildCardPicker();

(function initProfile() {
  const loaded = window.PlayerStorage.loadProfile();
  if (loaded) {
    currentProfile = loaded;
    currentProfile.__loadedFromStorage = true;
    goHome();
  } else {
    currentProfile = window.PlayerStorage.createDefaultProfile("");
    currentProfile.__loadedFromStorage = false;
    showScreen(welcomeScreen);
  }
})();

requestAnimationFrame(loop);
