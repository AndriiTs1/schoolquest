'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { storage } from '@/lib/storage'
import type { Mission, Mistake, MissionType } from '@/types'

// ── Constants ─────────────────────────────────────────────────────────────────

const USER_ID  = 'user_1'

// ── Types ─────────────────────────────────────────────────────────────────────

type AuthUser = { id: string; name: string; email: string; role: string; classIds: string[] }

const SUBJECTS: Record<string, { label: string; emoji: string; color: string }> = {
  italiano:    { label: 'Italiano',          emoji: '🇮🇹', color: '#16a34a' },
  matematica:  { label: 'Matematica',        emoji: '🔢', color: '#9333ea' },
  francais:    { label: 'Français',          emoji: '🇫🇷', color: '#2563eb' },
  english:     { label: 'English',           emoji: '🇬🇧', color: '#dc2626' },
  russo:       { label: 'Russo',             emoji: '🇷🇺', color: '#7c3aed' },
  ucraino:     { label: 'Ucraino',           emoji: '🇺🇦', color: '#ca8a04' },
  logica:      { label: 'Logica',            emoji: '🧠', color: '#0891b2' },
  natura:      { label: 'Natura e Ambiente', emoji: '🌿', color: '#16a34a' },
  geografia:   { label: 'Geografia',         emoji: '🗺️', color: '#ea580c' },
  informatica: { label: 'Informatica',       emoji: '💻', color: '#3b82f6' },
}

const SUBJECT_KEYS = Object.keys(SUBJECTS)

const DUE_OPTIONS = [
  { label: 'Oggi',                days: 0 },
  { label: 'Domani',              days: 1 },
  { label: 'In 3 giorni',        days: 3 },
  { label: 'La prossima settimana', days: 7 },
]

function addDays(n: number): string {
  const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10)
}

// ── Progress Tab ──────────────────────────────────────────────────────────────

