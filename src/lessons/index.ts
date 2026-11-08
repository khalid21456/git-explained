import type { Group, Lesson } from '../types'
import { why } from './l01-why'
import { areas } from './l02-areas'
import { commits } from './l03-commits'
import { branches } from './l04-branches'
import { merging } from './l05-merging'
import { conflicts } from './l06-conflicts'
import { undo } from './l07-undo'
import { remotes } from './l08-remotes'
import { pullRequests } from './l09-pull-requests'
import { rebase } from './l10-rebase'
import { stash } from './l11-stash'
import { cherryPick } from './l12-cherry-pick'
import { tags } from './l13-tags'
import { bisect } from './l14-bisect'
import { reflog } from './l15-reflog'
import { internals } from './l16-internals'
import { workflows } from './l17-workflows'

export const GROUPS: Group[] = ['Foundations', 'Collaboration', 'Power tools', 'Under the hood']

export const LESSONS: Lesson[] = [
  why,
  areas,
  commits,
  branches,
  merging,
  conflicts,
  undo,
  remotes,
  pullRequests,
  rebase,
  stash,
  cherryPick,
  tags,
  bisect,
  reflog,
  internals,
  workflows,
]
