# git.explained

An interactive, animated site that teaches Git from the basics to internals in 17 lessons.

Built with React 19, TypeScript and Vite. Lesson animations use plain Canvas 2D; the home page background uses PixiJS.

## Scripts

- `npm run dev` starts the dev server
- `npm run build` type-checks and builds to `dist/`
- `npm run lint` runs ESLint

## Structure

- `src/lessons/` one file per lesson: steps, state, commands and a canvas draw function
- `src/canvas/` drawing primitives plus the graph and three-areas animation engines
- `src/player/usePlayer.ts` the playback clock (play, pause, step, seek, speed, loop, choices)
- `src/components/` layout, sidebar, controls and code panel

## Keyboard

Space play/pause, Left/Right step, R restart, [ toggle sidebar, ] toggle code panel.
