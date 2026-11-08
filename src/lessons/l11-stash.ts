import { C } from '../theme'
import type { Built, Lesson, Opts } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { badge, box, fade, glowDot, ph, pulse, rgba, terminal, text } from '../canvas/draw'
import { drawFiles, drawStash, drawZones, zoneLayout } from '../canvas/areas'
import type { AFile, AScene } from '../canvas/areas'
import { memo, sceneAt } from '../canvas/graph'
import { T, bad, hi, ok, optKey, step } from './kit'
import type { Term } from './kit'

const LAYOUT = zoneLayout(['wd', 'stage', 'repo', 'stash'], 20, 16, 840, 302, 12)
const STASH = 'stash@{0}: On feature: wip search'
const FEAT = [
  { hash: 'a1f3c9e', msg: 'Initial commit' },
  { hash: '8c2d5b0', msg: 'Add search page' },
]
const MAIN = [
  { hash: 'a1f3c9e', msg: 'Initial commit' },
  { hash: '4e1a7c2', msg: 'Fix login redirect' },
]
const MAIN0 = [{ hash: 'a1f3c9e', msg: 'Initial commit' }]

const f = (id: string, name: string, status: AFile['status'], zone: AFile['zone'], slot: number): AFile => ({ id, name, status, zone, slot })

interface Model {
  built: Built
  scenes: AScene[]
  heads: string[]
  terms: Term[]
}

function model(o: Opts): Model {
  const idx = o.index === true
  const code = `git status --short
git switch main
git stash push -m "wip search"
git switch main
git commit -am "Fix login redirect"
git switch feature
git stash list
git stash pop${idx ? ' --index' : ''}`

  const wip: AScene = {
    files: [f('js', 'search.js', 'modified', 'wd', 0), f('css-w', 'styles.css', 'clean', 'wd', 1), f('css', 'styles.css', 'staged', 'stage', 0)],
    commits: FEAT,
    active: ['wd', 'stage'],
  }
  const blocked: AScene = { ...wip, active: ['wd'] }
  const shelved: AScene = {
    files: [f('js', 'search.js', 'modified', 'stash', 0), f('css', 'styles.css', 'staged', 'stash', 1), f('js-w', 'search.js', 'clean', 'wd', 0), f('css-w', 'styles.css', 'clean', 'wd', 1)],
    commits: FEAT,
    stash: [STASH],
    active: ['stash'],
  }
  const onMain: AScene = {
    files: [f('js', 'search.js', 'modified', 'stash', 0), f('css', 'styles.css', 'staged', 'stash', 1), f('login', 'login.js', 'modified', 'wd', 0)],
    commits: MAIN0,
    stash: [STASH],
    active: ['wd'],
  }
  const fixed: AScene = {
    files: [f('js', 'search.js', 'modified', 'stash', 0), f('css', 'styles.css', 'staged', 'stash', 1), f('login', 'login.js', 'staged', 'repo', 0), f('login-w', 'login.js', 'clean', 'wd', 0)],
    commits: MAIN,
    stash: [STASH],
    active: ['repo'],
  }
  const back: AScene = {
    files: [f('js', 'search.js', 'modified', 'stash', 0), f('css', 'styles.css', 'staged', 'stash', 1), f('js-w', 'search.js', 'clean', 'wd', 0), f('css-w', 'styles.css', 'clean', 'wd', 1)],
    commits: FEAT,
    stash: [STASH],
    active: ['repo'],
  }
  const listed: AScene = { ...back, active: ['stash'] }
  const popped: AScene = idx
    ? { files: [f('js', 'search.js', 'modified', 'wd', 0), f('css-w', 'styles.css', 'clean', 'wd', 1), f('css', 'styles.css', 'staged', 'stage', 0)], commits: FEAT, stash: [], active: ['wd', 'stage'] }
    : { files: [f('js', 'search.js', 'modified', 'wd', 0), f('css', 'styles.css', 'modified', 'wd', 1)], commits: FEAT, stash: [], active: ['wd'] }

  const steps = [
    step('Work in progress', 'Halfway through a feature: search.js is edited and styles.css is staged.', ['@1'], {
      HEAD: 'feature',
      staged: ['styles.css'],
      modified: ['search.js'],
      stash: [],
    }),
    step('An urgent bug on main', 'Switching would overwrite your unfinished search.js, so Git refuses.', ['@2'], {
      HEAD: 'feature',
      staged: ['styles.css'],
      modified: ['search.js'],
      blocked: 'git switch main',
    }, { color: C.amber }),
    step('Shelve it', 'git stash saves both the staged and unstaged changes, then cleans your desk and tray.', ['@3'], {
      HEAD: 'feature',
      staged: [],
      modified: [],
      stash: [STASH],
    }, { color: C.green }),
    step('Switch and fix', 'With a clean tree you can switch freely. You edit login.js on main.', ['@4'], {
      HEAD: 'main',
      modified: ['login.js'],
      stash: [STASH],
    }),
    step('Commit the hotfix', 'The fix is committed on main. Your shelved work was never touched.', ['@5'], {
      HEAD: 'main',
      branches: { main: '4e1a7c2' },
      modified: [],
      stash: [STASH],
    }, { color: C.green }),
    step('Back to your branch', 'Return to feature. The desk shows the last commit, without your work in progress.', ['@6'], {
      HEAD: 'feature',
      modified: [],
      stash: [STASH],
    }),
    step('Look at the shelf', 'Stashes are a stack. The newest is always stash@{0}.', ['@7'], {
      HEAD: 'feature',
      stash: [STASH],
    }),
    step(
      idx ? 'Pop it back, index too' : 'Pop it back',
      idx
        ? '--index also restores what was staged: styles.css goes back onto the tray.'
        : 'pop reapplies the changes and drops the stash. Without --index, everything comes back unstaged.',
      ['@8'],
      {
        HEAD: 'feature',
        staged: idx ? ['styles.css'] : [],
        modified: idx ? ['search.js'] : ['search.js', 'styles.css'],
        stash: [],
      },
      { color: C.green },
    ),
  ]

  const terms: Term[] = [
    T('git status --short', ok('M  styles.css'), bad(' M search.js')),
    T('git switch main', bad('error: Your local changes to the following files would be overwritten by checkout:'), '        search.js', 'Please commit your changes or stash them before you switch branches.', 'Aborting'),
    T('git stash push -m "wip search"', ok('Saved working directory and index state On feature: wip search')),
    T('git switch main', "Switched to branch 'main'"),
    T('git commit -am "Fix login redirect"', hi('[main 4e1a7c2] Fix login redirect'), ' 1 file changed, 1 insertion(+), 1 deletion(-)'),
    T('git switch feature', "Switched to branch 'feature'"),
    T('git stash list', hi(STASH)),
    idx
      ? T('git stash pop --index', 'On branch feature', 'Changes to be committed:', ok('        modified:   styles.css'), 'Changes not staged for commit:', bad('        modified:   search.js'), 'Dropped refs/stash@{0} (6f2d9e1b4a7c3e5d)')
      : T('git stash pop', 'On branch feature', 'Changes not staged for commit:', bad('        modified:   search.js'), bad('        modified:   styles.css'), 'Dropped refs/stash@{0} (6f2d9e1b4a7c3e5d)'),
  ]

  return {
    built: { steps, file: 'terminal.sh', code },
    scenes: [wip, blocked, shelved, onMain, fixed, back, listed, popped],
    heads: ['feature', 'feature', 'feature', 'main', 'main', 'feature', 'feature', 'feature'],
    terms,
  }
}

