import { C } from '../theme'
import type { Built, Lesson, Opts } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { box, check, diffBlock, fade, ph, rgba, terminal, text } from '../canvas/draw'
import type { DiffLine } from '../canvas/draw'
import { drawGraph, EMPTY, memo, sceneAt } from '../canvas/graph'
import type { GScene } from '../canvas/graph'
import { N, T, dim, hi, optKey, step } from './kit'
import type { Term } from './kit'

const M = 240
const F = 130
const a1 = N('a1', 120, M, 'a1f3c9e', [], { side: 'down' })
const b2 = N('b2', 230, M, 'b7e21d4', ['a1'], { side: 'down' })
const c3 = N('c3', 340, M, 'c90f3e1', ['b2'], { side: 'down' })
const d4 = N('d4', 340, F, 'd4a7b63', ['b2'], { color: C.soft })
const e5 = N('e5', 450, F, 'e5f1c08', ['d4'], { color: C.soft })
const f6 = N('f6', 560, F, 'f6b2d94', ['e5'], { color: C.soft })

const DIFF: DiffLine[] = [
  { t: ' ', s: 'def show(user):' },
  { t: '-', s: '    if user.name:' },
  { t: '+', s: '    if user and user.name:' },
]

interface Model {
  built: Built
  scenes: GScene[]
  terms: Term[]
  copy: string
  x: boolean
}

function model(o: Opts): Model {
  const x = o.x === true
  const copy = x ? '6c1f8e4' : '8a3c7d2'
  const code = `git log --oneline main..feature
git switch main
git cherry-pick ${x ? '-x ' : ''}e5f1c08
git log --oneline --graph --all
git log -1 --format=%B`
  const ep = N('ep', 450, M, copy, ['c3'], { side: 'down', from: 'e5' })
  const refs = (main: string) => [
    { name: 'main', at: main },
    { name: 'feature', at: 'f6' },
  ]
  const base = [a1, b2, c3, d4, e5, f6]
  const scenes: GScene[] = [
    { nodes: base, refs: refs('c3'), head: 'feature' },
    { nodes: [a1, b2, c3, d4, { ...e5, ring: C.redHover }, f6], refs: refs('c3'), head: 'feature', noGlow: true },
    { nodes: [a1, b2, c3, d4, { ...e5, ring: C.redHover }, f6], refs: refs('c3'), head: 'main', noGlow: true },
    { nodes: [...base, ep], refs: refs('ep'), head: 'main' },
    { nodes: [a1, b2, c3, d4, { ...e5, ring: C.soft }, f6, { ...ep, ring: C.redHover }], refs: refs('ep'), head: 'main', hot: ['c3>ep', 'd4>e5'] },
    { nodes: [...base, ep], refs: refs('ep'), head: 'main' },
    { nodes: [...base, ep], refs: refs('ep'), head: 'main' },
  ]
  const steps = [
    step('A fix on the wrong branch', 'e5f1c08 fixes a crash, but it sits on feature among unfinished work. main needs just that fix.', ['@4'], {
      HEAD: 'feature',
      branches: { main: 'c90f3e1', feature: 'f6b2d94' },
    }),
    step('Find the commit', 'List what feature has that main lacks and pick out the one you need.', ['@1'], {
      HEAD: 'feature',
      onlyOnFeature: ['f6b2d94', 'e5f1c08', 'd4a7b63'],
      wanted: 'e5f1c08',
    }),
    step('Stand on the receiving branch', 'Cherry-pick applies a commit onto the branch you are on.', ['@2'], {
      HEAD: 'main',
      branches: { main: 'c90f3e1', feature: 'f6b2d94' },
    }),
    step('Cherry-pick it', 'Git takes the change introduced by e5f1c08 and commits it again on main.', ['@3'], {
      HEAD: 'main',
      branches: { main: copy, feature: 'f6b2d94' },
      [copy]: { parent: 'c90f3e1', message: 'Fix null check' },
    }, { color: C.green }),
    step('Same change, new commit', 'The diff is identical, but the parent differs, so the hash differs. The original stays on feature.', ['@4'], {
      original: { hash: 'e5f1c08', parent: 'd4a7b63' },
      copy: { hash: copy, parent: 'c90f3e1' },
      sameDiff: true,
    }),
    step(x ? 'The copy remembers its origin' : 'Inspect the message', x ? '-x appended a line naming the original commit, handy when tracing backports.' : 'Without -x the message is copied as is. Add -x to record where it came from.', ['@5'], {
      message: x ? ['Fix null check', '', '(cherry picked from commit e5f1c08...)'] : ['Fix null check'],
    }),
    step('When to cherry-pick', 'Great for hotfixes and backports. For whole features, merge instead to avoid duplicate commits.', ['@3'], {
      goodFor: ['hotfixes', 'backports to release branches'],
      avoidFor: ['copying many commits', 'replacing a merge'],
    }, { color: C.amber }),
  ]
  const terms: Term[] = [
    T('git log --oneline --graph --all', hi('* f6b2d94 (HEAD -> feature) Add profile page'), '* e5f1c08 Fix null check', '* d4a7b63 Start profile', '| * c90f3e1 (main) Update deps', '|/', '* b7e21d4 Add navbar'),
    T('git log --oneline main..feature', 'f6b2d94 (HEAD -> feature) Add profile page', hi('e5f1c08 Fix null check'), 'd4a7b63 Start profile'),
    T('git switch main', "Switched to branch 'main'"),
    T(`git cherry-pick ${x ? '-x ' : ''}e5f1c08`, hi(`[main ${copy}] Fix null check`), ' Date: Tue Mar 4 10:12:09 2025 +0100', ' 1 file changed, 1 insertion(+), 1 deletion(-)'),
    T('git log --oneline --graph --all', hi(`* ${copy} (HEAD -> main) Fix null check`), '* c90f3e1 Update deps', '| * f6b2d94 (feature) Add profile page', '| * e5f1c08 Fix null check', '| * d4a7b63 Start profile', '|/'),
    x
      ? T('git log -1 --format=%B', hi('Fix null check'), '', hi('(cherry picked from commit e5f1c08b3d9a2c7e4f1b6a8d0c5e3f7a9b2d4c6e)'))
      : T('git log -1 --format=%B', hi('Fix null check')),
    T('git cherry-pick e5f1c08', dim('(one commit at a time: cherry-pick is a scalpel, not a shovel)')),
  ]
  return { built: { steps, file: 'terminal.sh', code }, scenes, terms, copy, x }
}

