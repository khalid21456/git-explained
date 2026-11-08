import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Lesson, Opts, OptValue } from '../types'
import { usePlayer } from '../player/usePlayer'
import { Sidebar } from './Sidebar'
import { Controls } from './Controls'
import { CodePanel } from './CodePanel'
import { Icon } from './Icon'

interface Props {
  lesson: Lesson
  sidebarOpen: boolean
  codeOpen: boolean
  onToggleSidebar: () => void
  onToggleCode: () => void
}

export function LessonPage({ lesson, sidebarOpen, codeOpen, onToggleSidebar, onToggleCode }: Props) {
  const [opts, setOpts] = useState<Opts>(() => ({ ...(lesson.defaults ?? {}) }))
  const [choice, setChoice] = useState<string | null>(null)
  const [drawer, setDrawer] = useState(false)

  const effective = useMemo<Opts>(() => (choice ? { ...opts, choice } : opts), [opts, choice])
  const built = useMemo(() => lesson.build(effective), [lesson, effective])
  const player = usePlayer(built.steps, built.gate)
  const { step, status, toggle, next, prev, restart, approve } = player
  const current = built.steps[Math.min(step, built.steps.length - 1)]

  const onOpt = useCallback(
    (key: string, v: OptValue) => {
      setOpts((o) => ({ ...o, [key]: v }))
      setChoice(null)
      restart()
    },
    [restart],
  )

  const choose = useCallback(
    (id: string) => {
      setChoice(id)
      approve()
    },
    [approve],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault()
        toggle()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        next()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prev()
      } else if (e.key === 'r' || e.key === 'R') {
        restart()
      } else if (e.key === '[') {
        onToggleSidebar()
      } else if (e.key === ']') {
        onToggleCode()
      } else if (e.key === 'Escape') {
        setDrawer(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, next, prev, restart, onToggleSidebar, onToggleCode])

  useEffect(() => {
    document.title = `${lesson.num} ${lesson.title} · git.explained`
  }, [lesson])

  const Canvas = lesson.Canvas
  const waiting = status === 'waiting' && built.choices && built.choices.length > 0

  return (
    <div className={'app' + (sidebarOpen ? '' : ' no-sb') + (codeOpen ? '' : ' no-code') + (drawer ? ' drawer-open' : '')}>
      <header className="topbar">
        <button type="button" className="icon-btn" aria-label="Open lessons menu" onClick={() => setDrawer(true)}>
          <Icon name="menu" />
        </button>
        <div className="topbar-title">
          <span className="topbar-num">{lesson.num}</span>
          {lesson.title}
        </div>
      </header>
      <div className="drawer-scrim" onClick={() => setDrawer(false)} aria-hidden="true" />
      <aside className="sidebar" aria-label="Lessons sidebar">
        <Sidebar
          lesson={lesson}
          opts={opts}
          onOpt={onOpt}
          onNavigate={() => setDrawer(false)}
          onClose={() => setDrawer(false)}
        />
      </aside>
      <main className="center">
        <div className="stage">
          <Canvas clock={player.clock} opts={effective} />
          {waiting && (
            <div className="overlay" role="dialog" aria-modal="false" aria-label={built.interruptLabel}>
              <div className="overlay-card">
                <div className="overlay-kicker">Your call</div>
                <div className="overlay-title">{built.interruptLabel}</div>
                <div className="overlay-choices">
                  {built.choices?.map((c) => (
                    <button type="button" key={c.id} className="choice" onClick={() => choose(c.id)}>
                      <span className="choice-label">{c.label}</span>
                      <span className="choice-hint">{c.hint}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="caption" aria-live="polite">
          <span className="step-badge" style={{ borderColor: current.color, color: current.color }}>
            {step + 1}/{built.steps.length}
          </span>
          <span className="caption-text">
            <strong>{current.title}</strong>
            <span className="caption-detail">{current.detail}</span>
          </span>
        </div>
        <Controls
          player={player}
          steps={built.steps}
          sidebarOpen={sidebarOpen}
          codeOpen={codeOpen}
          onToggleSidebar={onToggleSidebar}
          onToggleCode={onToggleCode}
        />
      </main>
      <aside className="code-col" aria-label="Code and concepts">
        <CodePanel lesson={lesson} built={built} step={step} current={current} />
      </aside>
    </div>
  )
}
