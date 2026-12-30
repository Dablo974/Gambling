import { Random, type Rng } from "../src/domain/random";
import { initial } from "../src/domain/model";
function sample(rng: Rng) {
  return rng.shuffle(Object.keys(initial({ nowMs: () => 0 }).owned));
}
console.log(
  "Diagnostic déterministe du catalogue et du mélange, sans partie",
  sample(new Random(42)),
);
