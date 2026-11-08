import { C } from '../theme'
import type { Built, Lesson, Opts } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { badge, box, check, fade, ph, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, memo, sceneAt } from '../canvas/graph'
import type { GNode, GRef, GScene } from '../canvas/graph'
import { N, T, dim, hi, ok, optKey, step } from './kit'
import type { Term } from './kit'

interface Flow {
  built: Built
  scenes: GScene[]
  terms: Term[]
  title: string
  rules: string[]
  ruleAt: number[]
  best: string
  marks: (s: number) => { x: number; y: number; label: string; color: string }[]
  checks: string[]
}

function github(): Flow {
  const M = 236
  const F = 126
  const m = (id: string, x: number, h: string, p: string[] = []) => N(id, x, M, h, p, { side: 'down' })
  const m1 = m('m1', 130, 'a1f3c9e')
  const m2 = m('m2', 220, '4c6d2e8', ['m1'])
  const m3 = m('m3', 310, '9e1b7a4', ['m2'])
  const f1 = N('f1', 400, F, '5f2c8d1', ['m3'], { color: C.soft })
  const f2 = N('f2', 490, F, 'b83e6c0', ['f1'], { color: C.soft })
  const mg = m('mg', 545, 'd07a9f3', ['m3', 'f2'])
  const lanes = [
    { y: F, name: 'add-search' },
    { y: M, name: 'main', color: C.redHover },
  ]
  const base = { lanes, laneW: 560 }
  const r = (main: string, br?: string): GRef[] => [{ name: 'main', at: main }, ...(br ? [{ name: 'add-search', at: br }] : [])]
  const scenes: GScene[] = [
    { ...base, nodes: [m1, m2, m3], refs: r('m3'), head: 'main' },
    { ...base, nodes: [m1, m2, m3], refs: r('m3', 'm3'), head: 'add-search' },
    { ...base, nodes: [m1, m2, m3, f1, f2], refs: r('m3', 'f2'), head: 'add-search' },
    { ...base, nodes: [m1, m2, m3, f1, { ...f2, ring: C.amber }], refs: r('m3', 'f2'), head: 'add-search', noGlow: true },
    { ...base, nodes: [m1, m2, m3, f1, f2, mg], refs: r('mg'), head: 'main', hot: ['m3>mg', 'f2>mg'] },
    { ...base, nodes: [m1, m2, m3, f1, f2, mg], refs: r('mg'), head: 'main' },
  ]
  const code = `git switch main
git pull
git switch -c add-search
git commit -am "Add search box"
git push -u origin add-search
gh pr create --fill
gh pr merge 12 --merge --delete-branch
git pull`
  const steps = [
    step('main is always deployable', 'Whatever is on main can go to production at any moment.', ['@1-2'], { HEAD: 'main', branches: { main: '9e1b7a4' }, deployed: '9e1b7a4' }),
    step('A branch for every change', 'Any change, big or small, starts as a descriptively named branch off main.', ['@3'], {
      HEAD: 'add-search',
      branches: { main: '9e1b7a4', 'add-search': '9e1b7a4' },
    }),
    step('Commit and push early', 'Push the branch often: it backs up your work and lets others see it.', ['@4-5'], {
      HEAD: 'add-search',
      branches: { main: '9e1b7a4', 'add-search': 'b83e6c0' },
      origin: { 'add-search': 'b83e6c0' },
    }),
    step('Open a pull request', 'The PR is where review and automated checks happen before anything touches main.', ['@6'], {
      pullRequest: { number: 12, head: 'add-search', base: 'main', state: 'open' },
    }, { color: C.amber }),
    step('Merge after review', 'Once approved and green, the branch is merged and deleted.', ['@7'], {
      HEAD: 'main',
      branches: { main: 'd07a9f3' },
      pullRequest: { number: 12, state: 'merged' },
    }, { color: C.green }),
    step('Deploy main', 'main moved, so it ships. Small branches mean small, frequent, low-risk deploys.', ['@8'], {
      HEAD: 'main',
      branches: { main: 'd07a9f3' },
      deployed: 'd07a9f3',
    }, { color: C.green }),
  ]
  const terms: Term[] = [
    T('git pull', 'Already up to date.'),
    T('git switch -c add-search', "Switched to a new branch 'add-search'"),
    T('git push -u origin add-search', ok(' * [new branch]      add-search -> add-search'), "branch 'add-search' set up to track 'origin/add-search'."),
    T('gh pr create --fill', 'Creating pull request for add-search into main in acme/shop', '', hi('https://github.com/acme/shop/pull/12')),
    T('gh pr merge 12 --merge --delete-branch', ok('✓ Merged pull request #12 (Add search box)'), ok('✓ Deleted local branch add-search and switched to branch main'), ok('✓ Deleted remote branch add-search')),
    T('git pull', 'Updating 9e1b7a4..d07a9f3', ok('Fast-forward'), dim('(CI deploys d07a9f3 to production)')),
  ]
  return {
    built: { steps, file: 'terminal.sh', code },
    scenes,
    terms,
    title: 'GitHub flow',
    rules: ['main is always deployable', 'Branch off main for every change', 'Open a PR, get it reviewed', 'Merge, then deploy right away'],
    ruleAt: [0, 1, 1, 2, 3, 3],
    best: 'Web apps shipped continuously',
    marks: (s) => {
      const out = []
      if (s === 3) out.push({ x: 490, y: 172, label: 'PR #12', color: C.amber })
      out.push({ x: s >= 5 ? 545 : 310, y: 186, label: 'live', color: C.green })
      return out
    },
    checks: [],
  }
}

