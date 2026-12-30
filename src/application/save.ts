import { type Clock, type Save, initial, saveSchema } from "@/domain/model";
import { collection, progress, type Action } from "@/domain/progression";
import {
  complete,
  publicDeal,
  project,
  settle,
  trackCommand,
  RoundError,
  type StartRound,
} from "./round";
export interface Repository {
  load(previous?: boolean): Promise<Save | undefined>;
  commit(expected: number | null, next: Save): Promise<Save>;
}
export class Conflict extends Error {}
export function prepare(raw: unknown, expected: number | null, next: Save) {
  const current = raw === undefined ? undefined : saveSchema.parse(raw);
  if ((current?.revision ?? null) !== expected) throw new Conflict();
  return saveSchema.parse({
    ...next,
    revision: expected === null ? 0 : expected + 1,
  });
}
export class Session {
  constructor(
    private repo: Repository,
    private clock: Clock,
    private seed: () => number = () => {
      throw Error("Source aléatoire absente");
    },
  ) {}
  private trial?: Save["pendingRound"];
  async transact(action: Action, revision: number, id: string) {
    const current = await this.repo.load();
    if (
      !current ||
      current.revision !== revision ||
      current.lastCommandIds.includes(id)
    )
      throw new Conflict();
    const now = this.clock.nowMs();
    const { s, drops, collected } = progress(current, action, now, this.seed);
    s.lastCommandIds = trackCommand(s, id);
    await this.repo.commit(revision, { ...s, updatedAtMs: now });
    return { drops, collected };
  }
  async startRound(command: StartRound) {
    const s = await this.repo.load();
    if (!s) throw new RoundError("Créez une partie depuis le hall.");
    if (s.lastCommandIds.includes(command.commandId)) {
      if (
        s.pendingRound?.id === command.commandId &&
        !command.practice &&
        command.gameId === s.pendingRound.gameId &&
        s.pendingRound.wager === command.wager &&
        JSON.stringify(s.pendingRound.supportIds) ===
          JSON.stringify(command.supportIds)
      )
        return publicDeal(s.pendingRound);
      const previous = s.recentResults.find((r) => r.id === command.commandId);
      if (
        previous &&
        !command.practice &&
        previous.gameId === command.gameId &&
        ((previous.gameId !== "J02" && previous.gameId !== "J06") ||
          previous.result.prediction === command.prediction) &&
        previous.wager === command.wager &&
        JSON.stringify(previous.supportIds) ===
          JSON.stringify(command.supportIds)
      )
        return previous;
      throw new Conflict();
    }
    if (command.expectedRevision !== s.revision) throw new Conflict();
    const transition = settle(s, command, this.seed);
    if (transition.next) await this.write(transition.next, s.revision);
    if ("pending" in transition) {
      if (command.practice) this.trial = transition.pending;
      return publicDeal(transition.pending);
    }
    return transition.round;
  }
  async choose(id: string, choice: number, revision: number, practice = false) {
    const s = await this.repo.load();
    const p = practice ? this.trial : s?.pendingRound;
    if (!s || !p || p.id !== id || revision !== s.revision)
      throw new Conflict();
    const { round, next } = complete(s, p, choice, practice);
    if (next) await this.write(next, s.revision);
    if (practice) this.trial = undefined;
    return round;
  }
  async read(previous = false) {
    const s = await this.repo.load(previous);
    if (!s) return null;
    return {
      revision: s.revision,
      collection: collection(s, this.clock.nowMs()),
      pendingGame: s.pendingRound?.gameId,
      pending: s.pendingRound ? publicDeal(s.pendingRound) : undefined,
      games: {
        J01: project(s, "J01"),
        J02: project(s, "J02"),
        J03: project(s, "J03"),
        J04: project(s, "J04"),
        J05: project(s, "J05"),
        J06: project(s, "J06"),
        J07: project(s, "J07"),
        J08: project(s, "J08"),
      },
      wallet: new Intl.NumberFormat("fr-FR", {
        minimumFractionDigits: 2,
      }).format(s.balance / 100),
      characters: Object.keys(s.owned),
    };
  }
  start() {
    return this.write(initial(this.clock), null);
  }
  async write(next: Save, revision: number | null) {
    await this.repo.commit(revision, {
      ...next,
      updatedAtMs: this.clock.nowMs(),
    });
  }
  async export(previous = false) {
    const s = await this.repo.load(previous);
    if (!s) throw Error();
    return JSON.stringify(s, null, 2);
  }
  validate(text: string) {
    return saveSchema.parse(JSON.parse(text));
  }
  import(text: string, revision: number | null) {
    const save = this.validate(text);
    return this.repo.load().then((current) => {
      if (current?.pendingRound)
        throw new RoundError("Terminez d’abord votre choix en attente.");
      return this.write(save, revision);
    });
  }
}
