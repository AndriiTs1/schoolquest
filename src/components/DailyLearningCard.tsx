'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ALL_SUBJECTS } from '@/lib/daily-plan'

// ── Types ─────────────────────────────────────────────────────────────────────

type UnfinishedItem = { subjectId: string; date: string; daysAgo: number }

type ParentAssignment = {
  id: string; title: string; description: string | null
  subject: string; rewardStars: number; deadline: string | null; parentName: string
}

type PlanResponse = {
  subjects:   string[]
  dayState:   'first' | 'normal' | 'back' | 'weekend'
  daysMissed?: number
  child: { name: string; avatar: string; starsTotal: number; streakDays: number }
  progress: Record<string, { lessonsDone: number; stars: number }>
  unfinished?: UnfinishedItem[]
  parentAssignments?: ParentAssignment[]
}

// ── Subject lookup ────────────────────────────────────────────────────────────

const SUBJECT_MAP = Object.fromEntries(ALL_SUBJECTS.map(s => [s.id, s]))

// ── Greeting by time ─────────────────────────────────────────────────────────

function greeting(name: string): string {
  const h = new Date().getHours()
  if (h >= 6  && h < 12) return `🌅 Buongiorno, ${name}!`
  if (h >= 12 && h < 17) return `☀️ Buon pomeriggio, ${name}!`
  if (h >= 17 && h < 21) return `🌆 Buonasera, ${name}!`
  return `🌙 Buonanotte, ${name}!`
}

// ── Subject card ──────────────────────────────────────────────────────────────

const LESSONS_PER_SUBJECT = 5

// ── Shared card shell ─────────────────────────────────────────────────────────

const CARD_STYLE: React.CSSProperties = {
  minHeight: '160px',
  padding: '16px',
  borderRadius: '16px',
  textDecoration: 'none',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '8px',
  backgroundColor: '#ffffff',
  border: '1px solid #f1f5f9',
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  textAlign: 'center',
}

