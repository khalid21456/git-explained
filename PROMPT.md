Build an interactive, animated learning website that explains Git, from the basics to internals.
Stack: React 19 + TypeScript + Vite. Use plain Canvas 2D for the lesson animations, and PixiJS only
for an animated background on the home page. Add no other UI or animation libraries.

## Hard rules
- Do not write any comments anywhere: no // or /* */ in TS/TSX/CSS, no {/* */} in JSX, no # in the
  shell snippets shown on the site.
- Keep `npx tsc -b`, `npx eslint .` and `npm run build` clean after every change.
- Dark theme only, built from these two brand colors:
  - Background: #080616
  - Primary accent: #E00000
  Derive everything else from them and define it as CSS variables on :root, mirrored in a TS
  constant for canvas drawing:
  - surfaces: slightly lighter tints of #080616 (panels, cards, code background)
  - red family: #E00000, a brighter hover (#FF2A2A), and translucent red fills/borders/glows
    (rgba of #E00000 at 0.08–0.35)
  - neutral text: near-white, soft grey, muted grey, dim grey (cool-tinted to match the navy)
  - a minimal set of semantic colors only where meaning requires it (a green for "added"/success,
    an amber for "warning/conflict"); red stays the brand color, so use a lighter coral for
    "removed" lines in diffs to avoid confusion
  Avoid a rainbow look: red plus neutrals should dominate.
- Fonts: Space Grotesk (headings), Inter (UI), JetBrains Mono (code), via Google Fonts.

## App layout (desktop)
A full-viewport grid with no page scroll:
- **Left sidebar:** brand at top ("git.explained" with a small animated mark in the red gradient),
  then the lesson list grouped by section (numbered 01, 02 …). The active lesson expands to show its
  scenario options (radio-style buttons and switches). At the bottom, a plain two-line footer in
  small muted text: "Created by **Khalid Edaoudi**" / "AI Engineer". The sidebar must fit on
  1366×768 without a scrollbar (compact spacing; hide the scrollbar as a fallback).
- **Center (largest area):** the animation canvas. Below it, a one-line step caption
  (step badge "3/7", bold title, one-sentence explanation). Below that, the playback controls.
- **Bottom (under the center):** a state panel with two columns:
  - "Execution trace": a clickable list of all steps, current one highlighted
  - "State after step N": pretty-printed JSON of the repo state, with keys that changed since the
    previous step highlighted (left border plus a short flash)
- **Right:** a code panel with tabs "Code" and "Concepts".
  - Code: the shell commands for the lesson (and file contents when relevant) with line numbers and
    syntax highlighting (git subcommands, flags, strings, paths). Lines relevant to the current step
    are highlighted and auto-scrolled into view; the others dim.
  - Support multiple file tabs per lesson (e.g. `terminal.sh` and `app.py`), auto-switching per step;
    a small dot marks the file the current step uses, and the user can click a tab to look at
    another.
  - Concepts: the lesson's one-line summary plus 4–5 short idea cards.
- **No page header above the canvas:** the lesson title lives only in the sidebar.

## Playback controls (bottom of center)
- Buttons: sidebar toggle (left end), restart, previous, a big play/pause, next; a segmented
  progress bar where each segment is a step (click to seek); step counter and status (running /
  paused / finished / waiting); speed selector 0.5× 1× 1.5× 2×; loop toggle; code-panel toggle
  (right end).
- Keyboard: Space play/pause, ← → step, R restart, [ toggle sidebar, ] toggle code panel.
- Default pace is slow: 1× should feel calm and readable (about 7–8 seconds per step).
- Pausing behaviour: while paused, Next, Previous, arrow keys and seeking jump to the target step,
  show that step's finished state, and stay paused. While playing, stepping keeps playing from the
  start of the new step.
- Panel toggles only exist in the controls bar, not in panel headers. Hiding the sidebar gives its
  width to the code panel (the canvas keeps its size); hiding the code panel gives its width to the
  canvas. Animate the transitions and remember both choices in localStorage (wrapped in try/catch).
- Some steps can pause the run and show an overlay card with choices (for example "Resolve conflict:
  keep ours / keep theirs / combine"). Picking a choice continues the run on that branch from the
  next step instead of restarting.

## Architecture
- A `usePlayer(steps, gate?, startAt?)` hook owns a mutable clock `{ step, local, waiting }` in a ref,
  advanced by requestAnimationFrame, with play/pause/next/prev/seek/restart/speed/loop/approve.
- Each lesson is data, a canvas component and code:
  `Lesson { id, num, nav, group, title, lead, blurb, ideas, options?, defaults?, build(opts) => { steps,
  file, code, extraFiles?, gate?, interruptLabel?, choices? }, Canvas }`.
- `Step { title, detail, dur, color, focus: string[] (substrings of code lines to highlight), file?,
  state: object }`.
- Canvases are pure functions of `(clock.step, clock.local, opts)` plus ambient time, drawn through a
  `useCanvas(draw)` hook that handles devicePixelRatio, resizing and pausing when offscreen.
- Changing a lesson option rebuilds the steps and restarts that lesson.
- Use hash routing (`#/branches`). The home page shows the PixiJS animated background (a drifting
  commit-graph network in red and grey with pulses travelling along the edges), a big motivating
  headline, a short subtitle, and a grid of lesson cards.

## Visual language for the canvas
Draw illustrations, not plain rectangles, for the main actors:
- commit: a circle node with a short hash (`a1f3c9e`); the newest commit glows
- branch: a flag or tag label attached to a commit; HEAD is a distinct pointer arrow that moves
- file: a small document icon with a status dot (untracked / modified / staged)
- working directory, staging area and repository: three distinct zones (a desk, a tray, a vault)
- remote: a cloud or server icon; teammates: simple person icons
- diffs: lines with + / − gutters in green / coral
Animate: commits sliding into place, branch labels moving, HEAD jumping, files flying between zones,
packets travelling for push/fetch, conflicts flashing amber.

## Lessons
Each has 5–9 steps, a state JSON that mirrors real Git output, and shell commands that are exactly
correct.

**Foundations**
1. Why version control: copies like `final_v2_REAL.docx` vs a timeline of snapshots
2. The three areas: working directory → staging (`git add`) → repository (`git commit`);
   options: add one file / add all
3. Commits and history: snapshots, SHA hashes, parent links, `git log --oneline --graph`
4. Branches: a branch is just a movable pointer, HEAD, `git switch -c`
5. Merging: options fast-forward / three-way merge commit (`--no-ff`)
6. Merge conflicts: conflict markers, resolve with a choice overlay (ours / theirs / both), then
   `git add` and `git commit`
7. Undoing things: `git restore`, `git reset --soft/--mixed/--hard` (option), `git revert`, and when
   each is safe

**Collaboration**
8. Remotes: clone, fetch vs pull, push, origin/main vs main
9. Pull requests: branch → push → PR → review → merge, with teammates
10. Rebase: replaying commits onto a new base; options rebase / merge, side by side; the golden rule

**Power tools**
11. Stash: shelving work in progress
12. Cherry-pick: copying one commit to another branch
13. Tags and releases: lightweight vs annotated, semantic versioning
14. Bisect: binary search for the bad commit (good / bad steps)
15. Reflog: recovering a "lost" commit after a hard reset

**Under the hood**
16. Git internals: blob, tree and commit objects, refs, how a commit is stored
17. Workflows: GitHub flow / Git flow / trunk-based (option), drawn as graphs

For each lesson, the state panel shows realistic structures, for example
`{ "HEAD": "main", "branches": { "main": "c3", "feature": "c5" }, "staged": [...],
"modified": [...], "untracked": [...], "log": [...] }`, and the code panel shows the exact commands
with the step's lines highlighted.

## Mobile (≤ 980px)
The sidebar becomes a slide-in drawer opened from a small top bar (menu button plus lesson name);
lesson options live inside the drawer. Hide the code panel completely. Stack the canvas, caption,
controls and state panel vertically. Center the playback buttons horizontally. Hide the panel toggle
buttons. No horizontal overflow. Show the credit at the bottom of the home page on mobile only.

## Verify
Run the app and check every lesson at 1440×900, 1366×768 and 390×844. Confirm:
- play, pause, step and seek work, and pause is kept when stepping
- the choice overlay works
- both panel toggles work and are remembered
- the sidebar has no scrollbar
- nothing overlaps on the canvas

Fix any canvas text that collides.