function gitflow(): Flow {
  const Y = { main: 52, hotfix: 102, release: 152, develop: 212, feature: 270 }
  const o = { r: 9, hashPos: 'none' as const }
  const n = (id: string, x: number, lane: keyof typeof Y, p: string[], color?: string): GNode =>
    N(id, x, Y[lane], id, p, { ...o, color: color ?? (lane === 'main' ? C.red : lane === 'develop' ? C.soft : C.muted) })
  const m1 = n('m1', 110, 'main', [])
  const d1 = n('d1', 150, 'develop', ['m1'])
  const d2 = n('d2', 200, 'develop', ['d1'])
  const f1 = n('f1', 245, 'feature', ['d2'])
  const f2 = n('f2', 290, 'feature', ['f1'])
  const d3 = n('d3', 335, 'develop', ['d2', 'f2'])
  const r1 = n('r1', 380, 'release', ['d3'])
  const m2 = n('m2', 425, 'main', ['m1', 'r1'])
  const d4 = n('d4', 455, 'develop', ['d3', 'r1'])
  const h1 = n('h1', 485, 'hotfix', ['m2'])
  const m3 = n('m3', 530, 'main', ['m2', 'h1'])
  const d5 = n('d5', 565, 'develop', ['d4', 'h1'])
  const lanes = [
    { y: Y.main, name: 'main', color: C.redHover },
    { y: Y.hotfix, name: 'hotfix/*' },
    { y: Y.release, name: 'release/*' },
    { y: Y.develop, name: 'develop', color: C.text },
    { y: Y.feature, name: 'feature/*' },
  ]
  const tags = (k: number): GRef[] =>
    [
      { name: 'v1.1.0', at: 'm1', kind: 'tag' as const },
      { name: 'v1.2.0', at: 'm2', kind: 'tag' as const },
      { name: 'v1.2.1', at: 'm3', kind: 'tag' as const },
    ].slice(0, k)
  const base = { lanes, laneW: 560, noGlow: false }
  const scenes: GScene[] = [
    { ...base, nodes: [m1, d1, d2], refs: tags(1) },
    { ...base, nodes: [m1, d1, d2, f1, f2], refs: tags(1) },
    { ...base, nodes: [m1, d1, d2, f1, f2, d3], refs: tags(1), hot: ['f2>d3'] },
    { ...base, nodes: [m1, d1, d2, f1, f2, d3, r1], refs: tags(1) },
    { ...base, nodes: [m1, d1, d2, f1, f2, d3, r1, m2], refs: tags(2), hot: ['r1>m2'] },
    { ...base, nodes: [m1, d1, d2, f1, f2, d3, r1, m2, d4], refs: tags(2), hot: ['r1>d4'] },
    { ...base, nodes: [m1, d1, d2, f1, f2, d3, r1, m2, d4, h1, m3, d5], refs: tags(3), hot: ['h1>m3', 'h1>d5'] },
  ]
  const code = `git branch
git switch -c feature/login develop
git commit -am "Add login form"
git switch develop
git merge --no-ff --no-edit feature/login
git switch -c release/1.2.0 develop
git commit -am "Bump version to 1.2.0"
git switch main
git merge --no-ff --no-edit release/1.2.0
git tag -a v1.2.0 -m "Release 1.2.0"
git switch develop
git merge --no-ff --no-edit release/1.2.0
git switch -c hotfix/1.2.1 main
git commit -am "Fix checkout crash"
git switch main
git merge --no-ff --no-edit hotfix/1.2.1
git tag -a v1.2.1 -m "Release 1.2.1"
git switch develop
git merge --no-ff --no-edit hotfix/1.2.1`
  const steps = [
    step('Two long-lived branches', 'main holds released versions only; develop is where finished work accumulates.', ['@1'], { branches: ['main', 'develop'], latestRelease: 'v1.1.0' }),
    step('Features start from develop', 'Each feature gets its own branch off develop and never touches main.', ['@2-3'], { HEAD: 'feature/login', base: 'develop' }),
    step('Finish the feature', 'Merge it back into develop with --no-ff so the feature stays visible as a group.', ['@4-5'], { HEAD: 'develop', merged: ['feature/login'] }),
    step('Cut a release branch', 'Freeze features: only version bumps and fixes go onto release/1.2.0.', ['@6-7'], { HEAD: 'release/1.2.0', version: '1.2.0' }, { color: C.amber }),
    step('Release: merge to main and tag', 'main gets exactly what was released, marked with an annotated tag.', ['@8-10'], {
      HEAD: 'main',
      tags: ['v1.1.0', 'v1.2.0'],
    }, { color: C.green }),
    step('Merge the release back', 'Fixes made during the release must reach develop too.', ['@11-12'], { HEAD: 'develop', merged: ['feature/login', 'release/1.2.0'] }),
    step('Hotfix straight from main', 'An urgent fix branches from main, then merges into both main (tagged v1.2.1) and develop.', ['@13-19'], {
      HEAD: 'develop',
      tags: ['v1.1.0', 'v1.2.0', 'v1.2.1'],
    }, { color: C.amber }),
  ]
  const terms: Term[] = [
    T('git branch', hi('* develop'), '  main'),
    T('git switch -c feature/login develop', "Switched to a new branch 'feature/login'"),
    T('git merge --no-ff --no-edit feature/login', ok("Merge made by the 'ort' strategy.")),
    T('git switch -c release/1.2.0 develop', "Switched to a new branch 'release/1.2.0'"),
    T('git tag -a v1.2.0 -m "Release 1.2.0"', dim('(no output: tag v1.2.0 created on main)')),
    T('git merge --no-ff --no-edit release/1.2.0', ok("Merge made by the 'ort' strategy.")),
    T('git merge --no-ff --no-edit hotfix/1.2.1', ok("Merge made by the 'ort' strategy."), dim('(v1.2.1 is on main, the fix is on develop)')),
  ]
  return {
    built: { steps, file: 'terminal.sh', code },
    scenes,
    terms,
    title: 'Git flow',
    rules: ['main = released versions only', 'develop collects finished features', 'release/* stabilises a version', 'hotfix/* patches main directly'],
    ruleAt: [0, 1, 1, 2, 2, 2, 3],
    best: 'Versioned releases, several supported',
    marks: () => [],
    checks: [],
  }
}

