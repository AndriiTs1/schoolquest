'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { storage } from '@/lib/storage'
import type { Child, DailyState } from '@/types'

// ── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  onClose: () => void
  avatarSrc: string
  onAvatarChange: (url: string) => void
}

type Mood = 'happy' | 'neutral' | 'tired'

// ── Static data ───────────────────────────────────────────────────────────────

const MOODS: { key: Mood; emoji: string; label: string }[] = [
  { key: 'happy',   emoji: '😊', label: 'Felice'  },
  { key: 'neutral', emoji: '😐', label: 'Normale' },
  { key: 'tired',   emoji: '😴', label: 'Stanco'  },
]

const TOP_SUBJECTS = [
  { name: 'Italiano',   emoji: '🇮🇹', pct: 72 },
  { name: 'Matematica', emoji: '🔢',  pct: 58 },
  { name: 'Logica',     emoji: '🧠',  pct: 45 },
]

// ── Divider ───────────────────────────────────────────────────────────────────

function Divider() {
  return <div style={{ height:'1px', backgroundColor:'#f0f4fa', margin:'0 -24px 20px' }} />
}

// ── Main component ────────────────────────────────────────────────────────────

export default function ProfileModal({ onClose, avatarSrc, onAvatarChange }: Props) {
  // Detect mobile once at mount (client-only, so no SSR flash)
  const [isMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  )

  const [user,  setUser]  = useState<Child | null>(null)
  const [stats, setStats] = useState<{ streak: number; stars: number; medals: number } | null>(null)
  const [daily, setDaily] = useState<DailyState | null>(null)
  const [mood,  setMood]  = useState<Mood | undefined>(undefined)

  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void fetch('/api/auth/me')
      .then(r => r.json())
      .then((d: { child?: Child | null }) => { if (d.child) setUser(d.child) })
      .catch(() => {})
    Promise.all([
      storage.getStats('user_1'),
      storage.getDailyState('user_1'),
    ]).then(([s, d]) => {
      setStats(s)
      setDaily(d)
      setMood(d?.mood)
    })
  }, [])

  async function handleMood(m: Mood) {
    setMood(m)
    await storage.setMood('user_1', m)
  }

  // ── Derived data ────────────────────────────────────────────────────────────

  const stars   = stats?.stars  ?? 0
  const streak  = stats?.streak ?? 0
  const medals  = stats?.medals ?? 0
  const level   = Math.floor(stars / 100) + 1

  const nextMission = daily?.missions.find(m => m.status !== 'completed')
  const completed   = daily?.missions.filter(m => m.status === 'completed').length ?? 0
  const total       = daily?.missions.length ?? 0
  const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0

  // ── Animations ──────────────────────────────────────────────────────────────

  const modalAnim = isMobile
    ? {
        initial:    { y: '100%' as const },
        animate:    { y: 0 },
        exit:       { y: '100%' as const },
        transition: { type: 'spring' as const, damping: 28, stiffness: 280 },
      }
    : {
        initial:    { scale: 0.95, opacity: 0 },
        animate:    { scale: 1,    opacity: 1  },
        exit:       { scale: 0.95, opacity: 0  },
        transition: { duration: 0.18, ease: 'easeOut' as const  },
      }

  const modalCSS: React.CSSProperties = isMobile
    ? {
        position:        'fixed',
        bottom:          0,
        left:            0,
        right:           0,
        borderRadius:    '24px 24px 0 0',
        maxHeight:       '90vh',
        overflowY:       'auto',
        backgroundColor: '#ffffff',
        boxShadow:       '0 -8px 40px rgba(0,0,0,0.18)',
      }
    : {
        position:        'relative',
        borderRadius:    '24px',
        maxWidth:        '400px',
        width:           '100%',
        maxHeight:       '90vh',
        overflowY:       'auto',
        backgroundColor: '#ffffff',
        boxShadow:       '0 24px 64px rgba(0,0,0,0.18)',
      }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        style={{
          position:        'fixed',
          inset:           0,
          backgroundColor: 'rgba(0,0,0,0.4)',
          zIndex:          200,
          display:         'flex',
          alignItems:      isMobile ? 'flex-end' : 'center',
          justifyContent:  'center',
          padding:         isMobile ? 0 : '16px',
        }}
      >
        {/* Modal panel */}
        <motion.div
          {...modalAnim}
          onClick={e => e.stopPropagation()}
          style={modalCSS}
        >
          <input ref={fileRef} type="file" accept="image/*" style={{ display:'none' }}
            onChange={e => {
              const f = e.target.files?.[0]
              if (f) onAvatarChange(URL.createObjectURL(f))
            }} />

          <div style={{ padding: '24px' }}>

            {/* ── 1. Шапка ── */}
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:'4px' }}>
              <button onClick={onClose} aria-label="Chiudi profilo" style={{
                width:'44px', height:'44px', borderRadius:'50%',
                backgroundColor:'#f1f5f9', border:'none', cursor:'pointer',
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:'20px', color:'#64748b', lineHeight:1,
              }}>×</button>
            </div>

            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'8px', marginBottom:'24px' }}>
              {/* Avatar */}
              <div style={{ position:'relative' }}>
                <div style={{ width:'80px', height:'80px', borderRadius:'50%', overflow:'hidden', border:'3px solid #dbeafe' }}>
                  <Image
                    src={avatarSrc} alt={user?.name ?? 'Avatar'}
                    width={80} height={80}
                    sizes="80px"
                    style={{ width:'100%', height:'100%', objectFit:'cover' }}
                    unoptimized={avatarSrc.startsWith('blob:')}
                  />
                </div>
                <button onClick={() => fileRef.current?.click()} aria-label="Cambia foto profilo" style={{
                  position:'absolute', bottom:0, right:0,
                  width:'30px', height:'30px', borderRadius:'50%',
                  backgroundColor:'#3b82f6', border:'2px solid white',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:'13px', cursor:'pointer',
                }}>📷</button>
              </div>

              {/* Name */}
              <p style={{ fontSize:'18px', fontWeight:800, color:'#1e293b', margin:0 }}>
                {user?.name ?? '—'}
              </p>
              <p style={{ fontSize:'13px', color:'#64748b', margin:0 }}>
                3° classe · Scuola di Lugano
              </p>

              {/* Level badge */}
              <span style={{
                fontSize:'12px', fontWeight:700, color:'#2563eb',
                backgroundColor:'#dbeafe', borderRadius:'20px', padding:'3px 12px',
              }}>
                ⚡ Livello {level}
              </span>
            </div>

            {/* ── 2. Настроение ── */}
            <div style={{ marginBottom:'20px' }}>
              <p style={{ fontSize:'13px', fontWeight:600, color:'#64748b', textAlign:'center', margin:'0 0 10px' }}>
                Come ti senti oggi?
              </p>
              <div style={{ display:'flex', gap:'8px', justifyContent:'center' }}>
                {MOODS.map(m => (
                  <button key={m.key} onClick={() => handleMood(m.key)} style={{
                    display:'flex', flexDirection:'column', alignItems:'center', gap:'4px',
                    padding:'8px 14px', borderRadius:'12px',
                    border:`2px solid ${mood === m.key ? '#3b82f6' : 'transparent'}`,
                    backgroundColor: mood === m.key ? '#eff6ff' : '#f8fafc',
                    cursor:'pointer', transition:'all 0.15s',
                  }}>
                    <span style={{ fontSize:'24px' }}>{m.emoji}</span>
                    <span style={{ fontSize:'12px', fontWeight:600, color: mood === m.key ? '#2563eb' : '#64748b' }}>
                      {m.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <Divider />

            {/* ── 3. Статистика ── */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'8px', marginBottom:'20px' }}>
              {[
                { emoji:'⭐', value: stars,  label:'stelle'   },
                { emoji:'🔥', value: streak, label:'giorni'   },
                { emoji:'🏆', value: medals, label:'medaglie' },
              ].map(s => (
                <div key={s.label} style={{
                  display:'flex', flexDirection:'column', alignItems:'center', gap:'4px',
                  padding:'12px 8px', borderRadius:'14px', backgroundColor:'#f8fafc',
                }}>
                  <span style={{ fontSize:'22px' }}>{s.emoji}</span>
                  <span style={{ fontSize:'20px', fontWeight:800, color:'#1e293b', lineHeight:1 }}>{s.value}</span>
                  <span style={{ fontSize:'12px', color:'#64748b' }}>{s.label}</span>
                </div>
              ))}
            </div>

            {/* ── 4. Следующая цель ── */}
            {nextMission && (
              <>
                <div style={{ marginBottom:'20px' }}>
                  <p style={{ fontSize:'13px', fontWeight:700, color:'#1e293b', margin:'0 0 6px' }}>
                    🎯 Prossimo obiettivo
                  </p>
                  <p style={{ fontSize:'13px', color:'#64748b', margin:'0 0 8px' }}>{nextMission.title}</p>
                  <div style={{ height:'6px', backgroundColor:'#e2e8f0', borderRadius:'6px' }}>
                    <div style={{
                      height:'100%',
                      width: progressPct > 0 ? `${progressPct}%` : '4px',
                      backgroundColor:'#4f8ef7', borderRadius:'6px',
                    }} />
                  </div>
                  <p style={{ fontSize:'12px', color:'#64748b', margin:'4px 0 0' }}>
                    {completed}/{total} completate
                  </p>
                </div>
                <Divider />
              </>
            )}

            {/* ── 5. Топ предметы ── */}
            <div style={{ marginBottom:'20px' }}>
              <p style={{ fontSize:'13px', fontWeight:700, color:'#1e293b', margin:'0 0 12px' }}>
                📈 I tuoi punti di forza
              </p>
              <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                {TOP_SUBJECTS.map(s => (
                  <div key={s.name}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'4px' }}>
                      <span style={{ fontSize:'13px', color:'#334155' }}>{s.emoji} {s.name}</span>
                      <span style={{ fontSize:'12px', fontWeight:700, color:'#4f8ef7' }}>{s.pct}%</span>
                    </div>
                    <div style={{ height:'5px', backgroundColor:'#e2e8f0', borderRadius:'4px' }}>
                      <div style={{ height:'100%', width:`${s.pct}%`, backgroundColor:'#4f8ef7', borderRadius:'4px' }} />
                    </div>
                  </div>
                ))}
              </div>
              <button style={{
                marginTop:'12px', width:'100%', padding:'9px',
                backgroundColor:'transparent', border:'1px solid #e2e8f0',
                borderRadius:'10px', fontSize:'12px', color:'#64748b', cursor:'pointer',
              }}>
                Vedi tutte le materie →
              </button>
            </div>

            <Divider />

            {/* ── 6. Последнее достижение ── */}
            <div>
              <p style={{ fontSize:'13px', fontWeight:700, color:'#1e293b', margin:'0 0 8px' }}>
                🏅 Ultimo premio
              </p>
              {medals > 0 ? (
                <div style={{
                  padding:'12px 14px', borderRadius:'14px',
                  backgroundColor:'#fffbeb', border:'1px solid #fde68a',
                  display:'flex', alignItems:'center', gap:'10px',
                }}>
                  <span style={{ fontSize:'28px' }}>🥇</span>
                  <div>
                    <p style={{ fontSize:'13px', fontWeight:700, color:'#92400e', margin:0 }}>
                      Prima settimana completata!
                    </p>
                    <p style={{ fontSize:'12px', color:'#b45309', margin:'2px 0 0' }}>
                      5 giorni di fila
                    </p>
                  </div>
                </div>
              ) : (
                <p style={{ fontSize:'13px', color:'#64748b', margin:0 }}>
                  Completa la prima missione!
                </p>
              )}
            </div>

          </div>
        </motion.div>
      </motion.div>
    </>
  )
}
