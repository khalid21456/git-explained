import type { ComponentType, RefObject } from 'react'

export type OptValue = string | boolean
export type Opts = Record<string, OptValue>

export interface Step {
  title: string
  detail: string
  dur: number
  color: string
  focus: string[]
  file?: string
  state: object
}

export type Lang = 'sh' | 'py' | 'txt' | 'json' | 'js'

export interface CodeFile {
  name: string
  code: string
  lang?: Lang
}

export interface Choice {
  id: string
  label: string
  hint: string
}

export interface Built {
  steps: Step[]
  file: string
  code: string
  lang?: Lang
  extraFiles?: CodeFile[]
  gate?: number
  interruptLabel?: string
  choices?: Choice[]
}

export interface LessonOption {
  key: string
  label: string
  type: 'radio' | 'switch'
  choices?: { value: string; label: string }[]
}

export interface Idea {
  title: string
  text: string
}

export interface Clock {
  step: number
  local: number
  waiting: boolean
}

export interface CanvasProps {
  clock: RefObject<Clock>
  opts: Opts
}

export interface Frame {
  step: number
  local: number
  opts: Opts
  t: number
}

export type Group = 'Foundations' | 'Collaboration' | 'Power tools' | 'Under the hood'

export interface Lesson {
  id: string
  num: string
  nav: string
  group: Group
  title: string
  lead: string
  blurb: string
  ideas: Idea[]
  options?: LessonOption[]
  defaults?: Opts
  build: (opts: Opts) => Built
  Canvas: ComponentType<CanvasProps>
}
