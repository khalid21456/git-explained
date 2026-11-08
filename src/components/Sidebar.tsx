import type { Lesson, LessonOption, Opts, OptValue } from '../types'
import { GROUPS, LESSONS } from '../lessons'
import { Brand, Icon } from './Icon'

interface Props {
  lesson: Lesson
  opts: Opts
  onOpt: (key: string, v: OptValue) => void
  onNavigate?: () => void
  onClose?: () => void
}

function OptionControl({ o, value, onChange }: { o: LessonOption; value: OptValue | undefined; onChange: (v: OptValue) => void }) {
  if (o.type === 'switch') {
    const on = value === true
    return (
      <button type="button" role="switch" aria-checked={on} className={'opt-switch' + (on ? ' on' : '')} onClick={() => onChange(!on)}>
        <span className="opt-label">{o.label}</span>
        <span className="switch-track">
          <span className="switch-thumb" />
        </span>
      </button>
    )
  }
  return (
    <div className="opt-radio">
      <span className="opt-label">{o.label}</span>
      <div className="seg" role="radiogroup" aria-label={o.label}>
        {o.choices?.map((c) => (
          <button
            type="button"
            key={c.value}
            role="radio"
            aria-checked={value === c.value}
            className={value === c.value ? 'on' : ''}
            onClick={() => onChange(c.value)}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Sidebar({ lesson, opts, onOpt, onNavigate, onClose }: Props) {
  return (
    <div className="sidebar-inner">
      <div className="sidebar-top">
        <Brand onClick={onNavigate} />
        {onClose && (
          <button type="button" className="icon-btn drawer-close" aria-label="Close menu" onClick={onClose}>
            <Icon name="close" />
          </button>
        )}
      </div>
      <nav className="lesson-nav" aria-label="Lessons">
        {GROUPS.map((g) => (
          <div className="nav-group" key={g}>
            <div className="nav-group-title">{g}</div>
            {LESSONS.filter((l) => l.group === g).map((l) => {
              const active = l.id === lesson.id
              return (
                <div key={l.id} className={'nav-item' + (active ? ' active' : '')}>
                  <a href={'#/' + l.id} className="nav-link" aria-current={active ? 'page' : undefined} onClick={onNavigate}>
                    <span className="nav-num">{l.num}</span>
                    <span className="nav-name">{l.nav}</span>
                  </a>
                  {active && l.options && l.options.length > 0 && (
                    <div className="nav-options">
                      {l.options.map((o) => (
                        <OptionControl key={o.key} o={o} value={opts[o.key]} onChange={(v) => onOpt(o.key, v)} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="sidebar-foot">
        <div>
          Created by <strong>Khalid Edaoudi</strong>
        </div>
        <div>Software Engineer</div>
      </div>
    </div>
  )
}
