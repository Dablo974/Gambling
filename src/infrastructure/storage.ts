import { openDB, type DBSchema } from "idb";
import { type Repository, prepare } from "@/application/save";
import { type Save, saveSchema } from "@/domain/model";
export class Memory implements Repository {
  private current?: Save;
  private previous?: Save;
  async load(previous = false) {
    return structuredClone(previous ? this.previous : this.current);
  }
  async commit(expected: number | null, next: Save) {
    const value = prepare(this.current, expected, next);
    this.previous = this.current;
    this.current = value;
    return structuredClone(value);
  }
}
interface Database extends DBSchema {
  saves: { key: "current" | "previous"; value: Save };
}
export function indexed(): Repository {
  const db = openDB<Database>("astra", 1, {
    upgrade(db) {
      db.createObjectStore("saves");
    },
  });
  return {
    async load(previous = false) {
      const raw = await (
        await db
      ).get("saves", previous ? "previous" : "current");
      return raw === undefined ? undefined : saveSchema.parse(raw);
    },
    async commit(expected, next) {
      const tx = (await db).transaction("saves", "readwrite");
      try {
        const current = await tx.store.get("current");
        const value = prepare(current, expected, next);
        if (current) await tx.store.put(current, "previous");
        await tx.store.put(value, "current");
        await tx.done;
        return value;
      } catch (error) {
        try {
          tx.abort();
        } catch {
          /* Transaction déjà terminée */
        }
        await tx.done.catch(() => undefined);
        throw error;
      }
    },
  };
}
export const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
