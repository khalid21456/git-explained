import type { Group, Lesson } from '../types'
import { why } from './l01-why'
import { areas } from './l02-areas'
import { commits } from './l03-commits'
import { branches } from './l04-branches'

export const GROUPS: Group[] = ['Foundations', 'Collaboration', 'Power tools', 'Under the hood']

export const LESSONS: Lesson[] = [
  why,
  areas,
  commits,
  branches,
]
