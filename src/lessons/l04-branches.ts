import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { box, check, cross, fade, ph, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, sceneAt } from '../canvas/graph'
import type { GScene } from '../canvas/graph'
import { N, T, hi, step } from './kit'
import type { Term } from './kit'

const CODE = `git branch
git switch -c feature
git commit -am "Add search box"
git commit -am "Style results"
git switch main
git commit -am "Fix footer link"
git log --oneline --graph --all
cat .git/refs/heads/feature`

const M = 230
const F = 110
const c1 = N('c1', 100, M, 'a1f3c9e', [], { side: 'down' })
const c2 = N('c2', 190, M, '5d02a7f', ['c1'], { side: 'down' })
const c3 = N('c3', 280, M, '9c1e4b2', ['c2'], { side: 'down' })
const c4 = N('c4', 370, F, 'e4b1d07', ['c3'], { color: C.soft })
const c5 = N('c5', 460, F, '7a9c3f2', ['c4'], { color: C.soft })
const c6 = N('c6', 550, M, 'b3e8a41', ['c3'], { side: 'down' })

const br = (main: string, feature?: string) => [{ name: 'main', at: main }, ...(feature ? [{ name: 'feature', at: feature }] : [])]

const SC: GScene[] = [
  { nodes: [c1, c2, c3], refs: br('c3'), head: 'main' },
  { nodes: [c1, c2, c3], refs: br('c3', 'c3'), head: 'feature' },
  { nodes: [c1, c2, c3, c4], refs: br('c3', 'c4'), head: 'feature' },
  { nodes: [c1, c2, c3, c4, c5], refs: br('c3', 'c5'), head: 'feature' },
  { nodes: [c1, c2, c3, c4, c5], refs: br('c3', 'c5'), head: 'main', noGlow: true },
  { nodes: [c1, c2, c3, c4, c5, c6], refs: br('c6', 'c5'), head: 'main' },
  { nodes: [c1, c2, c3, c4, c5, c6], refs: br('c6', 'c5'), head: 'main', hot: ['c3>c4', 'c4>c5', 'c3>c6'] },
  { nodes: [c1, c2, c3, c4, { ...c5, ring: C.redHover }, c6], refs: br('c6', 'c5'), head: 'main' },
]

const FEATURES = ['search box', 'styled results', 'footer link fixed']
const ON: Record<string, [boolean, boolean, boolean]> = {
  c3: [false, false, false],
  c4: [true, false, false],
  c5: [true, true, false],
  c6: [false, false, true],
}
const CHECKED = [
  ['main', 'c3', '9c1e4b2'],
  ['feature', 'c3', '9c1e4b2'],
  ['feature', 'c4', 'e4b1d07'],
  ['feature', 'c5', '7a9c3f2'],
  ['main', 'c3', '9c1e4b2'],
  ['main', 'c6', 'b3e8a41'],
  ['main', 'c6', 'b3e8a41'],
  ['main', 'c6', 'b3e8a41'],
]

const TERMS: Term[] = [
  T('git branch', hi('* main')),
  T('git switch -c feature', "Switched to a new branch 'feature'"),
  T('git commit -am "Add search box"', hi('[feature e4b1d07] Add search box'), ' 1 file changed, 14 insertions(+)'),
  T('git commit -am "Style results"', hi('[feature 7a9c3f2] Style results'), ' 1 file changed, 22 insertions(+), 3 deletions(-)'),
  T('git switch main', "Switched to branch 'main'"),
  T('git commit -am "Fix footer link"', hi('[main b3e8a41] Fix footer link'), ' 1 file changed, 1 insertion(+), 1 deletion(-)'),
  T('git log --oneline --graph --all', hi('* b3e8a41 (HEAD -> main) Fix footer link'), '| * 7a9c3f2 (feature) Style results', '| * e4b1d07 Add search box', '|/', '* 9c1e4b2 Validate email', '* 5d02a7f Add login form'),
  T('cat .git/refs/heads/feature', hi('7a9c3f2e1d0b4a8c6f2e9d1b3a5c7e0f2a4b6d8c')),
]

