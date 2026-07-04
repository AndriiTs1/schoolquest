export const ALL_SUBJECTS = [
  { id: 'italiano',    emoji: '🇮🇹', name: 'Italiano',    type: 'lingua'  },
  { id: 'francais',    emoji: '🇫🇷', name: 'Français',    type: 'lingua'  },
  { id: 'english',     emoji: '🇬🇧', name: 'English',     type: 'lingua'  },
  { id: 'russo',       emoji: '🇷🇺', name: 'Russo',       type: 'lingua'  },
  { id: 'ucraino',     emoji: '🇺🇦', name: 'Ucraino',     type: 'lingua'  },
  { id: 'matematica',  emoji: '🔢',  name: 'Matematica',  type: 'materia' },
  { id: 'logica',      emoji: '🧩',  name: 'Logica',      type: 'materia' },
  { id: 'natura',      emoji: '🌿',  name: 'Natura',      type: 'materia' },
  { id: 'geografia',   emoji: '🗺️', name: 'Geografia',   type: 'materia' },
  { id: 'informatica', emoji: '💻',  name: 'Informatica', type: 'materia' },
] as const

export type SubjectId = typeof ALL_SUBJECTS[number]['id']

const WEEKLY_SCHEDULE: Record<number, string[]> = {
  1: ['matematica', 'italiano',  'logica'],
  2: ['francais',   'natura',    'matematica'],
  3: ['english',    'geografia', 'italiano'],
  4: ['matematica', 'russo',     'informatica'],
  5: ['italiano',   'logica',    'francais'],
}

export function generateDailyPlan(
  date: Date,
  recentSubjects: string[],
  weakSubjects: string[],
): string[] {
  const dayOfWeek = date.getDay()

  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return ALL_SUBJECTS.map(s => s.id)
  }

  const plan = [...(WEEKLY_SCHEDULE[dayOfWeek] ?? ['matematica', 'italiano', 'logica'])]

  if (weakSubjects.length > 0) {
    const weak = weakSubjects[0]
    if (!plan.includes(weak)) plan[2] = weak
  }

  if (recentSubjects.length > 0) {
    const yesterday = recentSubjects[0]
    if (yesterday !== 'matematica' && plan[0] === yesterday) {
      ;[plan[0], plan[2]] = [plan[2], plan[0]]
    }
  }

  return plan
}

export function getDayState(
  lastActiveDate: string | null,
  isFirstDay: boolean,
  date: Date = new Date(),
): 'first' | 'normal' | 'back' | 'weekend' {
  if (isFirstDay) return 'first'
  if (!lastActiveDate) return 'first'

  const dayOfWeek = date.getDay()
  if (dayOfWeek === 0 || dayOfWeek === 6) return 'weekend'

  const last    = new Date(lastActiveDate)
  const diffMs  = date.getTime() - last.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays > 1) return 'back'
  return 'normal'
}
