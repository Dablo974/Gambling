import { Vault } from "lucide-react";
import type { Open, Game } from "./application/round";
import type { Round } from "./domain/model";
import { cardName } from "./domain/tables";
import { J05, J08 } from "./data/legendary.json";
const times = (bps: number) => "×" + String(bps / 10000).replace(".", ",");
const categories = {
  high: "Carte haute",
  pair: "Paire",
  flush: "Couleur",
  straight: "Suite",
  trips: "Brelan",
  royal: "Suite couleur",
};
const colors = ["#393454", "#5f4886", "#236b74", "#a04950", "#9a5d19"];
const payouts = [...new Set(J05.sectors)].sort((a, b) => a - b);
function Wheel({ sector }: { sector?: number }) {
  const step = 360 / J05.sectors.length;
  return (
    <div className="fortune">
      <div
        className="disc"
        style={{
          background:
            "conic-gradient(from -9deg," +
            J05.sectors
              .map(
                (value, i) =>
                  colors[payouts.indexOf(value)] +
                  " " +
                  i * step +
                  "deg " +
                  (i + 1) * step +
                  "deg",
              )
              .join(",") +
            ")",
          transform:
            "rotate(" +
            (sector === undefined ? 0 : 720 - sector * step) +
            "deg)",
        }}
      >
        {J05.sectors.map((v, i) => (
          <span key={i} style={{ transform: "rotate(" + i * step + "deg)" }}>
            {String(v / 10000).replace(".", ",")}
          </span>
        ))}
      </div>
      <div className="hub">
        {sector === undefined ? "✦" : times(J05.sectors[sector])}
      </div>
    </div>
  );
}
export function Table({
  game,
  round,
  pending,
  disabled,
  choose,
  target,
}: {
  game: Game;
  round?: Round;
  pending?: Open;
  disabled: boolean;
  choose: (i: number) => void;
  target: number;
}) {
  if (game === "J05")
    return (
      <Wheel
        sector={round?.gameId === "J05" ? round.result.sector : undefined}
      />
    );
  if (game === "J06")
    return (
      <div className="digits">
        <div>
          Prédiction
          <strong>
            {round?.gameId === "J06" ? round.result.prediction : target}
          </strong>
        </div>
        <b>✦</b>
        <div>
          Tirage
          <strong>{round?.gameId === "J06" ? round.result.number : "?"}</strong>
        </div>
      </div>
    );
  if (game === "J07")
    return (
      <div className="vaults">
        {[0, 1, 2].map((i) => {
          const result = round?.gameId === "J07" ? round.result : undefined;
          const label =
            pending?.options[i] ?? (result ? times(result.values[i]) : "Fermé");
          const contents = (
            <>
              <span>Coffre {i + 1}</span>
              <Vault aria-hidden="true" />
              <strong>{label}</strong>
            </>
          );
          return pending ? (
            <button key={i} disabled={disabled} onClick={() => choose(i)}>
              {contents}
            </button>
          ) : (
            <div key={i} className={result?.selected === i ? "picked" : ""}>
              {contents}
            </div>
          );
        })}
      </div>
    );
  return (
    <div className="hand">
      {[0, 1, 2].map((i) => (
        <div key={i}>
          <span className="playing">
            {round?.gameId === "J08"
              ? cardName(round.result.effective[i])
              : "✦"}
          </span>
        </div>
      ))}
    </div>
  );
}
export function ExtraResult({ round: r }: { round: Round }) {
  switch (r.gameId) {
    case "J05":
      return (
        <p>
          Secteur {r.result.sector + 1} · {times(J05.sectors[r.result.sector])}{" "}
          avant transformation
        </p>
      );
    case "J06":
      return <p>Écart final · {r.result.distance}</p>;
    case "J07":
      return (
        <p>
          Coffre {r.result.choice + 1} choisi · Coffre {r.result.selected + 1}{" "}
          ouvert
        </p>
      );
    case "J08":
      return (
        <p>
          {categories[r.result.category]} · Cartes physiques{" "}
          {r.result.physical.map(cardName).join(" / ")}
        </p>
      );
    default:
      return null;
  }
}
export function extraLog(r: Round) {
  switch (r.gameId) {
    case "J05":
      return "Premier secteur · " + (r.result.initial + 1);
    case "J06":
      return "Premier nombre · " + r.result.initial;
    case "J07":
      return "Contenus · " + r.result.values.map(times).join(" / ");
    case "J08":
      return "Donne · " + r.result.initial.map(cardName).join(" / ");
  }
}
export function ExtraRules({ game }: { game: Game }) {
  if (game === "J05")
    return (
      <>
        <p>
          20 secteurs équiprobables. Le repère indique le secteur tiré avant
          transformation.
        </p>
        {payouts.map((v) => (
          <p key={v}>
            {times(v)} · {J05.sectors.filter((n) => n === v).length}/20
          </p>
        ))}
      </>
    );
  if (game === "J06")
    return (
      <p>
        Un nombre uniforme de 1 à 10. Cible 1 ou 10 : exact 10 % ×8,2, voisin 10
        % ×2, sinon 80 % ×0. Autres cibles : exact 10 % ×6,2, voisin 20 % ×2,
        sinon 70 % ×0. Les extrémités ne sont pas voisines.
      </p>
    );
  if (game === "J07")
    return (
      <p>
        Les trois coffres contiennent ×0, ×1,05 et ×2,01, avec une chance sur
        trois chacun avant indice. Les contenus sont fixés avant votre choix
        unique.
      </p>
    );
  return (
    <>
      <p>
        Trois cartes sans remise. Une seule combinaison, par ordre de priorité.
        L’as permet A–2–3 et D–R–A. Une couleur exige trois cartes de même
        sorte.
      </p>
      {(["royal", "trips", "straight", "flush", "pair", "high"] as const).map(
        (id, i) => (
          <p key={id}>
            {categories[id]} · {times(J08.pay[id])} ·{" "}
            {[48, 52, 720, 1096, 3744, 16440][i]} / 22 100
          </p>
        ),
      )}
    </>
  );
}
export function Cover({ i }: { i: number }) {
  if (i === 3)
    return (
      <div className="trioArt" aria-hidden="true">
        <span>⚁</span>
        <span>⚄</span>
        <span>⚃</span>
      </div>
    );
  if (i === 4) return <Wheel />;
  if (i === 5) return <div className="mysteryIcon">?</div>;
  if (i === 6) return <Vault size={88} color="#ffdb9a" />;
  return (
    <div className="miniHand">
      ♠ <span>♥</span> ♣
    </div>
  );
}
