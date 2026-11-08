import { lazy, Suspense, useEffect } from 'react'
import { GROUPS, LESSONS } from '../lessons'
import { Brand, Icon } from './Icon'

const GraphBackground = lazy(() => import('./GraphBackground'))

export function Home() {
  useEffect(() => {
    document.title = 'git.explained · Learn Git by watching it work'
  }, [])

  return (
    <div className="home">
      <Suspense fallback={null}>
        <GraphBackground />
      </Suspense>
      <div className="home-veil" aria-hidden="true" />
      <div className="home-scroll">
        <header className="home-nav">
          <Brand />
          <a className="home-nav-link" href={'#/' + LESSONS[0].id}>
            Start learning
          </a>
        </header>
        <section className="hero">
          <h1 className="hero-title">
            Stop memorizing Git.
            <br />
            <span className="hero-accent">Watch it think.</span>
          </h1>
          <p className="hero-sub">
            Every command becomes a moving picture: files fly between desk, tray and vault, branches slide, HEAD jumps.
            Step through at your own pace and see the exact repo state after every move.
          </p>
        </section>
        {GROUPS.map((g) => (
          <section className="home-group" key={g}>
            <h2 className="home-group-title">{g}</h2>
            <div className="card-grid">
              {LESSONS.filter((l) => l.group === g).map((l) => (
                <a className="lesson-card" key={l.id} href={'#/' + l.id}>
                  <span className="card-num">{l.num}</span>
                  <span className="card-title">{l.title}</span>
                  <span className="card-blurb">{l.blurb}</span>
                  <span className="card-go">
                    Open lesson <Icon name="arrow" size={14} />
                  </span>
                </a>
              ))}
            </div>
          </section>
        ))}
        <footer className="home-credit">
          <div>
            Created by <strong>Khalid Edaoudi</strong>
          </div>
          <div>Software Engineer</div>
        </footer>
      </div>
    </div>
  )
}