function SubjectCard({
  subjectId, index, progress,
}: {
  subjectId: string
  index: number
  progress: { lessonsDone: number; stars: number }
}) {
  const s    = SUBJECT_MAP[subjectId]
  if (!s) return null
  const done = progress.lessonsDone
  const pct  = Math.round((done / LESSONS_PER_SUBJECT) * 100)

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.08 }}
      whileHover={{ y: -4, boxShadow: '0 8px 24px rgba(0,0,0,0.10)' }}
      style={{ cursor: 'pointer' }}
    >
      <Link href={`/${subjectId}`} style={CARD_STYLE}>
        <span style={{ fontSize: '36px', lineHeight: 1 }}>{s.emoji}</span>
        <p style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b', lineHeight: 1.2 }}>{s.name}</p>
        <div style={{ width: '100%', marginTop: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>Progresso</span>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#4f8ef7' }}>{pct}%</span>
          </div>
          <div style={{ height: '5px', backgroundColor: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${pct}%`, backgroundColor: '#4f8ef7', borderRadius: '4px',
              transition: 'width 0.5s ease' }} />
          </div>
          <p style={{ fontSize: '12px', color: '#4f8ef7', fontWeight: 600, marginTop: '6px' }}>
            {done >= LESSONS_PER_SUBJECT ? 'Ripeti →' : done > 0 ? 'Continua →' : 'Inizia →'}
          </p>
        </div>
      </Link>
    </motion.div>
  )
}

// ── Parent assignment card ────────────────────────────────────────────────────

function ParentSubjectCard({ assignment, index }: { assignment: ParentAssignment; index: number }) {
  const s = SUBJECT_MAP[assignment.subject]
  if (!s) return null
  const shortName = assignment.parentName.split(' ')[0]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.08 }}
      whileHover={{ y: -4, boxShadow: '0 8px 24px rgba(0,0,0,0.10)' }}
      style={{ cursor: 'pointer', position: 'relative' }}
    >
      {/* Badge — absolute, не влияет на layout */}
      <span style={{
        position: 'absolute', top: '8px', right: '8px', zIndex: 1,
        background: '#27AE60', color: 'white',
        fontSize: '10px', fontWeight: 700,
        padding: '2px 6px', borderRadius: '999px',
        lineHeight: 1.4, pointerEvents: 'none',
      }}>
        👨‍👩‍👧 {shortName}
      </span>
      <Link href={`/${assignment.subject}`} style={CARD_STYLE}>
        <span style={{ fontSize: '36px', lineHeight: 1 }}>{s.emoji}</span>
        <p style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b', lineHeight: 1.2 }}>{s.name}</p>
        {assignment.title && (
          <p style={{ fontSize: '11px', color: '#64748b', lineHeight: 1.3 }}>{assignment.title}</p>
        )}
        <div style={{ marginTop: 'auto', width: '100%' }}>
          <p style={{ fontSize: '11px', fontWeight: 700, color: '#f59e0b', marginBottom: '4px' }}>
            ⭐ +{assignment.rewardStars} stelle
          </p>
          <p style={{ fontSize: '12px', color: '#4f8ef7', fontWeight: 600 }}>Inizia →</p>
        </div>
      </Link>
    </motion.div>
  )
}

// ── Unfinished block ──────────────────────────────────────────────────────────

function UnfinishedCard({ item }: { item: UnfinishedItem }) {
  const s = SUBJECT_MAP[item.subjectId]
  if (!s) return null
  const dayText = item.daysAgo === 1 ? 'Ieri' : `${item.daysAgo} giorni fa`
  return (
    <Link href={`/${item.subjectId}`}
      className="flex items-center gap-3 p-3 rounded-xl transition-opacity hover:opacity-100"
      style={{
        backgroundColor: '#f5f5f5',
        border: '1px dashed #ccc',
        opacity: 0.85,
        textDecoration: 'none',
      }}>
      <span style={{ fontSize: '28px', filter: 'grayscale(1)', lineHeight: 1, flexShrink: 0 }}>{s.emoji}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '13px', fontWeight: 700, color: '#4a4a4a' }}>{s.name}</p>
        <p style={{ fontSize: '11px', color: '#999' }}>{dayText} · Non completato</p>
      </div>
      <span style={{ fontSize: '12px', color: '#888', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
        Recupera →
      </span>
    </Link>
  )
}

function UnfinishedBlock({ items }: { items: UnfinishedItem[] }) {
  return (
    <div className="flex flex-col gap-2">
      <p style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        ⏰ Da finire
      </p>
      {items.slice(0, 2).map(item => (
        <UnfinishedCard key={`${item.subjectId}-${item.date}`} item={item} />
      ))}
    </div>
  )
}

// ── State headers ─────────────────────────────────────────────────────────────

function FirstHeader({ name }: { name: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
        🚀 Benvenuta {name}!
      </h1>
      <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
        Inizia la tua prima avventura!
      </p>
    </div>
  )
}

function NormalHeader({ name, streak }: { name: string; streak: number }) {
  return (
    <div>
      <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
        {greeting(name)}
      </h1>
      {streak > 0 && (
        <p style={{ fontSize: '14px', color: '#ea580c', marginTop: '4px', fontWeight: 600 }}>
          🔥 {streak} giorn{streak === 1 ? 'o' : 'i'} di fila! Brava!
        </p>
      )}
    </div>
  )
}

function BackHeader({ name, daysMissed }: { name: string; daysMissed: number }) {
  return (
    <div>
      <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
        👋 Bentornata {name}!
      </h1>
      <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
        Mancavi da {daysMissed} giorn{daysMissed === 1 ? 'o' : 'i'} 😊 Riprendi da dove hai lasciato!
      </p>
    </div>
  )
}

function WeekendHeader({ name }: { name: string }) {
  return (
    <div>
      <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#1e293b', lineHeight: 1.2 }}>
        🎉 Buon weekend, {name}!
      </h1>
      <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
        Oggi puoi scegliere tu!
      </p>
    </div>
  )
}

// ── Label ─────────────────────────────────────────────────────────────────────

function SectionLabel({ state }: { state: 'first' | 'normal' | 'back' | 'weekend' }) {
  const text = state === 'weekend' ? 'Tutte le materie' : 'Oggi ti consiglio'
  return (
    <p style={{
      fontSize: '13px', fontWeight: 600, color: '#94a3b8',
      textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: 'center',
    }}>
      {text}
    </p>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 animate-pulse">
      <div className="h-6 bg-gray-100 rounded-lg w-48 mb-2" />
      <div className="h-4 bg-gray-100 rounded-lg w-36 mb-5" />
      <div className="h-3.5 bg-gray-100 rounded w-24 mb-3" />
      <div className="grid grid-cols-3 gap-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-36 bg-gray-100 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function DailyLearningCard() {
  const [plan, setPlan] = useState<PlanResponse | null>(null)

  useEffect(() => {
    fetch('/api/daily-plan')
      .then(r => r.json())
      .then((d: PlanResponse) => setPlan(d))
      .catch(() => {})
  }, [])

  if (!plan) return <Skeleton />

  const { subjects, dayState, daysMissed = 0, child, progress } = plan
  const unfinished        = plan.unfinished       ?? []
  const parentAssignments = plan.parentAssignments ?? []
  const firstName         = child.name.split(' ')[0]
  const isWeekend         = dayState === 'weekend'

  // Parent assignments first, then regular subjects
  type Card = { type: 'parent'; assignment: ParentAssignment } | { type: 'subject'; id: string }
  const cards: Card[] = [
    ...parentAssignments.map(a => ({ type: 'parent' as const, assignment: a })),
    ...subjects.map(id => ({ type: 'subject' as const, id })),
  ]

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-4">

      {dayState === 'first'   && <FirstHeader   name={firstName} />}
      {dayState === 'normal'  && <NormalHeader  name={firstName} streak={child.streakDays} />}
      {dayState === 'back'    && <BackHeader    name={firstName} daysMissed={daysMissed} />}
      {dayState === 'weekend' && <WeekendHeader name={firstName} />}

      {unfinished.length > 0 && <UnfinishedBlock items={unfinished} />}

      <div className="flex flex-col gap-3">
        <SectionLabel state={dayState} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {cards.map((card, i) =>
            card.type === 'parent'
              ? <ParentSubjectCard key={card.assignment.id} assignment={card.assignment} index={i} />
              : <SubjectCard key={card.id} subjectId={card.id} index={i}
                  progress={progress[card.id] ?? { lessonsDone: 0, stars: 0 }} />
          )}
        </div>
      </div>

    </div>
  )
}
