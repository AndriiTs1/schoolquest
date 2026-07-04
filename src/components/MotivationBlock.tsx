'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'

const COLORS = [
  { accent: '#ea580c', bg: '#fff7ed' },
  { accent: '#ca8a04', bg: '#fefce8' },
  { accent: '#16a34a', bg: '#f0fdf4' },
]

const QUOTES = [
  'Sei pronta? Impariamo insieme!',
  'Ogni giorno un passo avanti!',
  'Bravissima, continua così!',
  'Imparare è un superpotere!',
]

function AnimatedNumber({ value }: { value: number }) {
  const [displayed, setDisplayed] = useState(0)
  const fromRef = useRef(0)

  useEffect(() => {
    const from = fromRef.current
    const to   = value
    fromRef.current = to
    if (from === to) return

    const duration = 700
    const start    = performance.now()
    function tick(now: number) {
      const t     = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplayed(Math.round(from + (to - from) * eased))
      if (t < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [value])

  return <span>{displayed}</span>
}

export default function MotivationBlock() {
  const [stats, setStats] = useState<{ stars: number; streak: number; medals: number } | null>(null)
  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)])

  useEffect(() => {
    fetch('/api/child-stats')
      .then(r => r.json())
      .then((d: { stars: number; streak: number; medals: number }) => setStats(d))
      .catch(() => setStats({ stars: 0, streak: 0, medals: 0 }))
  }, [])

  const loaded = stats !== null
  const s      = stats ?? { stars: 0, streak: 0, medals: 0 }

  const rows = [
    { emoji: '🔥', value: s.streak, label: 'giorni di fila' },
    { emoji: '⭐', value: s.stars,  label: 'stelle'         },
    { emoji: '🏆', value: s.medals, label: 'lezioni'        },
  ]

  return (
    <section aria-label="Motivazione">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex divide-x divide-gray-100">
          {rows.map((row, i) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: i * 0.08 }}
              className="flex-1 flex flex-col items-center gap-0.5 py-4 px-2"
            >
              <motion.span
                className="text-2xl leading-none"
                role="img"
                aria-label={row.label}
                animate={loaded && row.value > 0 ? { scale: [1, 1.25, 1] } : { scale: 1 }}
                transition={{ duration: 0.4, delay: 0.5 + i * 0.1 }}
              >
                {row.emoji}
              </motion.span>

              <span
                className="text-lg font-extrabold leading-none tabular-nums"
                style={{ color: loaded ? COLORS[i].accent : '#d1d5db' }}
              >
                <AnimatedNumber value={row.value} />
              </span>

              <span className="text-xs text-gray-500 text-center leading-tight">{row.label}</span>

              {loaded && row.value > 0 && (
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.5, delay: 0.6 + i * 0.1 }}
                  className="h-0.5 w-8 rounded-full mt-1"
                  style={{ backgroundColor: COLORS[i].accent, opacity: 0.4 }}
                />
              )}
            </motion.div>
          ))}
        </div>

        <div className="px-5 py-3" style={{ backgroundColor: '#eff6ff' }}>
          <p className="text-sm font-medium text-center" style={{ color: '#1d4ed8' }}>
            💬 &ldquo;{quote}&rdquo;
          </p>
        </div>
      </div>
    </section>
  )
}
