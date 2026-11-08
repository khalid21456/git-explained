import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { along, box, clamp, cloud, fade, packet, person, ph, rgba, seg, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, sceneAt } from '../canvas/graph'
import type { GNode, GScene } from '../canvas/graph'
import { N, T, dim, hi, ok, step } from './kit'
import type { Term } from './kit'

const CODE = `ls ~/shop
git clone https://github.com/acme/shop.git
cd shop
git remote -v
git fetch origin
git log --oneline main..origin/main
git pull
git commit -am "Add cart badge"
git status
git push origin main`

const SAM = `git push origin main`
const URL = 'https://github.com/acme/shop.git'

const RY = 100
const LY = 286
const HASH = ['a1f3c9e', '5d02a7f', '9c1e4b2', 'e81b3f0', '3fa7c21']
const rx = (i: number) => 360 + i * 70
const lx = (i: number) => 330 + i * 90
const rn = (i: number): GNode => N('r' + i, rx(i), RY, HASH[i], i ? ['r' + (i - 1)] : [], { r: 11 })
const ln = (i: number): GNode => N('l' + i, lx(i), LY, HASH[i], i ? ['l' + (i - 1)] : [])

const remote = (n: number): GScene => ({ nodes: [...Array(n).keys()].map(rn), refs: [{ name: 'main', at: 'r' + (n - 1) }] })
const local = (n: number, main: number, om: number): GScene => ({
  nodes: [...Array(n).keys()].map(ln),
  refs: [
    { name: 'origin/main', at: 'l' + om, kind: 'remote' },
    { name: 'main', at: 'l' + main },
  ],
  head: 'main',
})

const R: GScene[] = [remote(3), remote(3), remote(3), remote(4), remote(4), remote(4), remote(4), remote(5)]
const L: GScene[] = [EMPTY, local(3, 2, 2), local(3, 2, 2), local(3, 2, 2), local(4, 2, 3), local(4, 3, 3), local(5, 4, 3), local(5, 4, 4)]

const TERMS: Term[] = [
  T('ls ~/shop', dim("ls: cannot access '/home/you/shop': No such file or directory")),
  T('git clone ' + URL, "Cloning into 'shop'...", 'remote: Enumerating objects: 9, done.', 'remote: Total 9 (delta 0), reused 9 (delta 0)', ok('Receiving objects: 100% (9/9), done.')),
  T('git remote -v', 'origin  ' + URL + ' (fetch)', 'origin  ' + URL + ' (push)'),
  { ...T('git push origin main', 'To ' + URL, hi('   9c1e4b2..e81b3f0  main -> main')), title: "Sam's terminal" },
  T('git fetch origin', 'From https://github.com/acme/shop', hi('   9c1e4b2..e81b3f0  main       -> origin/main'), hi('$ git log --oneline main..origin/main'), 'e81b3f0 (origin/main) Add cart page'),
  T('git pull', 'Updating 9c1e4b2..e81b3f0', ok('Fast-forward'), ' cart.js | 6 ++++++', ' 1 file changed, 6 insertions(+)', ' create mode 100644 cart.js'),
  T('git status', 'On branch main', hi("Your branch is ahead of 'origin/main' by 1 commit."), '  (use "git push" to publish your local commits)'),
  T('git push origin main', 'To ' + URL, ok('   e81b3f0..3fa7c21  main -> main')),
]

