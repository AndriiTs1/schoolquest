'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import data from '@/data/italiano-lessons.json'
import { storage } from '@/lib/storage'
import LessonEngine from '@/components/LessonEngine'
import type { Lesson, LocalMistake } from '@/components/LessonEngine'
import ResultScreen from '@/components/ResultScreen'

// ── Types ─────────────────────────────────────────────────────────────────────

type LessonResult = { completed: boolean; stars: number; score: number }

type FinishData = {
  result: { correct: number; total: number; mistakes: LocalMistake[] }
  stars: number
  lessonTitle: string
  lessonId: string
}

// ── Data ──────────────────────────────────────────────────────────────────────

const lessons = data.lessons as unknown as Lesson[]
const TOTAL   = lessons.length

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ItalianoPage() {
  const [streak,        setStreak]        = useState(5)
  const [lessonResults, setLessonResults] = useState<Record<string, LessonResult | null>>({})
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null)
  const [finishData,    setFinishData]    = useState<FinishData | null>(null)

  // Load on mount
  useEffect(() => {
    async function load() {
      await storage.ensureMissions('user_1', [
        { id: 'ita-lesson-mission-1', title: 'Sillabe e parole',        subject: 'italiano', stars: 40 },
        { id: 'ita-lesson-mission-2', title: 'Articoli e nomi',         subject: 'italiano', stars: 45 },
        { id: 'ita-lesson-mission-3', title: 'Verbi al presente',       subject: 'italiano', stars: 50 },
        { id: 'ita-lesson-mission-4', title: 'Aggettivi qualificativi', subject: 'italiano', stars: 50 },
        { id: 'ita-lesson-mission-5', title: 'Punteggiatura',           subject: 'italiano', stars: 55 },
      ])
      const stats = await storage.getStats('user_1')
      setStreak(stats.streak)

      const results: Record<string, LessonResult | null> = {}
      for (const l of lessons) {
        results[l.id] = await storage.getLessonResult('user_1', l.id)
      }
      setLessonResults(results)
    }
    load()
  }, [])

  // ── Derived state ────────────────────────────────────────────────────────

  function isCompleted(lessonId: string) {
    return lessonResults[lessonId]?.completed === true
  }

  function isLocked(index: number): boolean {
    if (index === 0) return false
    return !isCompleted(lessons[index - 1].id)
  }

  const completedCount = lessons.filter(l => isCompleted(l.id)).length
  const progress       = TOTAL > 0 ? Math.round((completedCount / TOTAL) * 100) : 0

  const activeLesson = lessons.find(l => l.id === activeLessonId) ?? null

  // ── Handlers ─────────────────────────────────────────────────────────────

  function openLesson(lesson: Lesson) {
    setFinishData(null)
    setActiveLessonId(lesson.id)
  }

  function handleClose() {
    setActiveLessonId(null)
  }

  async function handleFinish(
    lesson: Lesson,
    result: { correct: number; total: number; mistakes: LocalMistake[] },
  ) {
    const pct   = result.total > 0 ? result.correct / result.total : 0
    const stars  = pct >= 0.8 ? 3 : pct >= 0.6 ? 2 : 1
    const score  = Math.round(pct * 100)

    await storage.saveLessonResult('user_1', lesson.id, { stars, score })
    if (stars > 0) {
      await storage.updateMissionStatus('user_1', lesson.missionId, 'completed')
    }
    void fetch('/api/lesson-progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subjectId: 'italiano', lessonId: lesson.id, stars, score }),
    }).catch(() => {})

    // Refresh results
    const newResults: Record<string, LessonResult | null> = {}
    for (const l of lessons) {
      newResults[l.id] = await storage.getLessonResult('user_1', l.id)
    }
    setLessonResults(newResults)
    setActiveLessonId(null)
    setFinishData({ result, stars, lessonTitle: lesson.title, lessonId: lesson.id })
  }

  function handleRetry() {
    if (!finishData) return
    const lesson = lessons.find(l => l.id === finishData.lessonId)
    if (!lesson) return
    setFinishData(null)
    setActiveLessonId(lesson.id)
  }

  function handleHome() {
    setFinishData(null)
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col gap-5">

      {/* Back */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-400 hover:text-gray-700 transition-colors w-fit"
      >
        ← Torna alla home
      </Link>

      {/* Header card */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
      >
        <div className="flex items-center gap-4 mb-5">
          <span className="text-5xl leading-none" aria-hidden="true">🇮🇹</span>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Italiano</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Impariamo insieme la lingua italiana.
            </p>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-2 mb-5">
          <span
            className="text-xs font-semibold px-3 py-1.5 rounded-full"
            style={{ backgroundColor: '#fef9c3', color: '#a16207' }}
          >
            📝 Piccola scrittrice
          </span>
          <span
            className="text-xs font-semibold px-3 py-1.5 rounded-full"
            style={{ backgroundColor: '#fff7ed', color: '#c2410c' }}
          >
            🔥 {streak} giorni consecutivi
          </span>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-xs text-gray-500">Progresso totale</span>
            <span className="text-xs font-bold" style={{ color: '#16a34a' }}>
              {completedCount}/{TOTAL} lezioni
            </span>
          </div>
          <div
            className="h-2.5 rounded-full overflow-hidden"
            style={{ backgroundColor: '#dcfce7' }}
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progresso totale italiano"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
              className="h-full rounded-full"
              style={{ backgroundColor: '#16a34a' }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">{progress}% completato</p>
        </div>
      </motion.div>

      {/* Lesson list */}
      <div className="flex flex-col gap-3">
        {lessons.map((lesson, index) => {
          const locked    = isLocked(index)
          const completed = isCompleted(lesson.id)
          const result    = lessonResults[lesson.id]
          const statusIcon = completed ? '✅' : locked ? '🔒' : '▶️'

          return (
            <motion.div
              key={lesson.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: index * 0.07 }}
              className={[
                'bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden',
                locked ? 'opacity-50' : '',
              ].join(' ')}
            >
              <button
                onClick={() => !locked && openLesson(lesson)}
                disabled={locked}
                className={[
                  'w-full text-left flex items-center gap-3 px-5 py-4 transition-colors',
                  !locked && !completed ? 'hover:bg-green-50' : '',
                  completed ? 'hover:bg-green-50' : '',
                  locked ? 'cursor-not-allowed' : 'cursor-pointer',
                ].join(' ')}
              >
                <span className="text-2xl shrink-0">{lesson.icon}</span>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-base">{statusIcon}</span>
                    <p className="text-sm font-bold text-gray-800 truncate">{lesson.title}</p>
                  </div>
                  <p className="text-xs text-gray-500 truncate">{lesson.objective}</p>
                  {completed && result && (
                    <div className="flex items-center gap-1.5 mt-1.5">
                      {[0, 1, 2].map(i => (
                        <span
                          key={i}
                          className="text-sm"
                          style={{ filter: i < result.stars ? 'none' : 'grayscale(1) opacity(0.3)' }}
                        >
                          ⭐
                        </span>
                      ))}
                      <span className="text-xs text-gray-400">{result.score}%</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{
                      backgroundColor: completed ? '#fef9c3' : locked ? '#f3f4f6' : '#dcfce7',
                      color:           completed ? '#a16207' : locked ? '#9ca3af' : '#16a34a',
                    }}
                  >
                    +{lesson.xp} ⭐
                  </span>
                </div>
              </button>
            </motion.div>
          )
        })}
      </div>

      {/* LessonEngine overlay */}
      {activeLesson && (
        <LessonEngine
          key={activeLesson.id}
          lesson={activeLesson}
          onFinish={result => handleFinish(activeLesson, result)}
          onClose={handleClose}
        />
      )}

      {/* ResultScreen overlay */}
      {finishData && (
        <ResultScreen
          result={finishData.result}
          lessonTitle={finishData.lessonTitle}
          stars={finishData.stars}
          onRetry={handleRetry}
          onHome={handleHome}
        />
      )}
    </div>
  )
}
