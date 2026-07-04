// ── Organizations ─────────────────────────────────────────────────────────────

export interface Organization {
  id: string
  type: 'school' | 'family'
  name: string
  createdAt: string
}

// ── Classes ───────────────────────────────────────────────────────────────────

export interface Class {
  id: string
  organizationId: string
  teacherId: string
  name: string
  grade: number
  year: number
  joinCode: string
  students: string[] // childIds
  createdAt: string
}

// ── Users (teachers, parents, admins) ─────────────────────────────────────────

export interface User {
  id: string
  email: string
  passwordHash: string
  name: string
  role: 'teacher' | 'parent' | 'admin'
  classIds: string[]
  childIds: string[]
  createdAt: string
}

// ── Children ──────────────────────────────────────────────────────────────────

export interface Child {
  id: string
  name: string
  grade: number
  avatar: string
  pin?: string
  parentIds: string[]
  classId?: string
  starsTotal: number
  streakDays: number
  lastActiveAt: string
  createdAt: string
}

// ── Exercises ─────────────────────────────────────────────────────────────────

export interface Exercise {
  id: string
  type: 'quiz' | 'flashcard' | 'typing'
  question?: string
  options?: string[]
  answer?: string
  hint?: string
  front?: string
  back?: string
}

// ── Lessons / Units / Subjects ────────────────────────────────────────────────

export interface Lesson {
  id: string
  subjectId: string
  unitId: string
  title: string
  description: string
  exercises: Exercise[]
  estimatedMinutes: number
  order: number
  difficulty: 'easy' | 'medium' | 'hard'
}

export interface Unit {
  id: string
  subjectId: string
  title: string
  description: string
  lessons: Lesson[]
  order: number
}

export interface Subject {
  id: string
  name: string
  emoji: string
  color: string
  units: Unit[]
}

// ── Assignments ───────────────────────────────────────────────────────────────

export type AssignmentSource = 'lesson' | 'ai' | 'pdf' | 'manual'
export type AssignmentTarget = 'child' | 'group' | 'class'
export type AssignmentStatus = 'pending' | 'active' | 'completed' | 'expired'

export interface Assignment {
  id: string
  title: string
  description?: string
  subject: string
  source: AssignmentSource
  targetType: AssignmentTarget
  targetIds: string[]
  createdBy: string
  exercises: Exercise[]
  rewardStars: number
  deadline?: string
  status: AssignmentStatus
  aiGenerated: boolean
  lessonId?: string
  createdAt: string
  completedAt?: string
}

// ── Attempts ──────────────────────────────────────────────────────────────────

export interface MistakeItem {
  exerciseId: string
  question: string
  correctAnswer: string
  childAnswer: string
  subject: string
  topic: string
}

export interface Attempt {
  id: string
  childId: string
  assignmentId: string
  score: number
  total: number
  starsEarned: number
  timeSeconds: number
  mistakes: MistakeItem[]
  completedAt: string
}

// ── Progress ──────────────────────────────────────────────────────────────────

export interface SubjectProgress {
  subjectId: string
  subjectName: string
  emoji: string
  lessonsCompleted: number
  totalLessons: number
  starsEarned: number
  averageScore: number
  lastPracticed?: string
  weakTopics: string[]
}

// ── Achievements ──────────────────────────────────────────────────────────────

export interface Achievement {
  id: string
  childId: string
  type: string
  title: string
  description: string
  emoji: string
  earnedAt: string
}

// ── Daily Report ──────────────────────────────────────────────────────────────

export interface DailyReport {
  childId: string
  date: string
  assignmentsCompleted: number
  assignmentsTotal: number
  starsEarned: number
  timeSpentMinutes: number
  strongestSubject?: string
  weakestSubject?: string
  mistakes: MistakeItem[]
}

// ── AI Learning Package ───────────────────────────────────────────────────────

export interface AIExercise {
  type: 'quiz' | 'flashcard' | 'typing'
  question?: string
  options?: string[]
  answer?: string
  hint?: string
  front?: string
  back?: string
}

export interface LearningPackage {
  id: string
  title: string
  topic: string
  objective: string
  subject: string
  exercises: AIExercise[]
  reward_stars: number
  estimated_minutes?: number
  source: 'ai' | 'manual'
  ai_generated: boolean
  status: 'draft' | 'assigned' | 'active' | 'completed'
  created_at: string
}

// ── Backward-compat types (used by StorageService legacy methods) ──────────────

export type MissionType   = 'exercise' | 'reading' | 'practice' | 'challenge'
export type MissionStatus = 'pending' | 'in_progress' | 'completed'

export interface Mission {
  id: string
  userId: string
  createdBy: { type: 'parent' | 'teacher'; id: string }
  title: string
  subject: string
  type: MissionType
  status: MissionStatus
  priority: 'normal' | 'important'
  dueDate: string
  createdAt: string
  reward?: { stars: number }
}

export type MistakeSeverity = 'low' | 'medium' | 'high'
export type MistakeStatus   = 'open' | 'resolved'

export interface Mistake {
  id: string
  userId: string
  subject: string
  topic: string
  exerciseId?: string
  severity: MistakeSeverity
  status: MistakeStatus
  count: number
  createdAt: string
}

export interface GrowthChallenge {
  id: string
  userId: string
  subject: string
  topic: string
  description: string
  status: 'pending' | 'completed'
  createdAt: string
}

export interface DailyState {
  userId: string
  date: string
  missions: Mission[]
  mistakes: Mistake[]
  challenges: GrowthChallenge[]
  streak: number
  stars: number
  medals: number
  mood?: 'happy' | 'neutral' | 'tired'
}
