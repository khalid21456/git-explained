import { C } from '../theme'
import type { Built, Lesson, Opts } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { box, clamp, fade, glowDot, ph, rgba, terminal, text, zoneFrame } from '../canvas/draw'
import { drawFiles, drawZones, zoneLayout } from '../canvas/areas'
import type { AFile, AScene } from '../canvas/areas'
import { drawGraph, EMPTY, memo, sceneAt } from '../canvas/graph'
import type { GScene } from '../canvas/graph'
import { N, T, at, bad, dim, hi, ok, optKey, step } from './kit'
import type { Term } from './kit'

const LAYOUT = zoneLayout(['wd', 'stage'], 20, 16, 420, 302, 16)
const Y = 170
const c1 = N('c1', 500, Y, 'a1f3c9e', [], { msg: 'Initial' })
const c2 = N('c2', 590, Y, '4d2e8b1', ['c1'], { msg: 'API client' })
const c3 = N('c3', 680, Y, '7f1c0a9', ['c2'], { msg: 'Caching' })
const c4 = N('c4', 770, Y, 'e2b94d6', ['c3'], { msg: 'Debug log' })
const c4g = { ...c4, y: 262, ghost: true }
const c5 = N('c5', 770, Y, 'b5d7e3c', ['c3'], { msg: 'Revert caching' })

const f = (id: string, name: string, status: AFile['status'], zone: AFile['zone'], slot: number): AFile => ({ id, name, status, zone, slot })

interface Model {
  built: Built
  zones: AScene[]
  graphs: GScene[]
  terms: Term[]
}

