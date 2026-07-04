'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence, useAnimation } from 'framer-motion'
import { storage } from '@/lib/storage'

// ── Local types ───────────────────────────────────────────────────────────────

export interface Exercise {
  id: string
  type: 'quiz' | 'typing' | 'flashcard'
  question?: string
  options?: string[]
  correct?: number
  answer?: string
  hint?: string
  front?: string
  back?: string
  topic: string
}

export interface Lesson {
  id: string
  missionId: string
  title: string
  icon: string
  objective: string
  xp: number
  reward: { stars: number; badge: string }
  exercises: Exercise[]
}

export interface LocalMistake {
  exerciseId: string
  topic: string
  question: string
  correctAnswer: string
  userAnswer: string
}

interface Props {
  lesson: Lesson
  onFinish: (result: { correct: number; total: number; mistakes: LocalMistake[] }) => void
  onClose: () => void
}

// ── QuizExercise ──────────────────────────────────────────────────────────────

function QuizExercise({
  exercise,
  selectedOption,
  onSelect,
}: {
  exercise: Exercise
  selectedOption: number | null
  onSelect: (idx: number) => void
}) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-xl font-bold text-gray-800 text-center leading-snug">
        {exercise.question}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {exercise.options!.map((opt, idx) => {
          let borderColor = '#e5e7eb'
          let bgColor = '#ffffff'
          let textColor = '#374151'
          let opacity = '1'

          if (selectedOption !== null) {
            if (idx === exercise.correct) {
              bgColor = '#f0fdf4'
              borderColor = '#4ade80'
              textColor = '#15803d'
            } else if (idx === selectedOption) {
              bgColor = '#fef2f2'
              borderColor = '#f87171'
              textColor = '#b91c1c'
            } else {
              opacity = '0.4'
            }
          }

          return (
            <motion.button
              key={idx}
              onClick={() => selectedOption === null && onSelect(idx)}
              className="p-4 rounded-2xl border-2 text-sm font-semibold transition-colors text-left"
              style={{ borderColor, backgroundColor: bgColor, color: textColor, opacity }}
              animate={
                selectedOption !== null && idx === exercise.correct
                  ? { scale: [1, 1.04, 1] }
                  : {}
              }
              transition={{ duration: 0.3 }}
            >
              {opt}
            </motion.button>
          )
        })}
      </div>
      {selectedOption !== null && (
        <motion.p
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center text-sm font-medium"
          style={{ color: selectedOption === exercise.correct ? '#15803d' : '#b91c1c' }}
        >
          {selectedOption === exercise.correct ? '✅ Corretto!' : `❌ La risposta era: ${exercise.options![exercise.correct!]}`}
        </motion.p>
      )}
    </div>
  )
}

// ── TypingExercise ────────────────────────────────────────────────────────────