function build(): Built {
  const origin = (main: string) => ({ url: URL, branches: { main } })
  const loc = (main: string, om: string, extra: object = {}) => ({ HEAD: 'main', branches: { main }, remoteTracking: { 'origin/main': om }, ...extra })
  const steps = [
    step('A repository in the cloud', 'The project lives on a server. You do not have a copy yet.', ['@1'], { origin: origin('9c1e4b2'), local: null }),
    step('Clone it', 'git clone downloads every commit and creates main plus origin/main, a bookmark of where the remote was.', ['@2-3'], {
      origin: origin('9c1e4b2'),
      local: loc('9c1e4b2', '9c1e4b2'),
    }),
    step('origin is just a nickname', 'Clone saved the URL under the name origin. Remote branches show up as origin/<name>.', ['@4'], {
      origin: origin('9c1e4b2'),
      local: loc('9c1e4b2', '9c1e4b2', { remotes: { origin: URL } }),
    }),
    step('A teammate pushes', 'Sam pushes e81b3f0 to the server. Your laptop knows nothing about it yet.', ['@1'], {
      origin: origin('e81b3f0'),
      local: loc('9c1e4b2', '9c1e4b2'),
    }, { file: 'sam.sh' }),
    step('Fetch: download, change nothing', 'git fetch brings the new commit and moves origin/main. Your main and your files stay exactly as they were.', ['@5-6'], {
      origin: origin('e81b3f0'),
      local: loc('9c1e4b2', 'e81b3f0', { behind: 1 }),
    }),
    step('Pull = fetch + merge', 'git pull fetches, then merges origin/main into main. Here that is a fast-forward.', ['@7'], {
      origin: origin('e81b3f0'),
      local: loc('e81b3f0', 'e81b3f0', { behind: 0 }),
    }, { color: C.green }),
    step('Commit locally', 'Your new commit exists only on your laptop. Git says you are 1 commit ahead of origin/main.', ['@8-9'], {
      origin: origin('e81b3f0'),
      local: loc('3fa7c21', 'e81b3f0', { ahead: 1 }),
    }),
    step('Push it', 'git push uploads the commit and moves main on the server. origin/main catches up too.', ['@10'], {
      origin: origin('3fa7c21'),
      local: loc('3fa7c21', '3fa7c21', { ahead: 0 }),
    }, { color: C.green }),
  ]
  return { steps, file: 'terminal.sh', code: CODE, extraFiles: [{ name: 'sam.sh', code: SAM, lang: 'sh' }] }
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local: lc, t } = f
  const p = ph(lc, 0.06, 0.45)
  const recv = ph(lc, 0.38, 0.62)
  const send = ph(lc, 0.06, 0.3)

  const cloudGlow = s === 2 ? ph(lc, 0.1, 0.3) : s === 3 || s === 7 ? Math.sin(Math.PI * seg(lc, 0.2, 0.7)) : 0
  cloud(ctx, 470, 92, 440, 150, { glow: cloudGlow })
  text(ctx, 'origin', 278, 96, { size: 15, weight: 700, fam: 'head', align: 'center', color: s === 2 ? C.redHover : C.text })
  text(ctx, URL, 470, 166, { size: 11, fam: 'mono', align: 'center', color: s === 2 ? C.soft : C.dim })

  box(ctx, 200, 186, 540, 136, { fill: rgba(C.surface1, 0.94), stroke: C.line, r: 14 })
  text(ctx, 'your laptop', 216, 205, { size: 14, weight: 700, fam: 'head' })
  text(ctx, '~/shop', 216, 223, { size: 10.5, fam: 'mono', color: C.muted })
  if (s === 0) text(ctx, 'no copy yet', 470, 270, { size: 12, color: C.dim, align: 'center' })

  fade(ctx, s === 3 ? ph(lc, 0, 0.15) : s > 3 ? 1 : 0, () => person(ctx, 806, 88, 'Sam', { t, active: s === 3 ? 1 - ph(lc, 0.4, 0.7) : 0 }))

  const rs = sceneAt(R, s)
  const rp = s === 3 ? recv : s === 7 ? recv : p
  drawGraph(ctx, s === 0 ? EMPTY : rs.prev, rs.cur, rp, { t })

  const ls = sceneAt(L, s)
  const lp = s === 1 || s === 4 ? recv : p
  drawGraph(ctx, s === 0 ? null : ls.prev, ls.cur, lp, { t })

  if (s === 1) {
    for (let i = 0; i < 3; i++) {
      const u = clamp((lc - 0.06 - i * 0.07) / 0.3)
      if (u <= 0 || u >= 1) continue
      const q = along(rx(i), RY + 14, lx(i), LY - 14, u, 0)
      packet(ctx, q.x, q.y, HASH[i], t)
    }
  }
  if (s === 3 && send > 0 && send < 1) {
    const q = along(784, 92, rx(3), RY, send, 18)
    packet(ctx, q.x, q.y, HASH[3], t)
  }
  if (s === 4 && lc > 0.04 && lc < 0.42) {
    const q = along(rx(3), RY + 14, lx(3), LY - 14, seg(lc, 0.06, 0.38), 0)
    packet(ctx, q.x, q.y, HASH[3], t)
  }
  if (s === 7 && send > 0 && send < 1) {
    const q = along(lx(4), LY - 14, rx(4), RY + 14, send, 0)
    packet(ctx, q.x, q.y, HASH[4], t)
  }
  if (s === 6) {
    fade(ctx, ph(lc, 0.3, 0.5), () => {
      box(ctx, 590, 196, 136, 24, { fill: rgba(C.amber, 0.1), stroke: rgba(C.amber, 0.5), r: 12 })
      text(ctx, 'ahead of origin by 1', 658, 208.5, { size: 10.5, weight: 600, color: C.amber, align: 'center' })
    })
  }
  if (s === 4) {
    fade(ctx, ph(lc, 0.5, 0.7), () => {
      box(ctx, 590, 196, 136, 24, { fill: rgba(C.soft, 0.08), stroke: rgba(C.soft, 0.4), r: 12 })
      text(ctx, 'main is behind by 1', 658, 208.5, { size: 10.5, weight: 600, color: C.soft, align: 'center' })
    })
  }

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, lc, { t, title: term.title })
}

export const remotes: Lesson = {
  id: 'remotes',
  num: '08',
  nav: 'Remotes',
  group: 'Collaboration',
  title: 'Remotes',
  lead: 'A remote is another copy of the repository. You sync with it explicitly: fetch to look, pull to integrate, push to share.',
  blurb: 'Clone, fetch versus pull, push, and why origin/main and main can point at different commits.',
  ideas: [
    { title: 'origin', text: 'The default name clone gives the remote you copied from. It is just a nickname for a URL.' },
    { title: 'origin/main', text: 'A remote-tracking branch: your last known position of main on origin. Only fetch moves it.' },
    { title: 'fetch is safe', text: 'It downloads new commits but never touches your branches or files.' },
    { title: 'pull = fetch + merge', text: 'Use git pull --rebase to replay your local commits instead of merging.' },
    { title: 'push shares commits', text: 'Push is rejected if the remote has commits you do not have. Fetch or pull first.' },
  ],
  build,
  Canvas: makeCanvas(draw),
}