function model(o: Opts): Model {
  const mode = o.mode === 'mixed' || o.mode === 'hard' ? o.mode : 'soft'
  const code = `git status --short
git restore app.py
git add config.json
git restore --staged config.json
git reset --${mode} HEAD~1
git status --short
${mode === 'soft' ? 'git stash\n' : ''}git revert --no-edit HEAD
git log --oneline`

  const A = (st: AFile['status']) => f('app', 'app.py', st, 'wd', 0)
  const CF = (st: AFile['status'], zone: AFile['zone'] = 'wd') => f(zone === 'wd' ? 'cfg' : 'cfg-s', 'config.json', st, zone, zone === 'wd' ? 1 : 0)
  const z0: AScene = { files: [A('modified'), CF('clean')], commits: [], active: ['wd'] }
  const z1: AScene = { files: [A('clean'), CF('clean')], commits: [], active: ['wd'] }
  const z2: AScene = { files: [A('clean'), f('cfg-w', 'config.json', 'clean', 'wd', 1), { ...CF('staged', 'stage'), id: 'cfg' }], commits: [], active: ['stage'] }
  const z3: AScene = { files: [A('clean'), CF('modified')], commits: [], active: ['wd'] }
  const z4: AScene =
    mode === 'soft'
      ? { files: [A('clean'), CF('modified'), f('api', 'api.py', 'staged', 'stage', 0)], commits: [], active: ['stage'] }
      : mode === 'mixed'
        ? { files: [A('clean'), CF('modified'), f('api', 'api.py', 'modified', 'wd', 2)], commits: [], active: ['wd'] }
        : { files: [A('clean'), CF('clean')], commits: [], active: [] }
  const z5: AScene = { ...z4, active: mode === 'soft' ? ['stage', 'wd'] : mode === 'mixed' ? ['wd'] : [] }
  const z6: AScene = mode === 'soft' ? { files: [A('clean'), CF('clean'), f('api-w', 'api.py', 'clean', 'wd', 2)], commits: [], active: [] } : { ...z4, active: [] }
  const zones = [z0, z1, z2, z3, z4, z5, z6, z6]

  const before: GScene = { nodes: [c1, c2, c3, c4], refs: [{ name: 'origin/main', at: 'c3', kind: 'remote' }, { name: 'main', at: 'c4' }], head: 'main' }
  const reset: GScene = { nodes: [c1, c2, c3, c4g], refs: [{ name: 'origin/main', at: 'c3', kind: 'remote' }, { name: 'main', at: 'c3' }], head: 'main' }
  const reverted: GScene = { nodes: [c1, c2, c3, c4g, c5], refs: [{ name: 'origin/main', at: 'c3', kind: 'remote' }, { name: 'main', at: 'c5' }], head: 'main' }
  const graphs = [before, before, before, before, reset, reset, reverted, reverted]

  const base = { HEAD: 'main', 'origin/main': '7f1c0a9' }
  const after4 =
    mode === 'soft'
      ? { staged: ['api.py'], modified: ['config.json'] }
      : mode === 'mixed'
        ? { staged: [], modified: ['api.py', 'config.json'] }
        : { staged: [], modified: [] }
  const where = mode === 'soft' ? 'staged, ready to recommit' : mode === 'mixed' ? 'unstaged, still on disk' : 'discarded'
  const steps = [
    step('A bad edit on your desk', 'app.py has an edit you regret. It was never committed or staged.', [at(code, 'git status --short')], {
      ...base,
      branches: { main: 'e2b94d6' },
      staged: [],
      modified: ['app.py'],
    }),
    step('Throw it away with restore', 'git restore copies the committed version over your file. Safe for history, but the edit is gone for good.', [at(code, 'git restore app.py')], {
      ...base,
      branches: { main: 'e2b94d6' },
      staged: [],
      modified: [],
    }, { color: C.amber }),
    step('Staged by accident', 'You ran git add on config.json, but it should not go into the next commit.', [at(code, 'git add config.json')], {
      ...base,
      branches: { main: 'e2b94d6' },
      staged: ['config.json'],
      modified: [],
    }),
    step('Unstage it', 'restore --staged takes the file off the tray. Your edit stays on disk.', [at(code, 'restore --staged')], {
      ...base,
      branches: { main: 'e2b94d6' },
      staged: [],
      modified: ['config.json'],
    }, { color: C.green }),
    step(`Undo a local commit: reset --${mode}`, 'e2b94d6 was never pushed, so it is safe to rewrite. reset moves main back one commit.', [at(code, 'git reset')], {
      ...base,
      branches: { main: '7f1c0a9' },
      unreachable: ['e2b94d6'],
      ...after4,
    }, { color: mode === 'hard' ? C.amber : C.red }),
    step(
      'Where did the changes go?',
      mode === 'soft'
        ? '--soft only moved the branch: the commit’s changes wait on the tray, ready to recommit.'
        : mode === 'mixed'
          ? '--mixed (the default) also emptied the tray: the changes are back on your desk, unstaged.'
          : '--hard also overwrote your files: the commit’s changes and your config.json edit are gone.',
      [at(code, 'git status --short', 2)],
      { ...base, branches: { main: '7f1c0a9' }, ...after4, commitChanges: where },
      { color: mode === 'hard' ? C.amber : C.red },
    ),
    step(
      'Already pushed? Revert instead',
      mode === 'soft'
        ? 'revert refuses to run over staged work, so stash it first. Then revert adds a new commit that undoes 7f1c0a9.'
        : 'origin already has 7f1c0a9. revert adds a new commit that undoes it, without rewriting shared history.',
      mode === 'soft' ? [at(code, 'git stash'), at(code, 'git revert')] : [at(code, 'git revert')],
      {
        ...base,
        branches: { main: 'b5d7e3c' },
        ...(mode === 'soft' ? { stash: ['stash@{0}: WIP on main: 7f1c0a9 Add caching'], staged: [], modified: [] } : after4),
        b5d7e3c: { parent: '7f1c0a9', message: 'Revert "Add caching"' },
      },
      { color: C.green },
    ),
    step('Which undo, when?', 'restore for uncommitted edits, reset for commits nobody else has, revert for anything already shared.', [at(code, 'git log --oneline')], {
      ...base,
      branches: { main: 'b5d7e3c' },
      log: ['b5d7e3c Revert "Add caching"', '7f1c0a9 Add caching', '4d2e8b1 Add API client', 'a1f3c9e Initial commit'],
    }),
  ]

  const resetOut: Term =
    mode === 'soft'
      ? T('git reset --soft HEAD~1', dim('(no output: only the branch moved)'))
      : mode === 'mixed'
        ? T('git reset --mixed HEAD~1', 'Unstaged changes after reset:', 'M       api.py', 'M       config.json')
        : T('git reset --hard HEAD~1', hi('HEAD is now at 7f1c0a9 Add caching'))
  const statusOut: Term =
    mode === 'soft'
      ? T('git status --short', ok('M  api.py'), bad(' M config.json'))
      : mode === 'mixed'
        ? T('git status --short', bad(' M api.py'), bad(' M config.json'))
        : T('git status --short', dim('(nothing: working tree clean, both edits discarded)'))
  const terms: Term[] = [
    T('git status --short', bad(' M app.py')),
    T('git restore app.py', dim('(no output: the edit is gone for good)')),
    T('git add config.json', dim('(staged: it would go into the next commit)')),
    T('git restore --staged config.json', dim('(unstaged: the edit is still on disk)')),
    resetOut,
    statusOut,
    mode === 'soft'
      ? T('git stash', 'Saved working directory and index state WIP on main: 7f1c0a9 Add caching', hi('$ git revert --no-edit HEAD'), hi('[main b5d7e3c] Revert "Add caching"'), ' 1 file changed, 12 deletions(-)', ' delete mode 100644 cache.py')
      : T('git revert --no-edit HEAD', hi('[main b5d7e3c] Revert "Add caching"'), ' 1 file changed, 12 deletions(-)', ' delete mode 100644 cache.py'),
    T('git log --oneline', hi('b5d7e3c (HEAD -> main) Revert "Add caching"'), '7f1c0a9 (origin/main) Add caching', '4d2e8b1 Add API client', 'a1f3c9e Initial commit'),
  ]

  return { built: { steps, file: 'terminal.sh', code }, zones, graphs, terms }
}