const get = memo(model, optKey)

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; opts: Opts; t: number }) {
  const m = get(f.opts)
  const s = f.step
  const t = f.t
  const lc = f.local
  const p = ph(lc, 0.06, 0.45)
  const { prev, cur } = sceneAt(m.scenes, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t })

  const x = 600
  const y = 20
  const w = 260
  box(ctx, x, y, w, 298, { fill: rgba(C.surface1, 0.94), stroke: C.line, r: 14 })
  if (s < 6) {
    diffBlock(ctx, x + 12, y + 12, w - 24, DIFF, { title: 'e5f1c08 on feature' })
    if (s >= 3) {
      fade(ctx, s === 3 ? ph(lc, 0.35, 0.6) : 1, () => {
        diffBlock(ctx, x + 12, y + 116, w - 24, DIFF, { title: m.copy + ' on main (copy)' })
      })
    }
    if (s >= 4) {
      fade(ctx, s === 4 ? ph(lc, 0.2, 0.4) : 1, () => {
        check(ctx, x + 22, y + 230, 11)
        text(ctx, 'same diff', x + 36, y + 230, { size: 11.5, color: C.green })
        text(ctx, 'parent d4a7b63', x + 22, y + 254, { size: 11, fam: 'mono', color: C.soft })
        text(ctx, 'parent c90f3e1', x + w - 16, y + 254, { size: 11, fam: 'mono', color: C.redHover, align: 'right' })
        text(ctx, '→ different hash', x + w / 2, y + 278, { size: 11.5, color: C.amber, align: 'center' })
      })
    }
  } else {
    fade(ctx, ph(lc, 0.1, 0.35), () => {
      text(ctx, 'Use cherry-pick for', x + 16, y + 28, { size: 14, weight: 700, fam: 'head' })
      const good = ['a hotfix main needs now', 'backporting to a release', 'rescuing one commit']
      good.forEach((g, i) => {
        check(ctx, x + 26, y + 58 + i * 26, 11)
        text(ctx, g, x + 40, y + 58 + i * 26, { size: 12, color: C.text })
      })
      text(ctx, 'Prefer merge for', x + 16, y + 158, { size: 14, weight: 700, fam: 'head' })
      const avoid = ['whole features', 'many commits at once']
      avoid.forEach((g, i) => {
        text(ctx, '×', x + 26, y + 188 + i * 26, { size: 16, weight: 700, color: C.coral, align: 'center' })
        text(ctx, g, x + 40, y + 188 + i * 26, { size: 12, color: C.text })
      })
      text(ctx, 'Copies appear twice in history.', x + w / 2, y + 268, { size: 11, color: C.muted, align: 'center' })
    })
  }
  if (s === 1) fade(ctx, ph(lc, 0.25, 0.45), () => text(ctx, 'this one', 450, 172, { size: 11, weight: 700, fam: 'mono', color: C.redHover, align: 'center' }))

  const term = m.terms[Math.min(s, m.terms.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, lc, { t })
}

export const cherryPick: Lesson = {
  id: 'cherry-pick',
  num: '12',
  nav: 'Cherry-pick',
  group: 'Power tools',
  title: 'Cherry-pick',
  lead: 'Cherry-pick copies the change from one commit onto your current branch as a brand-new commit.',
  blurb: 'Copy exactly one commit to another branch: same diff, new parent, new hash.',
  ideas: [
    { title: 'Copy a change', text: 'Git computes what the commit changed and applies that diff where you stand.' },
    { title: 'New identity', text: 'A different parent means a different hash, even though the diff is identical.' },
    { title: '-x', text: 'Appends "(cherry picked from commit …)" to the message so the origin stays traceable.' },
    { title: 'Conflicts can happen', text: 'If the code around the change differs, resolve like a merge, then git cherry-pick --continue.' },
    { title: 'Use sparingly', text: 'Duplicated commits can confuse later merges. Merge whole branches when you can.' },
  ],
  options: [{ key: 'x', label: 'Record origin (-x)', type: 'switch' }],
  defaults: { x: false },
  build: (o) => get(o).built,
  Canvas: makeCanvas(draw),
}