function build(): Built {
  const log = (extra: string[]) => [...extra, '9c1e4b2 Validate email', '5d02a7f Add login form', 'a1f3c9e Initial commit']
  const steps = [
    step('main is just a pointer', 'A branch is a name that points at one commit. HEAD tells Git which branch you are on.', ['@1'], {
      HEAD: 'main',
      branches: { main: '9c1e4b2' },
      log: log([]),
    }),
    step('Create a branch and switch to it', 'git switch -c makes a new pointer on the current commit and moves HEAD onto it. No files are copied.', ['@2'], {
      HEAD: 'feature',
      branches: { main: '9c1e4b2', feature: '9c1e4b2' },
    }),
    step('Commit on the branch', 'The new commit lands on feature. Only the branch HEAD points to moves forward; main stays put.', ['@3'], {
      HEAD: 'feature',
      branches: { main: '9c1e4b2', feature: 'e4b1d07' },
    }),
    step('Keep going', 'Each commit pushes feature one step further. main still points at the old commit.', ['@4'], {
      HEAD: 'feature',
      branches: { main: '9c1e4b2', feature: '7a9c3f2' },
    }),
    step('Switch back to main', 'HEAD jumps to main and Git rewrites your files to match it. The search box vanishes from disk, safely kept on feature.', ['@5'], {
      HEAD: 'main',
      branches: { main: '9c1e4b2', feature: '7a9c3f2' },
      workingTree: 'matches 9c1e4b2',
    }),
    step('History splits', 'A commit on main moves only main. The two branches now diverge from 9c1e4b2.', ['@6'], {
      HEAD: 'main',
      branches: { main: 'b3e8a41', feature: '7a9c3f2' },
    }),
    step('See every branch', '--all shows every branch, and --graph draws where they fork.', ['@7'], {
      HEAD: 'main',
      branches: { main: 'b3e8a41', feature: '7a9c3f2' },
      log: ['b3e8a41 (HEAD -> main)', '7a9c3f2 (feature)', 'e4b1d07', '9c1e4b2'],
    }),
    step('A branch is a 41-byte file', 'Under the hood, refs/heads/feature holds just a commit hash and a newline. That is why branches are cheap.', ['@8'], {
      HEAD: 'ref: refs/heads/main',
      'refs/heads/main': 'b3e8a41',
      'refs/heads/feature': '7a9c3f2',
    }, { color: C.green }),
  ]
  return { steps, file: 'terminal.sh', code: CODE }
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local, t } = f
  const p = ph(local, 0.06, 0.45)
  const { prev, cur } = sceneAt(SC, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t })

  const x = 600
  const y = 20
  const w = 260
  const h = 298
  box(ctx, x, y, w, h, { fill: rgba(C.surface1, 0.94), stroke: C.line, r: 14 })
  if (s < 7) {
    const [branch, node, hash] = CHECKED[s]
    const pr = CHECKED[Math.max(0, s - 1)]
    const changed = pr[1] !== node && s > 0
    text(ctx, 'Your files right now', x + 16, y + 24, { size: 15, weight: 700, fam: 'head' })
    text(ctx, 'HEAD → ' + branch + ' @ ' + hash, x + 16, y + 44, { size: 10.5, fam: 'mono', color: C.muted })
    const on = ON[node]
    const was = ON[pr[1]]
    FEATURES.forEach((name, i) => {
      const ry = y + 86 + i * 52
      const v = changed && was[i] !== on[i] ? (p > 0.5 ? on[i] : was[i]) : on[i]
      const flash = changed && was[i] !== on[i] ? Math.sin(Math.PI * p) : 0
      box(ctx, x + 14, ry - 18, w - 28, 36, {
        fill: v ? rgba(C.green, 0.08) : C.surface2,
        stroke: flash > 0.05 ? rgba(C.redHover, 0.5 + flash * 0.5) : v ? rgba(C.green, 0.4) : C.line,
        r: 9,
      })
      if (v) check(ctx, x + 34, ry, 14)
      else cross(ctx, x + 34, ry, 12, C.dim)
      text(ctx, name, x + 52, ry + 0.5, { size: 12.5, weight: 600, color: v ? C.text : C.muted })
    })
    text(ctx, 'Switching branches rewrites these files', x + w / 2, y + h - 30, { size: 11, color: C.dim, align: 'center' })
    text(ctx, 'to match the commit HEAD points at.', x + w / 2, y + h - 14, { size: 11, color: C.dim, align: 'center' })
  } else {
    fade(ctx, ph(local, 0.1, 0.4), () => {
      text(ctx, '.git/refs/heads/feature', x + 16, y + 24, { size: 12, weight: 700, fam: 'mono', color: C.text })
      text(ctx, 'a plain text file', x + 16, y + 44, { size: 10.5, fam: 'mono', color: C.muted })
      box(ctx, x + 14, y + 66, w - 28, 66, { fill: C.code, stroke: rgba(C.red, 0.5), r: 8 })
      text(ctx, '7a9c3f2e1d0b4a8c6f2e', x + 26, y + 89, { size: 12, fam: 'mono', weight: 600, color: C.redHover })
      text(ctx, '9d1b3a5c7e0f2a4b6d8c', x + 26, y + 110, { size: 12, fam: 'mono', weight: 600, color: C.redHover })
      const rows: [string, string][] = [
        ['40', 'hex characters'],
        ['+1', 'newline'],
        ['41', 'bytes in total'],
      ]
      rows.forEach(([n, l], i) => {
        text(ctx, n, x + 40, y + 164 + i * 28, { size: 16, weight: 700, fam: 'mono', color: i === 2 ? C.green : C.text, align: 'right' })
        text(ctx, l, x + 52, y + 164 + i * 28, { size: 12.5, color: C.soft })
      })
      text(ctx, 'Creating a branch writes one tiny file.', x + w / 2, y + h - 22, { size: 11, color: C.dim, align: 'center' })
    })
  }

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, local, { t })
}

export const branches: Lesson = {
  id: 'branches',
  num: '04',
  nav: 'Branches',
  group: 'Foundations',
  title: 'Branches',
  lead: 'A branch is a movable name for a commit. HEAD says which one you are on, and committing moves only that branch.',
  blurb: 'A branch is just a movable pointer. Watch HEAD jump with git switch and branches diverge as you commit.',
  ideas: [
    { title: 'Just a pointer', text: 'A branch stores one commit hash. Creating one is instant and costs 41 bytes.' },
    { title: 'HEAD', text: 'HEAD points at the branch you have checked out. New commits move that branch forward.' },
    { title: 'git switch -c', text: 'Creates a branch at the current commit and switches to it in one step.' },
    { title: 'Switching rewrites files', text: 'Your working directory is updated to match the commit the new branch points at.' },
    { title: 'Divergence is normal', text: 'Two branches that both get new commits fork. Merging or rebasing brings them together later.' },
  ],
  build,
  Canvas: makeCanvas(draw),
}
