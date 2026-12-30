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
const effects: Record<DuelEffect, string> = {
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
    " modifications de dés.",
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
type Options = Pick<StartRound, "practice" | "supportIds" | "wager">;
type Props = {
  view: NonNullable<Awaited<ReturnType<Session["read"]>>>;
  busy: boolean;
  play: (params: Options, done: (round: Round) => void) => Promise<void>;
};
export function Duel({ view: { duel: d }, busy, play }: Props) {
  const normalTeam = useState(d.team);
  const normalWager = useState(d.last?.wager ?? d.bets[0].wager);
  const trialTeam = useState(d.team);
  const trialWager = useState(d.bets[0].wager);
  const [practice, setPractice] = useState(false);
  const [team, setTeam] = practice ? trialTeam : normalTeam;
  const [wager, setWager] = practice ? trialWager : normalWager;
  const [trial, setTrial] = useState<Round>();
  const [motion, setMotion] = useState(!d.reduced);
  const [animated, setAnimated] = useState("");
  const [locked, setLocked] = useState(false);
  const guard = useRef(false);
  const round = practice ? trial : d.last;
  const result = round?.result;
  const affordable = d.bets.some((b) => b.wager === wager && b.available);
  const member = (id: string) => d.supports.find((m) => m.id === id);
  function move(i: number, j: number) {
    const next = [...team];
    [next[i], next[j]] = [next[j], next[i]];
    setTeam(next);
  }
  async function launch() {
    if (guard.current || busy) return;
    guard.current = true;
    setLocked(true);
    try {
      await play({ practice, wager, supportIds: team }, (res) => {
        if (practice) setTrial(res);
        setAnimated(res.id);
        window.scrollTo(0, 0);
      });
    } finally {
      setTimeout(() => {
        guard.current = false;
        setLocked(false);
      }, 550);
    }
  }
  return (
    <div className="duel">
      <section className="tabletop">
        <div className="modes">
          {["Partie", "Entraînement"].map((label, i) => (
            <button
              key={label}
              disabled={busy || locked}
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
          <Die name="Vous" value={result?.player} />
          <b>VS</b>
          <Die name="Hôte" value={result?.host} />
        </div>
        <div className="verdict" aria-live="polite">
          {round && result ? (
            <>
              <h3>
                {labels[result.outcome]} · ×{decimal(result.multiplier)}
              </h3>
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
              <h3>Le plus grand dé gagne</h3>
              <p>En cas d’égalité, la mise est rendue.</p>
            </>
          )}
          {practice && (
            <small>
              Simulation sans effet sur vos pièces ni votre sauvegarde.
            </small>
          )}
        </div>
      </section>
      <fieldset disabled={busy || locked} className="controls">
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
        {!practice && !affordable && (
          <p>
            Solde insuffisant. Choisissez une mise disponible ou passez en
            entraînement.
          </p>
        )}
        <button
          className="launch"
          disabled={!practice && !affordable}
          onClick={launch}
        >
          <Dices />
          {round ? "Rejouer" : "Lancer les dés"}
        </button>
      </fieldset>
      <section className="notes">
        {round && result && (
          <details open>
            <summary>Journal du dernier duel</summary>
            <p>
              Premier lancer · Vous {result.initial.player} / Hôte{" "}
              {result.initial.host}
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
          <p>
            Deux dés indépendants à six faces. Sans support, sur 36 issues
            équiprobables, 15 victoires (×{decimal(r.payoutBps.win / 10000)}), 6
            égalités (×1) et 15 défaites (×0). Le retour inclut la mise. Arrondi
            au centime après tous les effets.
          </p>
          <p>
            Relance, transformation, évaluation puis versement. Chaque effet est
            tenté une seule fois dans sa phase, dans l’ordre de l’équipe.
          </p>
        </details>
        <label>
          <input
            type="checkbox"
            checked={motion}
            onChange={(e) => setMotion(e.target.checked)}
          />{" "}
          Animation des dés
        </label>
        <Link to="/">Retour au hall</Link>
      </section>
    </div>
  );
}
