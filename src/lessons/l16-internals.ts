import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { arrow, box, fade, ph, pulse, rgba, terminal, text } from '../canvas/draw'
import { T, dim, hi, step } from './kit'
import type { Term } from './kit'

const CODE = `git init -b main demo
cd demo
echo "hello" > hello.txt
git add hello.txt
git hash-object hello.txt
git commit -m "Add hello"
git cat-file -p HEAD
git cat-file -p HEAD^{tree}
cat .git/HEAD
cat .git/refs/heads/main
find .git/objects -type f`

const BLOB = 'ce013625030ba8dba906f756967f9e9ca394464a'
const TREE = 'aaa96ced2d9a1c8e72c56b253a0e2fe78393feb7'
const COMMIT = '3b18e512dba79e4c8300dd08aeb37f8e728b8dad'

const TERMS: Term[] = [
  T('git init -b main demo', 'Initialized empty Git repository in /home/you/demo/.git/'),
  T('git add hello.txt', dim('(no output: the content is stored as a blob object)')),
  T('git hash-object hello.txt', hi(BLOB)),
  T('git commit -m "Add hello"', hi('[main (root-commit) 3b18e51] Add hello'), ' 1 file changed, 1 insertion(+)', ' create mode 100644 hello.txt'),
  T('git cat-file -p HEAD', 'tree ' + TREE, 'author You <you@example.com> 1741082400 +0100', 'committer You <you@example.com> 1741082400 +0100', '', hi('Add hello')),
  T('git cat-file -p HEAD^{tree}', hi('100644 blob ' + BLOB + '    hello.txt')),
  T('cat .git/HEAD', hi('ref: refs/heads/main'), { s: '$ cat .git/refs/heads/main', c: C.text }, hi(COMMIT)),
  T('find .git/objects -type f', '.git/objects/3b/' + COMMIT.slice(2), '.git/objects/aa/' + TREE.slice(2), '.git/objects/ce/' + BLOB.slice(2)),
]

function build(): Built {
  const steps = [
    step('Inside .git', 'git init creates the .git folder: HEAD, config, refs and an empty object store.', ['@1-2'], {
      HEAD: 'ref: refs/heads/main',
      'refs/heads/main': null,
      objects: {},
    }),
    step('Content becomes a blob', 'git add compresses the file content into a blob object, named by its hash. The filename is not stored here.', ['@3-4'], {
      objects: { ce01362: { type: 'blob', size: 6 } },
      index: { 'hello.txt': 'ce01362' },
    }),
    step('Same content, same hash', 'The ID is SHA-1 of a header plus the bytes: "blob 6\\0hello\\n". Anyone hashing "hello" gets ce01362.', ['@5'], {
      hashedBytes: ['header: blob 6', 'separator: NUL byte', 'content: hello + newline'],
      result: BLOB,
    }, { color: C.green }),
    step('Commit writes a tree and a commit', 'The tree maps names to blobs; the commit points to the tree and records author and message.', ['@6'], {
      objects: {
        '3b18e51': { type: 'commit', tree: 'aaa96ce' },
        aaa96ce: { type: 'tree', entries: ['100644 blob ce01362 hello.txt'] },
        ce01362: { type: 'blob', size: 6 },
      },
      'refs/heads/main': '3b18e51',
    }),
    step('Read the commit object', 'A commit is a small text object: tree, parents (none for the first), author, committer, message.', ['@7'], {
      '3b18e51': { tree: 'aaa96ce', parent: null, author: 'You <you@example.com>', message: 'Add hello' },
    }),
    step('Read the tree object', 'Each entry is mode, type, hash and name. Folders would appear as nested trees.', ['@8'], {
      aaa96ce: [{ mode: '100644', type: 'blob', hash: 'ce01362', name: 'hello.txt' }],
    }),
    step('Refs are tiny files', 'HEAD names a branch; the branch file holds a commit hash. That chain is all "being on main" means.', ['@9-10'], {
      HEAD: 'ref: refs/heads/main',
      'refs/heads/main': COMMIT,
    }, { color: C.green }),
    step('Where objects live', 'Each object is a zlib-compressed file under objects/, split as two hex characters plus the rest.', ['@11'], {
      files: ['objects/3b/18e512…', 'objects/aa/a96ced…', 'objects/ce/013625…'],
    }),
  ]
  return { steps, file: 'terminal.sh', code: CODE }
}