function TypingExercise({
  exercise,
  userInput,
  isCorrect,
  onInputChange,
  onSubmit,
}: {
  exercise: Exercise
  userInput: string
  isCorrect: boolean | null
  onInputChange: (v: string) => void
  onSubmit: () => void
}) {
  return (
    <div className="flex flex-col gap-5">
      <p className="text-xl font-bold text-gray-800 text-center leading-snug">
        {exercise.question}
      </p>
      {exercise.hint && (
        <p className="text-xs text-gray-400 text-center italic">{exercise.hint}</p>
      )}
      <input
        type="text"
        inputMode={/^\d+([.,]\d+)?$/.test(exercise.answer ?? '') ? 'numeric' : 'text'}
        value={userInput}
        onChange={e => isCorrect === null && onInputChange(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && isCorrect === null && userInput.trim() && onSubmit()}
        disabled={isCorrect !== null}
        className="w-full border-2 rounded-2xl px-4 py-4 text-center text-2xl font-bold focus:outline-none disabled:opacity-60"
        style={{ borderColor: isCorrect === null ? '#d8b4fe' : isCorrect ? '#4ade80' : '#f87171' }}
        placeholder="Scrivi qui..."
        autoFocus
      />
      {isCorrect === null ? (
        <button
          onClick={onSubmit}
          disabled={!userInput.trim()}
          className="w-full py-4 rounded-2xl font-bold text-white text-base transition-all disabled:opacity-40"
          style={{ backgroundColor: '#9333ea' }}
        >
          Conferma
        </button>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center font-bold text-lg py-3 rounded-2xl"
          style={{
            backgroundColor: isCorrect ? '#f0fdf4' : '#fef2f2',
            color: isCorrect ? '#15803d' : '#b91c1c',
          }}
        >
          {isCorrect ? '✅ Corretto!' : `❌ La risposta è: ${exercise.answer}`}
        </motion.div>
      )}
    </div>
  )
}

// ── FlashcardExercise ─────────────────────────────────────────────────────────

function FlashcardExercise({
  exercise,
  flipped,
  onFlip,
  onResult,
}: {
  exercise: Exercise
  flipped: boolean
  onFlip: () => void
  onResult: (correct: boolean) => void
}) {
  return (
    <div className="flex flex-col gap-6 items-center">
      <div
        className="w-full min-h-[200px] rounded-2xl border-2 p-6 flex items-center justify-center"
        style={{ backgroundColor: '#fdf4ff', borderColor: '#d8b4fe' }}
      >
        <AnimatePresence mode="wait">
          {!flipped ? (
            <motion.div
              key="front"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="text-center"
            >
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#a855f7' }}>
                Domanda
              </p>
              <p className="text-lg font-semibold text-gray-800 leading-snug">{exercise.front}</p>
            </motion.div>
          ) : (
            <motion.div
              key="back"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="text-center"
            >
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#16a34a' }}>
                Risposta
              </p>
              <p className="text-base text-gray-700 leading-relaxed">{exercise.back}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!flipped ? (
        <button
          onClick={onFlip}
          className="px-8 py-4 rounded-2xl font-bold text-white text-base w-full"
          style={{ backgroundColor: '#9333ea' }}
        >
          Mostra risposta
        </button>
      ) : (
        <div className="flex gap-3 w-full">
          <button
            onClick={() => onResult(false)}
            className="flex-1 py-4 rounded-2xl font-bold border-2 text-sm"
            style={{ borderColor: '#fca5a5', backgroundColor: '#fef2f2', color: '#b91c1c' }}
          >
            🔄 Riprovo
          </button>
          <button
            onClick={() => onResult(true)}
            className="flex-1 py-4 rounded-2xl font-bold border-2 text-sm"
            style={{ borderColor: '#86efac', backgroundColor: '#f0fdf4', color: '#15803d' }}
          >
            ✅ Ho capito
          </button>
        </div>
      )}
    </div>
  )
}

// ── ExitDialogContent ─────────────────────────────────────────────────────────

function ExitDialogContent({
  currentIdx, total, onContinue, onExit,
}: {
  currentIdx: number; total: number; onContinue: () => void; onExit: () => void
}) {
  const done = currentIdx
  const pct  = total > 0 ? (done / total) * 100 : 0

  return (
    <div className="px-6 pt-4 pb-8 flex flex-col gap-6">
      {/* Icon + heading */}
      <div className="flex flex-col items-center gap-3 text-center">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center text-4xl"
          style={{ background: 'linear-gradient(135deg,#fde68a,#fbbf24)' }}
        >
          ⚡
        </div>
        <div>
          <p className="text-xl font-extrabold text-gray-900 leading-tight">
            Non arrenderti!
          </p>
          <p className="text-sm text-gray-500 mt-1 leading-relaxed">
            Stai andando alla grande — il progresso<br />non verrà salvato se esci ora.
          </p>
        </div>
      </div>

      {/* Progress recap */}
      <div className="rounded-2xl px-4 py-3 flex flex-col gap-2" style={{ backgroundColor: '#fdf4ff' }}>
        <div className="flex justify-between items-center">
          <span className="text-xs font-semibold text-gray-500">Progresso lezione</span>
          <span className="text-xs font-bold" style={{ color: '#9333ea' }}>
            {done}/{total} esercizi
          </span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: '#ede9fe' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg,#a855f7,#7c3aed)' }}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col gap-3">
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onContinue}
          className="w-full py-4 rounded-2xl font-extrabold text-base text-white shadow-lg"
          style={{ background: 'linear-gradient(135deg,#a855f7,#7c3aed)', boxShadow: '0 6px 24px rgba(124,58,237,0.35)' }}
        >
          Continua a imparare! 🚀
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onExit}
          className="w-full py-3.5 rounded-2xl font-bold text-sm text-gray-400 hover:text-gray-600 transition-colors"
        >
          Esci dalla lezione
        </motion.button>
      </div>
    </div>
  )
}

