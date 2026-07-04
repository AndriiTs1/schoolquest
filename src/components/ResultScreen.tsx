'use client'

import { motion } from 'framer-motion'
import type { LocalMistake } from './LessonEngine'

interface Props {
  result: { correct: number; total: number; mistakes: LocalMistake[] }
  lessonTitle: string
  stars: number
  onRetry: () => void
  onHome: () => void
}

const starVariants = {
  hidden: { scale: 0, opacity: 0 },
  visible: (i: number) => ({
    scale: 1,
    opacity: 1,
    transition: {
      type: 'spring' as const,
      stiffness: 300,
      damping: 18,
      delay: 0.3 + i * 0.18,
    },
  }),
}

export default function ResultScreen({ result, lessonTitle, stars, onRetry, onHome }: Props) {
  const pct = result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0
  const shownMistakes = result.mistakes.slice(0, 3)

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(88,28,135,0.10)', backdropFilter: 'blur(4px)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-sm flex flex-col overflow-hidden"
      >
        {/* Stars header */}
        <div className="flex flex-col items-center pt-8 pb-4 px-6"
          style={{ background: 'linear-gradient(135deg,#fdf4ff 0%,#ede9fe 100%)' }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: '#9333ea' }}>
            {lessonTitle}
          </p>
          <div className="flex gap-3 mb-4">
            {[0, 1, 2].map(i => (
              <motion.span
                key={i}
                custom={i}
                variants={starVariants}
                initial="hidden"
                animate="visible"
                className="text-5xl leading-none"
                style={{ filter: i < stars ? 'none' : 'grayscale(1) opacity(0.25)' }}
              >
                ⭐
              </motion.span>
            ))}
          </div>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85 }}
            className="text-2xl font-extrabold text-gray-900"
          >
            {result.correct} su {result.total} corrette
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0 }}
            className="text-sm font-semibold mt-1"
            style={{ color: '#9333ea' }}
          >
            {pct}% — {stars === 3 ? 'Perfetto! 🎉' : stars === 2 ? 'Molto bene! 👍' : 'Continua ad allenarsi! 💪'}
          </motion.p>
        </div>

        {/* Mistakes */}
        {shownMistakes.length > 0 && (
          <div className="px-5 py-4 border-t border-gray-100">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-3">
              📝 Errori da rivedere
            </p>
            <div className="flex flex-col gap-2">
              {shownMistakes.map((m, i) => (
                <div
                  key={i}
                  className="rounded-xl px-3 py-2.5 text-sm"
                  style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca' }}
                >
                  <p className="font-medium text-gray-700 leading-snug text-xs truncate">{m.question}</p>
                  <p className="text-xs mt-0.5" style={{ color: '#15803d' }}>
                    ✓ {m.correctAnswer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 px-5 pb-6 pt-4">
          <button
            onClick={onRetry}
            className="flex-1 py-3.5 rounded-2xl font-bold border-2 text-sm transition-all hover:bg-gray-50"
            style={{ borderColor: '#d8b4fe', color: '#9333ea' }}
          >
            🔄 Riprova
          </button>
          <button
            onClick={onHome}
            className="flex-1 py-3.5 rounded-2xl font-bold text-white text-sm transition-all"
            style={{ backgroundColor: '#9333ea' }}
          >
            🏠 Torna a matematica
          </button>
        </div>
      </motion.div>
    </div>
  )
}
