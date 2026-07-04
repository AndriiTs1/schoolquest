import type {
  Mission, MissionStatus, Mistake, GrowthChallenge, DailyState,
} from '@/types'

// ── Key helpers ───────────────────────────────────────────────────────────────

const K = {
  missions:   (userId: string)             => `sq:missions:${userId}`,
  mistakes:   (userId: string)             => `sq:mistakes:${userId}`,
  challenges: (userId: string)             => `sq:challenges:${userId}`,
  stats:      (userId: string)             => `sq:stats:${userId}`,
  mood:       (userId: string, d: string)  => `sq:mood:${userId}:${d}`,
  lessons:    (userId: string)             => `sq:lessons:${userId}`,
}

// ── LocalStorage helpers (safe for SSR) ──────────────────────────────────────

function get<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function set(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(key, JSON.stringify(value))
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function uid(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

// ── StorageService ────────────────────────────────────────────────────────────

class StorageService {

  async getDailyState(userId: string): Promise<DailyState> {
    const date       = today()
    const missions   = get<Mission[]>(K.missions(userId))           ?? []
    const mistakes   = get<Mistake[]>(K.mistakes(userId))           ?? []
    const challenges = get<GrowthChallenge[]>(K.challenges(userId)) ?? []
    const stats      = get<{ streak: number; stars: number; medals: number }>(K.stats(userId))
                       ?? { streak: 0, stars: 0, medals: 0 }
    const mood       = get<DailyState['mood']>(K.mood(userId, date)) ?? undefined
    const todayMissions = missions.filter(m => m.dueDate === date || m.status !== 'completed')
    return { userId, date, missions: todayMissions, mistakes, challenges, ...stats, mood }
  }

  async saveMission(mission: Mission): Promise<void> {
    const all = get<Mission[]>(K.missions(mission.userId)) ?? []
    const idx = all.findIndex(m => m.id === mission.id)
    if (idx >= 0) all[idx] = mission
    else all.unshift(mission)
    set(K.missions(mission.userId), all)
  }

  async updateMissionStatus(userId: string, id: string, status: MissionStatus): Promise<void> {
    const all = get<Mission[]>(K.missions(userId)) ?? []
    const idx = all.findIndex(m => m.id === id)
    if (idx < 0) return
    all[idx] = { ...all[idx], status }
    set(K.missions(userId), all)
    if (status === 'completed') {
      const reward = all[idx].reward?.stars ?? 0
      const stats  = get<{ streak: number; stars: number; medals: number }>(K.stats(userId))
                     ?? { streak: 0, stars: 0, medals: 0 }
      set(K.stats(userId), { ...stats, stars: stats.stars + reward })
    }
  }

  async addMistake(data: Omit<Mistake, 'id' | 'createdAt'>): Promise<void> {
    const all = get<Mistake[]>(K.mistakes(data.userId)) ?? []
    const existing = all.find(
      m => m.subject === data.subject && m.topic === data.topic && m.status === 'open',
    )
    if (existing) {
      existing.count += 1
    } else {
      all.unshift({ ...data, id: uid(), createdAt: new Date().toISOString() })
    }
    set(K.mistakes(data.userId), all)
  }

  async resolveMistake(userId: string, mistakeId: string): Promise<void> {
    const all = get<Mistake[]>(K.mistakes(userId)) ?? []
    const idx = all.findIndex(m => m.id === mistakeId)
    if (idx >= 0) all[idx] = { ...all[idx], status: 'resolved' }
    set(K.mistakes(userId), all)
  }

  async addChallenge(data: Omit<GrowthChallenge, 'id' | 'createdAt'>): Promise<void> {
    const all = get<GrowthChallenge[]>(K.challenges(data.userId)) ?? []
    all.unshift({ ...data, id: uid(), createdAt: new Date().toISOString() })
    set(K.challenges(data.userId), all)
  }

  async completeChallenge(userId: string, challengeId: string): Promise<void> {
    const all = get<GrowthChallenge[]>(K.challenges(userId)) ?? []
    const idx = all.findIndex(c => c.id === challengeId)
    if (idx >= 0) all[idx] = { ...all[idx], status: 'completed' }
    set(K.challenges(userId), all)
  }

  async setMood(userId: string, mood: DailyState['mood']): Promise<void> {
    set(K.mood(userId, today()), mood)
  }

  async getStats(userId: string): Promise<{ streak: number; stars: number; medals: number }> {
    return get(K.stats(userId)) ?? { streak: 0, stars: 0, medals: 0 }
  }

  async getAllMissions(userId: string): Promise<Mission[]> {
    return get<Mission[]>(K.missions(userId)) ?? []
  }

  async getLessonResult(userId: string, lessonId: string): Promise<{ completed: boolean; stars: number; score: number } | null> {
    const all = get<Record<string, { completed: boolean; stars: number; score: number }>>(K.lessons(userId))
    return all?.[lessonId] ?? null
  }

  async saveLessonResult(userId: string, lessonId: string, result: { stars: number; score: number }): Promise<void> {
    const all = get<Record<string, { completed: boolean; stars: number; score: number }>>(K.lessons(userId)) ?? {}
    all[lessonId] = { completed: true, stars: result.stars, score: result.score }
    set(K.lessons(userId), all)
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async ensureMissions(_userId: string, _missions: unknown[]): Promise<void> {}

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async ensureMatematicaMissions(_userId: string): Promise<void> {}
}

export const storage = new StorageService()
