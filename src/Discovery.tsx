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
  assetURL("release-0.2/" +
  scene +
  (["", "-b", "-c", "-d"][style] ?? "") +
  (live ? ".webp" : ".jpg"));
export function Gallery({
  c,
  select,
}: {
  c: Config;
  select: (i: number, s: number) => void;
}) {
  const [chosen, pick] = useState(c.scene);
  const current = families[chosen];
  return (
    <>
      <div className="grid">
        {families.map((f, i) => (
          <button
            key={f.name}
            className={chosen === i ? "selected" : ""}
            onClick={() => pick(i)}
            aria-pressed={chosen === i}
          >
            <img alt="" src={thumb(i, 0, !c.reduced && !c.safe)} />
            {f.name}
          </button>
        ))}
      </div>
      <h3>{current.name} · Choose a style</h3>
      <div className={"variations" + (chosen === 8 ? " dancers" : "")}>
        {current.styles.map((s, j) => (
          <button
            key={s}
            onClick={() => select(chosen, j)}
            className={c.scene === chosen && c.style === j ? "selected" : ""}
          >
            <img src={thumb(chosen, j, !c.reduced && !c.safe)} alt="" />
            <span>
              {s}
              {chosen === 8 && <small lang="fa">{persian[j]}</small>}
            </span>
            {c.scene === chosen && c.style === j && <Check />}
          </button>
        ))}
      </div>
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
