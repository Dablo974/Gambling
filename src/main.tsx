import { Cover } from "./Legendary";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Link,
  NavLink,
  useLocation,
  matchPath,
} from "react-router-dom";
import { create } from "zustand";
import {
  House,
  Dices,
  Users,
  Orbit,
  Coins,
  Images,
  Settings,
  Ellipsis,
  ArrowRight,
  ChevronRight,
  Star,
  Diamond,
  Spade,
} from "lucide-react";
import { Session, Conflict } from "@/application/save";
import { indexed, seed } from "@/infrastructure/storage";
import { Duel } from "./Duel";
import { RoundError } from "./application/round";
import { catalog } from "@/domain/model";
import fr from "@/data/fr.json";
import "./style.css";
import "./collection.css";
import {
  Collection,
  Gacha,
  Detail,
  Income,
  Gallery,
  HallIncome,
} from "./Collection";
import { ProgressError, type Action, type Drop } from "./domain/progression";
const session = new Session(indexed(), { nowMs: () => Date.now() }, seed);
const channel =
  typeof BroadcastChannel === "function" ? new BroadcastChannel("astra") : null;
type View = Awaited<ReturnType<Session["read"]>>;
const useUI = create<{
  view: View;
  busy: boolean;
  error: boolean;
  message: string;
}>(() => ({ view: null, busy: true, error: false, message: "" }));
const update = useUI.setState;
async function refresh() {
  try {
    update({ view: await session.read(), error: false });
  } catch {
    update({
      error: true,
      message: "Lecture impossible. Sauvegarde préservée.",
    });
  } finally {
    update({ busy: false });
  }
}
void refresh();
async function updateIncome() {
  const before = useUI.getState();
  if (before.busy || !before.view || document.hidden) return;
  try {
    const view = await session.read();
    if (useUI.getState() === before) update({ view });
  } catch {
    if (useUI.getState() === before)
      update({
        error: true,
        message: "Lecture impossible. Sauvegarde préservée.",
      });
  }
}
window.setInterval(updateIncome, 15000);
document.addEventListener("visibilitychange", updateIncome);
if (channel)
  channel.onmessage = () => {
    if (!useUI.getState().busy) void refresh();
  };
