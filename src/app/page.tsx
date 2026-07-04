'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import DailyLearningCard from '@/components/DailyLearningCard'
import MotivationBlock from '@/components/MotivationBlock'

type AuthResp = { user?: { role: string } | null; child?: unknown | null }
type SubjectProgress = { completed: number; total: number; stars: number }
type ProgressData = Record<string, SubjectProgress>

// ── Subject data ──────────────────────────────────────────────────────────────

type SubjectItem = {
  id: string; emoji: string; name: string; bg: string; accent: string; href: string
}

const LANGUAGES: SubjectItem[] = [
  { id: 'italiano', emoji: '🇮🇹', name: 'Italiano', bg: '#f0fdf4', accent: '#16a34a', href: '/italiano' },
  { id: 'francais', emoji: '🇫🇷', name: 'Français', bg: '#eff6ff', accent: '#2563eb', href: '/francais' },
  { id: 'english',  emoji: '🇬🇧', name: 'English',  bg: '#fff1f2', accent: '#dc2626', href: '/english'  },
  { id: 'russo',    emoji: '🇷🇺', name: 'Russo',    bg: '#f5f3ff', accent: '#7c3aed', href: '/russo'    },
  { id: 'ucraino',  emoji: '🇺🇦', name: 'Ucraino',  bg: '#fefce8', accent: '#ca8a04', href: '/ucraino'  },
]

const SUBJECTS: SubjectItem[] = [
  { id: 'matematica',  emoji: '🔢', name: 'Matematica',        bg: '#fdf4ff', accent: '#9333ea', href: '/matematica'  },
  { id: 'logica',      emoji: '🧠', name: 'Logica',            bg: '#ecfeff', accent: '#0891b2', href: '/logica'      },
  { id: 'natura',      emoji: '🌿', name: 'Natura e Ambiente', bg: '#f0fdf4', accent: '#16a34a', href: '/natura'      },
  { id: 'geografia',   emoji: '🗺️', name: 'Geografia',         bg: '#fff7ed', accent: '#ea580c', href: '/geografia'   },
  { id: 'informatica', emoji: '💻', name: 'Informatica',       bg: '#eff6ff', accent: '#3b82f6', href: '/informatica' },
]

// ── CTA helper ────────────────────────────────────────────────────────────────

function cta(completed: number, total: number): string {
  if (completed >= total && total > 0) return 'Ripeti →'
  if (completed > 0) return 'Continua →'
  return 'Inizia →'
}

// ── Desktop card ──────────────────────────────────────────────────────────────

function DesktopCard({ s, large = false, prog }: { s: SubjectItem; large?: boolean; prog?: SubjectProgress }) {
  const { completed = 0, total = 5, stars = 0 } = prog ?? {}
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <Link href={s.href} aria-label={`Vai a ${s.name}`}
      className={[
        'bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col items-center',
        large ? 'p-5 gap-3' : 'p-4 gap-2.5',
        'hover:shadow-xl hover:-translate-y-2 transition-all duration-200',
      ].join(' ')}>

      {/* Progress bar at top */}
      <div className="w-full h-1 bg-gray-100 rounded-full mb-1 overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: s.accent }} />
      </div>

      <div className={`rounded-2xl flex items-center justify-center ${large ? 'w-16 h-16 text-4xl' : 'w-14 h-14 text-3xl'}`}
        style={{ backgroundColor: s.bg }}>
        {s.emoji}
      </div>
      <h3 className="text-sm font-semibold text-gray-800 text-center leading-snug">{s.name}</h3>

      <div className="w-full mt-auto pt-1">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500">{completed} / {total} lezioni</span>
          {stars > 0 && (
            <span className="text-xs font-semibold" style={{ color: s.accent }}>⭐ {stars}</span>
          )}
        </div>
        <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: s.accent }} />
        </div>
        <p className="text-xs font-medium mt-1.5 text-center" style={{ color: s.accent }}>
          {cta(completed, total)}
        </p>
      </div>
    </Link>
  )
}

