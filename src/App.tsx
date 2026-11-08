import { useCallback, useEffect, useState } from 'react'
import { LESSONS } from './lessons'
import { Home } from './components/Home'
import { LessonPage } from './components/LessonPage'

function readFlag(key: string, fallback: boolean) {
  try {
    const v = window.localStorage.getItem(key)
    return v === null ? fallback : v === '1'
  } catch {
    return fallback
  }
}

function writeFlag(key: string, v: boolean) {
  try {
    window.localStorage.setItem(key, v ? '1' : '0')
  } catch {
    return
  }
}

function useHashRoute() {
  const [hash, setHash] = useState(() => window.location.hash)
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash.replace(/^#\/?/, '').split('/')[0]
}

export default function App() {
  const route = useHashRoute()
  const [sidebarOpen, setSidebarOpen] = useState(() => readFlag('gx.sidebar', true))
  const [codeOpen, setCodeOpen] = useState(() => readFlag('gx.code', true))

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((v) => {
      writeFlag('gx.sidebar', !v)
      return !v
    })
  }, [])

  const toggleCode = useCallback(() => {
    setCodeOpen((v) => {
      writeFlag('gx.code', !v)
      return !v
    })
  }, [])

  const lesson = LESSONS.find((l) => l.id === route)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route])

  if (!lesson) return <Home />
  return (
    <LessonPage
      key={lesson.id}
      lesson={lesson}
      sidebarOpen={sidebarOpen}
      codeOpen={codeOpen}
      onToggleSidebar={toggleSidebar}
      onToggleCode={toggleCode}
    />
  )
}