function gitTree(ctx: CanvasRenderingContext2D, s: number, lc: number) {
  const x = 20
  const y = 16
  box(ctx, x, y, 252, 302, { fill: rgba(C.surface1, 0.95), stroke: s === 7 ? rgba(C.red, 0.5) : C.line, r: 14 })
  text(ctx, 'demo/.git', x + 16, y + 24, { size: 14, weight: 700, fam: 'head' })
  const objs: [string, number][] = []
  if (s >= 3) objs.push(['3b/18e512…', 3], ['aa/a96ced…', 3])
  if (s >= 1) objs.push(['ce/013625…', 1])
  const lines: [string, number, boolean][] = [
    ['├─ HEAD', 0, s === 6],
    ['├─ config', 0, false],
    ['├─ refs/', 0, false],
    ['│  └─ heads/', 0, false],
  ]
  if (s >= 3) lines.push(['│     └─ main', 3, s === 6])
  lines.push(['└─ objects/', 0, s === 7])
  if (objs.length === 0) lines.push(['   (empty)', 0, false])
  objs.forEach(([o, from], i) => lines.push([(i === objs.length - 1 ? '   └─ ' : '   ├─ ') + o, from, s === 7]))
  lines.forEach(([l, from, hot], i) => {
    const a = from === s ? ph(lc, 0.3, 0.5) : 1
    fade(ctx, a, () => {
      if (hot) box(ctx, x + 10, y + 46 + i * 22, 232, 20, { fill: rgba(C.red, 0.14), r: 5 })
      text(ctx, l, x + 18, y + 56 + i * 22, { size: 11.5, fam: 'mono', color: hot ? C.text : from > 0 ? C.soft : C.muted })
    })
  })
}

function objBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, kind: string, hash: string, lines: string[], hot: boolean, t: number) {
  box(ctx, x, y, w, h, { fill: C.surface2, stroke: hot ? rgba(C.redHover, 0.6 + 0.3 * pulse(t, 3)) : C.line, r: 10, lw: hot ? 1.6 : 1, glow: hot ? rgba(C.red, 0.35) : undefined, blur: 18 })
  text(ctx, kind, x + 12, y + 16, { size: 10.5, weight: 800, fam: 'mono', color: C.redHover })
  text(ctx, hash, x + 12 + kind.length * 7 + 8, y + 16, { size: 11, weight: 600, fam: 'mono', color: C.text })
  lines.forEach((l, i) => text(ctx, l, x + 12, y + 38 + i * 17, { size: 11, fam: 'mono', color: C.soft, maxW: w - 24 }))
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local: lc, t } = f
  gitTree(ctx, s, lc)
  const appear = (from: number) => (s < from ? 0 : s === from ? ph(lc, 0.2, 0.45) : 1)

  box(ctx, 296, 30, 84, 40, { fill: C.surface3, stroke: s === 6 ? C.redHover : C.line, r: 9 })
  text(ctx, 'HEAD', 338, 50.5, { size: 12, weight: 800, fam: 'mono', color: C.redHover, align: 'center' })
  const mainA = appear(3)
  arrow(ctx, 382, 50, 404, 50, s === 6 ? C.redHover : C.muted, 1.6, 7, mainA < 1 ? [3, 3] : undefined)
  box(ctx, 406, 30, 120, 40, { fill: mainA > 0.5 ? C.surface3 : 'transparent', stroke: s === 6 ? C.redHover : mainA > 0.5 ? C.line : C.dim, r: 9, dash: mainA > 0.5 ? undefined : [4, 4] })
  text(ctx, 'refs/heads/main', 466, 44, { size: 10.5, weight: 700, fam: 'mono', color: C.text, align: 'center' })
  text(ctx, mainA > 0.5 ? '3b18e51' : '(unborn)', 466, 59, { size: 10.5, fam: 'mono', color: mainA > 0.5 ? C.soft : C.dim, align: 'center' })

  fade(ctx, appear(3), () => {
    arrow(ctx, 528, 50, 552, 50, s === 6 ? C.redHover : C.muted, 1.6, 7)
    objBox(ctx, 554, 16, 306, 118, 'commit', '3b18e51', ['tree aaa96ce', 'author You <you@example.com>', 'committer You <you@example.com>', 'Add hello'], s === 4, t)
    ctx.save()
    ctx.strokeStyle = s === 4 || s === 5 ? C.redHover : C.muted
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(600, 136)
    ctx.bezierCurveTo(600, 162, 430, 150, 430, 172)
    ctx.stroke()
    ctx.restore()
    arrow(ctx, 430, 166, 430, 176, s === 4 || s === 5 ? C.redHover : C.muted, 1.6, 7)
    objBox(ctx, 296, 178, 262, 74, 'tree', 'aaa96ce', ['100644 blob ce01362', '       hello.txt'], s === 5, t)
    arrow(ctx, 560, 215, 580, 215, s === 5 ? C.redHover : C.muted, 1.6, 7)
  })
  fade(ctx, appear(1), () => {
    objBox(ctx, 582, 178, 278, 74, 'blob', 'ce01362', ['hello', '6 bytes, no filename inside'], s === 1 || s === 2, t)
  })
  if (s < 3) {
    text(ctx, 'tree and commit objects appear on commit', 430, 215, { size: 11, color: C.dim, align: 'center', alpha: s >= 1 ? 1 : 0.6 })
  }

  if (s === 2) {
    fade(ctx, ph(lc, 0.25, 0.5), () => {
      box(ctx, 296, 266, 564, 52, { fill: rgba(C.code, 0.96), stroke: rgba(C.green, 0.45), r: 10 })
      text(ctx, 'sha1( "blob 6\\0" + "hello\\n" )', 312, 285, { size: 12, fam: 'mono', weight: 600, color: C.text })
      text(ctx, '= ' + BLOB, 312, 304, { size: 11.5, fam: 'mono', color: C.green })
    })
  } else if (s >= 3) {
    fade(ctx, s === 3 ? ph(lc, 0.4, 0.6) : 1, () => {
      text(ctx, 'Three objects, all named by the hash of their content.', 578, 286, { size: 12, color: C.soft, align: 'center' })
      text(ctx, 'Same content anywhere = same object, stored once.', 578, 306, { size: 11.5, color: C.muted, align: 'center' })
    })
  }

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, lc, { t })
}

export const internals: Lesson = {
  id: 'internals',
  num: '16',
  nav: 'Git internals',
  group: 'Under the hood',
  title: 'Git internals',
  lead: 'Git is a content-addressed object store: blobs hold content, trees hold names, commits hold history, refs hold names for commits.',
  blurb: 'Blob, tree and commit objects, refs and HEAD: exactly how a commit is stored on disk.',
  ideas: [
    { title: 'Blob', text: 'Raw file content, compressed. Two identical files share one blob.' },
    { title: 'Tree', text: 'A directory listing: mode, type, hash and name for every entry.' },
    { title: 'Commit', text: 'Points to one tree and zero or more parents, plus author, committer and message.' },
    { title: 'Refs', text: 'Branches and tags are files holding a hash. HEAD usually names a branch.' },
    { title: 'Content addressing', text: 'An object’s name is the SHA-1 of its content, so corruption is always detectable.' },
  ],
  build,
  Canvas: makeCanvas(draw),
}
