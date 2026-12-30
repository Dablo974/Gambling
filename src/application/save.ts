import { type Clock, type Save, initial, saveSchema } from "@/domain/model";
import { project, settle, RoundError, type StartRound } from "./round";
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
  async startRound(command: StartRound) {
    const s = await this.repo.load();
    if (!s) throw new RoundError("Créez une partie depuis le hall.");
    if (s.lastCommandIds.includes(command.commandId)) {
      const previous = s.recentResults.find((r) => r.id === command.commandId);
      if (
        previous &&
        !command.practice &&
        previous.gameId === command.gameId &&
        previous.wager === command.wager &&
        JSON.stringify(previous.supportIds) ===
          JSON.stringify(command.supportIds)
      )
        return previous;
      throw new Conflict();
    }
    if (command.expectedRevision !== s.revision) throw new Conflict();
    const { round, next } = settle(s, command, this.seed);
    if (next) await this.write(next, s.revision);
    return round;
  }
  async read(previous = false) {
    const s = await this.repo.load(previous);
    if (!s) return null;
    return {
      revision: s.revision,
      duel: project(s),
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
    return this.write(this.validate(text), revision);
  }
}
