import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { box, fade, lerp, ph, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, sceneAt } from '../canvas/graph'
import type { GRef, GScene } from '../canvas/graph'
import { N, T, dim, hi, step } from './kit'
import type { Term } from './kit'

const CODE = `git log --oneline
git tag v1.0.0-rc.1 c41e9a7
git tag -a v1.0.0 -m "First stable release"
git cat-file -t v1.0.0
git cat-file -t v1.0.0-rc.1
git tag --list
git commit -am "Fix crash on empty cart"
git tag -a v1.0.1 -m "Fix crash on empty cart"
git commit -am "Add wishlist"
git tag -a v1.1.0 -m "Add wishlist"
git push origin --tags`

const Y = 196
const HS = ['a1f3c9e', '5d02a7f', 'c41e9a7', '7b3d2f0', '2e9c4a1', '91d5b3e']
const nd = (i: number) => N('n' + i, 110 + i * 110, Y, HS[i], i ? ['n' + (i - 1)] : [])
const tag = (name: string, i: number): GRef => ({ name, at: 'n' + i, kind: 'tag' })

const sc = (n: number, tags: GRef[]): GScene => ({
  nodes: [...Array(n).keys()].map(nd),
  refs: [...tags, { name: 'main', at: 'n' + (n - 1) }],
  head: 'main',
})
const RC = tag('v1.0.0-rc.1', 2)
const V100 = tag('v1.0.0', 3)
const V101 = tag('v1.0.1', 4)
const V110 = tag('v1.1.0', 5)
const SC: GScene[] = [sc(4, []), sc(4, [RC]), sc(4, [RC, V100]), sc(4, [RC, V100]), sc(4, [RC, V100]), sc(5, [RC, V100, V101]), sc(6, [RC, V100, V101, V110]), sc(6, [RC, V100, V101, V110])]
const VERS = ['', '', '', '', '1.0.0', '1.0.1', '1.1.0', '1.1.0']

const TERMS: Term[] = [
  T('git log --oneline', hi('7b3d2f0 (HEAD -> main) Polish checkout'), 'c41e9a7 Add payments', '5d02a7f Add cart', 'a1f3c9e Initial commit'),
  T('git tag v1.0.0-rc.1 c41e9a7', dim('(no output: a name pointing straight at c41e9a7)')),
  T('git tag -a v1.0.0 -m "First stable release"', dim('(no output: a tag object with tagger, date and message)')),
  T('git cat-file -t v1.0.0', hi('tag'), { s: '$ git cat-file -t v1.0.0-rc.1', c: C.text }, hi('commit')),
  T('git tag --list', 'v1.0.0', 'v1.0.0-rc.1'),
  T('git tag -a v1.0.1 -m "Fix crash on empty cart"', dim('(patch release: bug fix only)')),
  T('git tag -a v1.1.0 -m "Add wishlist"', dim('(minor release: new feature, nothing broken)')),
  T('git push origin --tags', 'To github.com:acme/shop.git', ' * [new tag]         v1.0.0 -> v1.0.0', ' * [new tag]         v1.0.0-rc.1 -> v1.0.0-rc.1', ' * [new tag]         v1.0.1 -> v1.0.1', ' * [new tag]         v1.1.0 -> v1.1.0'),
]

