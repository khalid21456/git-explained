import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { box, clamp, fade, fileIcon, glowDot, lerp, ph, person, pulse, rgba, seg, terminal, text, zoneFrame } from '../canvas/draw'
import { drawGraph, EMPTY, sceneAt } from '../canvas/graph'
import type { GScene } from '../canvas/graph'
import { N, T, hi, step } from './kit'
import type { Term } from './kit'

const CODE = `ls
diff report_v2.docx final_v2_REAL.docx
ls -t
git init -b main
git add report.md
git commit -m "First draft"
git commit -am "Add budget"
git commit -am "Fix typos"
git log --oneline
git show HEAD~2:report.md`

const COPIES = ['report.docx', 'report_v2.docx', 'report_final.docx', 'final_v2.docx', 'final_v2_REAL.docx', 'final_REAL_Sam.docx']
const FIVE = COPIES.slice(0, 5)
const LOG3 = ['9c1e4b2 Fix typos', '5d02a7f Add budget', 'a1f3c9e First draft']

const TERMS: Term[] = [
  T('ls', 'final_v2.docx       report.docx        report_v2.docx', 'final_v2_REAL.docx  report_final.docx'),
  T('diff report_v2.docx final_v2_REAL.docx', hi('Binary files report_v2.docx and final_v2_REAL.docx differ')),
  T('ls -t', 'final_REAL_Sam.docx  final_v2_REAL.docx  final_v2.docx', 'report_final.docx    report_v2.docx      report.docx'),
  T('git commit -m "First draft"', hi('[main (root-commit) a1f3c9e] First draft'), ' 1 file changed, 24 insertions(+)', ' create mode 100644 report.md'),
  T('git commit -am "Fix typos"', hi('[main 9c1e4b2] Fix typos'), ' 1 file changed, 3 insertions(+), 3 deletions(-)'),
  T('git log --oneline', hi('9c1e4b2 (HEAD -> main) Fix typos'), '5d02a7f Add budget', 'a1f3c9e First draft'),
  T('git show HEAD~2:report.md', hi('Quarterly Report'), '================', 'Draft: numbers pending.'),
]

const Y = 150
const SC: GScene[] = (() => {
  const a = N('a', 530, Y, 'a1f3c9e', [], { msg: 'First draft' })
  const b = N('b', 650, Y, '5d02a7f', ['a'], { msg: 'Add budget' })
  const c = N('c', 770, Y, '9c1e4b2', ['b'], { msg: 'Fix typos' })
  const three: GScene = { nodes: [a, b, c], refs: [{ name: 'main', at: 'c' }], head: 'main' }
  return [
    EMPTY,
    EMPTY,
    EMPTY,
    { nodes: [a], refs: [{ name: 'main', at: 'a' }], head: 'main' },
    three,
    three,
    { ...three, nodes: [{ ...a, ring: C.redHover }, b, c] },
  ]
})()

function build(): Built {
  const steps = [
    step('A folder full of copies', 'Without version control every "Save as" becomes another file, and the names start lying.', ['@1'], {
      folder: FIVE,
      versionControl: false,
      history: null,
    }),
    step('Which one is the truth?', 'Copies cannot say what changed, who changed it or why. Even diff just shrugs at binary files.', ['@2'], {
      folder: FIVE,
      versionControl: false,
      whatChanged: 'unknown',
      whoChangedIt: 'unknown',
      why: 'unknown',
    }),
    step('Teamwork multiplies the mess', 'A teammate edits their own copy and emails it back. Two "finals" now disagree and must be merged by hand.', ['@3'], {
      folder: COPIES,
      versionControl: false,
      conflicts: 'merged by hand, over email',
    }, { color: C.amber }),
    step('Start tracking with Git', 'git init creates a hidden .git folder; git add and git commit store the first snapshot of report.md.', ['@4-6'], {
      repo: '.git/',
      HEAD: 'main',
      branches: { main: 'a1f3c9e' },
      files: ['report.md'],
      log: ['a1f3c9e First draft'],
    }),
    step('Every save is a snapshot', 'Each commit records the whole project at that moment: one file on disk, many versions in history.', ['@7-8'], {
      repo: '.git/',
      HEAD: 'main',
      branches: { main: '9c1e4b2' },
      files: ['report.md'],
      log: LOG3,
    }),
    step('Every snapshot tells a story', 'git log shows who changed what, when and why. The message is written on purpose, not guessed from a filename.', ['@9'], {
      repo: '.git/',
      HEAD: 'main',
      branches: { main: '9c1e4b2' },
      files: ['report.md'],
      log: LOG3,
      authors: { '9c1e4b2': 'you, Wed 16:40', '5d02a7f': 'you, Tue 11:05', a1f3c9e: 'you, Mon 09:12' },
    }),
    step('Travel back in time', 'Any snapshot can be read back exactly. HEAD~2 means "two commits before the one you are on".', ['@10'], {
      repo: '.git/',
      HEAD: 'main',
      branches: { main: '9c1e4b2' },
      files: ['report.md'],
      log: LOG3,
      viewing: { ref: 'HEAD~2', commit: 'a1f3c9e', path: 'report.md' },
    }, { color: C.green }),
  ]
  return { steps, file: 'terminal.sh', code: CODE }
}

