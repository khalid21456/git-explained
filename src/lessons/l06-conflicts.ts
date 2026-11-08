import { C } from '../theme'
import type { Built, Lesson, Opts } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { badge, box, clamp, diffBlock, fade, glowDot, ph, pulse, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, memo, sceneAt } from '../canvas/graph'
import type { GScene } from '../canvas/graph'
import { N, T, bad, dim, hi, ok, optKey, step, warn } from './kit'
import type { Term } from './kit'

type Kind = 'plain' | 'marker' | 'ours' | 'theirs' | 'add'
type Line = [string, Kind]

const CONFLICT: Line[] = [
  ['def greet(name):', 'plain'],
  ['<<<<<<< HEAD', 'marker'],
  ['    return f"Welcome back, {name}!"', 'ours'],
  ['=======', 'marker'],
  ['    return f"Hey {name}, good to see you!"', 'theirs'],
  ['>>>>>>> feature', 'marker'],
]

const RESOLVED: Record<string, Line[]> = {
  ours: [
    ['def greet(name):', 'plain'],
    ['    return f"Welcome back, {name}!"', 'add'],
  ],
  theirs: [
    ['def greet(name):', 'plain'],
    ['    return f"Hey {name}, good to see you!"', 'add'],
  ],
  both: [
    ['def greet(name, returning=False):', 'add'],
    ['    if returning:', 'add'],
    ['        return f"Welcome back, {name}!"', 'add'],
    ['    return f"Hey {name}, good to see you!"', 'add'],
  ],
}

const HASH: Record<string, string> = { ours: 'e5a90c2', theirs: '1d7f3b8', both: '6a4c2e9' }
const CMD: Record<string, string> = { ours: 'git checkout --ours app.py', theirs: 'git checkout --theirs app.py', both: 'nano app.py' }

const M = 186
const F = 82
const c1 = N('c1', 70, M, 'a1f3c9e', [], { side: 'down' })
const c2 = N('c2', 190, M, '3c7e9d1', ['c1'], { side: 'down' })
const c3 = N('c3', 190, F, '8b2f4a6', ['c1'], { color: C.soft })

interface Model {
  built: Built
  scenes: GScene[]
  terms: Term[]
  resolved: Line[]
}

