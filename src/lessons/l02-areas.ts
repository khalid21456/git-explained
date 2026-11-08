import { C } from '../theme'
import type { Built, Lesson, Opts } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { ph, terminal } from '../canvas/draw'
import { drawFiles, drawZones, zoneLayout } from '../canvas/areas'
import type { AFile, AScene } from '../canvas/areas'
import { sceneAt, memo } from '../canvas/graph'
import { T, hi, ok, optKey, soft, step, warn, bad } from './kit'
import type { Term } from './kit'

const LAYOUT = zoneLayout(['wd', 'stage', 'repo'], 20, 16, 840, 302, 16)
const INIT = { hash: '3e8d1a2', msg: 'Initial commit' }
const NEXT = { hash: 'b71f0c4', msg: 'Update homepage' }

const f = (id: string, name: string, status: AFile['status'], zone: AFile['zone'], slot: number, from?: string): AFile => ({
  id,
  name,
  status,
  zone,
  slot,
  from,
})

interface Model {
  built: Built
  scenes: AScene[]
  terms: Term[]
}

function model(o: Opts): Model {
  const all = o.mode === 'all'
  const code = all
    ? `git status
git add .
git status
git commit -m "Update homepage"
git status
git log --oneline`
    : `git status
git add index.html
git status
git commit -m "Update homepage"
git status --short
git log --oneline`

  const clean: AScene = {
    files: [f('idx', 'index.html', 'clean', 'wd', 0), f('css', 'style.css', 'clean', 'wd', 1)],
    commits: [INIT],
    active: ['wd', 'stage', 'repo'],
  }
  const edited: AScene = {
    files: [f('idx', 'index.html', 'modified', 'wd', 0), f('css', 'style.css', 'modified', 'wd', 1), f('notes', 'notes.txt', 'untracked', 'wd', 2)],
    commits: [INIT],
    active: ['wd'],
  }
  const staged: AScene = all
    ? {
        files: [
          f('idx', 'index.html', 'staged', 'stage', 0),
          f('css', 'style.css', 'staged', 'stage', 1),
          f('notes', 'notes.txt', 'staged', 'stage', 2),
          f('idx-w', 'index.html', 'clean', 'wd', 0),
          f('css-w', 'style.css', 'clean', 'wd', 1),
          f('notes-w', 'notes.txt', 'clean', 'wd', 2),
        ],
        commits: [INIT],
        active: ['stage'],
      }
    : {
        files: [
          f('idx', 'index.html', 'staged', 'stage', 0),
          f('idx-w', 'index.html', 'clean', 'wd', 0),
          f('css', 'style.css', 'modified', 'wd', 1),
          f('notes', 'notes.txt', 'untracked', 'wd', 2),
        ],
        commits: [INIT],
        active: ['stage'],
      }
  const statusView: AScene = { ...staged, active: ['wd', 'stage'] }
  const committed: AScene = {
    files: staged.files.map((x) => (x.zone === 'stage' ? { ...x, zone: 'repo' as const, status: 'staged' as const } : x)),
    commits: [INIT, NEXT],
    active: ['repo'],
  }
  const left: AScene = {
    files: committed.files.filter((x) => x.zone !== 'repo'),
    commits: [INIT, NEXT],
    active: ['wd'],
  }
  const history: AScene = { ...left, active: ['repo'] }

  const base = { HEAD: 'main' }
  const log1 = ['3e8d1a2 Initial commit']
  const log2 = ['b71f0c4 Update homepage', '3e8d1a2 Initial commit']
  const steps = [
    step('Three places your work lives', 'Your desk (working directory), a tray of changes ready to go (staging area) and the vault of saved snapshots (repository).', ['@1'], {
      ...base,
      staged: [],
      modified: [],
      untracked: [],
      log: log1,
    }),
    step('Edit files on your desk', 'You change index.html and style.css and create notes.txt. Git notices, but nothing is saved yet.', ['@1'], {
      ...base,
      staged: [],
      modified: ['index.html', 'style.css'],
      untracked: ['notes.txt'],
      log: log1,
    }),
    all
      ? step('Stage everything', 'git add . copies every change, including the new notes.txt, onto the tray.', ['@2'], {
          ...base,
          staged: ['index.html', 'notes.txt', 'style.css'],
          modified: [],
          untracked: [],
          log: log1,
        }, { color: C.green })
      : step('Stage one file', 'git add index.html puts just that change on the tray. The other edits stay on your desk.', ['@2'], {
          ...base,
          staged: ['index.html'],
          modified: ['style.css'],
          untracked: ['notes.txt'],
          log: log1,
        }, { color: C.green }),
    step('Check before you commit', 'git status splits changes into "to be committed" (the tray) and "not staged" (still on the desk).', ['@3'], {
      ...base,
      staged: all ? ['index.html', 'notes.txt', 'style.css'] : ['index.html'],
      modified: all ? [] : ['style.css'],
      untracked: all ? [] : ['notes.txt'],
      log: log1,
    }),
    step('Commit the snapshot', 'git commit seals exactly what is on the tray into the vault as a new commit with its own hash.', ['@4'], {
      ...base,
      staged: [],
      modified: all ? [] : ['style.css'],
      untracked: all ? [] : ['notes.txt'],
      log: log2,
    }),
    all
      ? step('A clean desk', 'Everything you staged went into the commit, so the working tree now matches the latest snapshot.', ['@5'], {
          ...base,
          staged: [],
          modified: [],
          untracked: [],
          workingTree: 'clean',
          log: log2,
        }, { color: C.green })
      : step('The rest stays on your desk', 'Unstaged edits were not part of the commit. They wait on the desk for a later snapshot.', ['@5'], {
          ...base,
          staged: [],
          modified: ['style.css'],
          untracked: ['notes.txt'],
          log: log2,
        }),
    step('History grows', 'The vault now holds two snapshots. HEAD and main point at the newest one.', ['@6'], {
      ...base,
      branches: { main: 'b71f0c4' },
      staged: [],
      modified: all ? [] : ['style.css'],
      untracked: all ? [] : ['notes.txt'],
      log: log2,
    }),
  ]

  const terms: Term[] = [
    T('git status', 'On branch main', ok('nothing to commit, working tree clean')),
    T('git status', 'Changes not staged for commit:', bad('        modified:   index.html'), bad('        modified:   style.css'), 'Untracked files:', soft('        notes.txt')),
    all ? T('git add .') : T('git add index.html'),
    all
      ? T('git status', 'On branch main', 'Changes to be committed:', ok('        modified:   index.html'), ok('        new file:   notes.txt'), ok('        modified:   style.css'))
      : T('git status', 'Changes to be committed:', ok('        modified:   index.html'), 'Changes not staged for commit:', bad('        modified:   style.css'), 'Untracked files:', soft('        notes.txt')),
    all
      ? T('git commit -m "Update homepage"', hi('[main b71f0c4] Update homepage'), ' 3 files changed, 31 insertions(+), 6 deletions(-)', ' create mode 100644 notes.txt')
      : T('git commit -m "Update homepage"', hi('[main b71f0c4] Update homepage'), ' 1 file changed, 12 insertions(+), 4 deletions(-)'),
    all ? T('git status', 'On branch main', ok('nothing to commit, working tree clean')) : T('git status --short', bad(' M style.css'), warn('?? notes.txt')),
    T('git log --oneline', hi('b71f0c4 (HEAD -> main) Update homepage'), '3e8d1a2 Initial commit'),
  ]

  return {
    built: { steps, file: 'terminal.sh', code },
    scenes: [clean, edited, staged, statusView, committed, left, history],
    terms,
  }
}

