import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { along, badge, box, check, clamp, fade, glowDot, packet, person, ph, pulse, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, sceneAt } from '../canvas/graph'
import type { GRef, GScene } from '../canvas/graph'
import { N, T, dim, hi, ok, step, warn } from './kit'
import type { Term } from './kit'

const CODE = `git switch main
git pull
git switch -c fix-checkout
git commit -am "Round totals to cents"
git push -u origin fix-checkout
gh pr create --title "Fix checkout total" --body "Totals now round to cents."
gh pr view 42 --comments
git add test_cart.py
git commit -m "Add rounding test"
git push
gh pr checks 42
gh pr merge 42 --merge --delete-branch
git pull`

const MY = 180
const BY = 105
const m1 = N('m1', 200, MY, 'a1f3c9e')
const m2 = N('m2', 290, MY, '4c6d2e8', ['m1'])
const b1 = N('b1', 380, BY, '7d3e9f1', ['m2'], { color: C.soft })
const b2 = N('b2', 470, BY, '2b8c4a0', ['b1'], { color: C.soft })
const mm = N('mm', 560, MY, '9f2a6d1', ['m2', 'b2'])

const br = (fc?: string, ofc?: string, main = 'm2'): GRef[] => [
  { name: 'main', at: main },
  ...(ofc ? [{ name: 'origin/fix-checkout', at: ofc, kind: 'remote' as const }] : []),
  ...(fc ? [{ name: 'fix-checkout', at: fc }] : []),
]

const SC: GScene[] = [
  { nodes: [m1, m2], refs: br(), head: 'main' },
  { nodes: [m1, m2], refs: br('m2'), head: 'fix-checkout' },
  { nodes: [m1, m2, b1], refs: br('b1'), head: 'fix-checkout' },
  { nodes: [m1, m2, b1], refs: br('b1', 'b1'), head: 'fix-checkout' },
  { nodes: [m1, m2, b1], refs: br('b1', 'b1'), head: 'fix-checkout' },
  { nodes: [m1, m2, b1], refs: br('b1', 'b1'), head: 'fix-checkout' },
  { nodes: [m1, m2, b1, b2], refs: br('b2', 'b2'), head: 'fix-checkout' },
  { nodes: [m1, m2, b1, b2], refs: br('b2', 'b2'), head: 'fix-checkout' },
  { nodes: [m1, m2, b1, b2, mm], refs: br(undefined, undefined, 'mm'), head: 'main', hot: ['m2>mm', 'b2>mm'] },
]

const TERMS: Term[] = [
  T('git switch main', "Already on 'main'", hi('$ git pull'), 'Already up to date.'),
  T('git switch -c fix-checkout', "Switched to a new branch 'fix-checkout'"),
  T('git commit -am "Round totals to cents"', hi('[fix-checkout 7d3e9f1] Round totals to cents'), ' 1 file changed, 4 insertions(+), 2 deletions(-)'),
  T('git push -u origin fix-checkout', 'To github.com:acme/shop.git', ok(' * [new branch]      fix-checkout -> fix-checkout'), "branch 'fix-checkout' set up to track 'origin/fix-checkout'."),
  T('gh pr create --title "Fix checkout total" --body "Totals now round to cents."', 'Creating pull request for fix-checkout into main in acme/shop', '', hi('https://github.com/acme/shop/pull/42')),
  T('gh pr view 42 --comments', hi('Fix checkout total #42'), 'Open • you wants to merge 1 commit into main from fix-checkout', '', warn('sam requested changes'), '  Can you add a test for the rounding?'),
  T('git commit -m "Add rounding test"', hi('[fix-checkout 2b8c4a0] Add rounding test'), ' 1 file changed, 18 insertions(+)', ' create mode 100644 test_cart.py', hi('$ git push'), '   7d3e9f1..2b8c4a0  fix-checkout -> fix-checkout'),
  T('gh pr checks 42', ok('All checks were successful'), '0 cancelled, 0 failing, 2 successful, 0 skipped, and 0 pending checks', '', ok('✓  ci/test   48s'), ok('✓  ci/lint   12s')),
  T('gh pr merge 42 --merge --delete-branch', ok('✓ Merged pull request #42 (Fix checkout total)'), ok('✓ Deleted local branch fix-checkout and switched to branch main'), ok('✓ Deleted remote branch fix-checkout'), hi('$ git pull'), dim('(local main now includes the merge commit 9f2a6d1)')),
]