function model(o: Opts): Model {
  const choice = typeof o.choice === 'string' && RESOLVED[o.choice] ? o.choice : 'both'
  const hash = HASH[choice]
  const code = `git diff main...feature
git merge feature
git status
git diff
${CMD[choice]}
git add app.py
git status
git commit --no-edit
git log --oneline --graph`

  const conflictFile = CONFLICT.map((l) => l[0]).join('\n')
  const resolvedFile = RESOLVED[choice].map((l) => l[0]).join('\n')
  const pending = N('m', 330, M, 'pending', ['c2', 'c3'], { side: 'down', ghost: true, ring: C.amber })
  const done = N('m', 330, M, hash, ['c2', 'c3'], { side: 'down' })
  const base: GScene = { nodes: [c1, c2, c3], refs: [{ name: 'main', at: 'c2' }, { name: 'feature', at: 'c3' }], head: 'main' }
  const merging: GScene = {
    nodes: [c1, c2, c3, pending],
    refs: [{ name: 'main', at: 'c2' }, { name: 'feature', at: 'c3' }, { name: 'MERGE_HEAD', at: 'c3', kind: 'remote' }],
    head: 'main',
    noGlow: true,
  }
  const merged: GScene = { nodes: [c1, c2, c3, done], refs: [{ name: 'main', at: 'm' }, { name: 'feature', at: 'c3' }], head: 'main' }
  const scenes = [base, merging, merging, merging, merging, merging, merged, { ...merged, hot: ['c2>m', 'c3>m'] }]

  const branches = { main: '3c7e9d1', feature: '8b2f4a6' }
  const steps = [
    step('Same line, two edits', 'main and feature both changed line 2 of app.py, in different ways.', ['@1'], {
      HEAD: 'main',
      branches,
      mergeBase: 'a1f3c9e',
      changedOnBothSides: ['app.py:2'],
    }),
    step('Merge, and Git stops', 'Git merges what it can, but it will not guess which line wins. The merge pauses with a conflict.', ['@2'], {
      HEAD: 'main',
      MERGE_HEAD: '8b2f4a6',
      merging: true,
      unmerged: ['app.py'],
      staged: [],
    }, { color: C.amber }),
    step('Read the conflict markers', 'Between <<<<<<< and ======= is ours (HEAD, main). Between ======= and >>>>>>> is theirs (feature).', ['@2-6'], {
      HEAD: 'main',
      MERGE_HEAD: '8b2f4a6',
      merging: true,
      unmerged: ['app.py'],
      markers: { ours: 'HEAD (main)', theirs: 'feature' },
    }, { color: C.amber, file: 'app.py (merging)' }),
    step('Decide how to resolve', 'Only you know the right answer. Keep ours, keep theirs, or combine both by hand.', ['@1-6'], {
      HEAD: 'main',
      merging: true,
      unmerged: ['app.py'],
      waitingFor: 'your resolution',
    }, { color: C.amber, dur: 6, file: 'app.py (merging)' }),
    step(
      choice === 'both' ? 'Combine both by hand' : choice === 'ours' ? 'Keep ours' : 'Keep theirs',
      choice === 'both'
        ? 'Edit the file, keep both greetings behind a flag and delete every marker line.'
        : `git checkout --${choice} rewrites app.py with the ${choice === 'ours' ? 'main' : 'feature'} version and removes the markers.`,
      ['@1-' + RESOLVED[choice].length],
      {
        HEAD: 'main',
        merging: true,
        resolution: choice,
        unmerged: ['app.py'],
        markersLeft: 0,
      },
      { file: 'app.py (resolved)' },
    ),
    step('Mark it resolved', 'git add tells Git the conflict in app.py is settled. Nothing is unmerged any more.', ['@6-7'], {
      HEAD: 'main',
      merging: true,
      unmerged: [],
      staged: choice === 'ours' ? [] : ['app.py'],
    }, { color: C.green }),
    step('Conclude the merge', 'The commit gets two parents: 3c7e9d1 and 8b2f4a6. main moves onto it.', ['@8'], {
      HEAD: 'main',
      branches: { main: hash, feature: '8b2f4a6' },
      merging: false,
      [hash]: { parents: ['3c7e9d1', '8b2f4a6'], message: "Merge branch 'feature'" },
    }, { color: C.green }),
    step('History remembers both', 'The graph shows the fork and the join. The resolution lives inside the merge commit.', ['@9'], {
      HEAD: 'main',
      branches: { main: hash, feature: '8b2f4a6' },
      log: [hash + " Merge branch 'feature'", '8b2f4a6 Friendlier greeting', '3c7e9d1 Change greeting', 'a1f3c9e Add greet()'],
    }),
  ]

  const statusTail = choice === 'ours' ? [] : ['Changes to be committed:', ok('        modified:   app.py')]
  const terms: Term[] = [
    T('git diff main...feature', 'diff --git a/app.py b/app.py', '@@ -1,2 +1,2 @@', ' def greet(name):', bad('-    return f"Hello, {name}!"'), ok('+    return f"Hey {name}, good to see you!"')),
    T('git merge feature', 'Auto-merging app.py', warn('CONFLICT (content): Merge conflict in app.py'), 'Automatic merge failed; fix conflicts and then commit the result.'),
    T('git status', 'On branch main', 'You have unmerged paths.', '  (fix conflicts and run "git commit")', 'Unmerged paths:', warn('        both modified:   app.py')),
    T('git diff', '@@@ -1,2 -1,2 +1,6 @@@', warn('++<<<<<<< HEAD'), ' +    return f"Welcome back, {name}!"', warn('++======='), '+     return f"Hey {name}, good to see you!"', warn('++>>>>>>> feature')),
    choice === 'both' ? T('nano app.py', dim('(markers deleted by hand, both greetings kept)')) : T(CMD[choice], 'Updated 1 path from the index'),
    T('git status', 'On branch main', ok('All conflicts fixed but you are still merging.'), '  (use "git commit" to conclude merge)', ...statusTail),
    T('git commit --no-edit', hi(`[main ${hash}] Merge branch 'feature'`)),
    T('git log --oneline --graph', hi(`*   ${hash} (HEAD -> main) Merge branch 'feature'`), '|\\', '| * 8b2f4a6 (feature) Friendlier greeting', '* | 3c7e9d1 Change greeting', '|/', '* a1f3c9e Add greet()'),
  ]

  return {
    built: {
      steps,
      file: 'terminal.sh',
      code,
      extraFiles: [
        { name: 'app.py (merging)', code: conflictFile, lang: 'py' },
        { name: 'app.py (resolved)', code: resolvedFile, lang: 'py' },
      ],
      gate: 3,
      interruptLabel: 'Resolve the conflict in app.py',
      choices: [
        { id: 'ours', label: 'Keep ours', hint: 'Use main’s line: "Welcome back"' },
        { id: 'theirs', label: 'Keep theirs', hint: 'Use feature’s line: "Hey, good to see you"' },
        { id: 'both', label: 'Combine', hint: 'Keep both greetings behind a flag' },
      ],
    },
    scenes,
    terms,
    resolved: RESOLVED[choice],
  }
}

