import { parseArgs } from "node:util";
import { writeFileSync } from "node:fs";
import { simulate, csv } from "./simulation";
try {
  const string = { type: "string" } as const;
  const {
    values: { format = "json", output, ...input },
  } = parseArgs({
    options: {
      game: string,
      supports: string,
      levels: string,
      wager: string,
      rounds: string,
      seed: string,
      policy: string,
      mode: string,
      target: string,
      seconds: string,
      limit: string,
      permutations: { type: "boolean" },
      format: string,
      output: string,
    },
  });
  if (format !== "csv" && format !== "json")
    throw Error("Format attendu : json ou csv");
  const rows = simulate(input);
  const result = format === "csv" ? csv(rows) : JSON.stringify(rows, null, 2);
  if (output) writeFileSync(output, result + "\n", { flag: "wx" });
  else console.log(result);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
}
