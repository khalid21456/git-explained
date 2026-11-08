import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { arrow, box, clamp, fade, measure, ph, rgba, STATUS_COLOR, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, nodePositions, sceneAt } from '../canvas/graph'
import type { GScene } from '../canvas/graph'
import { N, T, hi, step } from './kit'
import type { Term } from './kit'

const CODE = `git commit -m "Initial commit"
git rev-parse HEAD
git add login.js
git commit -m "Add login form"
git commit -am "Validate email"
git log --oneline
git log --oneline --graph
git cat-file -p 9c1e4b2`

const FULL = 'a1f3c9e8b2d47f6c0e5a9d13b7c2f4e81a06d5b9'
const Y = 104
const A = N('a', 170, Y, 'a1f3c9e', [], { msg: 'Initial commit' })
const B = N('b', 410, Y, '5d02a7f', ['a'], { msg: 'Add login form' })
const Cc = N('c', 650, Y, '9c1e4b2', ['b'], { msg: 'Validate email' })

const SC: GScene[] = [
  { nodes: [A], refs: [{ name: 'main', at: 'a' }], head: 'main' },
  { nodes: [A], refs: [{ name: 'main', at: 'a' }], head: 'main' },
  { nodes: [A, B], refs: [{ name: 'main', at: 'b' }], head: 'main' },
  { nodes: [A, B, Cc], refs: [{ name: 'main', at: 'c' }], head: 'main' },
  { nodes: [A, B, Cc], refs: [{ name: 'main', at: 'c' }], head: 'main', hot: ['a>b', 'b>c'] },
  { nodes: [A, B, Cc], refs: [{ name: 'main', at: 'c' }], head: 'main', hot: ['a>b', 'b>c'] },
  { nodes: [A, B, { ...Cc, ring: C.redHover }], refs: [{ name: 'main', at: 'c' }], head: 'main', hot: ['b>c'] },
]

type Row = [string, 'new' | 'modified' | 'clean']
const SNAP: Record<string, Row[]> = {
  a: [
    ['README.md', 'new'],
    ['app.js', 'new'],
  ],
  b: [
    ['README.md', 'clean'],
    ['app.js', 'modified'],
    ['login.js', 'new'],
  ],
  c: [
    ['README.md', 'clean'],
    ['app.js', 'clean'],
    ['login.js', 'modified'],
  ],
}

const TERMS: Term[] = [
  T('git commit -m "Initial commit"', hi('[main (root-commit) a1f3c9e] Initial commit'), ' 2 files changed, 48 insertions(+)', ' create mode 100644 README.md', ' create mode 100644 app.js'),
  T('git rev-parse HEAD', hi(FULL)),
  T('git commit -m "Add login form"', hi('[main 5d02a7f] Add login form'), ' 2 files changed, 37 insertions(+), 2 deletions(-)', ' create mode 100644 login.js'),
  T('git commit -am "Validate email"', hi('[main 9c1e4b2] Validate email'), ' 1 file changed, 9 insertions(+)'),
  T('git log --oneline', hi('9c1e4b2 (HEAD -> main) Validate email'), '5d02a7f Add login form', 'a1f3c9e Initial commit'),
  T('git log --oneline --graph', hi('* 9c1e4b2 (HEAD -> main) Validate email'), '* 5d02a7f Add login form', '* a1f3c9e Initial commit'),
  T('git cat-file -p 9c1e4b2', 'tree 61b0d5a7c3e9f1b2d4a6c8e0f2b4d6a8c0e2f4b6', hi('parent 5d02a7f3c1e9b8d6a4f2e0c8b6a4d2f0e8c6b4a2'), 'author you <you@example.com> 1741012345 +0100', 'committer you <you@example.com> 1741012345 +0100', '', hi('    Validate email')),
]

const commitA = { tree: '9a3f1e0', parent: null, message: 'Initial commit' }
const commitB = { tree: '2c7d4b9', parent: 'a1f3c9e', message: 'Add login form' }
const commitC = { tree: '61b0d5a', parent: '5d02a7f', message: 'Validate email' }
const LOG = ['9c1e4b2 Validate email', '5d02a7f Add login form', 'a1f3c9e Initial commit']