const get = memo(model, optKey)

const KIND_COL: Record<Kind, string> = { plain: C.soft, marker: C.amber, ours: C.text, theirs: C.text, add: C.text }

function codeLines(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, lines: Line[], o: { t: number; glow?: number }) {
  lines.forEach(([s, k], i) => {
    const ly = y + i * 24
    if (k === 'ours' || k === 'theirs' || k === 'add' || k === 'marker') {
      const fill = k === 'ours' ? rgba(C.red, 0.14) : k === 'theirs' ? rgba(C.soft, 0.1) : k === 'add' ? rgba(C.green, 0.1) : rgba(C.amber, 0.08 + 0.08 * (o.glow ?? 0) * pulse(o.t, 5))
      ctx.fillStyle = fill
      ctx.fillRect(x, ly - 11, w, 22)
      ctx.fillStyle = k === 'ours' ? C.red : k === 'theirs' ? C.soft : k === 'add' ? C.green : C.amber
      ctx.fillRect(x, ly - 11, 2.5, 22)
    }
    text(ctx, String(i + 1), x + 22, ly + 0.5, { size: 11, fam: 'mono', color: C.dim, align: 'right' })
    text(ctx, s, x + 34, ly + 0.5, { size: 12, fam: 'mono', weight: k === 'marker' ? 700 : 500, color: KIND_COL[k], maxW: w - 44 })
  })
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; opts: Opts; t: number }) {
  const m = get(f.opts)
  const s = f.step
  const t = f.t
  const p = ph(f.local, 0.06, 0.45)
  const { prev, cur } = sceneAt(m.scenes, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t })

  const px = 440
  const py = 16
  const pw = 420
  const phh = 302
  const conflictGlow = s >= 1 && s <= 4 ? 1 : 0
  if (s === 1) glowDot(ctx, px + pw / 2, py + phh / 2, 260, C.amber, 0.25 * ph(f.local, 0.15, 0.35) * (0.6 + 0.4 * pulse(t, 4)))
  box(ctx, px, py, pw, phh, {
    fill: rgba(C.surface1, 0.96),
    stroke: conflictGlow ? rgba(C.amber, 0.55 + 0.25 * pulse(t, 4)) : s >= 5 ? rgba(C.green, 0.5) : C.line,
    r: 14,
    lw: 1.3,
  })
  text(ctx, 'app.py', px + 16, py + 24, { size: 15, weight: 700, fam: 'head' })
  const st = s === 0 ? ['two versions', C.soft] : s <= 3 ? ['both modified', C.amber] : s === 4 ? ['resolved, not staged', C.soft] : ['staged', C.green]
  badge(ctx, px + pw - 16, py + 24, st[0], st[1], { align: 'right' })

  if (s === 0) {
    fade(ctx, ph(f.local, 0.1, 0.35), () => {
      diffBlock(ctx, px + 16, py + 50, pw - 32, [
        { t: ' ', s: 'def greet(name):' },
        { t: '-', s: '    return f"Hello, {name}!"' },
        { t: '+', s: '    return f"Welcome back, {name}!"' },
      ], { title: 'on main (3c7e9d1)' })
      diffBlock(ctx, px + 16, py + 160, pw - 32, [
        { t: ' ', s: 'def greet(name):' },
        { t: '-', s: '    return f"Hello, {name}!"' },
        { t: '+', s: '    return f"Hey {name}, good to see you!"' },
      ], { title: 'on feature (8b2f4a6)' })
    })
  } else if (s <= 3 || (s === 4 && p < 0.5)) {
    const a = s === 1 ? ph(f.local, 0.25, 0.5) : s === 4 ? 1 - p * 2 : 1
    fade(ctx, a, () => {
      box(ctx, px + 14, py + 50, pw - 28, 168, { fill: C.code, stroke: C.line, r: 9 })
      codeLines(ctx, px + 14, py + 72, pw - 28, CONFLICT, { t, glow: s === 1 || s === 3 ? 1 : 0 })
    })
    if (s >= 2 && s <= 3) {
      fade(ctx, s === 2 ? ph(f.local, 0.3, 0.5) : 1, () => {
        text(ctx, 'ours = HEAD = main', px + 22, py + 242, { size: 11.5, fam: 'mono', weight: 600, color: C.redHover })
        text(ctx, 'theirs = feature', px + 22, py + 264, { size: 11.5, fam: 'mono', weight: 600, color: C.soft })
        text(ctx, s === 3 ? 'Your call: which line survives?' : 'Markers are plain text you must remove.', px + 22, py + 286, { size: 11.5, color: s === 3 ? C.amber : C.muted })
      })
    }
  }
  if (s >= 4) {
    const a = s === 4 ? clamp((p - 0.4) / 0.4) : 1
    fade(ctx, a, () => {
      box(ctx, px + 14, py + 50, pw - 28, 40 + m.resolved.length * 24, { fill: C.code, stroke: rgba(C.green, 0.35), r: 9 })
      codeLines(ctx, px + 14, py + 72, pw - 28, m.resolved, { t })
      text(ctx, 'No markers left.', px + 22, py + 250, { size: 11.5, color: C.green })
      text(ctx, s >= 5 ? 'Staged: the conflict is marked resolved.' : 'Next: git add app.py to mark it resolved.', px + 22, py + 272, { size: 11.5, color: C.muted })
    })
  }

  if (s >= 1 && s <= 5) {
    fade(ctx, s === 1 ? ph(f.local, 0.2, 0.45) : 1, () => {
      box(ctx, 24, 262, 392, 52, { fill: rgba(C.amber, 0.07), stroke: rgba(C.amber, 0.4), r: 10 })
      text(ctx, s >= 5 ? 'Resolved. Commit to finish the merge.' : 'Merge in progress', 40, 281, { size: 12.5, weight: 700, color: s >= 5 ? C.green : C.amber })
      text(ctx, '.git/MERGE_HEAD remembers the other side: 8b2f4a6', 40, 300, { size: 11, fam: 'mono', color: C.muted })
    })
  }

  const term = m.terms[Math.min(s, m.terms.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, f.local, { t })
}

export const conflicts: Lesson = {
  id: 'merge-conflicts',
  num: '06',
  nav: 'Merge conflicts',
  group: 'Foundations',
  title: 'Merge conflicts',
  lead: 'A conflict is Git asking you a question: both sides changed the same lines. You answer, stage, and commit.',
  blurb: 'Read conflict markers, choose ours, theirs or both, then git add and git commit to finish the merge.',
  ideas: [
    { title: 'Why conflicts happen', text: 'Two branches changed the same lines (or one deleted a file the other edited) since the merge base.' },
    { title: 'Markers', text: '<<<<<<< HEAD starts our side, ======= separates, >>>>>>> feature ends their side. Delete all three.' },
    { title: 'ours vs theirs', text: 'During a merge, ours is the branch you are on and theirs is the branch being merged in.' },
    { title: 'git add means resolved', text: 'Staging a conflicted file tells Git you settled it. git commit then records the merge.' },
    { title: 'Escape hatch', text: 'git merge --abort puts everything back the way it was before the merge started.' },
  ],
  build: (o) => get(o).built,
  Canvas: makeCanvas(draw),
}