// ── LessonEngine ──────────────────────────────────────────────────────────────

export default function LessonEngine({ lesson, onFinish, onClose }: Props) {
  const exercises = lesson.exercises as Exercise[]

  const [currentIdx, setCurrentIdx]         = useState(0)
  const [selectedOption, setSelectedOption] = useState<number | null>(null)
  const [isCorrect, setIsCorrect]           = useState<boolean | null>(null)
  const [userInput, setUserInput]           = useState('')
  const [flipped, setFlipped]               = useState(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)

  // Accumulate results via ref so doAdvance always sees the latest values
  const resultsRef = useRef({ correct: 0, mistakes: [] as LocalMistake[] })

  const shakeControls = useAnimation()
  const onFinishRef   = useRef(onFinish)
  useEffect(() => { onFinishRef.current = onFinish }, [onFinish])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowExitConfirm(true)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const exercise = exercises[currentIdx]

  // ── Advance to next exercise ─────────────────────────────────────────────

  const doAdvance = useCallback((next: number) => {
    if (next >= exercises.length) {
      onFinishRef.current({
        correct:  resultsRef.current.correct,
        total:    exercises.length,
        mistakes: resultsRef.current.mistakes,
      })
      return
    }
    shakeControls.stop()
    setCurrentIdx(next)
    setSelectedOption(null)
    setIsCorrect(null)
    setUserInput('')
    setFlipped(false)
  }, [exercises.length, shakeControls])

  // Auto-advance after 1200 ms for quiz/typing feedback
  useEffect(() => {
    if (exercise.type === 'flashcard') return
    if (isCorrect === null) return
    const t = setTimeout(() => doAdvance(currentIdx + 1), 1200)
    return () => clearTimeout(t)
  }, [isCorrect, currentIdx, exercise.type, doAdvance])

  // ── Quiz handler ─────────────────────────────────────────────────────────

  function handleQuizSelect(idx: number) {
    if (selectedOption !== null) return
    const correct = idx === exercise.correct!
    setSelectedOption(idx)
    setIsCorrect(correct)

    if (correct) {
      resultsRef.current.correct += 1
    } else {
      const mistake: LocalMistake = {
        exerciseId:    exercise.id,
        topic:         exercise.topic,
        question:      exercise.question!,
        correctAnswer: exercise.options![exercise.correct!],
        userAnswer:    exercise.options![idx],
      }
      resultsRef.current.mistakes = [...resultsRef.current.mistakes, mistake]
      shakeControls.start({ x: [0, -8, 8, -8, 8, 0], transition: { duration: 0.4 } })
      storage.addMistake({
        userId:     'user_1',
        subject:    'matematica',
        topic:      exercise.topic,
        exerciseId: exercise.id,
        severity:   'medium',
        status:     'open',
        count:      1,
      })
    }
  }

  // ── Typing handler ───────────────────────────────────────────────────────

  function handleTypingSubmit() {
    if (isCorrect !== null) return
    const correct = userInput.trim().toLowerCase() === exercise.answer!.toLowerCase()
    setIsCorrect(correct)

    if (correct) {
      resultsRef.current.correct += 1
    } else {
      const mistake: LocalMistake = {
        exerciseId:    exercise.id,
        topic:         exercise.topic,
        question:      exercise.question!,
        correctAnswer: exercise.answer!,
        userAnswer:    userInput.trim(),
      }
      resultsRef.current.mistakes = [...resultsRef.current.mistakes, mistake]
      shakeControls.start({ x: [0, -8, 8, -8, 8, 0], transition: { duration: 0.4 } })
      storage.addMistake({
        userId:     'user_1',
        subject:    'matematica',
        topic:      exercise.topic,
        exerciseId: exercise.id,
        severity:   'medium',
        status:     'open',
        count:      1,
      })
    }
  }

  // ── Flashcard handler ────────────────────────────────────────────────────

  function handleFlashcardResult(correct: boolean) {
    if (correct) {
      resultsRef.current.correct += 1
    } else {
      const mistake: LocalMistake = {
        exerciseId:    exercise.id,
        topic:         exercise.topic,
        question:      exercise.front!,
        correctAnswer: exercise.back!,
        userAnswer:    '(non ricordato)',
      }
      resultsRef.current.mistakes = [...resultsRef.current.mistakes, mistake]
      storage.addMistake({
        userId:     'user_1',
        subject:    'matematica',
        topic:      exercise.topic,
        exerciseId: exercise.id,
        severity:   'medium',
        status:     'open',
        count:      1,
      })
    }
    doAdvance(currentIdx + 1)
  }

  // ── Progress ─────────────────────────────────────────────────────────────

  const progress = exercises.length > 0 ? ((currentIdx) / exercises.length) * 100 : 0

  // ── Render ───────────────────────────────────────────────────────────────

  const typeLabel =
    exercise.type === 'quiz'      ? '🎯 Scegli la risposta giusta' :
    exercise.type === 'typing'    ? '✏️ Scrivi la risposta' :
    '🃏 Carta da ricordare'

  return (
    <div className="fixed inset-0 z-[200] bg-white flex flex-col">

      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-gray-500 truncate">{lesson.title}</p>
          <p className="text-xs text-gray-400 truncate">{lesson.objective}</p>
        </div>
        <span className="text-xs font-bold text-gray-400 shrink-0">
          {currentIdx + 1}/{exercises.length}
        </span>
        <button
          onClick={() => setShowExitConfirm(true)}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500 font-bold text-lg shrink-0"
          aria-label="Esci dalla lezione"
        >
          ×
        </button>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-gray-100">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: '#9333ea' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
      </div>

      {/* Exit confirm dialog */}
      <AnimatePresence>
        {showExitConfirm && (
          <motion.div
            key="exit-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center"
            style={{ backdropFilter: 'blur(6px)', backgroundColor: 'rgba(0,0,0,0.55)' }}
          >
            <motion.div
              initial={{ y: '100%', scale: 1 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="sm:hidden w-full bg-white rounded-t-3xl overflow-hidden shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full bg-gray-200" />
              </div>
              <ExitDialogContent
                currentIdx={currentIdx}
                total={exercises.length}
                onContinue={() => setShowExitConfirm(false)}
                onExit={onClose}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 24 }}
              animate={{ opacity: 1, scale: 1,    y: 0  }}
              exit={{ opacity: 0, scale: 0.9,  y: 12 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="hidden sm:block w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <ExitDialogContent
                currentIdx={currentIdx}
                total={exercises.length}
                onContinue={() => setShowExitConfirm(false)}
                onExit={onClose}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-8 flex flex-col justify-center max-w-lg mx-auto w-full">
        <p className="text-xs font-bold uppercase tracking-widest text-center mb-6" style={{ color: '#9333ea' }}>
          {typeLabel}
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentIdx}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.22 }}
          >
            <motion.div animate={shakeControls}>
              {exercise.type === 'quiz' && (
                <QuizExercise
                  exercise={exercise}
                  selectedOption={selectedOption}
                  onSelect={handleQuizSelect}
                />
              )}
              {exercise.type === 'typing' && (
                <TypingExercise
                  exercise={exercise}
                  userInput={userInput}
                  isCorrect={isCorrect}
                  onInputChange={setUserInput}
                  onSubmit={handleTypingSubmit}
                />
              )}
              {exercise.type === 'flashcard' && (
                <FlashcardExercise
                  exercise={exercise}
                  flipped={flipped}
                  onFlip={() => setFlipped(true)}
                  onResult={handleFlashcardResult}
                />
              )}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