function build(): Built {
  const pr = (extra: object) => ({ number: 42, base: 'main', head: 'fix-checkout', ...extra })
  const steps = [
    step('Start from a fresh main', 'Pull first so your branch starts from the latest shared work.', ['@1-2'], {
      HEAD: 'main',
      branches: { main: '4c6d2e8' },
      origin: { main: '4c6d2e8' },
      pullRequest: null,
    }),
    step('Create a topic branch', 'One branch per change keeps the pull request small and easy to review.', ['@3'], {
      HEAD: 'fix-checkout',
      branches: { main: '4c6d2e8', 'fix-checkout': '4c6d2e8' },
      origin: { main: '4c6d2e8' },
    }),
    step('Commit the fix', 'The commit exists only on your laptop for now.', ['@4'], {
      HEAD: 'fix-checkout',
      branches: { main: '4c6d2e8', 'fix-checkout': '7d3e9f1' },
      origin: { main: '4c6d2e8' },
      pushed: false,
    }),
    step('Push the branch', '-u links your branch to origin/fix-checkout so later pushes need no arguments.', ['@5'], {
      HEAD: 'fix-checkout',
      branches: { main: '4c6d2e8', 'fix-checkout': '7d3e9f1' },
      origin: { main: '4c6d2e8', 'fix-checkout': '7d3e9f1' },
      upstream: 'origin/fix-checkout',
    }),
    step('Open a pull request', 'A PR asks to merge fix-checkout into main and gives the team a place to discuss it.', ['@6'], {
      HEAD: 'fix-checkout',
      origin: { main: '4c6d2e8', 'fix-checkout': '7d3e9f1' },
      pullRequest: pr({ state: 'open', commits: 1, reviews: [] }),
    }),
    step('Review', 'Sam reads the diff and asks for a test before approving.', ['@7'], {
      pullRequest: pr({ state: 'open', commits: 1, reviews: [{ by: 'sam', state: 'changes_requested' }] }),
    }, { color: C.amber }),
    step('Address the feedback', 'New commits pushed to the same branch appear in the PR automatically.', ['@8-10'], {
      HEAD: 'fix-checkout',
      branches: { main: '4c6d2e8', 'fix-checkout': '2b8c4a0' },
      origin: { main: '4c6d2e8', 'fix-checkout': '2b8c4a0' },
      pullRequest: pr({ state: 'open', commits: 2, reviews: [{ by: 'sam', state: 'changes_requested' }] }),
    }),
    step('Approved, checks green', 'CI ran the tests on the branch and Sam approved. The PR is ready to merge.', ['@11'], {
      pullRequest: pr({ state: 'open', commits: 2, reviews: [{ by: 'sam', state: 'approved' }], checks: { 'ci/test': 'pass', 'ci/lint': 'pass' } }),
    }, { color: C.green }),
    step('Merge and sync', 'The PR becomes a merge commit on main, the branch is deleted, and you pull the result.', ['@12-13'], {
      HEAD: 'main',
      branches: { main: '9f2a6d1' },
      origin: { main: '9f2a6d1' },
      pullRequest: pr({ state: 'merged', mergeCommit: '9f2a6d1' }),
    }, { color: C.green }),
  ]
  return { steps, file: 'terminal.sh', code: CODE }
}

