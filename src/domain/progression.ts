import { catalog, change, type Save } from "./model";
import { Random, type Rng } from "./random";
import { compatible, games } from "./duel";
export type Action =
  | { type: "pull"; count: 1 | 10 }
  | { type: "upgrade"; id: string }
  | { type: "active"; ids: string[] }
  | { type: "claim" }
  | { type: "outfit"; id: string; content: string };
export class ProgressError extends Error {}
export type Drop = { id: string; duplicate: boolean };
const { banner } = catalog;
type Character = (typeof catalog.characters)[number];
function find(id: string) {
  const member = catalog.characters.find((x) => x.id === id);
  if (!member) throw new ProgressError("Personnage inconnu.");
  return member;
}
const rarities: Character["rarity"][] = ["common", "rare", "epic", "legendary"];
export const pools = rarities.map((rarity) => {
  const items = banner.pool.filter((p) => find(p.id).rarity === rarity);
  return {
    rarity,
    weight: banner.weights[rarity],
    items,
    total: items.reduce((n, x) => n + x.weight, 0),
  };
});
function pick<T extends { weight: number }>(
  items: T[],
  total: number,
  rng: Pick<Rng, "nextInt">,
) {
  let ticket = rng.nextInt(1, total);
  for (const x of items) {
    ticket -= x.weight;
    if (ticket <= 0) return x;
  }
  throw new ProgressError("Poids invalides.");
}
export function draw(rng: Pick<Rng, "nextInt">) {
  const pool = pick(pools, 10000, rng);
  return pick(pool.items, pool.total, rng).id;
}
function accrue(s: Save, now: number) {
  for (const id of s.selectedCommonIds) {
    const c = find(id),
      o = s.owned[id],
      p = o.passive;
    if (c.rarity !== "common" || !p)
      throw new ProgressError("Source de revenus invalide.");
    const { income, intervalMs, capacity } = c.levels[o.level - 1];
    const elapsed = Math.max(0, now - p.lastAccrualMs);
    const steps = Math.floor(elapsed / intervalMs);
    p.stored = Math.min(capacity, p.stored + steps * income);
    p.lastAccrualMs =
      p.stored === capacity
        ? Math.max(now, p.lastAccrualMs)
        : p.lastAccrualMs + steps * intervalMs;
  }
}
export function progress(
  source: Save,
  action: Action,
  now: number,
  seed: () => number,
) {
  if (source.pendingRound)
    throw new ProgressError(
      "Terminez d’abord votre choix de " +
        (source.pendingRound.gameId === "J07" ? "coffre" : "carte") +
        ".",
    );
  const s = structuredClone(source),
    drops: Drop[] = [];
  let collected = 0;
  function debit(cost: number) {
    if (cost > s.balance) throw new ProgressError("Solde insuffisant.");
    s.balance = change(s.balance, -cost);
  }
  switch (action.type) {
    case "pull": {
      if (action.count !== 1 && action.count !== 10)
        throw new ProgressError("Nombre de tirages invalide.");
      debit(action.count * banner.price);
      const rng = new Random(s.rngState ?? seed());
      for (let i = 0; i < action.count; i++) {
        const id = draw(rng),
          o = s.owned[id];
        drops.push({ id, duplicate: !!o });
        if (o) o.copies++;
        else
          s.owned[id] = {
            level: 1,
            copies: 0,
            ...(find(id).rarity === "common"
              ? { passive: { stored: 0, lastAccrualMs: now } }
              : {}),
          };
      }
      s.rngState = rng.state;
      break;
    }
    case "upgrade": {
      const c = find(action.id),
        o = s.owned[c.id];
      if (!o) throw new ProgressError("Personnage non obtenu.");
      const step = catalog.upgrades[o.level - 1];
      if (!step) throw new ProgressError("Niveau maximum.");
      if (o.copies < step.copies)
        throw new ProgressError("Doublons insuffisants.");
      debit(step.cost);
      if (o.passive) {
        accrue(s, now);
        o.passive.lastAccrualMs = Math.max(now, o.passive.lastAccrualMs);
      }
      o.copies -= step.copies;
      o.level++;
      break;
    }
    case "active": {
      const ids = action.ids;
      if (
        ids.length > catalog.slots ||
        new Set(ids).size !== ids.length ||
        ids.some((id) => !s.owned[id]?.passive)
      )
        throw new ProgressError("Sélection invalide.");
      accrue(s, now);
      for (const [id, o] of Object.entries(s.owned)) {
        if (o.passive && ids.includes(id) !== s.selectedCommonIds.includes(id))
          o.passive.lastAccrualMs = Math.max(now, o.passive.lastAccrualMs);
      }
      s.selectedCommonIds = [...ids];
      break;
    }
    case "claim": {
      accrue(s, now);
      for (const o of Object.values(s.owned))
        if (o.passive) {
          collected += o.passive.stored;
          o.passive.stored = 0;
        }
      if (!collected) throw new ProgressError("Aucun revenu disponible.");
      s.balance = change(s.balance, collected);
      break;
    }
    case "outfit": {
      const c = find(action.id),
        o = s.owned[c.id];
      if (
        !o ||
        !catalog.content.some(
          (x) =>
            x.id === action.content &&
            x.kind === "outfit" &&
            x.level <= o.level,
        )
      )
        throw new ProgressError("Tenue verrouillée.");
      s.selectedOutfits[c.id] = action.content;
      break;
    }
    default:
      throw new ProgressError("Commande inconnue.");
  }
  return { s, drops, collected };
}
export function collection(source: Save, now: number) {
  const s = structuredClone(source);
  accrue(s, now);
  const members = catalog.characters.map((c) => {
    const id = c.id,
      o = s.owned[id],
      level = o?.level ?? 0;
    const active = s.selectedCommonIds.includes(id);
    const stats =
      c.rarity === "common" ? c.levels[(level || 1) - 1] : undefined;
    const p = o?.passive;
    const income =
      p && stats
        ? {
            ...stats,
            active,
            stored: p.stored,
            next:
              active && p.stored < stats.capacity
                ? p.lastAccrualMs + stats.intervalMs
                : null,
          }
        : null;
    const upgrade = level ? catalog.upgrades[level - 1] : undefined;
    const effects =
      c.rarity === "rare" || c.rarity === "epic"
        ? c.levels[(level || 1) - 1].modifiers
        : [];
    const compatibleGames = catalog.games.filter((g) =>
      effects.some((effect) => compatible(effect, games[g])),
    );
    return {
      id,
      rarity: c.rarity,
      level,
      copies: o?.copies ?? 0,
      active,
      income,
      upgrade,
      effects,
      compatibleGames,
      unlocks: catalog.content.map((x) => ({
        ...x,
        available: x.level <= level,
      })),
      canUpgrade:
        !!upgrade && o.copies >= upgrade.copies && s.balance >= upgrade.cost,
      outfit:
        s.selectedOutfits[id] ??
        catalog.content.find((x) => x.kind === "outfit" && x.level === 1)?.id,
      levels: c.levels,
      gameId: c.rarity === "legendary" ? c.gameId : undefined,
    };
  });
  const next = members.flatMap((m) => (m.income?.next ? [m.income.next] : []));
  return {
    members,
    active: s.selectedCommonIds,
    stored: members.reduce((n, m) => n + (m.income?.stored ?? 0), 0),
    next: next.length ? Math.min(...next) : null,
    offers: ([1, 10] as const).map((count) => ({
      count,
      cost: count * banner.price,
      available: s.balance >= count * banner.price,
    })),
  };
}
