import { useEffect, useMemo, useRef, useState } from 'react'
import type { Built, Lesson, Step } from '../types'
import { focusLines, highlight, langOf } from '../code/highlight'

interface Props {
  lesson: Lesson
  built: Built
  step: number
  current: Step
}

function CodeView({ code, name, lang, focus }: { code: string; name: string; lang: ReturnType<typeof langOf>; focus: string[] | null }) {
  const lines = useMemo(() => highlight(code, lang), [code, lang])
  const hot = useMemo(() => (focus ? focusLines(code, focus) : new Set<number>()), [code, focus])
  const bodyRef = useRef<HTMLDivElement>(null)
  const dimOthers = hot.size > 0

  useEffect(() => {
    const body = bodyRef.current
    if (!body || hot.size === 0) return
    const first = Math.min(...hot)
    const last = Math.max(...hot)
    const a = body.querySelector<HTMLElement>(`[data-line="${first}"]`)
    const b = body.querySelector<HTMLElement>(`[data-line="${last}"]`)
    if (!a || !b) return
    const top = a.offsetTop
    const bottom = b.offsetTop + b.offsetHeight
    const view = body.clientHeight
    const target = Math.max(0, (top + bottom) / 2 - view / 2)
    body.scrollTo({ top: target, behavior: 'smooth' })
  }, [hot, name])

  return (
    <div className="code-body" ref={bodyRef}>
      <pre className={'code lang-' + lang}>
        {lines.map((toks, i) => (
          <div
            key={i}
            data-line={i}
            className={'code-line' + (hot.has(i) ? ' hot' : dimOthers ? ' dim' : '')}
          >
            <span className="ln">{i + 1}</span>
            <span className="lc">
              {toks.length === 0 ? ' ' : toks.map((t, j) => (
                <span key={j} className={'tk-' + t.k}>
                  {t.s}
                </span>
              ))}
            </span>
          </div>
        ))}
      </pre>
    </div>
  )
}

export function CodePanel({ lesson, built, step, current }: Props) {
  const [tab, setTab] = useState<'code' | 'concepts'>('code')
  const [manual, setManual] = useState<{ file: string; step: number } | null>(null)
  const files = useMemo(
    () => [{ name: built.file, code: built.code, lang: built.lang }, ...(built.extraFiles ?? [])],
    [built],
  )
  const stepFile = current.file ?? built.file
  const activeName = manual && manual.step === step ? manual.file : stepFile
  const active = files.find((f) => f.name === activeName) ?? files[0]
  const lang = langOf(active.name, active.lang)

  return (
    <div className="code-panel">
      <div className="panel-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'code'} className={tab === 'code' ? 'on' : ''} onClick={() => setTab('code')}>
          Code
        </button>
        <button type="button" role="tab" aria-selected={tab === 'concepts'} className={tab === 'concepts' ? 'on' : ''} onClick={() => setTab('concepts')}>
          Concepts
        </button>
      </div>
      {tab === 'code' ? (
        <div className="code-wrap">
          <div className="file-tabs" role="tablist" aria-label="Files">
            {files.map((f) => (
              <button
                type="button"
                role="tab"
                key={f.name}
                aria-selected={f.name === active.name}
                className={'file-tab' + (f.name === active.name ? ' on' : '')}
                onClick={() => setManual({ file: f.name, step })}
              >
                {f.name === stepFile && <span className="file-dot" aria-label="used by this step" />}
                {f.name}
              </button>
            ))}
          </div>
          <CodeView
            key={active.name}
            code={active.code}
            name={active.name}
            lang={lang}
            focus={active.name === stepFile ? current.focus : null}
          />
        </div>
      ) : (
        <div className="concepts">
          <p className="concepts-lead">{lesson.lead}</p>
          {lesson.ideas.map((idea, i) => (
            <div className="idea" key={idea.title}>
              <span className="idea-num">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <div className="idea-title">{idea.title}</div>
                <div className="idea-text">{idea.text}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