const get = memo(model, optKey)

function draw(ctx: CanvasRenderingContext2D, fr: { step: number; local: number; opts: Opts; t: number }) {
  const m = get(fr.opts)
  const { prev, cur } = sceneAt(m.scenes, fr.step)
  const p = ph(fr.local, 0.08, 0.5)
  drawZones(ctx, LAYOUT, prev, cur, p, fr.t)
  drawFiles(ctx, LAYOUT, prev, cur, p, fr.t)
  const term = m.terms[Math.min(fr.step, m.terms.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, fr.local, { t: fr.t })
}

export const areas: Lesson = {
  id: 'three-areas',
  num: '02',
  nav: 'The three areas',
  group: 'Foundations',
  title: 'The three areas',
  lead: 'Git moves changes through three places: you edit on the desk, choose on the tray, and seal snapshots in the vault.',
  blurb: 'Working directory, staging area, repository: watch files fly from desk to tray to vault with git add and git commit.',
  ideas: [
    { title: 'Working directory', text: 'The real files you edit. Git compares them to the last commit to find modified and untracked files.' },
    { title: 'Staging area (index)', text: 'A draft of the next commit. git add copies the current version of a file onto it.' },
    { title: 'Repository', text: 'The .git folder: every commit ever made, each one a full snapshot with a unique hash.' },
    { title: 'Commit what you staged', text: 'git commit records the tray, not the desk. Unstaged edits stay behind for later.' },
    { title: 'Small, focused commits', text: 'Staging lets you split a messy afternoon of edits into clear, separate snapshots.' },
  ],
  options: [
    {
      key: 'mode',
      label: 'What to stage',
      type: 'radio',
      choices: [
        { value: 'one', label: 'Add one file' },
        { value: 'all', label: 'Add all' },
      ],
    },
  ],
  defaults: { mode: 'one' },
  build: (o) => get(o).built,
  Canvas: makeCanvas(draw),
}
