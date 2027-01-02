import { Search } from "lucide-react";
import { tags, axes } from "./library";
import { assetURL } from "./assets";
import { useState } from "react";
import {
  Check,
  Play,
  Trash2,
  Orbit,
  Shuffle,
  CircleDot,
  Square,
} from "lucide-react";
import { persian } from "./worlds/choreography";
import { families } from "./genome";
import { time, type Config } from "./model";
import type { Tape } from "./journey";
export const thumb = (scene: number, style = 0, live = false) =>
  assetURL(
    "release-0.5/" +
      scene +
      (["", "-b", "-c", "-d"][style] ?? "") +
      (live ? ".webp" : ".jpg"),
  );
export function Filters({
  value,
  set,
}: {
  value: string;
  set: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => set(e.target.value)}
      aria-label="Filter by character"
    >
      <option value="">All characters</option>
      {axes.map((name, i) => (
        <optgroup key={i} label={name}>
          {[...new Set(tags.map((t) => t[i]))].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
export function Gallery({
  c,
  select,
  favorites,
  history,
  energy,
  voice,
}: {
  c: Config;
  select: (i: number, s: number) => void;
  favorites: number[];
  history: number[];
  energy: number;
  voice: number;
}) {
  const [chosen, pick] = useState(c.scene),
    [query, search] = useState(""),
    [group, filter] = useState("All worlds"),
    [tag, setTag] = useState("");
  const suggestion =
    voice > 0.24
      ? [11, 12, 2, 13, 4]
      : energy > 0.47
        ? [8, 10, 5, 14, 9]
        : [12, 11, 15, 0, 1];
  const ids =
    group === "Favorites"
      ? favorites
      : group === "Recent"
        ? history
        : group === "For this song"
          ? suggestion
          : families.map((_, i) => i);
  const matches = ids.filter((id) => {
    const i = id % families.length,
      world = families[i];
    return (
      (!tag || tags[i].includes(tag)) &&
      [world.name, ...world.styles, ...tags[i], ...(i === 8 ? persian : [])]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim())
    );
  });
  const active = matches.includes(chosen) ? chosen : matches[0];
  const idx = active % families.length,
    current = families[idx];
  return (
    <>
      <div className="search">
        <Search />
        <input
          placeholder="Search worlds, styles or moods"
          aria-label="Search worlds"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <Filters value={tag} set={setTag} />
      </div>
      <div className="groups">
        {["All worlds", "For this song", "Favorites", "Recent"].map((v) => (
          <button key={v} onClick={() => filter(v)} aria-pressed={group === v}>
            {v}
          </button>
        ))}
      </div>
      {group === "For this song" && (
        <p>
          {voice > 0.24
            ? "Long lines and soft focus for voice-led passages."
            : energy > 0.47
              ? "Strong silhouettes for a rhythmic passage."
              : "Gentle motion for a quieter passage."}
        </p>
      )}
      {current ? (
        <>
          <h3>{current.name} · Choose a style</h3>
          <div className="variations">
            {current.styles.map((name, j) => (
              <button
                key={j}
                onClick={() => select(idx, j)}
                className={idx === c.scene && c.style === j ? "selected" : ""}
              >
                <img alt="" src={thumb(idx, j, !c.reduced && !c.safe)} />
                <span>
                  {name}
                  {idx === 8 && <small lang="fa">{persian[j]}</small>}
                </span>
                {idx === c.scene && c.style === j && <Check />}
              </button>
            ))}
          </div>
          <div className="grid">
            {matches.map((id) => {
              const i = id % families.length,
                style = Math.floor(id / families.length),
                family = families[i],
                direct = group === "Favorites" || group === "Recent";
              return (
                <button
                  key={id}
                  className={id === active ? "selected" : ""}
                  aria-pressed={id === active}
                  onClick={(event) => {
                    if (direct) select(i, style);
                    else {
                      pick(id);
                      event.currentTarget
                        .closest(".sheet")
                        ?.scrollTo({
                          top: 0,
                          behavior: c.reduced ? "instant" : "smooth",
                        });
                    }
                  }}
                >
                  <img alt="" loading="lazy" src={thumb(i, style)} />
                  {direct ? family.styles[style] : family.name}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <p>
          {group === "Favorites" && !favorites.length
            ? "Tap the heart beside a world to save a style here."
            : "No matches. Try another mood or collection."}
        </p>
      )}
    </>
  );
}
type Props = {
  c: Config;
  tapes: Tape[];
  track: string;
  status: string;
  ready: boolean;
  run: (t?: Tape) => void;
  erase: (i: number) => void;
  stop: () => void;
  discover: () => void;
  toggle: () => void;
};
export function Journeys({
  c,
  tapes,
  track,
  status,
  ready,
  run,
  erase,
  stop,
  discover,
  toggle,
}: Props) {
  const [confirm, ask] = useState(-1);
  return (
    <>
      <div className="feature">
        <img alt="" src={thumb(c.scene, c.style, !c.reduced && !c.safe)} />
        <section>
          <b>{families[c.scene].styles[c.style]}</b>
          <small>
            {families[c.scene].name} · Seed {c.seed}
          </small>
        </section>
      </div>
      <button
        className="switcher"
        role="switch"
        aria-checked={c.discovery}
        onClick={toggle}
      >
        Discovery mode
        <i className={c.discovery ? "switch checked" : "switch"} />
      </button>
      <p>
        Start each repeat with a fresh seed. The family and style stay yours.
      </p>
      <button className="pill glass wide" onClick={discover}>
        <Shuffle />
        Discover something new
      </button>
      {status === "free" ? (
        <>
          <button
            className="pill white wide"
            disabled={!ready}
            onClick={() => run()}
          >
            <CircleDot />
            Record journey
          </button>
          <p>
            {ready
              ? "Starts from the beginning. Your seed, gestures and setting changes are saved locally when you stop. Pausing or seeking ends the take."
              : "Wait for the track analysis to finish before recording."}
          </p>
        </>
      ) : (
        <button className="pill white wide" onClick={stop}>
          <Square />
          {status === "record" ? "Stop and save" : "Stop replay"}
        </button>
      )}
      <h3>Saved journeys</h3>
      {!tapes.length && (
        <div className="empty">
          <Orbit />
          Your recorded journeys will appear here.
        </div>
      )}
      {tapes.map((t, i) => {
        const start = t.settings[0].c;
        return (
          <div className="saved tape" key={i}>
            <button
              disabled={status !== "free" || !ready || track !== t.track}
              onClick={() => run(t)}
              aria-label={"Replay " + t.name}
            >
              <img src={thumb(start.scene, start.style)} alt="" />
              <section>
                <b>{t.name}</b>
                <small>
                  {track === t.track
                    ? time(t.length) +
                      " · " +
                      t.marks.filter((v) => v.kind === "start").length +
                      " gestures · " +
                      families[start.scene].styles[start.style]
                    : "Load the original track to replay"}
                </small>
              </section>
              <Play />
            </button>
            <button
              className="icon"
              aria-label="Delete journey"
              onClick={() => {
                if (i === confirm) {
                  erase(i);
                  ask(-1);
                } else ask(i);
              }}
            >
              {confirm === i ? "Sure?" : <Trash2 />}
            </button>
          </div>
        );
      })}
    </>
  );
}
