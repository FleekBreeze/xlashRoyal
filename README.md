# Torres & Tropas

Um clone simplificado do Clash Royale em HTML/CSS/JS puro (sem dependências,
sem build step — basta abrir `index.html`).

## Como jogar

1. Abre `index.html` no navegador.
2. Na primeira vez, diz o teu nome. Da segunda vez em diante, o jogo
   reconhece-te automaticamente (fica guardado no localStorage do
   navegador) e leva-te direto ao **Início**.
3. No **Início** tens três botões: **Profile** (estatísticas + avatar +
   importar/exportar dados), **Deck** (escolher as tuas cartas) e
   **Tutorial** (objetivo do jogo e como a mana funciona).
4. No Deck, escolhe 3 cartas (tropas ou feitiços) e o nível da IA, depois
   "Começar Batalha".
5. Clica numa carta na tua mão e depois numa célula do teu lado do
   tabuleiro para a colocar. A mana enche +1 por segundo (máx. 10).
6. As tropas movem-se, atravessam o rio pelas pontes e combatem sozinhas.
   O objetivo é destruir a torre principal ("$$$" central) do inimigo antes
   que ele destrua a tua.

## Estrutura dos ficheiros

- **`npcs.js`** — ficheiro dedicado a definir as tropas. Cada tropa tem:
  símbolo, tipo de combate (`melee`/`ranged`), foco de ataque
  (`troops`/`towers`/`nearest`), custo de mana, velocidade, dano e vida.
  Para adicionar uma tropa nova, basta acrescentar uma entrada a
  `NPC_TYPES` — não é preciso mexer em mais nenhum ficheiro para ela
  aparecer no menu e no jogo.
- **`npc-icons.js`** — os ícones SVG das tropas (mesmo estilo pixelado dos
  avatares), usados nas cartas e no tabuleiro em vez da letra. Se uma
  tropa não tiver ícone aqui, o jogo mostra a letra dela como reserva.
- **`spells.js`** — ficheiro dedicado aos feitiços (cartas que não colocam
  uma tropa, fazem logo um efeito de área instantâneo: dano, lentidão,
  etc). Mesma lógica do `npcs.js`: acrescenta uma entrada a `SPELL_TYPES`
  e aparece automaticamente no deck builder e na mão de cartas.
- **`avatars.js`** — os avatares SVG que aparecem no ecrã de Perfil.
  Acrescenta uma entrada a `AVATARS` (com um `id`, `name` e o markup SVG)
  para adicionar mais opções.
- **`storage.js`** — perfil do jogador (nome + avatar + estatísticas +
  último deck/dificuldade usados), guardado no `localStorage` do
  navegador. Também gera e lê uma "seed" em texto (`TET1-...`) para
  exportares o teu progresso e o importares noutro navegador/dispositivo,
  já que o jogo não tem servidor.
- **`ai.js`** — lógica do adversário controlado pelo computador, com 3
  níveis de dificuldade (Recruta / Veterano / Comandante). Também decide
  quando vale a pena lançar um feitiço (quando apanha várias tropas de
  uma vez). Comunica com o motor do jogo só através de `window.Game`, por
  isso é fácil de substituir mais tarde por um jogador humano (modo online).
- **`game.js`** — motor do jogo: navegação entre ecrãs (Início / Profile /
  Deck / Jogo), tutorial, tabuleiro, torres, combate, separação entre
  tropas (para não ficarem empilhadas), feitiços, mana e desenho em
  `<canvas>` no estilo ASCII.
- **`index.html`** / **`style.css`** — estrutura e visual: janelas com
  barra de título e botões com relevo 3D, ao estilo Windows 98/XP (cinza
  clássico, azul-marinho, sem gradientes néon nem visual de terminal). O
  tabuleiro do jogo em si mantém-se no estilo ASCII/monospace por dentro
  dessa janela.

## Tropas iniciais

| Símbolo | Nome            | Combate | Foco    | Custo | Notas                                  |
|---------|-----------------|---------|---------|-------|-----------------------------------------|
| g       | Goblin          | Melee   | Nearest | 2     | Barato, fraco, tem de chegar perto      |
| G       | Goblin Grande   | Melee   | Nearest | 4     | Mais forte e mais vida que o goblin     |
| C       | Cowboy          | Melee   | Towers  | 4     | Rápido, ignora tropas, só quer torres   |
| a       | Arqueiro        | Ranged  | Nearest | 3     | Dispara `*` à distância                 |
| A       | Arqueiro Grande | Ranged  | Nearest | 5     | Mais dano, vida e alcance               |

## Feitiços iniciais

| Símbolo | Nome          | Custo | Notas                                                  |
|---------|---------------|-------|---------------------------------------------------------|
| F       | Bola de Fogo  | 4     | Dano de área instantâneo, pode ser lançado em qualquer célula do tabuleiro (incluindo lado inimigo) |
| R       | Raio de Gelo  | 3     | Dano ligeiro + lentifica as tropas apanhadas por ~3.5s   |

No deck builder escolhes sempre 3 cartas no total, podendo misturar tropas
e feitiços como quiseres.

## Próximos passos (sugestões para o multiplayer online)

- `ai.js` está isolado de propósito: no modo online, `window.AI.update()`
  deixa de ser chamado e as jogadas do segundo jogador chegam por
  WebSocket/WebRTC e passam pelas mesmas funções `Game.spawnUnitAtCell(...)`.
- O estado do jogo (`state` em `game.js`) já está todo centralizado num
  único objeto, o que facilita serializar e sincronizar entre dois clientes.
- Terás de mover a simulação de combate para um servidor (ou usar
  lockstep determinístico) para evitar batota, já que atualmente tudo
  corre no cliente.

## Licença

Open source — usa, adapta e distribui como quiseres.