function trunk(): Flow {
  const M = 236
  const S = 130
  const t = (id: string, x: number, h: string, p: string[]) => N(id, x, M, h, p, { side: 'down' })
  const t1 = t('t1', 110, 'a1f3c9e', [])
  const t2 = t('t2', 170, '2c9e4b7', ['t1'])
  const t3 = t('t3', 230, '6d1a8f3', ['t2'])
  const t4 = t('t4', 290, 'c47b2e9', ['t3'])
  const t5 = t('t5', 350, '8e3f6a1', ['t4'])
  const s1 = N('s1', 410, S, '0b5d9c2', ['t5'], { color: C.soft })
  const t6 = t('t6', 460, 'f29a7c4', ['t5'])
  const t7 = t('t7', 520, '3a8e1d6', ['t6'])
  const lanes = [
    { y: S, name: 'short-lived' },
    { y: M, name: 'main', color: C.redHover },
  ]
  const base = { lanes, laneW: 560 }
  const r = (main: string, br?: string, tag = false): GRef[] => [
    ...(tag ? [{ name: 'v2.4.0', at: main, kind: 'tag' as const }] : []),
    { name: 'main', at: main },
    ...(br ? [{ name: 'tweak-footer', at: br }] : []),
  ]
  const four = [t1, t2, t3, t4]
  const scenes: GScene[] = [
    { ...base, nodes: four, refs: r('t4'), head: 'main' },
    { ...base, nodes: [...four, t5], refs: r('t5'), head: 'main' },
    { ...base, nodes: [...four, t5, s1], refs: r('t5', 's1'), head: 'tweak-footer' },
    { ...base, nodes: [...four, t5, { ...s1, ghost: true }, t6], refs: r('t6'), head: 'main' },
    { ...base, nodes: [...four, t5, t6, t7], refs: r('t7'), head: 'main' },
    { ...base, nodes: [...four, t5, t6, t7], refs: r('t7', undefined, true), head: 'main' },
  ]
  const code = `git pull --rebase
git commit -am "Tweak header spacing"
git push origin main
git switch -c tweak-footer
git commit -am "Tighten footer"
gh pr merge --squash --delete-branch
git commit -am "Add new checkout behind flag"
git push origin main
git tag v2.4.0
git push origin v2.4.0`
  const steps = [
    step('One trunk', 'Everyone integrates into main, in small pieces, at least daily.', [], { HEAD: 'main', branches: { main: 'c47b2e9' }, ci: 'green' }),
    step('Small commits, straight to main', 'Rebase onto the latest trunk, commit something small, push. CI checks every commit.', ['@1-3'], {
      HEAD: 'main',
      branches: { main: '8e3f6a1' },
      ci: 'green',
    }),
    step('Branches live for hours', 'If you want review, use a tiny branch that merges the same day.', ['@4-5'], {
      HEAD: 'tweak-footer',
      branches: { main: '8e3f6a1', 'tweak-footer': '0b5d9c2' },
    }),
    step('Squash it in', 'The branch lands as one commit on main and is deleted. Nothing long-lived to drift.', ['@6'], {
      HEAD: 'main',
      branches: { main: 'f29a7c4' },
    }, { color: C.green }),
    step('Hide unfinished work behind flags', 'Half-built features ship switched off, so main stays releasable.', ['@7-8'], {
      HEAD: 'main',
      branches: { main: '3a8e1d6' },
      flags: { new_checkout: false },
    }, { color: C.amber }),
    step('Release from the trunk', 'Any green commit can be tagged and released.', ['@9-10'], {
      HEAD: 'main',
      tags: { 'v2.4.0': '3a8e1d6' },
    }, { color: C.green }),
  ]
  const terms: Term[] = [
    T('git log --oneline -3', hi('c47b2e9 (HEAD -> main) Cache prices'), '6d1a8f3 Add search', '2c9e4b7 Add cart'),
    T('git push origin main', 'To github.com:acme/shop.git', ok('   c47b2e9..8e3f6a1  main -> main')),
    T('git commit -am "Tighten footer"', hi('[tweak-footer 0b5d9c2] Tighten footer'), ' 1 file changed, 2 insertions(+), 2 deletions(-)'),
    T('gh pr merge --squash --delete-branch', ok('✓ Squashed and merged pull request #31 (Tighten footer)'), ok('✓ Deleted local branch tweak-footer and switched to branch main'), ok('✓ Deleted remote branch tweak-footer')),
    T('git push origin main', 'To github.com:acme/shop.git', ok('   f29a7c4..3a8e1d6  main -> main'), dim('(new_checkout flag is off in production)')),
    T('git push origin v2.4.0', 'To github.com:acme/shop.git', ok(' * [new tag]         v2.4.0 -> v2.4.0')),
  ]
  return {
    built: { steps, file: 'terminal.sh', code },
    scenes,
    terms,
    title: 'Trunk-based',
    rules: ['Integrate into main at least daily', 'Branches live hours, not weeks', 'Flags hide unfinished work', 'CI keeps main green, always'],
    ruleAt: [0, 0, 1, 1, 2, 3],
    best: 'Teams with strong tests and CI',
    marks: (s) => (s >= 4 ? [{ x: 520, y: 112, label: 'new_checkout: off', color: C.amber }] : []),
    checks: ['t1', 't2', 't3', 't4', 't5', 't6', 't7'],
  }
}

