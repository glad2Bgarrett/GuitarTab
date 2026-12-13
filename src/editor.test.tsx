import { expect, test, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "./App";
import { blank, restore, useSong, encode } from "./song";
afterEach(() => {
  cleanup();
  localStorage.clear();
  useSong.setState({ song: blank(), past: [], future: [] });
});
const press = (key: string) => fireEvent.keyDown(window, { key });
const click = (label: string) => fireEvent.click(screen.getByLabelText(label));
const current = () => useSong.getState().song;
test("enter a chord, undo a complete double-digit fret, redo and recover", () => {
  render(<App />);
  fireEvent.click(screen.getByText("New tab"));
  press("0");
  press("ArrowDown");
  press("2");
  press("4");
  expect(current().bars[0][1][0]).toBe(24);
  click("Undo");
  expect(current().bars[0][1][0]).toBe(null);
  click("Redo");
  expect(restore()).toEqual(current());
  expect(encode(current())).toContain("e|-0-");
  expect(encode(current())).toContain("B|24-");
  press("Backspace");
  expect(current().bars[0][1][0]).toBe(null);
});
test("cross measures, duplicate independently, add and remove", () => {
  render(<App />);
  click("Measure 1 string 2 slot 8 fret empty");
  press("ArrowRight");
  press("5");
  click("Duplicate measure");
  press("6");
  expect(current().bars.map((b) => b[1][0])).toEqual([null, 5, 5]);
  expect(current().bars[2][0][0]).toBe(6);
  click("Remove measure");
  fireEvent.click(screen.getByText("Add measure"));
  expect(current().bars[2]).toEqual(blank().bars[0]);
});
test("save song settings", () => {
  render(<App />);
  for (const [field, value] of [
    ["Song title", "Song"],
    ["Artist", "Band"],
    ["Tempo", "119"],
  ]) {
    const input = screen.getByLabelText(field);
    fireEvent.change(input, { target: { value } });
    fireEvent.blur(input);
  }
  expect(restore()).toMatchObject({ title: "Song", artist: "Band", bpm: 119 });
});
test("reject invalid saved data", () => {
  localStorage.setItem("guitartab.v1", "{}");
  expect(restore).toThrow();
});