function bubble(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, who: string, msg: string, mine: boolean) {
  box(ctx, x, y, w, 20, { fill: mine ? rgba(C.red, 0.12) : C.surface3, stroke: mine ? rgba(C.red, 0.4) : C.line, r: 8 })
  text(ctx, who, x + 10, y + 10.5, { size: 10.5, weight: 700, color: mine ? C.redHover : C.soft })
  text(ctx, msg, x + 44, y + 10.5, { size: 11, color: C.text, maxW: w - 52 })
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local: lc, t } = f
  const p = ph(lc, 0.06, 0.45)
  box(ctx, 120, 6, 640, 210, { fill: rgba(C.surface1, 0.92), stroke: C.line, r: 14 })
  text(ctx, 'github.com/acme/shop', 136, 26, { size: 12, weight: 700, fam: 'mono', color: C.soft })

  person(ctx, 60, 100, 'you', { t, active: s === 3 || s === 6 ? Math.sin(Math.PI * clamp(lc / 0.5)) : 0 })
  fade(ctx, s >= 5 ? 1 : s === 4 ? ph(lc, 0.5, 0.8) : 0, () => person(ctx, 820, 100, 'Sam', { t, active: s === 5 || s === 7 ? Math.sin(Math.PI * clamp(lc / 0.6)) : 0 }))

  const { prev, cur } = sceneAt(SC, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, s === 3 || s === 6 ? ph(lc, 0.35, 0.6) : p, { t })
  if (s === 2) fade(ctx, ph(lc, 0.3, 0.5), () => text(ctx, 'only on your laptop', 404, 105, { size: 10.5, color: C.muted }))
  if ((s === 3 || s === 6) && lc > 0.05 && lc < 0.4) {
    const q = along(80, 100, s === 3 ? 380 : 470, BY, clamp((lc - 0.05) / 0.33), 30)
    packet(ctx, q.x, q.y, s === 3 ? '7d3e9f1' : '2b8c4a0', t)
  }

  const x = 20
  const y = 226
  const w = 410
  const h = 96
  const prOpen = s >= 4
  const prA = s === 4 ? ph(lc, 0.2, 0.45) : prOpen ? 1 : 0
  box(ctx, x, y, w, h, { fill: rgba(C.surface1, 0.94), stroke: s === 8 ? rgba(C.green, 0.5) : prOpen ? rgba(C.red, 0.35) : C.line, r: 12 })
  if (!prOpen) text(ctx, 'No pull request yet', x + w / 2, y + h / 2, { size: 12, color: C.dim, align: 'center' })
  fade(ctx, prA, () => {
    text(ctx, '#42', x + 14, y + 20, { size: 13, weight: 700, fam: 'mono', color: C.muted })
    text(ctx, 'Fix checkout total', x + 50, y + 20, { size: 14, weight: 700, fam: 'head' })
    const state = s === 8 ? ['Merged', C.green] : s === 5 || s === 6 ? ['Changes requested', C.amber] : s === 7 ? ['Approved', C.green] : ['Open', C.redHover]
    badge(ctx, x + w - 14, y + 20, state[0], state[1], { align: 'right' })
    text(ctx, 'fix-checkout → main', x + 14, y + 46, { size: 11, fam: 'mono', color: C.soft })
    text(ctx, s >= 6 ? '2 commits' : '1 commit', x + w - 14, y + 46, { size: 11, color: C.muted, align: 'right' })
    const checks = s >= 7 ? 'All checks passed' : s >= 4 ? 'Checks running' : ''
    if (checks) {
      if (s >= 7) check(ctx, x + 22, y + 72, 11)
      else {
        glowDot(ctx, x + 22, y + 72, 10, C.amber, 0.6 + 0.4 * pulse(t, 5))
        ctx.beginPath()
        ctx.arc(x + 22, y + 72, 4, 0, Math.PI * 2)
        ctx.fillStyle = C.amber
        ctx.fill()
      }
      text(ctx, checks, x + 36, y + 72, { size: 11.5, color: s >= 7 ? C.green : C.soft })
    }
    const rev = s >= 7 ? 'Sam approved' : s >= 5 ? 'Sam requested changes' : 'Awaiting review'
    text(ctx, rev, x + w - 14, y + 72, { size: 11.5, color: s >= 7 ? C.green : s >= 5 ? C.amber : C.muted, align: 'right' })
  })

  const tx = 446
  const tw = 414
  box(ctx, tx, y, tw, h, { fill: rgba(C.surface1, 0.94), stroke: C.line, r: 12 })
  text(ctx, 'Review thread', tx + 14, y + 16, { size: 11, weight: 700, color: C.muted })
  const msgs: [number, string, string, boolean][] = [
    [5, 'Sam', 'Can you add a test for the rounding?', false],
    [6, 'you', 'Added in 2b8c4a0, thanks!', true],
    [7, 'Sam', 'Looks good to me. Approved ✓', false],
  ]
  if (s < 5) text(ctx, s >= 4 ? 'Waiting for a reviewer…' : 'Opens with the pull request', tx + tw / 2, y + 56, { size: 12, color: C.dim, align: 'center' })
  msgs.forEach(([from, who, msg, mine], i) => {
    if (s < from) return
    const a = s === from ? ph(lc, 0.25, 0.45) : 1
    fade(ctx, a, () => bubble(ctx, tx + (mine ? 60 : 12), y + 27 + i * 22, tw - 72, who, msg, mine))
  })

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, lc, { t })
}

export const pullRequests: Lesson = {
  id: 'pull-requests',
  num: '09',
  nav: 'Pull requests',
  group: 'Collaboration',
  title: 'Pull requests',
  lead: 'A pull request is a conversation around a branch: push it, ask for review, improve it, then merge it into main.',
  blurb: 'Branch, push, open a PR, get reviewed by a teammate, address feedback and merge with the GitHub CLI.',
  ideas: [
    { title: 'Not a Git command', text: 'Pull requests live on the hosting platform. Git only provides the branch and its commits.' },
    { title: 'Small branches', text: 'One topic per branch makes review fast and keeps the diff readable.' },
    { title: 'Push updates the PR', text: 'Every new commit pushed to the branch shows up in the open pull request.' },
    { title: 'Checks and reviews', text: 'CI runs tests on the branch and teammates approve before anything reaches main.' },
    { title: 'Merge options', text: 'Merge commit, squash or rebase: teams pick one to shape main’s history.' },
  ],
  build,
  Canvas: makeCanvas(draw),
}