function model(o: Opts): Flow {
  if (o.flow === 'gitflow') return gitflow()
  if (o.flow === 'trunk') return trunk()
  return github()
}

const get = memo(model, optKey)

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; opts: Opts; t: number }) {
  const m = get(f.opts)
  const s = f.step
  const t = f.t
  const p = ph(f.local, 0.06, 0.45)
  const { prev, cur } = sceneAt(m.scenes, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t })

  const ids = new Set(cur.nodes.filter((n) => !n.ghost).map((n) => n.id))
  m.checks.forEach((id) => {
    const n = cur.nodes.find((q) => q.id === id)
    if (!n || !ids.has(id)) return
    const fresh = !prev?.nodes.some((q) => q.id === id)
    fade(ctx, fresh ? ph(f.local, 0.4, 0.6) : 1, () => check(ctx, n.x + 17, n.y + 12, 9))
  })
  m.marks(s).forEach((mk) => {
    const was = m.marks(Math.max(0, s - 1)).some((q) => q.label === mk.label && q.x === mk.x)
    fade(ctx, was && s > 0 ? 1 : ph(f.local, 0.3, 0.5), () => badge(ctx, mk.x, mk.y, mk.label, mk.color))
  })

  const x = 596
  const y = 16
  const w = 264
  box(ctx, x, y, w, 302, { fill: rgba(C.surface1, 0.95), stroke: C.line, r: 14 })
  text(ctx, m.title, x + 16, y + 26, { size: 16, weight: 700, fam: 'head' })
  text(ctx, 'the rules', x + 16, y + 46, { size: 10.5, fam: 'mono', color: C.muted })
  const active = m.ruleAt[Math.min(s, m.ruleAt.length - 1)]
  m.rules.forEach((r, i) => {
    const ry = y + 66 + i * 46
    const on = i === active
    box(ctx, x + 12, ry, w - 24, 38, { fill: on ? rgba(C.red, 0.14) : C.surface2, stroke: on ? C.redHover : C.line, r: 9 })
    text(ctx, String(i + 1), x + 28, ry + 19.5, { size: 12, weight: 700, fam: 'mono', color: on ? C.redHover : C.dim, align: 'center' })
    text(ctx, r, x + 42, ry + 19.5, { size: 12, weight: on ? 600 : 500, color: on ? C.text : C.soft, maxW: w - 62 })
  })
  text(ctx, 'Best for', x + 16, y + 262, { size: 10.5, weight: 700, color: C.muted })
  text(ctx, m.best, x + 16, y + 282, { size: 12, color: C.text, maxW: w - 32 })

  const term = m.terms[Math.min(s, m.terms.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, f.local, { t })
}

