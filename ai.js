/**
 * ai.js
 * ------------------------------------------------------------
 * IA do adversário. Comunica com o motor do jogo (game.js) através
 * do objeto global `window.Game`, para se manter desacoplada e fácil
 * de substituir mais tarde por um jogador humano (modo online).
 *
 * 3 níveis:
 *   1 — Recruta:    joga cartas quase ao acaso.
 *   2 — Veterano:   defende quando vê ameaças, ataca de vez em quando.
 *   3 — Comandante: escolhe contra-tropas específicas, guarda mana de
 *                   reserva e ataca com mais força quando o jogador
 *                   está com pouca mana para defender.
 *
 * A IA tem também acesso aos feitiços (fireball/gelo): antes de decidir
 * uma jogada normal, verifica sempre se vale a pena lançar um feitiço
 * (isto é, se apanha pelo menos 2 tropas inimigas na área). Se sim, tem
 * prioridade sobre uma simples contra-tropa.
 *
 * Nota: esta IA "vê" a mana do jogador para poder decidir o timing dos
 * ataques — é uma simplificação razoável para o modo 1-jogador-vs-IA.
 * No modo online (planeado para o futuro) a IA será substituída pelo
 * outro jogador e esta informação deixará de estar disponível.
 */

(function () {
  let sinceLastDecision = 0;
  let nextDelay = 2;

  function affordableCards(deck, mana) {
    return deck.filter(k => ALL_CARDS[k].cost <= mana);
  }

  function randomValidEnemyCell(g) {
    for (let tries = 0; tries < 40; tries++) {
      const col = Math.floor(Math.random() * g.COLS);
      const row = Math.floor(Math.random() * 6); // linhas 0-5 pertencem à IA
      if (g.isValidEnemyDeployCell(col, row)) return { col, row };
    }
    return { col: 5, row: 4 };
  }

  // Tenta colocar perto de uma coordenada X (ex.: perto de uma ameaça ou de uma ponte)
  function cellNearX(g, x, rowPreference) {
    const col = Math.max(0, Math.min(g.COLS - 1, Math.round(x / g.CELL)));
    for (const row of rowPreference) {
      if (g.isValidEnemyDeployCell(col, row)) return { col, row };
      // tenta colunas vizinhas se a preferida estiver ocupada por uma torre
      for (let off = 1; off <= 2; off++) {
        if (g.isValidEnemyDeployCell(col - off, row)) return { col: col - off, row };
        if (g.isValidEnemyDeployCell(col + off, row)) return { col: col + off, row };
      }
    }
    return randomValidEnemyCell(g);
  }

  // Uma posição qualquer no lado do jogador, para a IA "Recruta" atirar
  // feitiços sem muita pontaria quando não há tropas visíveis.
  function randomPixelInPlayerHalf(g) {
    const col = Math.floor(Math.random() * g.COLS);
    const row = 8 + Math.floor(Math.random() * 6);
    return { x: col * g.CELL + g.CELL / 2, y: row * g.CELL + g.CELL / 2 };
  }

  // Tropas do jogador já dentro ou perto do território da IA (zona do rio para cima)
  function getPlayerThreats(g, state) {
    return state.units
      .filter(u => u.team === "player" && u.alive && u.y < g.RIVER_BOTTOM_Y + 40)
      .sort((a, b) => a.y - b.y); // as mais avançadas primeiro
  }

  // Encontra o ponto onde um feitiço apanharia mais tropas do jogador de uma vez.
  // Devolve null se não houver nenhuma tropa do jogador em jogo.
  function bestSpellTarget(state, spellDef) {
    const playerUnits = state.units.filter(u => u.team === "player" && u.alive);
    if (playerUnits.length === 0) return null;
    let best = null, bestCount = 0;
    for (const u of playerUnits) {
      let count = 0;
      for (const v of playerUnits) {
        if (Math.hypot(u.x - v.x, u.y - v.y) <= spellDef.radius) count++;
      }
      if (count > bestCount) { bestCount = count; best = u; }
    }
    return best ? { x: best.x, y: best.y, count: bestCount } : null;
  }

  function playTroop(g, state, key, cell) {
    state.enemy.mana -= ALL_CARDS[key].cost;
    g.spawnUnitAtCell("enemy", key, cell.col, cell.row);
  }

  function playSpell(g, state, key, x, y) {
    state.enemy.mana -= ALL_CARDS[key].cost;
    g.castSpellAt("enemy", key, x, y);
  }

  // ---------------- NÍVEL 1 — Recruta ----------------
  function easyDecision(g, state) {
    const affordable = affordableCards(state.enemy.deck, state.enemy.mana);
    if (affordable.length === 0) return;
    const key = affordable[Math.floor(Math.random() * affordable.length)];
    const def = ALL_CARDS[key];

    if (def.kind === "spell") {
      const target = bestSpellTarget(state, def) || randomPixelInPlayerHalf(g);
      playSpell(g, state, key, target.x, target.y);
    } else {
      playTroop(g, state, key, randomValidEnemyCell(g));
    }
  }

  // ---------------- NÍVEL 2 — Veterano ----------------
  function mediumDecision(g, state) {
    const affordable = affordableCards(state.enemy.deck, state.enemy.mana);
    if (affordable.length === 0) return;
    const affordableSpells = affordable.filter(k => ALL_CARDS[k].kind === "spell");
    const affordableTroops = affordable.filter(k => ALL_CARDS[k].kind !== "spell");

    // um feitiço bem aproveitado (pelo menos 2 tropas apanhadas) tem prioridade
    for (const sk of affordableSpells) {
      const target = bestSpellTarget(state, ALL_CARDS[sk]);
      if (target && target.count >= 2) {
        playSpell(g, state, sk, target.x, target.y);
        return;
      }
    }

    const threats = getPlayerThreats(g, state);
    if (threats.length > 0 && affordableTroops.length > 0) {
      // defende com a tropa mais barata disponível, perto da ameaça
      const defender = affordableTroops.slice().sort((a, b) => ALL_CARDS[a].cost - ALL_CARDS[b].cost)[0];
      const cell = cellNearX(g, threats[0].x, [4, 5, 3, 2]);
      playTroop(g, state, defender, cell);
      return;
    }

    // sem ameaças: ataca de vez em quando se tiver mana suficiente
    if (affordableTroops.length > 0 && state.enemy.mana >= 4 && Math.random() < 0.55) {
      const attacker = affordableTroops.slice().sort((a, b) => ALL_CARDS[b].cost - ALL_CARDS[a].cost)[0];
      const bridgeCol = Math.random() < 0.5 ? 2 : 9;
      const cell = cellNearX(g, bridgeCol * g.CELL, [5, 4]);
      playTroop(g, state, attacker, cell);
    }
  }

  // ---------------- NÍVEL 3 — Comandante ----------------
  function hardDecision(g, state) {
    const affordable = affordableCards(state.enemy.deck, state.enemy.mana);
    if (affordable.length === 0) return;
    const affordableSpells = affordable.filter(k => ALL_CARDS[k].kind === "spell");
    const affordableTroops = affordable.filter(k => ALL_CARDS[k].kind !== "spell");

    for (const sk of affordableSpells) {
      const target = bestSpellTarget(state, ALL_CARDS[sk]);
      if (target && target.count >= 2) {
        playSpell(g, state, sk, target.x, target.y);
        return;
      }
    }

    const threats = getPlayerThreats(g, state);
    if (threats.length > 0 && affordableTroops.length > 0) {
      const threat = threats[0];
      const threatDef = ALL_CARDS[threat.key];
      let counter;
      if (threatDef.combat === "ranged") {
        // contra arqueiros: manda tropa rápida de combate próximo
        counter = affordableTroops.find(k => k === "C") ||
                  affordableTroops.find(k => ALL_CARDS[k].combat === "melee") ||
                  affordableTroops[0];
      } else {
        // contra melee: prefere responder com arqueiro (dano à distância, sem levar tanto dano)
        counter = affordableTroops.find(k => ALL_CARDS[k].combat === "ranged") ||
                  affordableTroops.find(k => k === "G") ||
                  affordableTroops[0];
      }
      const cell = cellNearX(g, threat.x, [4, 5, 3, 2]);
      playTroop(g, state, counter, cell);
      return;
    }

    // sem ameaças imediatas: guarda sempre uma reserva mínima de mana
    if (affordableTroops.length > 0) {
      const reserve = 3;
      const cheapest = Math.min(...affordableTroops.map(k => ALL_CARDS[k].cost));
      if (state.enemy.mana - reserve >= cheapest) {
        const playerWeak = state.player.mana < 3; // jogador com pouca mana defende pior
        const sorted = affordableTroops.slice().sort((a, b) => ALL_CARDS[b].cost - ALL_CARDS[a].cost);
        const attacker = playerWeak ? sorted[0] : sorted[Math.floor(sorted.length / 2)];
        const bridgeCol = Math.random() < 0.5 ? 2 : 9;
        const cell = cellNearX(g, bridgeCol * g.CELL, [5, 4]);
        playTroop(g, state, attacker, cell);
      }
    }
  }

  const AI = {
    update(dt) {
      const g = window.Game;
      if (!g) return;
      const state = g.state;
      if (!state.running || state.over) return;

      sinceLastDecision += dt;
      if (sinceLastDecision < nextDelay) return;
      sinceLastDecision = 0;

      const level = state.difficulty;
      if (level === 1) { easyDecision(g, state); nextDelay = 3 + Math.random() * 3; }
      else if (level === 2) { mediumDecision(g, state); nextDelay = 1.6 + Math.random() * 2; }
      else { hardDecision(g, state); nextDelay = 0.9 + Math.random() * 1.4; }
    },
  };

  window.AI = AI;
})();