// ── Mobile card ───────────────────────────────────────────────────────────────

function MobileCard({ s, prog }: { s: SubjectItem; prog?: SubjectProgress }) {
  const { completed = 0, total = 5, stars = 0 } = prog ?? {}
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <Link href={s.href} aria-label={`Vai a ${s.name}`}
      className="bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col items-center p-3 gap-2 hover:shadow-md hover:-translate-y-1 transition-all duration-200">

      <div className="w-full h-0.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: s.accent }} />
      </div>

      <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl"
        style={{ backgroundColor: s.bg }}>
        {s.emoji}
      </div>
      <h3 className="text-xs font-semibold text-gray-800 text-center leading-tight">{s.name}</h3>

      <div className="w-full mt-auto">
        <div className="flex items-center justify-between mb-0.5">
          <span className="text-[10px] text-gray-400">{completed}/{total}</span>
          {stars > 0 && <span className="text-[10px]" style={{ color: s.accent }}>⭐{stars}</span>}
        </div>
        <div className="h-1 w-full bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: s.accent }} />
        </div>
        <p className="text-[10px] font-medium mt-1 text-center" style={{ color: s.accent }}>
          {cta(completed, total)}
        </p>
      </div>
    </Link>
  )
}

// ── Home page ─────────────────────────────────────────────────────────────────

function HomeContent() {
  const [progress, setProgress] = useState<ProgressData>({})

  useEffect(() => {
    fetch('/api/lesson-progress/summary')
      .then(r => r.json())
      .then((d: ProgressData) => setProgress(d))
      .catch(() => {})
  }, [])

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex flex-col gap-6 sm:gap-8">

      <section aria-label="Attività di oggi">
        <DailyLearningCard />
      </section>

      {/* MOBILE: two columns side by side */}
      <div className="md:hidden grid grid-cols-2 gap-3 items-start">
        <div>
          <div className="flex items-center justify-center gap-1.5 mb-2.5">
            <span className="text-base">🌍</span>
            <span className="text-sm font-bold text-gray-700">Lingue</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {LANGUAGES.map(s => <MobileCard key={s.id} s={s} prog={progress[s.id]} />)}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-center gap-1.5 mb-2.5">
            <span className="text-base">📚</span>
            <span className="text-sm font-bold text-gray-700">Materie</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {SUBJECTS.map(s => <MobileCard key={s.id} s={s} prog={progress[s.id]} />)}
          </div>
        </div>
      </div>

      {/* DESKTOP: stacked sections */}
      <div className="hidden md:flex flex-col gap-10">
        <section aria-label="Lingue">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-700 mb-4">
            <span className="text-xl">🌍</span> Lingue
          </h2>
          <div className="grid grid-cols-5 gap-4">
            {LANGUAGES.map(s => <DesktopCard key={s.id} s={s} large prog={progress[s.id]} />)}
          </div>
        </section>
        <section aria-label="Materie">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-700 mb-4">
            <span className="text-xl">📚</span> Materie
          </h2>
          <div className="grid grid-cols-5 gap-4">
            {SUBJECTS.map(s => <DesktopCard key={s.id} s={s} prog={progress[s.id]} />)}
          </div>
        </section>
      </div>

      <MotivationBlock />
    </div>
  )
}

// ── Auth gate ─────────────────────────────────────────────────────────────────

export default function Home() {
  const router = useRouter()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    localStorage.clear()

    fetch('/api/auth/me')
      .then(r => r.json())
      .then((d: AuthResp) => {
        if (d.child)                         setReady(true)
        else if (d.user?.role === 'teacher') router.replace('/teacher')
        else                                 router.replace('/login')
      })
      .catch(() => router.replace('/login'))
  }, [router])

  if (!ready) return null
  return <HomeContent />
}