const get = memo(model, optKey)

function summary(ctx: CanvasRenderingContext2D, a: number) {
  fade(ctx, a, () => {
    ctx.fillStyle = rgba(C.bg, 0.78)
    ctx.fillRect(0, 0, 880, 330)
    box(ctx, 50, 26, 780, 282, { fill: C.surface2, stroke: rgba(C.red, 0.4), r: 14, glow: rgba(C.red, 0.25), blur: 24 })
    text(ctx, 'Which undo, when?', 74, 56, { size: 17, weight: 700, fam: 'head' })
    const head = ['Command', 'Undoes', 'Safe when']
    const cols = [74, 330, 560]
    head.forEach((h, i) => text(ctx, h.toUpperCase(), cols[i], 88, { size: 10.5, weight: 700, color: C.muted }))
    const rows: [string, string, string, string][] = [
      ['git restore <file>', 'uncommitted edits', 'you really want them gone', C.amber],
      ['git reset --soft|mixed|hard', 'local commits', 'the commits were never pushed', C.redHover],
      ['git revert <commit>', 'any commit, with a new one', 'always, even on shared history', C.green],
    ]
    rows.forEach(([cmd, what, when, col], i) => {
      const y = 126 + i * 58
      box(ctx, 64, y - 22, 752, 46, { fill: rgba(col, 0.06), stroke: rgba(col, 0.3), r: 9 })
      text(ctx, cmd, cols[0], y + 1, { size: 12.5, weight: 700, fam: 'mono', color: col })
      text(ctx, what, cols[1], y + 1, { size: 12.5, color: C.text })
      text(ctx, when, cols[2], y + 1, { size: 12.5, color: C.soft })
    })
  })
}

function draw(ctx: CanvasRenderingContext2D, fr: { step: number; local: number; opts: Opts; t: number }) {
  const m = get(fr.opts)
  const s = fr.step
  const t = fr.t
  const p = ph(fr.local, 0.06, 0.45)
  const hard = fr.opts.mode === 'hard'
  const z = sceneAt(m.zones, s)
  drawZones(ctx, LAYOUT, z.prev, z.cur, p, t)
  drawFiles(ctx, LAYOUT, z.prev, z.cur, p, t)
  if ((s === 1 || (s === 4 && hard)) && fr.local < 0.7) {
    const k = Math.sin(Math.PI * seg01(fr.local, 0.1, 0.6))
    glowDot(ctx, s === 1 ? 83 : 159, 220, 60, C.amber, k * 0.8)
  }

  const g = sceneAt(m.graphs, s)
  const ra = s === 4 ? p : s === 5 || s === 6 ? 1 : s === 7 ? 1 - p : 0
  zoneFrame(ctx, 456, 16, 404, 302, 'Repository', 'commits on main, origin/main = pushed', { active: ra, t })
  drawGraph(ctx, s === 0 ? EMPTY : g.prev, g.cur, p, { t })
  if (s >= 4 && s <= 6) {
    fade(ctx, s === 4 ? ph(fr.local, 0.3, 0.5) : 1, () => {
      text(ctx, 'unreachable', 750, 262, { size: 10.5, color: C.muted, fam: 'mono', align: 'right' })
    })
  }

  if (s === 7) summary(ctx, ph(fr.local, 0.1, 0.35))
  const term = m.terms[Math.min(s, m.terms.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, fr.local, { t })
}

function seg01(v: number, a: number, b: number) {
  return clamp((v - a) / (b - a))
}

export const undo: Lesson = {
  id: 'undoing-things',
  num: '07',
  nav: 'Undoing things',
  group: 'Foundations',
  title: 'Undoing things',
  lead: 'Pick the undo that matches where the mistake lives: your desk, the tray, a local commit or shared history.',
  blurb: 'git restore, git reset --soft / --mixed / --hard and git revert, and exactly when each one is safe.',
  ideas: [
    { title: 'restore', text: 'git restore file discards desk edits; --staged only takes a file off the tray.' },
    { title: 'reset --soft', text: 'Moves the branch back. The undone commit’s changes stay staged.' },
    { title: 'reset --mixed', text: 'The default. Moves the branch and unstages, keeping changes in your files.' },
    { title: 'reset --hard', text: 'Moves the branch and overwrites staging and files. Uncommitted work is lost.' },
    { title: 'revert', text: 'Creates a new commit that undoes an old one. The only safe undo for pushed commits.' },
  ],
  options: [
    {
      key: 'mode',
      label: 'Reset mode',
      type: 'radio',
      choices: [
        { value: 'soft', label: '--soft' },
        { value: 'mixed', label: '--mixed' },
        { value: 'hard', label: '--hard' },
      ],
    },
  ],
  defaults: { mode: 'mixed' },
  build: (o) => get(o).built,
  Canvas: makeCanvas(draw),
}
