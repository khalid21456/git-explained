import { useEffect, useRef } from 'react'
import type { Player } from '../player/usePlayer'
import type { Step } from '../types'
import { Icon } from './Icon'

interface Props {
  player: Player
  steps: Step[]
  sidebarOpen: boolean
  codeOpen: boolean
  onToggleSidebar: () => void
  onToggleCode: () => void
}

const SPEEDS = [0.5, 1, 1.5, 2]

export function Controls({ player, steps, sidebarOpen, codeOpen, onToggleSidebar, onToggleCode }: Props) {
  const fillRef = useRef<HTMLSpanElement>(null)
  const { step, status, subscribe } = player

  useEffect(() => {
    return subscribe((c) => {
      const el = fillRef.current
      if (el) el.style.transform = `scaleX(${Math.max(0, Math.min(1, c.local))})`
    })
  }, [subscribe])

  return (
    <div className="controls">
      <button
        type="button"
        className={'icon-btn panel-toggle' + (sidebarOpen ? ' on' : '')}
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
        title="Toggle sidebar  ["
      >
        <Icon name="sidebar" />
      </button>
      <div className="transport">
        <button type="button" className="icon-btn" onClick={player.restart} aria-label="Restart" title="Restart  R">
          <Icon name="restart" />
        </button>
        <button type="button" className="icon-btn" onClick={player.prev} aria-label="Previous step" title="Previous  ←">
          <Icon name="prev" />
        </button>
        <button
          type="button"
          className={'play-btn' + (status === 'waiting' ? ' waiting' : '')}
          onClick={player.toggle}
          aria-label={player.playing ? 'Pause' : 'Play'}
          title="Play / pause  Space"
        >
          <Icon name={player.playing ? 'pause' : 'play'} size={22} />
        </button>
        <button type="button" className="icon-btn" onClick={player.next} aria-label="Next step" title="Next  →">
          <Icon name="next" />
        </button>
      </div>
      <div className="progress" role="group" aria-label="Steps">
        {steps.map((s, i) => (
          <button
            type="button"
            key={i}
            className={'seg-step' + (i < step ? ' done' : i === step ? ' current' : '')}
            style={{ flexGrow: s.dur }}
            onClick={() => player.seek(i)}
            aria-label={`Go to step ${i + 1}: ${s.title}`}
            title={`${i + 1}. ${s.title}`}
          >
            <span className="seg-bar">
              {i === step && <span ref={fillRef} className="seg-fill" />}
            </span>
          </button>
        ))}
      </div>
      <div className="readout">
        <span className="readout-count">
          {step + 1}/{steps.length}
        </span>
        <span className={'status status-' + status}>{status}</span>
      </div>
      <div className="speed seg" role="radiogroup" aria-label="Playback speed">
        {SPEEDS.map((s) => (
          <button
            type="button"
            key={s}
            role="radio"
            aria-checked={player.speed === s}
            className={player.speed === s ? 'on' : ''}
            onClick={() => player.setSpeed(s)}
          >
            {s}×
          </button>
        ))}
      </div>
      <button
        type="button"
        className={'icon-btn loop-btn' + (player.loop ? ' on' : '')}
        aria-pressed={player.loop}
        onClick={() => player.setLoop(!player.loop)}
        aria-label="Loop"
        title="Loop"
      >
        <Icon name="loop" />
      </button>
      <button
        type="button"
        className={'icon-btn panel-toggle' + (codeOpen ? ' on' : '')}
        onClick={onToggleCode}
        aria-label={codeOpen ? 'Hide code panel' : 'Show code panel'}
        title="Toggle code panel  ]"
      >
        <Icon name="code" />
      </button>
    </div>
  )
}
