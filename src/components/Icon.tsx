const PATHS: Record<string, string> = {
  play: 'M7 4.5v15l12.5-7.5z',
  pause: 'M7 4.5h3.6v15H7zM13.4 4.5H17v15h-3.6z',
  prev: 'M18 5v14l-9.5-7zM6 5h2.2v14H6z',
  next: 'M6 5v14l9.5-7zM15.8 5H18v14h-2.2z',
  restart: 'M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v3.8h3.8',
  loop: 'M17 3.5l3 3-3 3M20 6.5H8a4 4 0 0 0-4 4v1M7 20.5l-3-3 3-3M4 17.5h12a4 4 0 0 0 4-4v-1',
  sidebar: 'M4 5h16v14H4zM9.5 5v14',
  code: 'M4 5h16v14H4zM14.5 5v14',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  arrow: 'M5 12h14M13 6l6 6-6 6',
}

const FILLED = new Set(['play', 'pause', 'prev', 'next'])

export function Icon({ name, size = 18 }: { name: keyof typeof PATHS | string; size?: number }) {
  const d = PATHS[name] ?? ''
  const filled = FILLED.has(name)
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d={d}
        fill={filled ? 'currentColor' : 'none'}
        stroke={filled ? 'none' : 'currentColor'}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="bm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF2A2A" />
          <stop offset="0.55" stopColor="#E00000" />
          <stop offset="1" stopColor="#7A0010" />
        </linearGradient>
      </defs>
      <path className="bm-trunk" d="M10 6v20" stroke="url(#bm-g)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path className="bm-branch" d="M10 19c0-6 12-5 12-11" stroke="url(#bm-g)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <circle cx="10" cy="6" r="3.2" fill="url(#bm-g)" />
      <circle cx="10" cy="26" r="3.2" fill="url(#bm-g)" />
      <circle className="bm-tip" cx="22" cy="8" r="3.4" fill="url(#bm-g)" />
    </svg>
  )
}

export function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <a className="brand" href="#/" onClick={onClick}>
      <BrandMark />
      <span className="brand-name">
        git<span className="brand-dot">.</span>explained
      </span>
    </a>
  )
}
