import type { Lang } from '../types'

export type TokKind = 'cmd' | 'sub' | 'flag' | 'str' | 'path' | 'op' | 'ref' | 'kw' | 'fn' | 'num' | 'marker' | 'key' | 'plain' | 'punct'

export interface Tok {
  s: string
  k: TokKind
}

const SH_CMDS = new Set(['git', 'gh', 'cd', 'ls', 'cat', 'echo', 'npm', 'nano', 'find', 'mkdir', 'touch', 'python', 'code', 'cp'])
const PY_KW = new Set(['def', 'return', 'if', 'else', 'elif', 'import', 'from', 'class', 'for', 'in', 'not', 'and', 'or', 'True', 'False', 'None', 'while', 'with', 'as', 'assert'])

export function langOf(name: string, lang?: Lang): Lang {
  if (lang) return lang
  if (name.endsWith('.sh')) return 'sh'
  if (name.endsWith('.py') || name.includes('.py ')) return 'py'
  if (name.endsWith('.json')) return 'json'
  if (name.endsWith('.js')) return 'js'
  return 'txt'
}

function shLine(line: string): Tok[] {
  const parts = line.match(/("[^"]*"|'[^']*'|\s+|[^\s"']+)/g) ?? []
  const out: Tok[] = []
  let words = 0
  let tool = ''
  let subs = 0
  for (const s of parts) {
    if (/^\s+$/.test(s)) {
      out.push({ s, k: 'plain' })
      continue
    }
    words++
    if (/^["']/.test(s)) out.push({ s, k: 'str' })
    else if (/^(&&|\|\||\||>|>>|<|;)$/.test(s)) {
      out.push({ s, k: 'op' })
      words = 0
      tool = ''
      subs = 0
    } else if (words === 1 && SH_CMDS.has(s)) {
      out.push({ s, k: 'cmd' })
      tool = s
    } else if (/^--?[A-Za-z]/.test(s)) out.push({ s, k: 'flag' })
    else if (tool === 'git' && subs === 0) {
      out.push({ s, k: 'sub' })
      subs++
    } else if (tool === 'gh' && subs < 2) {
      out.push({ s, k: 'sub' })
      subs++
    } else if (tool === 'npm' && subs === 0) {
      out.push({ s, k: 'sub' })
      subs++
    } else if (/^(HEAD|ORIG_HEAD|stash@|v\d|[0-9a-f]{7,40}$)/.test(s) || /[~^@]\{?/.test(s) && /HEAD|stash|main|feature/.test(s)) out.push({ s, k: 'ref' })
    else if (/[/.]/.test(s) || /^https?:/.test(s)) out.push({ s, k: 'path' })
    else out.push({ s, k: 'plain' })
  }
  return out
}

function pyLine(line: string): Tok[] {
  if (/^(<{7}|={7}|>{7})/.test(line)) return [{ s: line, k: 'marker' }]
  const parts = line.match(/(f?"[^"]*"|f?'[^']*'|\s+|[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|[^\sA-Za-z0-9_])/g) ?? []
  const out: Tok[] = []
  parts.forEach((s, i) => {
    if (/^f?["']/.test(s)) out.push({ s, k: 'str' })
    else if (/^\s+$/.test(s)) out.push({ s, k: 'plain' })
    else if (PY_KW.has(s)) out.push({ s, k: 'kw' })
    else if (/^\d/.test(s)) out.push({ s, k: 'num' })
    else if (/^[A-Za-z_]/.test(s) && parts[i + 1] === '(') out.push({ s, k: 'fn' })
    else if (/^[()[\]{}:,.=+\-*/<>]$/.test(s)) out.push({ s, k: 'punct' })
    else out.push({ s, k: 'plain' })
  })
  return out
}

function jsonLine(line: string): Tok[] {
  const parts = line.match(/("(?:[^"\\]|\\.)*"\s*:|"(?:[^"\\]|\\.)*"|\s+|-?\d+(?:\.\d+)?|true|false|null|[^\s"]+)/g) ?? []
  return parts.map((s) => {
    if (/^"/.test(s) && /:\s*$/.test(s)) return { s, k: 'key' as TokKind }
    if (/^"/.test(s)) return { s, k: 'str' as TokKind }
    if (/^-?\d/.test(s)) return { s, k: 'num' as TokKind }
    if (/^(true|false|null)$/.test(s)) return { s, k: 'kw' as TokKind }
    if (/^\s+$/.test(s)) return { s, k: 'plain' as TokKind }
    return { s, k: 'punct' as TokKind }
  })
}

function txtLine(line: string): Tok[] {
  if (/^(<{7}|={7}|>{7})/.test(line)) return [{ s: line, k: 'marker' }]
  const m = line.match(/^(\s*)([A-Za-z][\w ]*:)(.*)$/)
  if (m) return [{ s: m[1], k: 'plain' }, { s: m[2], k: 'key' }, { s: m[3], k: 'plain' }]
  return [{ s: line, k: 'plain' }]
}

export function highlight(code: string, lang: Lang): Tok[][] {
  return code.split('\n').map((l) => {
    if (lang === 'sh') return shLine(l)
    if (lang === 'py') return pyLine(l)
    if (lang === 'json' || lang === 'js') return jsonLine(l)
    return txtLine(l)
  })
}

export function focusLines(code: string, focus: string[]): Set<number> {
  const lines = code.split('\n')
  const out = new Set<number>()
  for (const f of focus) {
    const m = f.match(/^@(\d+)(?:-(\d+))?$/)
    if (m) {
      const a = Number(m[1])
      const b = m[2] ? Number(m[2]) : a
      for (let i = a; i <= b; i++) out.add(i - 1)
      continue
    }
    lines.forEach((l, i) => {
      if (l.includes(f)) out.add(i)
    })
  }
  return out
}
