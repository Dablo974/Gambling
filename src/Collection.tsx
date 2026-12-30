import { useState } from "react";
import { Link } from "react-router-dom";
import { LockKeyhole, Coins, ChevronRight, Sparkles } from "lucide-react";
import fr from "@/data/fr.json";
import { catalog } from "@/domain/model";
import {
  type Action,
  type Drop,
  type collection,
  pools,
} from "@/domain/progression";
import { effects } from "./Duel";
type View = ReturnType<typeof collection>;
type Member = View["members"][number];
type Props = {
  data: View;
  disabled: boolean;
  execute: (a: Action, done?: (drops: Drop[], amount: number) => void) => void;
};
const name = (id: string) => fr[id as keyof typeof fr];
const amount = (n: number) =>
  (n / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const time = (n: number) =>
  new Date(n).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const symbols = { common: "●", rare: "◆", epic: "✦", legendary: "♛" };
function Badge({ m }: { m: Member }) {
  return (
    <span className={"rarity " + m.rarity}>
      {symbols[m.rarity]} {fr[m.rarity]}
    </span>
  );
}
function Portrait({ m, outfit = m.outfit }: { m: Member; outfit?: string }) {
  const n = Array.from(m.id).reduce((a, c) => a * 3 + c.charCodeAt(0), 0);
  const hue = n % 360,
    hair = "hsl(" + hue + " 38% 23%)";
  const fabric =
    outfit === "night"
      ? "#4c45a6"
      : outfit === "eclipse"
        ? "#ac712d"
        : "hsl(" + ((hue + 45) % 360) + " 45% 44%)";
  return (
    <div
      className={"portrait " + outfit}
      style={{ backgroundColor: "hsl(" + hue + " 37% 30%)" }}
    >
      <svg viewBox="0 0 200 180" aria-hidden="true">
        <circle cx="100" cy="93" r="77" fill="#fff2cb22" stroke="#ffe0a680" />
        <circle cx="100" cy="93" r="67" fill="#ffe5ae" />
        <path
          d="M25 50l3 9 8 3-8 3-3 9-3-9-8-3 8-3zM169 93l4 10 9 4-9 4-4 10-4-10-9-4 9-4z"
          fill="#ffefc1"
        />
        <g transform={n % 2 ? "translate(200) scale(-1 1)" : undefined}>
          <path
            fill={hair}
            d="M64 72Q55 35 99 32C152 25 139 98 161 107Q184 132 140 166H39Q22 140 47 120Q66 106 64 72"
          />
          {n % 3 === 0 && <circle cx="133" cy="44" r="23" fill={hair} />}
          <path
            fill={["#edb08b", "#ce8567", "#985945", "#f1bd96"][n % 4]}
            d="M72 62Q85 63 94 48Q103 65 117 78Q130 69 126 86L116 98Q112 124 136 135L92 164L75 136Q94 128 89 113Q65 118 68 95L61 91L69 81Z"
          />
          <path
            d="M70 78Q80 82 88 74M73 70Q80 67 86 69"
            stroke={hair}
            fill="none"
            strokeWidth="2"
          />
          <path d="M68 100L80 99Q74 105 68 100" fill="#9d3552" />
          <path
            d="M15 180Q21 144 77 128L96 144L126 125Q183 142 184 180"
            fill={fabric}
          />
          <path
            d="M61 133L96 174L144 132M77 128L96 155L126 125"
            fill="none"
            stroke="#ffe0a6"
            strokeWidth="2"
          />
          <path
            d="M112 87l5 13-5 12-5-12zM96 143l6 10-6 10-6-10z"
            fill="#ffe194"
          />
          {outfit === "night" && (
            <path
              d="M126 45a13 13 0 1 0 11 19 15 15 0 0 1-11-19"
              fill="#fff2c9"
            />
          )}
          {outfit === "eclipse" && (
            <path
              d="M72 48L60 23L83 31L94 10L104 32L124 20L118 49Q100 36 72 48"
              fill="#ffd47e"
            />
          )}
        </g>
      </svg>
    </div>
  );
}
function Card({ m, caption }: { m: Member; caption?: string }) {
  return (
    <Link className="collector" to={"/collection/" + m.id}>
      <Portrait m={m} />
      <div>
        <Badge m={m} />
        <strong>{name(m.id)}</strong>
        <small>
          {caption ??
            (m.level
              ? "Niv. " + m.level + " · Doublons " + m.copies
              : "À découvrir")}
        </small>
      </div>
    </Link>
  );
}
export function Collection({ data }: { data: View }) {
  const [q, setQ] = useState(""),
    [rarity, setRarity] = useState(""),
    [owned, setOwned] = useState(""),
    [order, setOrder] = useState("level");
  const shown = data.members
    .filter(
      (m) =>
        (!rarity || m.rarity === rarity) &&
        (!owned || !!m.level === (owned === "yes")) &&
        name(m.id).toLowerCase().includes(q.toLowerCase().trim()),
    )
    .sort(
      (a, b) =>
        (order === "level" ? b.level - a.level : 0) ||
        name(a.id).localeCompare(name(b.id), "fr"),
    );
  return (
    <>
      <div className="filters">
        <input
          type="search"
          aria-label="Rechercher"
          placeholder="Rechercher un nom"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          aria-label="Rareté"
          value={rarity}
          onChange={(e) => setRarity(e.target.value)}
        >
          <option value="">Toutes les raretés</option>
          {pools.map((p) => (
            <option key={p.rarity} value={p.rarity}>
              {fr[p.rarity]}
            </option>
          ))}
        </select>
        <select
          aria-label="Possession"
          value={owned}
          onChange={(e) => setOwned(e.target.value)}
        >
          <option value="">Toutes</option>
          <option value="yes">Acquises</option>
          <option value="no">À découvrir</option>
        </select>
        <select
          aria-label="Tri"
          value={order}
          onChange={(e) => setOrder(e.target.value)}
        >
          <option value="level">Niveau décroissant</option>
          <option value="name">Nom A–Z</option>
        </select>
      </div>
      <div className="row">
        <h3>
          {data.members.filter((m) => m.level).length} / {data.members.length}{" "}
          acquises
        </h3>
        <Link to="/gacha">
          Tirages <ChevronRight />
        </Link>
      </div>
      <div className="shelf">
        {shown.map((m) => (
          <Card key={m.id} m={m} />
        ))}
      </div>
      {!shown.length && <p>Aucun personnage pour ces filtres.</p>}
    </>
  );
}
function description(m: Member, index: number) {
  const l = m.levels[index];
  if ("income" in l)
    return (
      amount(l.income) +
      " pièces toutes les " +
      l.intervalMs / 3600000 +
      " h · Plafond " +
      amount(l.capacity)
    );
  if ("bets" in l)
    return (
      "Mises de " +
      name(m.gameId ?? "") +
      " · " +
      l.bets.map(amount).join(" / ")
    );
  return l.modifiers.map((id) => effects[id]).join(" ");
}
export function Detail({ m, disabled, execute }: { m: Member } & Props) {
  const u = m.upgrade;
  return (
    <>
      <Link to="/collection">← Collection</Link>
      <section className="profile">
        <Portrait m={m} />
        <div>
          <Badge m={m} />
          <h3>{m.level ? "Niveau " + m.level + " sur 5" : "À découvrir"}</h3>
          <p>{description(m, Math.max(0, m.level - 1))}</p>
          {m.gameId && (
            <Link to={"/games/" + m.gameId}>
              {m.level
                ? "Jouer à " + fr[m.gameId]
                : "Déverrouille " + fr[m.gameId]}
            </Link>
          )}
          {m.compatibleGames.length > 0 && (
            <small>
              Compatible avec {m.compatibleGames.map((g) => fr[g]).join(", ")}
            </small>
          )}
          {!m.level ? (
            <Link className="btn" to="/gacha">
              Voir les tirages
            </Link>
          ) : u ? (
            <>
              <p>
                Doublons · {m.copies} / {u.copies} requis
              </p>
              <small>Niveau suivant · {description(m, m.level)}</small>
              <button
                disabled={disabled || !m.canUpgrade}
                onClick={() => {
                  if (
                    confirm(
                      "Améliorer " +
                        name(m.id) +
                        " pour " +
                        u.copies +
                        " doublon(s) et " +
                        amount(u.cost) +
                        " pièces ?",
                    )
                  )
                    execute({ type: "upgrade", id: m.id });
                }}
              >
                Améliorer · {amount(u.cost)} pièces
              </button>
              {!m.canUpgrade && (
                <small>
                  {m.copies < u.copies
                    ? "Doublons insuffisants."
                    : "Solde insuffisant."}
                </small>
              )}
            </>
          ) : (
            <p>Niveau maximum · {m.copies} doublons en réserve</p>
          )}
        </div>
      </section>
      <div className="row">
        <h3>Contenus</h3>
        <Link to={"/gallery?person=" + m.id}>
          Galerie <ChevronRight />
        </Link>
      </div>
      <div className="shelf">
        {m.unlocks.map((x) => (
          <div className="collector" key={x.id}>
            {x.available ? (
              <Portrait m={m} outfit={x.id} />
            ) : (
              <div className="lockedArt">
                <LockKeyhole />
              </div>
            )}
            <div>
              <strong>{x.name}</strong>
              <small>
                Niv. {x.level} ·{" "}
                {x.kind === "outfit"
                  ? "Tenue"
                  : x.kind === "dialogue"
                    ? "Dialogue"
                    : "Illustration"}
              </small>
              {x.available &&
                (x.kind === "outfit" ? (
                  x.id === m.outfit ? (
                    <p>Équipée</p>
                  ) : (
                    <button
                      disabled={disabled}
                      onClick={() =>
                        execute({ type: "outfit", id: m.id, content: x.id })
                      }
                    >
                      Équiper {x.name}
                    </button>
                  )
                ) : (
                  <Link to={"/gallery?person=" + m.id + "&art=" + x.id}>
                    Ouvrir
                  </Link>
                ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
export function Gacha({ data, disabled, execute }: Props) {
  const [drops, setDrops] = useState<Drop[]>([]);
  return (
    <>
      <section className="summon">
        <div>
          <b>✦　BANNIÈRE STANDARD</b>
          <h2>
            Les étoiles
            <br />
            d’Astra
          </h2>
          <p>{catalog.banner.pool.length} personnages · Tirages indépendants</p>
          <div className="filters">
            {data.offers.map((o) => (
              <button
                key={o.count}
                disabled={disabled || !o.available}
                onClick={() => {
                  if (
                    confirm(
                      "Effectuer " +
                        o.count +
                        " tirage(s) pour " +
                        amount(o.cost) +
                        " pièces virtuelles ?",
                    )
                  )
                    execute({ type: "pull", count: o.count }, setDrops);
                }}
              >
                Tirer ×{o.count} · {amount(o.cost)} <Coins size={16} />
              </button>
            ))}
          </div>
          {data.offers.some((o) => !o.available) && (
            <small>
              Les tirages grisés dépassent votre solde.{" "}
              <Link to="/income">Voir les revenus</Link>
            </small>
          )}
        </div>
        <div className="stars">
          {["iris", "mira", "nora"].map((id) => (
            <Card key={id} m={data.members.find((m) => m.id === id)!} />
          ))}
        </div>
      </section>
      {drops.length > 0 && (
        <section aria-live="polite">
          <div className="row">
            <h3>Résultat du tirage</h3>
            <Link to="/collection">Collection</Link>
          </div>
          <div className="shelf reveal">
            {drops.map((d, i) => (
              <Card
                key={i}
                m={data.members.find((m) => m.id === d.id)!}
                caption={d.duplicate ? "Doublon +1" : "Nouvelle acquisition"}
              />
            ))}
          </div>
        </section>
      )}
      <div className="row">
        <h3>Probabilités par tirage</h3>
      </div>
      <p>
        Chaque tirage choisit une rareté, puis un personnage selon son poids.
        Aucun résultat garanti. Un doublon ajoute une copie.
      </p>
      <div className="odds">
        {pools.map((p) => (
          <details key={p.rarity}>
            <summary className={"rarity " + p.rarity}>
              {symbols[p.rarity]} {fr[p.rarity]} · {p.weight / 100} %
            </summary>
            {p.items.map((x) => (
              <Link key={x.id} to={"/collection/" + x.id}>
                {name(x.id)} · {p.weight / 100} % × {x.weight}/{p.total}
              </Link>
            ))}
          </details>
        ))}
      </div>
    </>
  );
}
export function Income({ data, disabled, execute }: Props) {
  const [claimed, setClaimed] = useState(0);
  return (
    <>
      <section className="fund">
        <div>
          <b>RÉSERVE</b>
          <h3>{amount(data.stored)} pièces</h3>
          <small>
            {data.next
              ? "Prochain crédit le " + time(data.next)
              : "Aucun crédit en attente"}
          </small>
        </div>
        <button
          disabled={!data.stored || disabled}
          onClick={() => execute({ type: "claim" }, (_, n) => setClaimed(n))}
        >
          Collecter
        </button>
      </section>
      {claimed > 0 && (
        <p aria-live="polite">Dernière collecte · +{amount(claimed)} pièces</p>
      )}
      <div className="row">
        <h3>
          Actives · {data.active.length}/{catalog.slots}
        </h3>
        <Link to="/gacha">Tirages</Link>
      </div>
      <p>
        Seules les communes actives produisent. Changer de poste remet à zéro le
        délai de la commune déplacée. Son stock reste disponible.
      </p>
      {data.members.map(
        (m) =>
          m.income && (
            <section className="fund" key={m.id}>
              <Link to={"/collection/" + m.id}>
                <Portrait m={m} />
                <strong>{name(m.id)}</strong>
              </Link>
              <div>
                {description(m, m.level - 1)}
                <progress
                  value={m.income.stored}
                  max={m.income.capacity}
                  aria-label={"Stock de " + name(m.id)}
                />
                <small>
                  {amount(m.income.stored)} en stock ·{" "}
                  {m.active
                    ? m.income.next
                      ? time(m.income.next)
                      : "Plein"
                    : "Inactive"}
                </small>
              </div>
              <button
                disabled={
                  disabled || (!m.active && data.active.length >= catalog.slots)
                }
                onClick={() =>
                  execute({
                    type: "active",
                    ids: m.active
                      ? data.active.filter((x) => x !== m.id)
                      : [...data.active, m.id],
                  })
                }
              >
                {m.active ? "Retirer" : "Activer"}
              </button>
            </section>
          ),
      )}
    </>
  );
}
export function Gallery({ data, search }: { data: View; search: string }) {
  const params = new URLSearchParams(search);
  const [id, setId] = useState(
    params.get("person") ?? data.members.find((m) => m.level)?.id,
  );
  const [art, setArt] = useState(params.get("art") ?? "");
  const m = data.members.find((m) => m.id === id) ?? data.members[0];
  const entry = m.unlocks.find((x) => x.id === art && x.available);
  return (
    <>
      <div className="filters">
        <select
          aria-label="Personnage"
          value={m.id}
          onChange={(e) => {
            setId(e.target.value);
            setArt("");
          }}
        >
          {data.members.map((x) => (
            <option key={x.id} value={x.id}>
              {name(x.id)}
            </option>
          ))}
        </select>
        <Link to={"/collection/" + m.id}>
          Fiche de {name(m.id)} <ChevronRight />
        </Link>
      </div>
      {entry && (
        <section className="profile">
          <Portrait m={m} outfit={entry.id} />
          <div>
            <h3>{entry.name}</h3>
            {entry.lines?.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <button onClick={() => setArt("")}>Fermer</button>
          </div>
        </section>
      )}
      <div className="shelf">
        {m.unlocks.map((x) => (
          <button
            className="collector"
            key={x.id}
            disabled={!x.available}
            onClick={() => setArt(x.id)}
          >
            {x.available ? (
              <Portrait m={m} outfit={x.id} />
            ) : (
              <div className="lockedArt">
                <LockKeyhole />
              </div>
            )}
            <div>
              {x.name}
              <small>
                {x.available ? "Ouvrir" : "Niveau " + x.level + " requis"}
              </small>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
export function HallIncome({ data }: { data: View }) {
  return (
    <Link className="fund" to="/income">
      <Sparkles size={18} />
      <div>
        Réserve · {amount(data.stored)} pièces
        <small>
          {data.next
            ? "Prochain crédit le " + time(data.next)
            : "Gérer les revenus"}
        </small>
      </div>
      <ChevronRight />
    </Link>
  );
}