function build(): Built {
  const rc = { 'v1.0.0-rc.1': { type: 'lightweight', commit: 'c41e9a7' } }
  const v100 = { 'v1.0.0': { type: 'annotated', object: '3f9a1c7', commit: '7b3d2f0', message: 'First stable release' } }
  const v101 = { 'v1.0.1': { type: 'annotated', commit: '2e9c4a1' } }
  const v110 = { 'v1.1.0': { type: 'annotated', commit: '91d5b3e' } }
  const steps = [
    step('Ready to ship', 'main is at 7b3d2f0 and the team wants to mark it as a release.', ['@1'], { HEAD: 'main', branches: { main: '7b3d2f0' }, tags: {} }),
    step('A lightweight tag', 'Just a name that points at a commit, like a branch that never moves. Good for private markers.', ['@2'], {
      HEAD: 'main',
      tags: rc,
    }),
    step('An annotated tag', '-a creates a real tag object with tagger, date and message. Use these for releases.', ['@3'], {
      HEAD: 'main',
      tags: { ...rc, ...v100 },
    }, { color: C.green }),
    step('Two kinds, two object types', 'The annotated tag resolves to a tag object; the lightweight one points directly at a commit.', ['@4-5'], {
      'v1.0.0': 'tag',
      'v1.0.0-rc.1': 'commit',
    }),
    step('Semantic versioning', 'MAJOR.MINOR.PATCH: breaking changes, new features, bug fixes.', ['@6'], {
      version: '1.0.0',
      scheme: { MAJOR: 'breaking changes', MINOR: 'new features', PATCH: 'bug fixes' },
    }),
    step('A patch release', 'A bug fix bumps PATCH: 1.0.0 becomes 1.0.1.', ['@7-8'], {
      HEAD: 'main',
      branches: { main: '2e9c4a1' },
      tags: { ...rc, ...v100, ...v101 },
    }),
    step('A minor release', 'A new feature bumps MINOR and resets PATCH: 1.1.0.', ['@9-10'], {
      HEAD: 'main',
      branches: { main: '91d5b3e' },
      tags: { ...rc, ...v100, ...v101, ...v110 },
    }),
    step('Share the tags', 'git push does not send tags by default. Push them explicitly.', ['@11'], {
      origin: { tags: ['v1.0.0', 'v1.0.0-rc.1', 'v1.0.1', 'v1.1.0'] },
    }, { color: C.green }),
  ]
  return { steps, file: 'terminal.sh', code: CODE }
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local: lc, t } = f
  const p = ph(lc, 0.06, 0.45)
  const { prev, cur } = sceneAt(SC, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t })

  const lx = 20
  const ly = 246
  box(ctx, lx, ly, 410, 76, { fill: rgba(C.surface1, 0.94), stroke: s >= 4 ? rgba(C.red, 0.35) : C.line, r: 12 })
  if (s < 4) text(ctx, 'Version numbers appear here', lx + 205, ly + 38, { size: 12, color: C.dim, align: 'center' })
  else {
    const v = VERS[s].split('.')
    const pv = (VERS[s - 1] || VERS[s]).split('.')
    const labels = ['MAJOR', 'MINOR', 'PATCH']
    const subs = ['breaking', 'features', 'fixes']
    fade(ctx, s === 4 ? ph(lc, 0.1, 0.3) : 1, () => {
      for (let i = 0; i < 3; i++) {
        const cx = lx + 70 + i * 135
        const changed = v[i] !== pv[i]
        const k = changed ? p : 1
        const col = changed ? C.redHover : C.text
        text(ctx, changed && k < 0.5 ? pv[i] : v[i], cx, ly + 28 - (changed ? Math.sin(Math.PI * k) * 6 : 0), { size: 26, weight: 700, fam: 'head', color: col, align: 'center' })
        if (i < 2) text(ctx, '.', cx + 67, ly + 28, { size: 26, weight: 700, fam: 'head', color: C.dim, align: 'center' })
        text(ctx, labels[i] + ' · ' + subs[i], cx, ly + 58, { size: 10.5, weight: 600, color: changed ? C.redHover : C.muted, align: 'center' })
      }
    })
  }

  const rx = 446
  box(ctx, rx, ly, 414, 76, { fill: rgba(C.surface1, 0.94), stroke: C.line, r: 12 })
  if (s < 1) text(ctx, 'Tags and what they point to', rx + 207, ly + 38, { size: 12, color: C.dim, align: 'center' })
  if (s >= 1) {
    fade(ctx, s === 1 ? ph(lc, 0.3, 0.5) : 1, () => {
      text(ctx, 'v1.0.0-rc.1', rx + 14, ly + 24, { size: 11.5, weight: 700, fam: 'mono' })
      text(ctx, 'lightweight → commit c41e9a7', rx + 110, ly + 24, { size: 11.5, fam: 'mono', color: s === 3 ? C.text : C.soft })
    })
  }
  if (s >= 2) {
    fade(ctx, s === 2 ? ph(lc, 0.3, 0.5) : 1, () => {
      text(ctx, 'v1.0.0', rx + 14, ly + 52, { size: 11.5, weight: 700, fam: 'mono' })
      text(ctx, 'annotated → tag 3f9a1c7 → 7b3d2f0', rx + 110, ly + 52, { size: 11.5, fam: 'mono', color: s === 3 ? C.redHover : C.soft })
    })
  }
  if (s === 7) {
    const u = ph(lc, 0.2, 0.6)
    fade(ctx, Math.sin(Math.PI * u), () => {
      text(ctx, 'pushing tags to origin', lerp(440, 520, u), 120 - u * 40, { size: 12, weight: 700, fam: 'mono', color: C.green, align: 'center' })
    })
  }

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, lc, { t })
}

export const tags: Lesson = {
  id: 'tags',
  num: '13',
  nav: 'Tags and releases',
  group: 'Power tools',
  title: 'Tags and releases',
  lead: 'Tags are fixed names for important commits. Annotated tags carry a message and author, perfect for releases.',
  blurb: 'Lightweight versus annotated tags, semantic versioning, and pushing release tags.',
  ideas: [
    { title: 'Tags do not move', text: 'Unlike a branch, a tag keeps pointing at the same commit forever.' },
    { title: 'Lightweight', text: 'Just a ref in refs/tags. Quick bookmarks for yourself.' },
    { title: 'Annotated', text: 'git tag -a creates a tag object with tagger, date and message. Use for releases.' },
    { title: 'SemVer', text: 'MAJOR for breaking changes, MINOR for features, PATCH for fixes.' },
    { title: 'Push explicitly', text: 'git push origin v1.0.0 or --tags. Plain git push leaves tags behind.' },
  ],
  build,
  Canvas: makeCanvas(draw),
}
