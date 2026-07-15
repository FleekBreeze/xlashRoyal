/**
 * storage.js
 * ------------------------------------------------------------
 * Guarda o perfil do jogador (nome + estatísticas + últimas escolhas) no
 * localStorage do navegador, e permite exportar/importar esse perfil como
 * um texto ("seed") — útil para levares o teu progresso para outro
 * navegador ou dispositivo, já que isto corre tudo só no browser, sem
 * servidor.
 *
 * Formato da seed: "TET1-" + base64(JSON do perfil). O prefixo é só para
 * reconhecermos rapidamente se um texto colado é ou não uma seed válida.
 */

const PROFILE_STORAGE_KEY = "torresETropas_profile_v1";
const SEED_PREFIX = "TET1-";

function createDefaultProfile(name) {
  return {
    name: (name || "Jogador").slice(0, 18),
    avatarId: "guarda",
    stats: { wins: 0, losses: 0, matches: 0 },
    lastDeck: null,
    lastDifficulty: 1,
  };
}

function normalizeProfile(profile) {
  if (!profile || typeof profile.name !== "string") return null;
  profile.name = profile.name.slice(0, 18) || "Jogador";
  profile.avatarId = profile.avatarId || "guarda";
  profile.stats = profile.stats && typeof profile.stats === "object"
    ? profile.stats
    : { wins: 0, losses: 0, matches: 0 };
  profile.stats.wins = profile.stats.wins || 0;
  profile.stats.losses = profile.stats.losses || 0;
  profile.stats.matches = profile.stats.matches || 0;
  profile.lastDeck = Array.isArray(profile.lastDeck) ? profile.lastDeck : null;
  profile.lastDifficulty = [1, 2, 3].includes(profile.lastDifficulty) ? profile.lastDifficulty : 1;
  return profile;
}

function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    return normalizeProfile(JSON.parse(raw));
  } catch (e) {
    console.warn("Não foi possível ler o perfil guardado:", e);
    return null;
  }
}

function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch (e) {
    console.warn("Não foi possível guardar o perfil (localStorage indisponível?):", e);
    return false;
  }
}

// ---- codificação/decodificação da seed em base64, segura para acentos ----
function toBase64Unicode(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  bytes.forEach(b => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

function fromBase64Unicode(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function exportSeed(profile) {
  return SEED_PREFIX + toBase64Unicode(JSON.stringify(profile));
}

// Devolve o perfil (objeto) se a seed for válida, ou null se não conseguir ler.
function importSeed(seedText) {
  try {
    const trimmed = String(seedText || "").trim();
    const body = trimmed.startsWith(SEED_PREFIX) ? trimmed.slice(SEED_PREFIX.length) : trimmed;
    const profile = JSON.parse(fromBase64Unicode(body));
    return normalizeProfile(profile);
  } catch (e) {
    return null;
  }
}

if (typeof window !== "undefined") {
  window.PlayerStorage = {
    createDefaultProfile,
    loadProfile,
    saveProfile,
    exportSeed,
    importSeed,
  };
}
