import { create } from "zustand";
export const strings = ["e", "B", "G", "D", "A", "E"];
export type Measure = (number | null)[][];
export type Song = {
  title: string;
  artist: string;
  bpm: number;
  bars: Measure[];
};
export const empty = (): Measure => strings.map(() => Array(8).fill(null));
export const blank = (): Song => ({
  title: "",
  artist: "",
  bpm: 100,
  bars: [empty(), empty()],
});
function demo(): Song {
  const bars = [3, 0, 2, 3].map((bass, i) => {
    const bar = empty();
    const pattern = [4, 3, 2, 1, 0, 1, 2, 3];
    pattern.forEach(
      (row, col) =>
        (bar[row][col] = [bass, 2, 0, 1, i === 2 ? 3 : 0, 1, 0, 2][col]),
    );
    bar[5][0] = i === 1 ? 0 : null;
    return bar;
  });
  return { title: "Sunday Morning", artist: "GuitarTab", bpm: 92, bars };
}
export function encode(song: Song) {
  const lines = [
    song.title || "Untitled",
    song.artist,
    song.bpm + " BPM  ·  4/4  ·  Standard tuning",
  ];
  for (let i = 0; i < song.bars.length; i += 2) {
    lines.push(
      "",
      ...strings.map(
        (label, r) =>
          label +
          "|" +
          song.bars
            .slice(i, i + 2)
            .map(
              (b) =>
                b[r]
                  .map((n) => String(n ?? "").padStart(2, "-") + "-")
                  .join("") + "|",
            )
            .join(""),
      ),
    );
  }
  return lines.join("\n");
}
const key = "guitartab.v1";
export function restore(): Song {
  const data = localStorage.getItem(key);
  if (data === null) return demo();
  const s: Song = JSON.parse(data);
  if (
    typeof s.title !== "string" ||
    typeof s.artist !== "string" ||
    !Number.isInteger(s.bpm) ||
    s.bpm < 1 ||
    s.bpm > 400 ||
    !Array.isArray(s.bars) ||
    !s.bars.length ||
    !s.bars.every(
      (b) =>
        b.length === 6 &&
        b.every(
          (row) =>
            row.length === 8 &&
            row.every(
              (n) => n === null || (Number.isInteger(n) && n >= 0 && n <= 24),
            ),
        ),
    )
  )
    throw Error("Invalid song");
  return s;
}
type State = {
  song: Song;
  past: Song[];
  future: Song[];
  warning: string;
  edit: (s: Song, merge?: boolean) => void;
  history: (redo: boolean) => void;
};
export const useSong = create<State>((set, get) => {
  let song = blank(),
    warning = "";
  try {
    song = restore();
  } catch {
    warning = "Cannot load draft. Autosave paused.";
  }
  function commit(song: Song, past: Song[], future: Song[]) {
    if (!warning)
      try {
        localStorage.setItem(key, JSON.stringify(song));
      } catch {
        warning = "Autosave unavailable. Export your work.";
      }
    set({ song, past, future, warning });
  }
  return {
    song,
    past: [],
    future: [],
    warning,
    edit(next, merge = false) {
      const { song, past } = get();
      commit(next, merge ? past : [...past.slice(-99), song], []);
    },
    history(redo) {
      const { song, past, future } = get();
      const next = (redo ? future : past).at(-1);
      if (next)
        commit(
          next,
          redo ? [...past, song] : past.slice(0, -1),
          redo ? future.slice(0, -1) : [...future, song],
        );
    },
  };
});