export const workflows: Lesson = {
  id: 'workflows',
  num: '17',
  nav: 'Workflows',
  group: 'Under the hood',
  title: 'Workflows',
  lead: 'A workflow is a team agreement about which branches exist and how work flows into main.',
  blurb: 'GitHub flow, Git flow and trunk-based development drawn as living commit graphs.',
  ideas: [
    { title: 'GitHub flow', text: 'One main branch plus short topic branches merged through pull requests, deployed right away.' },
    { title: 'Git flow', text: 'main for releases, develop for integration, plus feature, release and hotfix branches.' },
    { title: 'Trunk-based', text: 'Everyone integrates into main daily; feature flags hide unfinished work.' },
    { title: 'Pick by release style', text: 'Continuous deploys favour simple flows; versioned products may need release branches.' },
    { title: 'Same Git underneath', text: 'All three use the same commands. Only the conventions differ.' },
  ],
  options: [
    {
      key: 'flow',
      label: 'Workflow',
      type: 'radio',
      choices: [
        { value: 'github', label: 'GitHub flow' },
        { value: 'gitflow', label: 'Git flow' },
        { value: 'trunk', label: 'Trunk' },
      ],
    },
  ],
  defaults: { flow: 'github' },
  build: (o) => get(o).built,
  Canvas: makeCanvas(draw),
}