const GRID = COPIES.map((_, i) => ({ x: i % 2 === 0 ? 130 : 310, y: 104 + Math.floor(i / 2) * 82 }))

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local, t } = f
  const p = ph(local, 0.06, 0.45)
  const leftActive = s < 3 ? 1 : s === 3 ? 1 - p : 0
  const rightActive = s >= 3 ? (s === 3 ? p : 1) : 0
  zoneFrame(ctx, 20, 20, 400, 316, '~/report', s < 3 ? 'a folder of copies' : 'one file, tracked by Git', { active: leftActive })
  zoneFrame(ctx, 436, 20, 424, 316, 'History', s < 3 ? 'none: only filenames' : 'git log', { active: rightActive })

  const copiesAlpha = s < 3 ? 1 : s === 3 ? 1 - ph(local, 0.02, 0.3) : 0
  if (copiesAlpha > 0) {
    COPIES.forEach((name, i) => {
      if (i === 5 && s < 2) return
      let a = copiesAlpha
      let { x, y } = GRID[i]
      if (s === 0) a *= clamp((local - 0.05 - i * 0.07) / 0.1)
      if (i === 5 && s === 2) {
        const u = ph(local, 0.18, 0.55)
        x = lerp(388, GRID[5].x, u)
        y = lerp(70, GRID[5].y, u) - Math.sin(Math.PI * u) * 30
        a *= clamp(local * 6)
      }
      fade(ctx, a, () => {
        const finals = (i === 4 || i === 5) && s === 2 && local > 0.55
        if (finals) glowDot(ctx, x, y, 44, C.amber, 0.6 + 0.4 * pulse(t, 5))
        fileIcon(ctx, x, y, name, finals ? 'conflict' : 'untracked', { t, nameColor: finals ? C.amber : C.soft })
      })
    })
    if (s === 1 || s === 2) {
      const qa = (s === 1 ? ph(local, 0.15, 0.35) : 1) * copiesAlpha
      fade(ctx, qa, () => {
        const marks = [GRID[1], GRID[4]]
        marks.forEach((g, k) => {
          text(ctx, '?', g.x + 26, g.y - 26 - 4 * Math.sin(t * 3 + k), { size: 22, weight: 700, fam: 'head', color: C.redHover, align: 'center' })
        })
      })
    }
    if (s === 2) {
      fade(ctx, clamp(local * 5) * copiesAlpha, () => {
        person(ctx, 388, 64, 'Sam', { t, active: 1 - ph(local, 0.4, 0.7) })
      })
    }
  }

  if (s >= 3) {
    const a = s === 3 ? ph(local, 0.25, 0.5) : 1
    fade(ctx, a, () => {
      glowDot(ctx, 220, 160, 80, C.red, 0.35)
      fileIcon(ctx, 220, 160, 'report.md', 'clean', { scale: 1.7, t, nameColor: C.text })
      const n = s === 3 ? '1 snapshot' : '3 snapshots'
      box(ctx, 130, 250, 180, 30, { fill: C.surface3, stroke: C.line, r: 8 })
      text(ctx, '.git/', 146, 265.5, { size: 11.5, fam: 'mono', weight: 700, color: C.redHover })
      text(ctx, n + ' inside', 188, 265.5, { size: 11.5, color: C.soft })
    })
  }

  if (s < 3) {
    text(ctx, 'No timeline. Just filenames and guesses.', 648, 290, { size: 12, color: C.dim, align: 'center' })
    ctx.save()
    ctx.strokeStyle = rgba(C.soft, 0.12)
    ctx.setLineDash([3, 7])
    ctx.beginPath()
    ctx.moveTo(470, 250)
    ctx.lineTo(826, 250)
    ctx.stroke()
    ctx.restore()
  }
  if (s === 1 || s === 2 || (s === 3 && local < 0.4)) {
    const qs = ['What changed?', 'Who changed it?', 'Why was it changed?', 'Which file is newest?']
    const base = s === 1 ? 1 : s === 2 ? 1 : 1 - seg(local, 0, 0.3)
    qs.forEach((q, i) => {
      const a = (s === 1 ? clamp((local - 0.2 - i * 0.1) / 0.12) : 1) * base
      const x = i % 2 === 0 ? 452 : 652
      const y = 96 + Math.floor(i / 2) * 58
      fade(ctx, a, () => {
        box(ctx, x, y, 192, 42, { fill: rgba(C.red, 0.08), stroke: rgba(C.red, 0.35), r: 10 })
        text(ctx, '?', x + 18, y + 21, { size: 17, weight: 700, fam: 'head', color: C.redHover, align: 'center' })
        text(ctx, q, x + 34, y + 21.5, { size: 12.5, weight: 600, color: C.text })
      })
    })
  }

  if (s >= 3) {
    const { prev, cur } = sceneAt(SC, s)
    const gp = s === 3 ? ph(local, 0.3, 0.65) : p
    drawGraph(ctx, prev, cur, gp, { t })
    if (s === 5 || s === 6) {
      const ca = s === 5 ? ph(local, 0.25, 0.5) : 1 - p
      const when = ['Mon 09:12', 'Tue 11:05', 'Wed 16:40']
      const xs = [530, 650, 770]
      xs.forEach((x, i) => {
        fade(ctx, ca * clamp((s === 5 ? local - 0.25 - i * 0.08 : 1) / 0.1), () => {
          box(ctx, x - 50, 204, 100, 22, { fill: C.surface3, stroke: C.line, r: 11 })
          text(ctx, 'you · ' + when[i], x, 215.5, { size: 10.5, color: C.soft, align: 'center' })
        })
      })
    }
    if (s === 6) {
      fade(ctx, ph(local, 0.3, 0.55), () => {
        text(ctx, 'HEAD~2', 530, 100, { size: 11, weight: 700, fam: 'mono', color: C.redHover, align: 'center' })
        box(ctx, 452, 236, 392, 86, { fill: rgba(C.code, 0.95), stroke: rgba(C.green, 0.5), r: 10 })
        text(ctx, 'report.md at a1f3c9e', 468, 254, { size: 11, fam: 'mono', weight: 600, color: C.green })
        text(ctx, 'Quarterly Report', 468, 280, { size: 13, weight: 700, fam: 'head', color: C.text })
        text(ctx, 'Draft: numbers pending.', 468, 302, { size: 12, color: C.soft })
      })
    }
  }

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 350, 840, 136, term.cmd, term.out, local, { t })
}

export const why: Lesson = {
  id: 'why-version-control',
  num: '01',
  nav: 'Why version control',
  group: 'Foundations',
  title: 'Why version control',
  lead: 'Copies with hopeful names lose information. Git keeps one folder and a timeline of snapshots that explain themselves.',
  blurb: 'From final_v2_REAL.docx chaos to a clean timeline of snapshots you can trust and travel through.',
  ideas: [
    { title: 'Copies lose context', text: 'A filename cannot say what changed, who changed it or why. A commit records all three.' },
    { title: 'Snapshots, not diffs of files', text: 'Each commit stores the state of the whole project, so any moment can be restored exactly.' },
    { title: 'One working folder', text: 'You edit one set of files. The history lives in the hidden .git folder next to them.' },
    { title: 'Collaboration built in', text: 'Git can combine work from many people line by line instead of emailing copies around.' },
    { title: 'Time travel is cheap', text: 'Refer to any version by hash or by relative names like HEAD~2 and read it back instantly.' },
  ],
  build,
  Canvas: makeCanvas((ctx, f) => draw(ctx, f)),
}