function build(): Built {
  const steps = [
    step('A commit is a snapshot', 'Committing saves the full state of every tracked file, plus who, when and why.', ['@1'], {
      HEAD: 'main',
      branches: { main: 'a1f3c9e' },
      commits: { a1f3c9e: commitA },
    }),
    step('The hash is a fingerprint', 'Git hashes the commit contents with SHA-1. Change one byte anywhere and the 40-character ID changes completely.', ['@2'], {
      HEAD: 'main',
      branches: { main: 'a1f3c9e' },
      fullHash: FULL,
      shortHash: 'a1f3c9e',
    }),
    step('Each commit points to its parent', 'The new commit stores the hash of the one before it. That link is how history is chained together.', ['@3-4'], {
      HEAD: 'main',
      branches: { main: '5d02a7f' },
      commits: { '5d02a7f': commitB, a1f3c9e: commitA },
    }),
    step('A chain of history', 'Every commit points back, never forward. main simply moves to the newest one.', ['@5'], {
      HEAD: 'main',
      branches: { main: '9c1e4b2' },
      commits: { '9c1e4b2': commitC, '5d02a7f': commitB, a1f3c9e: commitA },
    }),
    step('Read the chain', 'git log starts at HEAD and follows parent links backwards, newest first.', ['@6'], {
      HEAD: 'main',
      branches: { main: '9c1e4b2' },
      log: LOG,
    }),
    step('Draw it as a graph', '--graph draws the parent links as ASCII art. A straight line means every commit has one parent.', ['@7'], {
      HEAD: 'main',
      branches: { main: '9c1e4b2' },
      log: LOG.map((l) => '* ' + l),
    }),
    step('Look inside a commit', 'cat-file -p prints the raw object: a tree (the snapshot), the parent hash, author, committer and message.', ['@8'], {
      HEAD: 'main',
      object: { type: 'commit', hash: '9c1e4b2', ...commitC },
    }, { color: C.green }),
  ]
  return { steps, file: 'terminal.sh', code: CODE }
}

