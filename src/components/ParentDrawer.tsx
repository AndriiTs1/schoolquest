'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { LearningPackage, AIExercise } from '@/types'

// ── Types ─────────────────────────────────────────────────────────────────────

type ChildData = { id: string; name: string; avatar: string; grade: number; starsTotal: number; streakDays: number }
type AuthUser  = { id: string; name: string; email: string; role: string }

type DBAssignment = {
  id: string; title: string; description: string | null; subject: string
  reward_stars: number; deadline: string | null; status: string; created_at: string
}

type ChildStats = { starsTotal: number; streakDays: number; lessonsCount: number }

// ── Subject labels ────────────────────────────────────────────────────────────

const SUBJECT_LABELS: Record<string, { label: string; emoji: string; color: string }> = {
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

// ── Report tab ────────────────────────────────────────────────────────────────

function ReportTab({ child, stats, assignments }: {
  child: { id: string; name: string; avatar: string; starsTotal: number; streakDays: number } | null
  stats: ChildStats | null
  assignments: DBAssignment[]
}) {
  const completed = assignments.filter(a => a.status === 'completed').length
  const pending   = assignments.filter(a => a.status === 'pending').length

  return (
    <div className="flex flex-col gap-4">
      {child && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center gap-4">
            <span style={{ fontSize: '48px', lineHeight: 1 }}>{child.avatar}</span>
            <div>
              <h2 className="text-lg font-extrabold text-gray-900">{child.name.split(' ')[0]}</h2>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-sm font-semibold text-amber-600">⭐ {stats?.starsTotal ?? child.starsTotal} stelle</span>
                <span className="text-sm font-semibold text-orange-600">🔥 {stats?.streakDays ?? child.streakDays} giorni</span>
              </div>
              {stats && (
                <p className="text-xs text-gray-500 mt-1">{stats.lessonsCount} lezioni completate</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          { emoji: '✅', value: completed, label: 'Compiti completati', bg: '#f0fdf4', color: '#16a34a' },
          { emoji: '⏳', value: pending,   label: 'In attesa',          bg: '#fefce8', color: '#ca8a04' },
          { emoji: '📝', value: assignments.length, label: 'Totale',    bg: '#eff6ff', color: '#2563eb' },
        ].map(s => (
          <div key={s.label} className="rounded-2xl p-4 flex flex-col items-center gap-1.5"
            style={{ backgroundColor: s.bg }}>
            <span className="text-2xl">{s.emoji}</span>
            <span className="text-xl font-extrabold" style={{ color: s.color }}>{s.value}</span>
            <span className="text-xs text-center text-gray-500 leading-tight">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Missions tab ──────────────────────────────────────────────────────────────

function MissioniTab({ assignments }: { assignments: DBAssignment[] }) {
  if (assignments.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
        <p className="text-sm text-gray-400">Nessun compito assegnato</p>
        <p className="text-xs text-gray-300 mt-1">Vai su ➕ Aggiungi per creare un compito</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-50 px-4">
      {assignments.map(a => {
        const subject   = SUBJECT_LABELS[a.subject]
        const isExpired = a.deadline ? new Date(a.deadline) < new Date() : false
        const statusCfg = a.status === 'completed'
          ? { label: '✅ Completato', bg: '#f0fdf4', color: '#16a34a' }
          : isExpired
            ? { label: '❌ Scaduto',   bg: '#fff1f2', color: '#dc2626' }
            : { label: '⏳ In attesa', bg: '#fefce8', color: '#ca8a04' }
        return (
          <div key={a.id} className="flex items-start gap-3 py-3">
            <span className="text-xl shrink-0 mt-0.5">{subject?.emoji ?? '📌'}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 leading-snug">{a.title}</p>
              {a.description && a.description !== a.title && (
                <p className="text-xs text-gray-500 mt-0.5">{a.description}</p>
              )}
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: statusCfg.bg, color: statusCfg.color }}>
                  {statusCfg.label}
                </span>
                {a.reward_stars > 0 && (
                  <span className="text-xs text-amber-600 font-semibold">+{a.reward_stars} ⭐</span>
                )}
                {a.deadline && (
                  <span className="text-xs text-gray-400">
                    Scade: {new Date(a.deadline).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}
                  </span>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Add compito tab ───────────────────────────────────────────────────────────

function AggiungiTab({ kids, onSaved }: { kids: ChildData[]; onSaved: () => void }) {
  const [subject, setSubject] = useState('matematica')
  const [desc,    setDesc]    = useState('')
  const [stars,   setStars]   = useState(10)
  const [dueOpt,  setDueOpt]  = useState(0)
  const [saving,  setSaving]  = useState(false)
  const [toast,   setToast]   = useState(false)

  const DUE   = [{ label: 'Oggi', days: 0 }, { label: 'Domani', days: 1 }, { label: 'Questa settimana', days: 7 }]
  const STARS = [5, 10, 15, 20]
  const child     = kids[0]
  const childName = child?.name.split(' ')[0] ?? 'il bambino'

  async function handleAssign() {
    if (!child || saving) return
    setSaving(true)
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + DUE[dueOpt].days)
    dueDate.setHours(23, 59, 59, 0)
    const title = desc.trim() || (SUBJECT_LABELS[subject]?.label ?? subject)
    await fetch('/api/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description: desc.trim() || undefined, subject,
        targetIds: [child.id], rewardStars: stars, deadline: dueDate.toISOString(), source: 'parent' }),
    }).catch(() => {})
    setSaving(false); setDesc(''); setToast(true)
    setTimeout(() => setToast(false), 2500)
    onSaved()
  }

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-base font-bold text-gray-800">➕ Nuovo compito per {childName}</h2>

      <div>
        <p className="text-xs font-semibold text-gray-500 mb-2">Materia</p>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(SUBJECT_LABELS).map(([key, val]) => (
            <button key={key} onClick={() => setSubject(key)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all"
              style={{
                backgroundColor: subject === key ? val.color + '18' : '#f8fafc',
                borderColor:     subject === key ? val.color : 'transparent',
                color:           subject === key ? val.color : '#64748b',
              }}>
              {val.emoji} {val.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-500 mb-1.5">Descrizione (opzionale)</p>
        <input value={desc} onChange={e => setDesc(e.target.value)}
          placeholder="Es. Ripassa le frazioni..."
          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-blue-400 transition-colors" />
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-500 mb-1.5">Premio stelle</p>
        <div className="flex gap-1.5">
          {STARS.map(s => (
            <button key={s} onClick={() => setStars(s)}
              className="px-3 py-1.5 rounded-full text-xs font-bold border transition-all"
              style={{ backgroundColor: stars === s ? '#fef9c3' : '#f8fafc',
                       borderColor:     stars === s ? '#f59e0b' : 'transparent',
                       color:           stars === s ? '#b45309' : '#64748b' }}>
              ⭐ {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-gray-500 mb-1.5">Scadenza</p>
        <div className="flex gap-1.5">
          {DUE.map((opt, i) => (
            <button key={i} onClick={() => setDueOpt(i)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all"
              style={{ backgroundColor: dueOpt === i ? '#eff6ff' : '#f8fafc',
                       borderColor:     dueOpt === i ? '#3b82f6' : 'transparent',
                       color:           dueOpt === i ? '#2563eb' : '#64748b' }}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {toast ? (
          <motion.div key="toast"
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold"
            style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
            ✅ Compito assegnato a {childName}!
          </motion.div>
        ) : (
          <button key="btn" onClick={handleAssign} disabled={saving || !child}
            className="py-3 rounded-xl text-sm font-bold transition-all"
            style={{ backgroundColor: (!child || saving) ? '#e2e8f0' : '#3b82f6',
                     color:           (!child || saving) ? '#94a3b8' : '#ffffff' }}>
            {saving ? '⏳ Assegnando...' : `📤 Assegna a ${childName} →`}
          </button>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── AI tab ────────────────────────────────────────────────────────────────────

type AIStatus = 'idle' | 'loading' | 'success' | 'error'

function AITab({ kids, onAssigned }: { kids: ChildData[]; onAssigned: () => void }) {
  const [text,     setText]     = useState('')
  const [subject,  setSubject]  = useState('italiano')
  const [status,   setStatus]   = useState<AIStatus>('idle')
  const [pkg,      setPkg]      = useState<LearningPackage | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [toast,    setToast]    = useState(false)

  const child = kids[0]

  async function handleAnalyze() {
    if (!text.trim() || status === 'loading') return
    setStatus('loading'); setErrorMsg(null); setPkg(null)
    try {
      const res  = await fetch('/api/generate-package', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, subject, grade: 3 }),
      })
      const data = await res.json() as { ok?: boolean; package?: LearningPackage; error?: string }
      if (!res.ok || !data.ok) throw new Error(data.error ?? 'Errore sconosciuto')
      setPkg(data.package!); setStatus('success')
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Errore di rete'); setStatus('error')
    }
  }

  async function handleAssign() {
    if (!pkg || !child) return
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    await fetch('/api/assignments', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: pkg.title, subject: pkg.subject, targetIds: [child.id],
        rewardStars: pkg.reward_stars, deadline: tomorrow.toISOString(), source: 'ai',
      }),
    }).catch(() => {})
    setToast(true); setTimeout(() => { setToast(false); onAssigned() }, 2000)
  }

  const quiz       = pkg?.exercises.filter(e => e.type === 'quiz')      ?? []
  const flashcards = pkg?.exercises.filter(e => e.type === 'flashcard') ?? []
  const typing     = pkg?.exercises.filter(e => e.type === 'typing')    ?? []

  return (
    <div className="flex flex-col gap-4">
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl text-sm font-bold text-white shadow-xl"
            style={{ backgroundColor: '#16a34a' }}>
            ✅ Missione assegnata!
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-4">
        <div>
          <h2 className="text-base font-bold text-gray-800">🤖 AI Compiti</h2>
          <p className="text-xs text-gray-500 mt-0.5">Incolla testo dal libro — l&apos;AI genera quiz, flashcard e scrittura.</p>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1.5">Materia</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(SUBJECT_LABELS).map(([key, val]) => (
              <button key={key} onClick={() => setSubject(key)}
                className="px-2.5 py-1 rounded-full text-xs font-semibold border transition-all"
                style={{ backgroundColor: subject === key ? val.color + '18' : '#f9fafb',
                         borderColor:     subject === key ? val.color : '#e5e7eb',
                         color:           subject === key ? val.color : '#6b7280' }}>
                {val.emoji} {val.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1.5">Incolla testo, capitolo o argomento</p>
          <textarea value={text} onChange={e => setText(e.target.value)}
            placeholder={'Es: "Le frazioni sono parti di un intero..."'}
            rows={5} className="w-full border rounded-xl px-3 py-2.5 text-sm text-gray-700 resize-none focus:outline-none transition-colors"
            style={{ borderColor: status === 'error' ? '#fca5a5' : '#e5e7eb' }} />
        </div>

        <motion.button whileTap={{ scale: 0.97 }} onClick={handleAnalyze}
          disabled={status === 'loading' || !text.trim()}
          className="w-full py-3.5 rounded-xl font-bold text-sm text-white transition-all disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}>
          {status === 'loading' ? '🤖 Sto analizzando…' : '🤖 Analizza con AI'}
        </motion.button>

        {status === 'error' && errorMsg && (
          <div className="rounded-xl p-3 text-sm text-center" style={{ backgroundColor: '#fff1f2', color: '#dc2626' }}>
            {errorMsg}
          </div>
        )}
      </div>

      <AnimatePresence>
        {status === 'success' && pkg && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-3">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-3xl">{SUBJECT_LABELS[pkg.subject]?.emoji ?? '📚'}</span>
                <div>
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide">Missione generata</p>
                  <p className="text-base font-extrabold text-gray-900">{pkg.title}</p>
                </div>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">{pkg.objective}</p>
              <div className="flex gap-2 mt-3 flex-wrap">
                {quiz.length > 0 && <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: '#6366f115', color: '#6366f1' }}>{quiz.length} quiz</span>}
                {flashcards.length > 0 && <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: '#9333ea15', color: '#9333ea' }}>{flashcards.length} flashcard</span>}
                {typing.length > 0 && <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: '#0891b215', color: '#0891b2' }}>{typing.length} scrittura</span>}
              </div>
            </div>

            {quiz.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col gap-3">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">🎯 Quiz</p>
                {quiz.map((q: AIExercise, i: number) => (
                  <div key={i} className="border border-gray-100 rounded-xl p-3">
                    <p className="text-sm font-semibold text-gray-800 mb-2">{i + 1}. {q.question}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(q.options ?? []).map((opt: string, j: number) => (
                        <p key={j} className="text-xs px-2 py-1 rounded-lg"
                          style={{ backgroundColor: opt === q.answer ? '#f0fdf4' : '#f9fafb',
                                   color: opt === q.answer ? '#15803d' : '#6b7280',
                                   fontWeight: opt === q.answer ? 700 : 400 }}>
                          {opt === q.answer ? '✓ ' : ''}{opt}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {flashcards.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col gap-2">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">🃏 Flashcard</p>
                {flashcards.map((fc: AIExercise, i: number) => (
                  <div key={i} className="flex gap-3 border border-gray-100 rounded-xl p-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-800">{fc.front}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{fc.back}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {typing.length > 0 && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col gap-2">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">✏️ Scrittura</p>
                {typing.map((t: AIExercise, i: number) => (
                  <div key={i} className="border border-gray-100 rounded-xl p-3">
                    <p className="text-sm font-semibold text-gray-800">{t.question}</p>
                    {t.hint && <p className="text-xs text-gray-400 mt-1 italic">💡 {t.hint}</p>}
                    <p className="text-xs text-green-700 mt-1 font-medium">Risposta: {t.answer}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={() => { setStatus('idle'); setPkg(null) }}
                className="flex-1 py-3 rounded-2xl font-bold text-sm border-2 transition-colors"
                style={{ borderColor: '#e5e7eb', color: '#6b7280', backgroundColor: '#f9fafb' }}>
                ✏️ Modifica
              </button>
              <motion.button whileTap={{ scale: 0.97 }} onClick={handleAssign}
                className="flex-1 py-3 rounded-2xl font-extrabold text-sm text-white"
                style={{ background: 'linear-gradient(135deg,#9333ea,#7c3aed)' }}>
                📤 Assegna
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Drawer ─────────────────────────────────────────────────────────────────────

type AuthChildProp = { id: string; name: string; avatar: string; starsTotal: number; streakDays: number; grade?: number }

export default function ParentDrawer({ user, authChild, onClose }: {
  user: AuthUser
  authChild: AuthChildProp | null
  onClose: () => void
}) {
  const [tab,         setTab]         = useState<'report' | 'missioni' | 'aggiungi' | 'ai'>('report')
  const [kids,        setKids]        = useState<ChildData[]>([])
  const [assignments, setAssignments] = useState<DBAssignment[]>([])
  const [childStats,  setChildStats]  = useState<ChildStats | null>(null)

  const reload = useCallback(async () => {
    const [kidsRes, asgRes] = await Promise.all([
      fetch('/api/children/family').then(r => r.json()).catch(() => ({ children: [] })),
      fetch(`/api/assignments?createdBy=${user.id}`).then(r => r.json()).catch(() => []),
    ])
    setKids((kidsRes as { children: ChildData[] }).children ?? [])
    setAssignments(Array.isArray(asgRes) ? asgRes as DBAssignment[] : [])
  }, [user.id])

  useEffect(() => {
    void reload()
    // Fetch child stats from DB
    if (authChild) {
      fetch('/api/child-stats').then(r => r.json()).then((d: ChildStats) => setChildStats(d)).catch(() => {})
    }
  }, [reload, authChild])

  const TABS = [
    { key: 'report'   as const, label: '📊 Report'  },
    { key: 'missioni' as const, label: '📋 Missioni' },
    { key: 'aggiungi' as const, label: '➕ Aggiungi' },
    { key: 'ai'       as const, label: '🤖 AI'       },
  ]

  const displayChild = kids[0] ?? authChild

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ backgroundColor: '#f0f7ff' }}>

      {/* Header */}
      <div className="bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-base font-extrabold text-gray-900">
              👨‍👩‍👧 {displayChild ? displayChild.name.split(' ')[0] : user.name}
            </h1>
            {displayChild && (
              <p className="text-xs text-gray-500">
                {displayChild.avatar} {displayChild.name.split(' ')[0]} · {displayChild.starsTotal} ⭐
              </p>
            )}
          </div>
          <button onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-900 transition-colors"
            style={{ backgroundColor: '#f1f5f9' }}
            aria-label="Chiudi">
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="max-w-2xl mx-auto px-4 flex gap-1 pb-2">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className="flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{ backgroundColor: tab === t.key ? '#eff6ff' : 'transparent',
                       color:           tab === t.key ? '#2563eb' : '#64748b' }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-5">
          <AnimatePresence mode="wait">
            {tab === 'report' && (
              <motion.div key="report" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <ReportTab child={displayChild} stats={childStats} assignments={assignments} />
              </motion.div>
            )}
            {tab === 'missioni' && (
              <motion.div key="missioni" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <MissioniTab assignments={assignments} />
              </motion.div>
            )}
            {tab === 'aggiungi' && (
              <motion.div key="aggiungi" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <AggiungiTab kids={kids} onSaved={() => { void reload(); setTab('missioni') }} />
              </motion.div>
            )}
            {tab === 'ai' && (
              <motion.div key="ai" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <AITab kids={kids} onAssigned={() => { void reload(); setTab('missioni') }} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
