import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { Clock, Step } from '../types'

export type Status = 'running' | 'paused' | 'finished' | 'waiting'

export interface Player {
  clock: RefObject<Clock>
  step: number
  status: Status
  playing: boolean
  speed: number
  loop: boolean
  play: () => void
  pause: () => void
  toggle: () => void
  next: () => void
  prev: () => void
  seek: (i: number) => void
  restart: () => void
  approve: () => void
  setSpeed: (s: number) => void
  setLoop: (b: boolean) => void
  subscribe: (fn: (c: Clock) => void) => () => void
}

export function usePlayer(steps: Step[], gate?: number, startAt = 0): Player {
  const clock = useRef<Clock>({ step: startAt, local: 0, waiting: false })
  const [step, setStepState] = useState(startAt)
  const [playing, setPlayingState] = useState(true)
  const [finished, setFinished] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [speed, setSpeedState] = useState(1)
  const [loop, setLoopState] = useState(false)

  const stepsRef = useRef(steps)
  const gateRef = useRef(gate)
  const playingRef = useRef(true)
  const speedRef = useRef(1)
  const loopRef = useRef(false)
  const approvedRef = useRef(false)
  const listeners = useRef(new Set<(c: Clock) => void>())

  useEffect(() => {
    stepsRef.current = steps
    gateRef.current = gate
  }, [steps, gate])

  const setPlaying = useCallback((b: boolean) => {
    playingRef.current = b
    setPlayingState(b)
  }, [])

  const moveTo = useCallback((i: number, local: number) => {
    const c = clock.current
    c.step = i
    c.local = local
    c.waiting = false
    setStepState(i)
    setWaiting(false)
    setFinished(false)
  }, [])

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const c = clock.current
      const list = stepsRef.current
      if (playingRef.current && !c.waiting && list.length) {
        const dur = list[Math.min(c.step, list.length - 1)]?.dur ?? 7.5
        c.local += (dt * speedRef.current) / dur
        if (c.local >= 1) {
          if (gateRef.current === c.step && !approvedRef.current) {
            c.local = 1
            c.waiting = true
            playingRef.current = false
            setPlayingState(false)
            setWaiting(true)
          } else if (c.step < list.length - 1) {
            c.step += 1
            c.local = 0
            setStepState(c.step)
          } else if (loopRef.current) {
            c.step = 0
            c.local = 0
            approvedRef.current = false
            setStepState(0)
          } else {
            c.local = 1
            playingRef.current = false
            setPlayingState(false)
            setFinished(true)
          }
        }
      }
      listeners.current.forEach((fn) => fn(c))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const restart = useCallback(() => {
    approvedRef.current = false
    moveTo(0, 0)
    setPlaying(true)
  }, [moveTo, setPlaying])

  const play = useCallback(() => {
    const c = clock.current
    if (c.waiting) return
    const n = stepsRef.current.length
    if (c.step >= n - 1 && c.local >= 1) {
      restart()
      return
    }
    setFinished(false)
    setPlaying(true)
  }, [restart, setPlaying])

  const pause = useCallback(() => setPlaying(false), [setPlaying])

  const toggle = useCallback(() => {
    if (playingRef.current) pause()
    else play()
  }, [pause, play])

  const seek = useCallback(
    (i: number) => {
      const n = stepsRef.current.length
      const target = Math.max(0, Math.min(n - 1, i))
      if (target <= (gateRef.current ?? -1)) approvedRef.current = false
      if (playingRef.current) moveTo(target, 0)
      else moveTo(target, 1)
    },
    [moveTo],
  )

  const next = useCallback(() => {
    const c = clock.current
    if (c.step >= stepsRef.current.length - 1) {
      if (!playingRef.current) moveTo(c.step, 1)
      return
    }
    seek(c.step + 1)
  }, [moveTo, seek])

  const prev = useCallback(() => seek(clock.current.step - 1), [seek])

  const approve = useCallback(() => {
    approvedRef.current = true
    const g = gateRef.current ?? clock.current.step
    const n = stepsRef.current.length
    moveTo(Math.min(n - 1, g + 1), 0)
    setPlaying(true)
  }, [moveTo, setPlaying])

  const setSpeed = useCallback((s: number) => {
    speedRef.current = s
    setSpeedState(s)
  }, [])

  const setLoop = useCallback((b: boolean) => {
    loopRef.current = b
    setLoopState(b)
  }, [])

  const subscribe = useCallback((fn: (c: Clock) => void) => {
    const set = listeners.current
    set.add(fn)
    return () => {
      set.delete(fn)
    }
  }, [])

  const status: Status = waiting ? 'waiting' : finished ? 'finished' : playing ? 'running' : 'paused'

  return useMemo(
    () => ({
      clock,
      step,
      status,
      playing,
      speed,
      loop,
      play,
      pause,
      toggle,
      next,
      prev,
      seek,
      restart,
      approve,
      setSpeed,
      setLoop,
      subscribe,
    }),
    [step, status, playing, speed, loop, play, pause, toggle, next, prev, seek, restart, approve, setSpeed, setLoop, subscribe],
  )
}