function snapshotCard(ctx: CanvasRenderingContext2D, x: number, id: string) {
  const rows = SNAP[id]
  const w = 196
  const left = x - w / 2
  const top = 176
  const h = 30 + rows.length * 20
  box(ctx, left, top, w, h, { fill: rgba(C.surface2, 0.95), stroke: C.line, r: 10 })
  text(ctx, 'snapshot', left + 12, top + 14, { size: 10, weight: 700, fam: 'mono', color: C.muted })
  rows.forEach(([name, st], i) => {
    const y = top + 34 + i * 20
    const col = st === 'new' ? C.green : st === 'modified' ? STATUS_COLOR.modified : C.dim
    ctx.beginPath()
    ctx.arc(left + 16, y, 3.5, 0, Math.PI * 2)
    ctx.fillStyle = col
    ctx.fill()
    text(ctx, name, left + 28, y + 0.5, { size: 11, fam: 'mono', color: st === 'clean' ? C.muted : C.text })
    if (st !== 'clean') text(ctx, st, left + w - 12, y + 0.5, { size: 10, align: 'right', color: col })
  })
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local, t } = f
  const p = ph(local, 0.06, 0.45)
  const { prev, cur } = sceneAt(SC, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t })

  const pos = nodePositions(s === 0 ? EMPTY : prev, cur, p)
  for (const [id, v] of pos) {
    if (v.a < 0.02 || !SNAP[id]) continue
    fade(ctx, v.a, () => snapshotCard(ctx, v.x, id))
  }
  for (const id of ['b', 'c']) {
    const v = pos.get(id)
    const par = v ? pos.get(v.n.parents?.[0] ?? '') : undefined
    if (!v || !par || v.a < 0.05) continue
    const hot = s >= 4 || (s === 6 && id === 'c')
    fade(ctx, v.a, () => {
      arrow(ctx, v.x - 24, Y, par.x + 24, Y, hot ? C.redHover : C.soft, 2, 9)
      text(ctx, 'parent', (v.x + par.x) / 2, Y - 13, { size: 10.5, weight: 600, fam: 'mono', color: hot ? C.redHover : C.muted, align: 'center' })
    })
  }

  const fa = s === 1 ? ph(local, 0.08, 0.35) : s === 2 ? 1 - ph(local, 0, 0.25) : 0
  if (fa > 0) {
    fade(ctx, fa, () => {
      const x = 300
      const y = 24
      const w = 560
      box(ctx, x, y, w, 286, { fill: rgba(C.surface2, 0.97), stroke: rgba(C.red, 0.4), r: 12, glow: rgba(C.red, 0.2), blur: 20 })
      text(ctx, 'What Git hashes for this commit', x + 18, y + 22, { size: 13, weight: 700, fam: 'head', color: C.text })
      const lines = ['tree 9a3f1e0c47d2b8e6a1f5c3d9e0b7a2c4f6e8d1b3', 'author you <you@example.com> 1741000000 +0100', 'committer you <you@example.com> 1741000000 +0100', '', 'Initial commit']
      box(ctx, x + 18, y + 40, w - 36, 100, { fill: C.code, stroke: C.line, r: 8 })
      lines.forEach((l, i) => {
        const a = clamp((local - 0.15 - i * 0.04) / 0.08)
        text(ctx, l, x + 32, y + 56 + i * 17, { size: 11, fam: 'mono', color: i === 4 ? C.text : C.soft, alpha: s === 1 ? a : 1 })
      })
      const ha = s === 1 ? ph(local, 0.4, 0.55) : 1
      arrow(ctx, x + w / 2, y + 150, x + w / 2, y + 150 + 34 * ha, C.redHover, 2, 8)
      text(ctx, 'SHA-1', x + w / 2 + 14, y + 166, { size: 11, weight: 700, fam: 'mono', color: C.redHover })
      fade(ctx, s === 1 ? ph(local, 0.5, 0.65) : 1, () => {
        const short = FULL.slice(0, 7)
        const rest = FULL.slice(7)
        const sw = measure(ctx, short, 15, 700, 'mono')
        const rw = measure(ctx, rest, 15, 500, 'mono')
        const sx = x + w / 2 - (sw + rw) / 2
        text(ctx, short, sx, y + 214, { size: 15, weight: 700, fam: 'mono', color: C.redHover })
        text(ctx, rest, sx + sw, y + 214, { size: 15, fam: 'mono', color: C.muted })
        text(ctx, 'The first 7 characters are usually enough to name a commit.', x + w / 2, y + 242, { size: 11.5, color: C.soft, align: 'center' })
        text(ctx, 'Change one byte above and every character of the hash changes.', x + w / 2, y + 262, { size: 11.5, color: C.muted, align: 'center' })
      })
    })
  }

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, local, { t })
}

export const commits: Lesson = {
  id: 'commits',
  num: '03',
  nav: 'Commits and history',
  group: 'Foundations',
  title: 'Commits and history',
  lead: 'A commit is a full snapshot with a unique fingerprint and a pointer to its parent. Chain them and you get history.',
  blurb: 'Snapshots, SHA hashes and parent links: see how a chain of commits becomes the history git log walks.',
  ideas: [
    { title: 'Snapshot, not a patch', text: 'Each commit points to a tree describing every file. Unchanged files are shared, not copied.' },
    { title: 'Content-addressed', text: 'The commit ID is a SHA-1 hash of its contents, so the ID proves nothing was altered.' },
    { title: 'Parent links', text: 'Commits point backwards to their parent. History is a chain you read from newest to oldest.' },
    { title: 'Short hashes', text: 'Seven characters are usually unique in a repository, so a1f3c9e works as well as the full 40.' },
    { title: 'Immutable', text: 'You never edit a commit. "Changing" one really creates a new commit with a new hash.' },
  ],
  build,
  Canvas: makeCanvas(draw),
}
