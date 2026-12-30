import { Table, ExtraRules, ExtraResult, extraLog } from "./Legendary";
import { cardName, type Side } from "./domain/tables";
import type { Open, Game } from "./application/round";
import { J04 as tripleRules } from "./data/games.json";
import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, ArrowDown, X, Plus, Dices } from "lucide-react";
import type { Session } from "./application/save";
import type { StartRound } from "./application/round";
import type { Round } from "./domain/model";
import { duelRules as r, type DuelEffect } from "./domain/duel";
import "./duel.css";

const coins = (c: number) =>
  (c / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2 });
const decimal = (x: string | number) => String(x).replace(".", ",");
const labels = { win: "Victoire", loss: "Défaite", draw: "Égalité" };
function trace(value: string) {
  if (value === "win" || value === "loss" || value === "draw")
    return labels[value];
  return decimal(value);
}
export const effects: Record<DuelEffect, string> = {
  W01: "Relance · 20 % de relancer un zéro.",
  W02: "Coussin · +0,2 à ×0,5.",
  W03: "Secteur doré · +0,5 si secteur ≥ ×3.",
  W04: "Transformation · 12 % de convertir zéro en ×1.",
  N01: "Correction · 10 % de réduire un écart positif de 1.",
  N02: "Relance · 10 % de retirer si écart ≥ 4.",
  N03: "Proximité · +0,3 si écart 1.",
  N04: "Exactitude · +0,3 si prédiction exacte.",
  H01: "Détection · 20 % de révéler le coffre vide.",
  H02: "Indice · 25 % de dire si le premier est le meilleur.",
  H03: "Repli · 10 % de changer de coffre si vide.",
  H04: "Prime · +0,15 à ×1,05.",
  P01: "Paire · +0,3.",
  P02: "Remplacement · 15 % de remplacer la carte basse si carte haute.",
  P03: "Couleur · 10 % de compléter deux sortes identiques.",
  P04: "Suite · +0,4 sur suite ou suite couleur.",
  P05: "Ajustement · 15 % de relever le rang minimum de 1 sur paire ou rangs voisins.",
  C01: "Seconde chance · 10 % de relancer une erreur.",
  C02: "Spécialiste pile · +0,10 si pile gagnant.",
  C03: "Spécialiste face · +0,10 si face gagnante.",
  C04: "Bascule · 8 % de retourner une erreur.",
  K01: "Clairvoyance · 20 % de révéler les deux rangs.",
  K02: "Indice · Première carte ≤ 7 ou ≥ 8.",
  K03: "Correction · 25 % de gagner 2 rangs si le rang vaut 5 ou moins.",
  K04: "Seconde carte · 10 % de remplacer une carte perdante.",
  T01: "Ajustement · 25 % de relever le minimum de 1 si ≤ 2.",
  T02: "Compléter · 20 % de convertir une paire en triple si l’écart vaut 1.",
  T03: "Suite · +2 points.",
  T04: "Triple · +3 points.",
  T05: "Parité · +2 si tous pairs.",
  T06: "Valeurs élevées · +1 par six.",
  G01: "Filet · Récupère " + r.G01.refund / 100 + " % de la perte.",
  G02: "Prime · Ajoute " + r.G02.bonus / 100 + " % du bénéfice.",
  G03:
    "Assurance · " +
    r.G03.chance / 100 +
    " % de remboursement intégral si le retour est nul.",
  G04:
    "Bonus modeste · " +
    r.G04.chance / 100 +
    " % de passer de ×1 à ×" +
    decimal(r.G04.returnBps / 10000) +
    ".",
  G05:
    "Enchaînement · +" +
    decimal(r.G05.extra / 10000) +
    " au multiplicateur dès " +
    r.G05.changes +
    " modifications matérielles.",
  D01:
    "Petit coup de pouce · Votre " +
    r.D01.when +
    " devient un " +
    r.D01.to +
    ".",
  D02:
    "Relance basse · " +
    r.D02.chance / 100 +
    " % de relancer jusqu’à " +
    r.D02.maximum +
    " inclus.",
  D03:
    "Malus adverse · " +
    r.D03.chance / 100 +
    " % de retirer 1 au dé adverse à partir de " +
    r.D03.minimum +
    ".",
  D04:
    "Égalité favorable · " +
    r.D04.chance / 100 +
    " % de transformer une égalité en victoire.",
};
const faces = [
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
function Die({ name, value }: { name: string; value?: number }) {
  return (
    <div className="seat">
      <div className="cube" aria-hidden="true">
        {value
          ? faces[value - 1].map((n) => (
              <span
                key={n}
                style={{
                  gridArea: Math.floor(n / 3) + 1 + " / " + (1 + (n % 3)),
                }}
              />
            ))
          : "✦"}
      </div>
      {name} · {value ?? "–"}
    </div>
  );
}
type Options = {
  prediction?: Side | number;
  choice?: number;
  roundId?: string;
} & Pick<StartRound, "practice" | "supportIds" | "wager">;
type Props = {
  game: Game;
  view: NonNullable<Awaited<ReturnType<Session["read"]>>>;
  busy: boolean;
  play: (params: Options, done: (round: Round | Open) => void) => Promise<void>;
};
export function Duel({ view, game, busy, play }: Props) {
  const d = view.games[game];
  const normalPrediction = useState<Side>(
    d.last?.gameId === "J02" ? d.last.result.prediction : "pile",
  );
  const [training, setTraining] = useState<Open>();
  const [practice, setPractice] = useState(d.locked);
  const trialPrediction = useState<Side>("pile");
  const [prediction, setPrediction] = practice
    ? trialPrediction
    : normalPrediction;
  const normalNumber = useState(
    d.last?.gameId === "J06" ? d.last.result.prediction : 5,
  );
  const trialNumber = useState(5);
  const [number, setNumber] = practice ? trialNumber : normalNumber;
  const pending = practice
    ? training
    : game === view.pendingGame
      ? view.pending
      : undefined;
  const blocked = !!pending || (!practice && !!view.pending);
  const first =
    pending?.wager ??
    d.bets.find((b) => b.wager === d.last?.wager)?.wager ??
    d.bets[0].wager;
  const normalTeam = useState(d.team);
  const normalWager = useState(first);
  const trialTeam = useState(d.team);
  const trialWager = useState(d.bets[0].wager);

  const [selection, setTeam] = practice ? trialTeam : normalTeam;
  const [amount, setWager] = practice ? trialWager : normalWager;
  const team = pending?.supportIds ?? selection;
  const wager = pending?.wager ?? amount;
  const [trial, setTrial] = useState<Round>();
  const [motion, setMotion] = useState(!d.reduced);
  const [animated, setAnimated] = useState("");
  const [locked, setLocked] = useState(false);
  const guard = useRef(false);
  const round = pending ? undefined : practice ? trial : d.last;
  const result = round?.result;
  const affordable = d.bets.some((b) => b.wager === wager && b.available);
  const member = (id: string) => d.supports.find((m) => m.id === id);
  function move(i: number, j: number) {
    const next = [...team];
    [next[i], next[j]] = [next[j], next[i]];
    setTeam(next);
  }
  async function launch(choice?: number) {
    if (guard.current || busy) return;
    guard.current = true;
    setLocked(true);
    try {
      await play(
        {
          practice,
          wager,
          supportIds: team,
          prediction:
            game === "J02" ? prediction : game === "J06" ? number : undefined,
          choice,
          roundId: pending?.id,
        },
        (res) => {
          if (res.status === "awaitingChoice") {
            if (practice) setTraining(res);
            window.scrollTo(0, 0);
            return;
          }
          if (practice) setTraining(undefined);
          if (practice) setTrial(res);
          setAnimated(res.id);
          window.scrollTo(0, 0);
        },
      );
    } finally {
      setTimeout(() => {
        guard.current = false;
        setLocked(false);
      }, 550);
    }
  }
  return (
    <div className={"duel " + game}>
      <section className="tabletop">
        {d.locked && (
          <p>
            Partie verrouillée · Obtenez {d.hostName} pour jouer avec vos
            pièces.
          </p>
        )}
        <div className="modes">
          {["Partie", "Entraînement"].map((label, i) => (
            <button
              key={label}
              disabled={busy || locked || !!pending || (d.locked && i === 0)}
              aria-pressed={practice === Boolean(i)}
              onClick={() => {
                if (i === 1 && !practice && !trial) {
                  trialTeam[1](team);
                  trialWager[1](wager);
                }
                setPractice(Boolean(i));
                setAnimated("");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          key={round?.id}
          className={
            "arena " + (motion && round?.id === animated ? "rolling" : "")
          }
        >
          {game >= "J05" ? (
            <Table
              game={game}
              round={round}
              pending={pending}
              target={number}
              choose={launch}
              disabled={busy || locked}
            />
          ) : game === "J01" ? (
            <>
              <Die
                name="Vous"
                value={
                  round?.gameId === "J01" ? round.result.player : undefined
                }
              />
              <b>VS</b>
              <Die
                name="Hôte"
                value={round?.gameId === "J01" ? round.result.host : undefined}
              />
            </>
          ) : game === "J02" ? (
            <div className="medal">
              {round?.gameId === "J02" ? round.result.final : "✦"}
            </div>
          ) : game === "J04" ? (
            [0, 1, 2].map((i) => (
              <Die
                key={i}
                name={"Dé " + (i + 1)}
                value={
                  round?.gameId === "J04" ? round.result.dice[i] : undefined
                }
              />
            ))
          ) : (
            <div className="hand">
              <div>
                Hôte
                <span className="playing">
                  {pending?.host ??
                    (round?.gameId === "J03"
                      ? cardName(round.result.cards[0])
                      : "♠")}
                </span>
              </div>
              {[0, 1].map((i) => (
                <div key={i}>
                  Carte {i + 1}
                  {pending ? (
                    <button
                      aria-label={"Choisir la carte " + (i + 1)}
                      disabled={busy || locked}
                      className="playing back"
                      onClick={() => launch(i)}
                    >
                      {pending.options[i]}
                    </button>
                  ) : (
                    <span
                      className={
                        "playing " +
                        (round?.gameId === "J03" && round.result.selected === i
                          ? "picked"
                          : "")
                      }
                    >
                      {round?.gameId === "J03"
                        ? cardName(round.result.cards[i + 1])
                        : "✦"}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="verdict" aria-live="polite">
          {pending ? (
            <>
              <h3>Choisissez {game === "J07" ? "un coffre" : "une carte"}</h3>
              <p>
                Mise {coins(pending.wager)} ·{" "}
                {practice ? "Simulation" : "Déjà débitée"}
              </p>
            </>
          ) : round && result ? (
            <>
              <h3>
                {labels[result.outcome]} · ×{decimal(result.multiplier)}
              </h3>
              {round.gameId === "J02" && (
                <p>Prédiction · {round.result.prediction}</p>
              )}
              {round.gameId === "J03" && (
                <p>
                  Carte {round.result.choice + 1} choisie · Rang final{" "}
                  {round.result.effective}
                </p>
              )}
              {round.gameId === "J04" && (
                <p>
                  Score {round.result.score} ·{" "}
                  {
                    {
                      none: "Sans combinaison",
                      pair: "Paire",
                      straight: "Suite",
                      triple: "Triple",
                    }[round.result.category]
                  }{" "}
                  +{round.result.bonus} · Supports +{round.result.extra}
                </p>
              )}
              <ExtraResult round={round} />
              <div className="ledger">
                {[
                  ["Mise", coins(round.wager)],
                  ["Retour brut", coins(round.gross)],
                  ["Net", (round.net > 0 ? "+" : "") + coins(round.net)],
                ].map(([label, val]) => (
                  <div key={label}>
                    <small>{label}</small>
                    <strong>{val}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <h3>
                {
                  {
                    J05: "Faites tourner la roue",
                    J06: "Prédisez le nombre",
                    J07: "Trois coffres, un choix",
                    J08: "Formez une combinaison",
                    J01: "Le plus grand dé gagne",
                    J02: "Prédisez le côté gagnant",
                    J03: "Battez la carte de l’hôte",
                    J04: "Cumulez les points",
                  }[game]
                }
              </h3>
              <p>
                {
                  {
                    J05: "20 secteurs de même taille.",
                    J06: "De 1 à 10, un voisin rapporte ×2.",
                    J07: "Les contenus sont fixés avant votre choix.",
                    J08: "Trois cartes sans remise.",
                    J01: "En cas d’égalité, la mise est rendue.",
                    J02: "Un bon pronostic rapporte ×2,04.",
                    J03: "Deux cartes au choix après la donne.",
                    J04: "Paire +3 · Suite +5 · Triple +12",
                  }[game]
                }
              </p>
            </>
          )}
          {practice && (
            <small>
              Simulation sans effet sur vos pièces ni votre sauvegarde.
            </small>
          )}
        </div>
      </section>
      <fieldset disabled={busy || locked || blocked} className="controls">
        {game === "J06" && (
          <>
            <h3>Prédiction</h3>
            <div className="numbers">
              {Array.from({ length: 10 }, (_, i) => (
                <button
                  key={i}
                  aria-pressed={i + 1 === number}
                  onClick={() => setNumber(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </>
        )}
        {game === "J02" && (
          <>
            <h3>Prédiction</h3>
            <div className="bets">
              {(["pile", "face"] as const).map((x) => (
                <button
                  key={x}
                  aria-pressed={x === prediction}
                  onClick={() => setPrediction(x)}
                >
                  {x === "pile" ? "Pile" : "Face"}
                </button>
              ))}
            </div>
          </>
        )}
        <h3>Supports · {team.length}/3</h3>
        <small>Facultatifs, dans l’ordre de chaque phase.</small>
        {team.map((id, i) => (
          <div className="chosen" key={id}>
            <strong>
              {i + 1}. {member(id)?.name}
            </strong>
            <button
              aria-label={"Monter " + member(id)?.name}
              disabled={!i}
              onClick={() => move(i, i - 1)}
            >
              <ArrowUp />
            </button>
            <button
              aria-label={"Descendre " + member(id)?.name}
              disabled={i === team.length - 1}
              onClick={() => move(i, i + 1)}
            >
              <ArrowDown />
            </button>
            <button
              aria-label={"Retirer " + member(id)?.name}
              onClick={() => setTeam(team.filter((k) => k !== id))}
            >
              <X />
            </button>
          </div>
        ))}
        {d.supports.map((m) => (
          <div className="member" key={m.id}>
            {!team.includes(m.id) && (
              <button
                disabled={team.length >= 3}
                onClick={() => setTeam([...team, m.id])}
              >
                <Plus />
                Ajouter {m.name}
              </button>
            )}
            <small>
              {m.name} · Niv. {m.level} ·{" "}
              {m.effects.map((id) => effects[id]).join(" ")}
              {m.inactive.length > 0 &&
                " · Inactifs : " + m.inactive.join(", ")}
            </small>
          </div>
        ))}
        <h3>Mise en pièces</h3>
        <div className="bets">
          {d.bets.map((b) => (
            <button
              key={b.wager}
              disabled={!practice && !b.available}
              aria-pressed={wager === b.wager}
              onClick={() => setWager(b.wager)}
            >
              {coins(b.wager)}
            </button>
          ))}
        </div>
        {!blocked && !practice && !affordable && (
          <p>
            Solde insuffisant. Choisissez une mise disponible ou passez en
            entraînement.
          </p>
        )}
        <button
          className="launch"
          disabled={!practice && !affordable}
          onClick={() => launch()}
        >
          <Dices />
          {pending
            ? "Choix en attente"
            : round
              ? "Rejouer"
              : game === "J02"
                ? "Lancer la pièce"
                : game === "J03"
                  ? "Distribuer"
                  : game === "J05"
                    ? "Tourner la roue"
                    : game === "J06"
                      ? "Tirer le nombre"
                      : game === "J07"
                        ? "Préparer les coffres"
                        : game === "J08"
                          ? "Tirer trois cartes"
                          : "Lancer les dés"}
        </button>
      </fieldset>
      <section className="notes">
        {round && result && (
          <details open>
            <summary>Journal de la partie</summary>
            <p>
              {round.gameId === "J01"
                ? "Premier lancer · Vous " +
                  round.result.initial.player +
                  " / Hôte " +
                  round.result.initial.host
                : round.gameId === "J02"
                  ? "Premier lancer · " + round.result.initial
                  : round.gameId === "J04"
                    ? "Premier lancer · " + round.result.initial.join(" / ")
                    : round.gameId === "J03"
                      ? "Donne · " +
                        round.result.cards.map(cardName).join(" / ")
                      : extraLog(round)}
            </p>
            {result.attempts.length === 0
              ? "Sans support"
              : result.attempts.map((a) => (
                  <p key={a.slot + "-" + a.index}>
                    {a.slot}. {member(round.supportIds[a.slot - 1])?.name} ·{" "}
                    {effects[a.id]}
                    <small>
                      {
                        {
                          reveal: "Révélation",
                          score: "Score",
                          reroll: "Relance",
                          transform: "Transformation",
                          evaluation: "Évaluation",
                          reward: "Versement",
                        }[a.phase]
                      }{" "}
                      ·{" "}
                      {
                        {
                          ineligible: "Condition non remplie",
                          failed: "Échec",
                          applied: "Appliqué",
                        }[a.status]
                      }{" "}
                      · {trace(a.before)} → {trace(a.after)}
                    </small>
                  </p>
                ))}
          </details>
        )}
        <details>
          <summary>Règles et probabilités</summary>
          {game >= "J05" ? (
            <ExtraRules game={game} />
          ) : game === "J02" ? (
            <p>
              Pièce équilibrée. Sans support, 1 chance sur 2 de recevoir ×2,04,
              sinon ×0.
            </p>
          ) : game === "J03" ? (
            <p>
              52 cartes sans remise. As haut (14), valet 11, dame 12, roi 13.
              Sans support, victoire 24/51 (×2,05), égalité 3/51 (×1), défaite
              24/51 (×0). La carte retenue est encadrée en or.
            </p>
          ) : game === "J04" ? (
            <>
              <p>
                Somme des trois dés + un seul bonus de combinaison + supports.
                Une suite comporte trois valeurs consécutives. Sur 216 lancers
                sans support :
              </p>
              {tripleRules.tiers.map(([min, v], i) => (
                <p key={min}>
                  {min}{" "}
                  {i < 4 ? "à " + (tripleRules.tiers[i + 1][0] - 1) : "et plus"}{" "}
                  · ×{decimal(v / 10000)} · {[69, 93, 35, 16, 3][i]}/216
                </p>
              ))}
            </>
          ) : (
            <p>
              Deux dés indépendants à six faces. Sans support, sur 36 issues
              équiprobables, 15 victoires (×{decimal(r.payoutBps.win / 10000)}),
              6 égalités (×1) et 15 défaites (×0). Le retour inclut la mise.
              Arrondi au centime après tous les effets.
            </p>
          )}
          <p>
            Révélation, relance, transformation, évaluation, score puis
            versement. Chaque effet est tenté une seule fois dans sa phase, dans
            l’ordre de l’équipe.
          </p>
        </details>
        <label>
          <input
            type="checkbox"
            checked={motion}
            onChange={(e) => setMotion(e.target.checked)}
          />{" "}
          Animations
        </label>
        <Link to="/">Retour au hall</Link>
      </section>
    </div>
  );
}