function ProgressTab({ missions }: { missions: Mission[] }) {
  const rows = SUBJECT_KEYS.map(key => {
    const sub       = missions.filter(m => m.subject === key)
    const completed = sub.filter(m => m.status === 'completed').length
    const total     = sub.length
    const stars     = sub.filter(m => m.status === 'completed')
                         .reduce((acc, m) => acc + (m.reward?.stars ?? 0), 0)
    const pct       = total > 0 ? Math.round((completed / total) * 100) : 0
    return { key, completed, total, stars, pct }
  }).filter(r => r.total > 0)

  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
        <p className="text-4xl mb-3">📊</p>
        <p className="text-sm text-gray-500">Nessun dato disponibile. Lo studente deve completare qualche lezione prima.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-3 mb-1">
        {[
          { label: 'Materie attive',   value: rows.length,                           color: '#2563eb' },
          { label: 'Missioni totali',  value: missions.length,                       color: '#9333ea' },
          { label: 'Stelle guadagnate', value: missions.filter(m=>m.status==='completed').reduce((a,m)=>a+(m.reward?.stars??0),0), color: '#ca8a04' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3 text-center">
            <p className="text-xl font-extrabold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5 leading-tight">{s.label}</p>
          </div>
        ))}
      </div>

      {rows.map(r => {
        const s = SUBJECTS[r.key]
        return (
          <div key={r.key} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">{s.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-800">{s.label}</p>
                <p className="text-xs text-gray-500">{r.completed}/{r.total} missioni · ⭐ {r.stars} stelle</p>
              </div>
              <span className="text-sm font-extrabold" style={{ color: s.color }}>{r.pct}%</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: s.color + '20' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: s.color }}
                initial={{ width: 0 }}
                animate={{ width: `${r.pct}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Mistakes Tab ──────────────────────────────────────────────────────────────

function MistakesTab({ mistakes }: { mistakes: Mistake[] }) {
  const open = mistakes.filter(m => m.status === 'open').sort((a,b) => b.count - a.count)

  if (open.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
        <p className="text-4xl mb-3">✅</p>
        <p className="text-sm font-semibold text-gray-700">Nessun errore aperto!</p>
        <p className="text-xs text-gray-500 mt-1">Nessuna difficoltà in questo momento.</p>
      </div>
    )
  }

  const bySubject: Record<string, Mistake[]> = {}
  for (const m of open) {
    if (!bySubject[m.subject]) bySubject[m.subject] = []
    bySubject[m.subject].push(m)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
          style={{ backgroundColor: '#fef2f2' }}>⚠️</div>
        <div>
          <p className="text-sm font-bold text-gray-800">{open.length} aree da migliorare</p>
          <p className="text-xs text-gray-500">Argomenti dove lo studente ha commesso errori ripetuti</p>
        </div>
      </div>

      {Object.entries(bySubject).map(([subj, items]) => {
        const s = SUBJECTS[subj] ?? { label: subj, emoji: '📚', color: '#6b7280' }
        return (
          <div key={subj} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <span>{s.emoji}</span>
              <p className="text-sm font-bold" style={{ color: s.color }}>{s.label}</p>
              <span className="ml-auto text-xs text-gray-400">{items.length} argomenti</span>
            </div>
            <div className="flex flex-col gap-2">
              {items.map(m => (
                <div key={m.id} className="flex items-center gap-2 bg-red-50 rounded-xl px-3 py-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 truncate">{m.topic}</p>
                    <p className="text-xs text-gray-500">Ripetuto {m.count}× · {m.severity === 'high' ? '🔴 Alta priorità' : m.severity === 'medium' ? '🟡 Media' : '🟢 Bassa'}</p>
                  </div>
                  <span className="text-lg font-extrabold text-red-400 shrink-0">{m.count}</span>
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Assign Tab ────────────────────────────────────────────────────────────────

function AssignTab({ onSave }: { onSave: () => void }) {
  const [subject, setSubject] = useState('italiano')
  const [title,   setTitle]   = useState('')
  const [type,    setType]    = useState<MissionType>('exercise')
  const [dueIdx,  setDueIdx]  = useState(1)
  const [stars,   setStars]   = useState(15)
  const [saved,   setSaved]   = useState(false)

  const TYPES: { key: MissionType; label: string }[] = [
    { key: 'exercise', label: '✏️ Esercizio' },
    { key: 'reading',  label: '📖 Lettura' },
    { key: 'practice', label: '🔄 Pratica' },
    { key: 'challenge',label: '🏆 Sfida' },
  ]

  async function handleSave() {
    if (!title.trim()) return
    await storage.saveMission({
      id:        `teacher-${Date.now()}`,
      userId:    USER_ID,
      createdBy: { type: 'teacher', id: 'teacher_1' },
      title:     title.trim(),
      subject,
      type,
      status:    'pending',
      priority:  'normal',
      dueDate:   addDays(DUE_OPTIONS[dueIdx].days),
      createdAt: new Date().toISOString(),
      reward:    { stars },
    })
    setSaved(true)
    setTimeout(() => { setSaved(false); setTitle(''); onSave() }, 1500)
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-4">
      <div>
        <h2 className="text-base font-bold text-gray-800">📋 Assegna compito allo studente</h2>
        <p className="text-xs text-gray-500 mt-0.5">Il compito apparirà nella sua lista missioni</p>
      </div>

      {/* Subject */}
      <div>
        <p className="text-xs font-semibold text-gray-500 mb-1.5">Materia</p>
        <div className="flex flex-wrap gap-1.5">
          {SUBJECT_KEYS.map(k => {
            const s = SUBJECTS[k]
            return (
              <button key={k} onClick={() => setSubject(k)}
                className="px-2.5 py-1 rounded-full text-xs font-semibold border transition-all"
                style={{
                  backgroundColor: subject === k ? s.color + '18' : '#f9fafb',
                  borderColor:     subject === k ? s.color : '#e5e7eb',
                  color:           subject === k ? s.color : '#6b7280',
                }}>
                {s.emoji} {s.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Type */}
      <div>
        <p className="text-xs font-semibold text-gray-500 mb-1.5">Tipo</p>
        <div className="flex gap-2">
          {TYPES.map(t => (
            <button key={t.key} onClick={() => setType(t.key)}
              className="flex-1 py-2 rounded-xl text-xs font-semibold border transition-all"
              style={{
                backgroundColor: type === t.key ? '#eff6ff' : '#f9fafb',
                borderColor:     type === t.key ? '#2563eb' : '#e5e7eb',
                color:           type === t.key ? '#2563eb' : '#6b7280',
              }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Title */}
      <div>
        <p className="text-xs font-semibold text-gray-500 mb-1.5">Descrizione</p>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder={`Es: Leggi pagina 24 di ${SUBJECTS[subject]?.label}...`}
          className="w-full border rounded-xl px-3 py-2.5 text-sm text-gray-700 focus:outline-none transition-colors"
          style={{ borderColor: '#e5e7eb' }}
        />
      </div>

      {/* Due date */}
      <div>
        <p className="text-xs font-semibold text-gray-500 mb-1.5">Scadenza</p>
        <div className="flex gap-2">
          {DUE_OPTIONS.map((o, i) => (
            <button key={i} onClick={() => setDueIdx(i)}
              className="flex-1 py-2 rounded-xl text-xs font-semibold border transition-all"
              style={{
                backgroundColor: dueIdx === i ? '#eff6ff' : '#f9fafb',
                borderColor:     dueIdx === i ? '#2563eb' : '#e5e7eb',
                color:           dueIdx === i ? '#2563eb' : '#6b7280',
              }}>
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stars */}
      <div>
        <p className="text-xs font-semibold text-gray-500 mb-1.5">Stelle ⭐ {stars}</p>
        <div className="flex gap-2">
          {[5,10,15,20,25,30].map(n => (
            <button key={n} onClick={() => setStars(n)}
              className="flex-1 py-2 rounded-xl text-xs font-bold border transition-all"
              style={{
                backgroundColor: stars === n ? '#fefce8' : '#f9fafb',
                borderColor:     stars === n ? '#ca8a04' : '#e5e7eb',
                color:           stars === n ? '#ca8a04' : '#6b7280',
              }}>
              {n}
            </button>
          ))}
        </div>
      </div>

      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={handleSave}
        disabled={!title.trim() || saved}
        className="w-full py-4 rounded-2xl font-extrabold text-sm text-white disabled:opacity-40 transition-all"
        style={{
          background: saved
            ? 'linear-gradient(135deg,#16a34a,#15803d)'
            : 'linear-gradient(135deg,#16a34a,#15803d)',
        }}
      >
        {saved ? '✅ Compito assegnato!' : '📤 Assegna compito'}
      </motion.button>
    </div>
  )
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

function TeacherDashboard({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const [tab,      setTab]      = useState<'progressi' | 'errori' | 'assegna'>('progressi')
  const [missions, setMissions] = useState<Mission[]>([])
  const [mistakes, setMistakes] = useState<Mistake[]>([])

  const reload = useCallback(() => {
    storage.getAllMissions(USER_ID).then(setMissions).catch(() => {})
    storage.getDailyState(USER_ID).then(s => setMistakes(s.mistakes)).catch(() => {})
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const TABS = [
    { key: 'progressi' as const, label: '📊 Progressi' },
    { key: 'errori'    as const, label: '❌ Errori'    },
    { key: 'assegna'   as const, label: '📋 Assegna'   },
  ]

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f0fdf4' }}>
      <div className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-base font-extrabold text-gray-900">👩‍🏫 {user.name}</h1>
            <p className="text-xs text-gray-500">Pannello di gestione classe</p>
          </div>
          <button onClick={onLogout}
            className="text-xs text-gray-400 hover:text-gray-700 transition-colors px-3 py-1.5 rounded-lg bg-gray-50">
            Esci
          </button>
        </div>
        <div className="max-w-2xl mx-auto px-4 flex gap-1 pb-2">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className="flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{
                backgroundColor: tab === t.key ? '#f0fdf4' : 'transparent',
                color:           tab === t.key ? '#16a34a' : '#64748b',
              }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-5">
        <AnimatePresence mode="wait">
          {tab === 'progressi' && (
            <motion.div key="progressi"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <ProgressTab missions={missions} />
            </motion.div>
          )}
          {tab === 'errori' && (
            <motion.div key="errori"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <MistakesTab mistakes={mistakes} />
            </motion.div>
          )}
          {tab === 'assegna' && (
            <motion.div key="assegna"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <AssignTab onSave={() => { reload(); setTab('progressi') }} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TeacherPage() {
  const router = useRouter()
  const [user,  setUser]  = useState<AuthUser | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then((d: { user?: AuthUser | null }) => {
        if (!d.user || d.user.role !== 'teacher') { router.replace('/login'); return }
        setUser(d.user)
        setReady(true)
      })
      .catch(() => router.replace('/login'))
  }, [router])

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  if (!ready || !user) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#f0fdf4' }}>
      <div style={{ fontSize:'32px', animation:'spin 1s linear infinite' }}>⏳</div>
    </div>
  )
  return <TeacherDashboard user={user} onLogout={handleLogout} />
}
