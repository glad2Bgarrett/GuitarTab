# GuitarTab

Local six-string tab editor built with React, TypeScript, Vite and Zustand.

With Node 24 run `npm ci`, then `npm run dev`. Run `npm test` and `npm run build` for the same checks as CI.

## Editing

Start with the example or select New tab. Click a position, type a fret (0–24, second digit within 800 ms), and move with arrows or Space. Stack notes vertically for chords. Use Backspace or Delete to erase, Ctrl/Cmd+Z to undo, and Ctrl/Cmd+Shift+Z to redo. Tap the number strip on touch screens. Click the title, artist or tempo to edit. Tempo commits on blur or Enter.

Each 4/4 measure has eight eighth-note slots. Add and duplicate insert after the selected measure. Export downloads aligned text with two measures per system.

One draft is saved per browser origin. Export before starting another song. New tab can be undone until reload or history eviction. Local file storage depends on browser settings and file location.

## Architecture

src/song.ts models measures as six rows from high e to low E, using null for silence. The store holds up to 100 undo snapshots and validates the saved song on load. src/App.tsx manages selection, keyboard and touch entry. The text exporter uses three characters per slot to preserve chord alignment.
