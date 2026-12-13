import { useEffect, useRef, useState } from "react";
import {
  Download,
  Plus,
  Undo2,
  Redo2,
  Copy,
  Trash2,
  Check,
  Music2,
  SlidersHorizontal,
  Delete,
  UserRound,
} from "lucide-react";
import { blank, empty, encode, strings, useSong } from "./song";
export default function App() {
  const { song, past, future, edit, history, warning } = useSong();
  const [position, select] = useState([0, 0, 0]);
  const [index, row, col] = position;
  const active = Math.min(index, song.bars.length - 1);
  const pending = useRef<{ digit: number; time: number } | null>(null);
  const move = (b: number, r: number, c: number, focus = false) => {
    pending.current = null;
    select([b, r, c]);
    if (focus) document.getElementById([b, r, c].join("-"))?.focus();
  };
  function undo(redo = false) {
    pending.current = null;
    history(redo);
  }
  function write(n: number | null) {
    const previous = pending.current;
    const now = Date.now();
    const pair =
      previous && now - previous.time < 800 && n !== null
        ? previous.digit * 10 + n
        : null;
    if (pair !== null && pair > 24) {
      pending.current = null;
      undo();
      return;
    }
    pending.current =
      pair === null && (n === 1 || n === 2) ? { digit: n, time: now } : null;
    const bars = song.bars.slice();
    bars[active] = structuredClone(bars[active]);
    bars[active][row][col] = pair ?? n;
    edit({ ...song, bars }, pair !== null);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key;
      if (e.ctrlKey || e.metaKey) {
        if (["z", "y"].includes(k.toLowerCase())) {
          e.preventDefault();
          undo(e.shiftKey || k.toLowerCase() === "y");
        }
        return;
      }
      if (e.altKey) return;
      if (/^\d$/.test(k)) write(Number(k));
      else if (k === "Backspace" || k === "Delete") write(null);
      else if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(k)
      ) {
        const x = Math.max(
          0,
          Math.min(
            song.bars.length * 8 - 1,
            active * 8 +
              col +
              (k === "ArrowLeft"
                ? -1
                : k === "ArrowRight" || k === " "
                  ? 1
                  : 0),
          ),
        );
        move(
          Math.floor(x / 8),
          Math.max(
            0,
            Math.min(
              5,
              row + (k === "ArrowUp" ? -1 : k === "ArrowDown" ? 1 : 0),
            ),
          ),
          x % 8,
          true,
        );
      } else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function measure(action: "add" | "duplicate" | "remove") {
    const bars = song.bars.slice();
    if (action === "remove") bars.splice(active, 1);
    else
      bars.splice(
        active + 1,
        0,
        action === "add" ? empty() : structuredClone(bars[active]),
      );
    const b = Math.min(
      bars.length - 1,
      action === "remove" ? active : active + 1,
    );
    edit({ ...song, bars });
    move(b, 0, 0);
    requestAnimationFrame(() => document.getElementById(b + "-0-0")?.focus());
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([encode(song)], { type: "text/plain;charset=utf-8" }),
    );
    a.download = (song.title || "Untitled") + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <>
      <header>
        <nav>
          <strong>
            <svg
              width="34"
              height="36"
              viewBox="0 0 34 36"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 10C3 -2 31 -2 32 10Q32 23 20 33Q17 36 14 33Q2 22 2 10"
                fill="#ff6039"
              />
              <path
                d="M9 14h16m-13 5h10m-7 5h4"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            GuitarTab
          </strong>
          <span role="status">
            {warning || (
              <>
                <Check /> Saved locally
              </>
            )}
          </span>
          <button
            onClick={() => {
              move(0, 0, 0);
              edit(blank());
            }}
          >
            <Plus />
            New tab
          </button>
          <button className="dark" onClick={download}>
            <Download />
            Export .txt
          </button>
        </nav>
      </header>
      <main
        onFocusCapture={(e) => {
          if (e.target instanceof HTMLInputElement) pending.current = null;
        }}
      >
        <section className="song">
          <div>
            <input
              aria-label="Song title"
              placeholder="Untitled song"
              value={song.title}
              onChange={(e) => edit({ ...song, title: e.target.value })}
            />
            <label>
              <UserRound />
              <input
                aria-label="Artist"
                placeholder="Add artist"
                value={song.artist}
                onChange={(e) => edit({ ...song, artist: e.target.value })}
              />
            </label>
          </div>
          <aside>
            <SlidersHorizontal />
            Standard tuning <i /> 4/4 <i />
            <label>
              <Music2 />
              <input
                key={song.bpm}
                aria-label="Tempo"
                type="number"
                min="1"
                max="400"
                defaultValue={song.bpm}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onBlur={(e) => {
                  const bpm = Math.round(Number(e.target.value));
                  if (bpm >= 1 && bpm <= 400 && bpm !== song.bpm)
                    edit({ ...useSong.getState().song, bpm });
                  else e.target.value = String(song.bpm);
                }}
              />
              BPM
            </label>
          </aside>
        </section>
        <article>
          <div className="tools">
            <button
              aria-label="Undo"
              title="Undo"
              disabled={!past.length}
              onClick={() => undo()}
            >
              <Undo2 />
            </button>
            <button
              aria-label="Redo"
              title="Redo"
              disabled={!future.length}
              onClick={() => undo(true)}
            >
              <Redo2 />
            </button>
            <i />
            <b>
              Measure {active + 1} <small>/ {song.bars.length}</small>
            </b>
            <button
              aria-label="Duplicate measure"
              title="Duplicate measure"
              onClick={() => measure("duplicate")}
            >
              <Copy />
            </button>
            <button
              aria-label="Remove measure"
              title="Remove measure"
              disabled={song.bars.length === 1}
              onClick={() => measure("remove")}
            >
              <Trash2 />
            </button>
            <button className="accent" onClick={() => measure("add")}>
              <Plus />
              Add measure
            </button>
          </div>
          <div className="sheet">
            {song.bars.map((bar, b) => (
              <section key={b} className={active === b ? "current" : ""}>
                <div className="count">
                  <em>{String(b + 1).padStart(2, "0")}</em>
                  {Array.from("1+2+3+4+", (beat, c) => (
                    <small key={c}>{beat}</small>
                  ))}
                </div>
                {bar.map((notes, r) => (
                  <div className="line" key={r}>
                    <b>{strings[r]}</b>
                    {notes.map((n, c) => {
                      const id = [b, r, c].join("-");
                      const selected = b === active && r === row && c === col;
                      return (
                        <button
                          key={c}
                          id={id}
                          aria-label={`Measure ${b + 1} string ${r + 1} slot ${c + 1} fret ${n ?? "empty"}`}
                          aria-pressed={selected}
                          tabIndex={selected ? 0 : -1}
                          onClick={() => move(b, r, c)}
                        >
                          <span>{n}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </section>
            ))}
          </div>
          <footer>
            <b>Fret</b>
            {Array.from("1234567890", (n) => (
              <button key={n} onClick={() => write(+n)}>
                {n}
              </button>
            ))}
            <button aria-label="Clear fret" onClick={() => write(null)}>
              <Delete />
            </button>
          </footer>
        </article>
        <p>
          Arrow keys to move　 ·　 Type 0–24 to enter a fret　 ·　 Backspace to
          clear　 ·　 Ctrl / ⌘ Z to undo
        </p>
      </main>
    </>
  );
}