const get = memo(model, optKey)

function draw(ctx: CanvasRenderingContext2D, fr: { step: number; local: number; opts: Opts; t: number }) {
  const m = get(fr.opts)
  const s = fr.step
  const t = fr.t
  const p = ph(fr.local, 0.06, 0.45)
  const { prev, cur } = sceneAt(m.scenes, s)
  drawZones(ctx, LAYOUT, prev, cur, p, t)
  const st = LAYOUT[3]
  drawStash(ctx, st, prev, cur, p)
  drawFiles(ctx, LAYOUT, prev, cur, p, t)

  const repo = LAYOUT[2]
  const head = m.heads[s]
  const was = m.heads[Math.max(0, s - 1)]
  const name = p < 0.5 ? was : head
  badge(ctx, repo.x + repo.w / 2, repo.y + repo.h - 22, 'HEAD → ' + name, C.redHover)

  if (s === 1) {
    fade(ctx, ph(fr.local, 0.1, 0.3), () => {
      glowDot(ctx, 440, 160, 120, C.amber, 0.3 + 0.2 * pulse(t, 4))
      box(ctx, 300, 140, 280, 44, { fill: rgba(C.surface2, 0.97), stroke: C.amber, r: 12 })
      text(ctx, 'Hotfix needed on main, now!', 440, 162.5, { size: 13.5, weight: 700, fam: 'head', color: C.amber, align: 'center' })
    })
  }
  if (s === 0 || s === 1) text(ctx, 'empty', st.x + st.w / 2, st.y + 80, { size: 11.5, color: C.dim, align: 'center' })

  const term = m.terms[Math.min(s, m.terms.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, fr.local, { t })
}

export const stash: Lesson = {
  id: 'stash',
  num: '11',
  nav: 'Stash',
  group: 'Power tools',
  title: 'Stash',
  lead: 'The stash is a shelf for unfinished work: clean your desk, deal with something urgent, then put the work back.',
  blurb: 'Shelve work in progress with git stash, fix something urgent elsewhere, then pop it back.',
  ideas: [
    { title: 'Saves both areas', text: 'A stash records your staged and unstaged changes, then resets them to the last commit.' },
    { title: 'A stack', text: 'Each stash is pushed on top. stash@{0} is the newest; git stash list shows them all.' },
    { title: 'pop vs apply', text: 'pop reapplies and drops the stash; apply reapplies and keeps it for later.' },
    { title: '--index', text: 'Without it, staged changes come back unstaged. With it, the tray is restored as well.' },
    { title: 'Untracked files', text: 'New files are not stashed by default. Add -u to include them.' },
  ],
  options: [{ key: 'index', label: 'Restore staging (--index)', type: 'switch' }],
  defaults: { index: false },
  build: (o) => get(o).built,
  Canvas: makeCanvas(draw),
}