async function run(action: () => Promise<void>, quiet = false) {
  if (useUI.getState().busy) return;
  update({ busy: true, message: "" });
  try {
    await action();
    if (!quiet) channel?.postMessage("refresh");
    update({ message: quiet ? "" : "Sauvegarde enregistrée." });
  } catch (e) {
    update({
      message:
        e instanceof RoundError || e instanceof ProgressError
          ? e.message
          : e instanceof Conflict
            ? "Modification dans un autre onglet. Données actualisées."
            : "Opération refusée. Vérifiez le fichier et le stockage local.",
    });
  } finally {
    await refresh();
  }
}
async function download(previous = false) {
  try {
    const url = URL.createObjectURL(
      new Blob([await session.export(previous)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = previous ? "astra-secours.json" : "astra.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch {
    update({ message: "Aucune copie valide disponible." });
  }
}
const links = [
  ["/", "Hall", House],
  ["/games", "Jeux", Dices],
  ["/collection", "Collection", Users],
  ["/gacha", "Gacha", Orbit],
  ["/income", "Revenus", Coins],
  ["/gallery", "Galerie", Images],
  ["/settings", "Réglages", Settings],
  ["/more", "Plus", Ellipsis],
] as const;
function navigation(start: number, end: number) {
  return links.slice(start, end).map(([to, label, Icon]) => (
    <NavLink key={to} to={to}>
      <Icon size={20} />
      {label}
    </NavLink>
  ));
}
const titles = [
  "Automatique",
  "Prédiction",
  "Choix",
  "Automatique",
  "Automatique",
  "Prédiction",
  "Choix",
  "Automatique",
];
function Games({ all = false }) {
  const games = useUI((s) => s.view?.games);
  return (
    <div className="grid">
      {catalog.games.slice(0, all ? 8 : 3).map((id, i) => (
        <Link className={"game g" + i} key={id} to={"/games/" + id}>
          <div className="art">
            {i >= 3 ? (
              <Cover i={i} />
            ) : i === 1 ? (
              <span className="coin">
                <Star fill="currentColor" />
              </span>
            ) : i === 2 ? (
              <>
                <i />
                <i>
                  <Spade fill="currentColor" />
                </i>
              </>
            ) : (
              <>
                <i>⚄</i>
                <i>⚂</i>
              </>
            )}
          </div>
          <div className="caption">
            <div>
              <strong>{fr[id]}</strong>
              <small>
                {titles[i]} ·{" "}
                {(games?.[id].locked ?? i >= 3) ? "Entraînement" : "Jouer"}
              </small>
              {games?.[id].hostName && (
                <small>
                  {games[id].locked ? "Requiert " : "Hôte · "}
                  {games[id].hostName}
                </small>
              )}
            </div>
            <ChevronRight />
          </div>
        </Link>
      ))}
    </div>
  );
}
function App() {
  const { view, busy, error, message } = useUI();
  const { pathname: path, search } = useLocation();
  const props = view
    ? {
        data: view.collection,
        disabled: busy || !!view.pending || error,
        execute: (
          action: Action,
          done?: (drops: Drop[], amount: number) => void,
        ) =>
          run(async () => {
            const result = await session.transact(
              action,
              view.revision,
              crypto.randomUUID(),
            );
            done?.(result.drops, result.collected);
          }),
      }
    : null;
  const game = catalog.games.find((k) => path === "/games/" + k);
  const person = catalog.characters.find((c) => path === "/collection/" + c.id);
  const title =
    links.find(([to]) => to === path)?.[1] ??
    (game
      ? fr[game]
      : person
        ? fr[person.id as keyof typeof fr]
        : "Page introuvable");
  return (
    <>
      <aside>
        <Link className="brand" to="/">
          <Orbit />
          ASTRA
        </Link>
        <nav>{navigation(0, 7)}</nav>
      </aside>
      <main>
        <header>
          <h1>{title}</h1>
          <span className="wallet">
            <Coins size={19} />
            {view?.wallet ?? "—"} <small>pièces</small>
          </span>
          <Link aria-label="Réglages" to="/settings">
            <Settings size={21} />
          </Link>
        </header>
        <div role="status">{busy ? "Chargement…" : message}</div>
        {view?.pendingGame && game !== view.pendingGame && (
          <Link className="resume" to={"/games/" + view.pendingGame}>
            Reprendre {fr[view.pendingGame]} · Choix en attente <ArrowRight />
          </Link>
        )}
        {path === "/" ? (
          <>
            <section className="hero">
              <b>✦　SALON DE JEUX</b>
              <h2>
                {view ? "Bon retour" : "Bienvenue"}
                <br />à Astra
              </h2>
              {view ? (
                <Link className="btn" to="/games">
                  Explorer les jeux <ArrowRight />
                </Link>
              ) : error ? (
                <Link className="btn" to="/settings">
                  Sauvegardes
                </Link>
              ) : (
                <button
                  disabled={busy}
                  onClick={() => run(() => session.start())}
                >
                  Nouvelle partie <ArrowRight />
                </button>
              )}
            </section>
            <div className="row">
              <h3>Jeux de départ</h3>
              <Link to="/games">
                Tous les jeux <ArrowRight size={17} />
              </Link>
            </div>
            <Games />
            {view && <HallIncome data={view.collection} />}
            <div className="row">
              <h3>Ma collection</h3>
              <Link to="/collection">
                Voir tout <ArrowRight size={17} />
              </Link>
            </div>
            <section className="panel">
              {view
                ? view.characters.slice(0, 5).map((id) => (
                    <Link key={id} to={"/collection/" + id}>
                      <Diamond />
                      {fr[id as keyof typeof fr]}
                    </Link>
                  ))
                : "Créez une partie pour découvrir vos premiers personnages."}
            </section>
          </>
        ) : path === "/games" ? (
          <Games all />
        ) : game ? (
          view && !error ? (
            <Duel
              game={game}
              key={game + view.characters.join("-")}
              view={view}
              busy={busy}
              play={(params, done) =>
                run(async () => {
                  const result =
                    params.roundId !== undefined && params.choice !== undefined
                      ? await session.choose(
                          params.roundId,
                          params.choice,
                          view.revision,
                          params.practice,
                        )
                      : await session.startRound({
                          ...params,
                          gameId: game,
                          commandId: crypto.randomUUID(),
                          expectedRevision: view.revision,
                        });
                  done(result);
                }, params.practice)
              }
            />
          ) : (
            !busy && (
              <section className="panel">
                <Link to="/">Retour au hall</Link>
                {!error && (
                  <button onClick={() => run(() => session.start())}>
                    Nouvelle partie
                  </button>
                )}
              </section>
            )
          )
        ) : path === "/more" ? (
          <section className="panel">{navigation(4, 7)}</section>
        ) : path === "/settings" ? (
          <section className="panel">
            <h3>Sauvegarde locale</h3>
            <p>
              Les données restent dans ce navigateur. Effacer les données du
              site supprime la partie. Version 1 · Révision{" "}
              {view?.revision ?? "—"}
            </p>
            {view && (
              <button disabled={busy} onClick={() => download()}>
                Exporter
              </button>
            )}
            <button disabled={busy} onClick={() => download(true)}>
              Télécharger la copie précédente
            </button>
            <label>
              Importer un fichier JSON{" "}
              <input
                disabled={busy || error || !!view?.pending}
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    const text = await file.text();
                    session.validate(text);
                    if (
                      confirm(
                        view
                          ? "Remplacer la partie actuelle ? Une copie sera conservée."
                          : "Importer cette partie ?",
                      )
                    )
                      await run(() =>
                        session.import(text, view?.revision ?? null),
                      );
                  } catch {
                    update({ message: "Fichier invalide ou incompatible." });
                  }
                }}
              />
            </label>
          </section>
        ) : person ||
          ["/collection", "/gacha", "/income", "/gallery"].includes(path) ? (
          !props ? (
            !busy && (
              <section className="panel">
                <Link to="/">Retour au hall</Link>
                {!error && (
                  <button onClick={() => run(() => session.start())}>
                    Nouvelle partie
                  </button>
                )}
              </section>
            )
          ) : person ? (
            <Detail
              {...props}
              m={props.data.members.find((m) => m.id === person.id)!}
            />
          ) : path === "/collection" ? (
            <Collection data={props.data} />
          ) : path === "/gacha" ? (
            <Gacha {...props} />
          ) : path === "/income" ? (
            <Income {...props} />
          ) : (
            <Gallery key={search} search={search} data={props.data} />
          )
        ) : (
          <section className="panel">
            <p>
              {game
                ? "Ce jeu sera disponible dans une prochaine version."
                : matchPath("/collection/:id", path) && person
                  ? "Fiche détaillée à venir."
                  : title === "Page introuvable"
                    ? title
                    : "Fonctionnalité à venir."}
            </p>
            <Link to="/">Retour au hall</Link>
          </section>
        )}
      </main>
      <nav className="mobile">
        {navigation(0, 4)}
        {navigation(7, 8)}
      </nav>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <HashRouter>
    <App />
  </HashRouter>,
);
