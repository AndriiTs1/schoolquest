'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import type { User } from '@/types'

type AuthChild = { id: string; name: string; avatar: string; starsTotal: number; streakDays: number }

const ProfileModal  = dynamic(() => import('@/components/ProfileModal'),  { ssr: false })
const ParentDrawer  = dynamic(() => import('@/components/ParentDrawer'),  { ssr: false })

// ── Date / time constants ─────────────────────────────────────────────────────

const DAYS_IT     = ['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato']
const DAYS_SHORT  = ['Dom','Lun','Mar','Mer','Gio','Ven','Sab']
const MONTHS_IT   = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre']
const MONTHS_SH   = ['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic']
const MONTHS_FULL = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre']

// ── Season ────────────────────────────────────────────────────────────────────

type Season = { name: string; text: string; bg: string; border: string; emoji: string }

function getSeason(m: number, d: number): Season {
  if ((m === 2 && d >= 20) || m === 3 || m === 4 || (m === 5 && d <= 20))
    return { name:'Primavera', text:'#15803d', bg:'#f0fdf4', border:'#bbf7d0', emoji:'🌸' }
  if ((m === 5 && d >= 21) || m === 6 || m === 7 || (m === 8 && d <= 22))
    return { name:'Estate',    text:'#b45309', bg:'#fffbeb', border:'#fde68a', emoji:'☀️' }
  if ((m === 8 && d >= 23) || m === 9 || m === 10 || (m === 11 && d <= 20))
    return { name:'Autunno',   text:'#c2410c', bg:'#fff7ed', border:'#fed7aa', emoji:'🍂' }
  return   { name:'Inverno',   text:'#1d4ed8', bg:'#eff6ff', border:'#bfdbfe', emoji:'❄️' }
}

// ── Shared tooltip shell ──────────────────────────────────────────────────────

const TOOLTIP: React.CSSProperties = {
  position:        'absolute',
  top:             'calc(100% + 10px)',
  zIndex:          100,
  backgroundColor: '#ffffff',
  borderRadius:    '16px',
  boxShadow:       '0 8px 32px rgba(0,0,0,0.14)',
  border:          '1px solid #e8f0fa',
  userSelect:      'none',
  pointerEvents:   'auto',
}

const ANIM = {
  initial:    { opacity: 0, y: -8 },
  animate:    { opacity: 1, y: 0  },
  exit:       { opacity: 0, y: -8 },
  transition: { duration: 0.18, ease: 'easeOut' as const },
}

// ── Clock tooltip ─────────────────────────────────────────────────────────────

function ClockTooltip({ time }: { time: Date }) {
  const h = time.getHours() % 12
  const m = time.getMinutes()
  const s = time.getSeconds()
  const hourAngle   = (h + m / 60 + s / 3600) * 30
  const minuteAngle = (m + s / 60) * 6
  const secondAngle = s * 6
  const C = 90, R = 80

  return (
    <div style={{ padding: '16px' }}>
      <svg width="180" height="180" viewBox="0 0 180 180">
        <circle cx={C} cy={C} r={R} fill="white" stroke="#3b82f6" strokeWidth="5" />
        {Array.from({ length: 60 }).map((_, i) => {
          const main  = i % 5 === 0
          const angle = (i * 6 - 90) * (Math.PI / 180)
          const r1    = main ? 66 : 74
          return (
            <line key={i}
              x1={C + r1 * Math.cos(angle)} y1={C + r1 * Math.sin(angle)}
              x2={C + 78 * Math.cos(angle)} y2={C + 78 * Math.sin(angle)}
              stroke={main ? '#94a3b8' : '#e2e8f0'}
              strokeWidth={main ? 2.5 : 1} strokeLinecap="round" />
          )
        })}
        {([['12', C, 15], ['3', 165, C], ['6', C, 165], ['9', 15, C]] as [string, number, number][]).map(([n, x, y]) => (
          <text key={n} x={x} y={y} textAnchor="middle" dominantBaseline="middle"
            fontSize="15" fontWeight="700" fill="#1e293b">{n}</text>
        ))}
        <line x1={C} y1={C} x2={C} y2={C - 46} stroke="#1e293b" strokeWidth="7" strokeLinecap="round"
          transform={`rotate(${hourAngle},${C},${C})`} />
        <line x1={C} y1={C} x2={C} y2={C - 64} stroke="#1e293b" strokeWidth="4" strokeLinecap="round"
          transform={`rotate(${minuteAngle},${C},${C})`} />
        <line x1={C} y1={C + 14} x2={C} y2={C - 66} stroke="#ef4444" strokeWidth="2" strokeLinecap="round"
          transform={`rotate(${secondAngle},${C},${C})`} />
        <circle cx={C} cy={C} r={6} fill="#1e293b" />
        <circle cx={C} cy={C} r={3} fill="#ef4444" />
      </svg>
    </div>
  )
}

// ── Calendar tooltip ──────────────────────────────────────────────────────────

const WDAYS = ['Lun','Mar','Mer','Gio','Ven','Sab','Dom']

function CalendarTooltip({ date }: { date: Date }) {
  const year  = date.getFullYear()
  const month = date.getMonth()
  const today = date.getDate()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstRaw    = new Date(year, month, 1).getDay()
  const firstMon    = firstRaw === 0 ? 6 : firstRaw - 1
  const cells: (number | null)[] = [
    ...Array<null>(firstMon).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div style={{ padding: '16px 14px', width: '276px' }}>
      <p style={{ textAlign:'center', fontSize:'15px', fontWeight:700, color:'#1e293b', marginBottom:'12px' }}>
        {MONTHS_FULL[month]} {year}
      </p>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', marginBottom:'4px' }}>
        {WDAYS.map(d => (
          <div key={d} style={{ textAlign:'center', fontSize:'12px', fontWeight:600, color:'#94a3b8' }}>{d}</div>
        ))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:'2px' }}>
        {cells.map((day, i) => (
          <div key={i} style={{ display:'flex', justifyContent:'center', alignItems:'center', height:'30px' }}>
            {day !== null && (
              <div style={{
                width:'26px', height:'26px', borderRadius:'50%',
                display:'flex', alignItems:'center', justifyContent:'center', fontSize:'12px',
                fontWeight:      day === today ? 700 : 400,
                backgroundColor: day === today ? '#3b82f6' : 'transparent',
                color:           day === today ? '#ffffff' : '#334155',
              }}>{day}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Seasons tooltip ───────────────────────────────────────────────────────────

const ALL_SEASONS = [
  { name:'Primavera', emoji:'🌸', bg:'#fce7f3', border:'#f9a8d4', color:'#be185d' },
  { name:'Estate',    emoji:'☀️', bg:'#fef9c3', border:'#fde047', color:'#854d0e' },
  { name:'Autunno',   emoji:'🍂', bg:'#ffedd5', border:'#fdba74', color:'#c2410c' },
  { name:'Inverno',   emoji:'❄️', bg:'#dbeafe', border:'#93c5fd', color:'#1d4ed8' },
]

function SeasonsTooltip({ current }: { current: string }) {
  return (
    <div style={{ padding:'14px 12px', display:'flex', gap:'8px' }}>
      {ALL_SEASONS.map(s => {
        const active = s.name === current
        return (
          <div key={s.name} style={{
            display:'flex', flexDirection:'column', alignItems:'center', gap:'6px',
            padding:'10px 8px', borderRadius:'12px', backgroundColor: s.bg,
            border: `2px solid ${active ? s.border : 'transparent'}`,
            minWidth:'56px',
            transform:  active ? 'scale(1.10)' : 'scale(1)',
            transition: 'transform 0.15s ease',
          }}>
            <span style={{ fontSize: active ? '28px' : '22px', lineHeight:1 }}>{s.emoji}</span>
            <span style={{ fontSize:'12px', fontWeight:700, color: s.color, textAlign:'center', lineHeight:1.2 }}>
              {s.name}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ── Cognome modal (for parent lock) ──────────────────────────────────────────

function PinModal({ onSuccess, onClose }: { onSuccess: () => void; onClose: () => void }) {
  const [cognome, setCognome] = useState('')
  const [error,   setError]   = useState(false)
  const [loading, setLoading] = useState(false)

  async function verify() {
    if (cognome.trim().length < 3 || loading) return
    setLoading(true)
    try {
      const res  = await fetch('/api/auth/verify-parent-pin', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cognome.trim().toLowerCase() }),
      })
      const data = await res.json() as { ok: boolean }
      if (data.ok) { onSuccess(); return }
      setError(true)
      setTimeout(() => { setError(false); setCognome('') }, 1000)
    } catch {
      setError(true)
      setTimeout(() => { setError(false); setCognome('') }, 1000)
    }
    setLoading(false)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>

      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-white rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-4"
        style={{ width: '300px' }}>

        <p className="text-4xl">🦉</p>
        <p className="text-base font-extrabold text-gray-900 text-center">
          Qual è il cognome<br/>della tua famiglia?
        </p>

        <motion.div
          animate={error ? { x: [-10,10,-8,8,-4,4,0] } : {}}
          transition={{ duration: 0.4 }}
          className="w-full">
          <input
            value={cognome}
            onChange={e => { setCognome(e.target.value); setError(false) }}
            onKeyDown={e => { if (e.key === 'Enter') void verify() }}
            placeholder="Scrivi il cognome..."
            autoFocus
            style={{
              width: '100%', padding: '12px', borderRadius: '12px',
              fontSize: '22px', fontWeight: 600, textAlign: 'center',
              border: `2px solid ${error ? '#ef4444' : '#e5e7eb'}`,
              outline: 'none', boxSizing: 'border-box',
              backgroundColor: error ? '#fff1f2' : '#f9fafb',
              color: '#111827',
            }}
          />
        </motion.div>

        {error && (
          <p className="text-sm text-red-500 font-semibold -mt-1">Cognome errato, riprova!</p>
        )}

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={void verify}
          disabled={cognome.trim().length < 3 || loading}
          className="w-full py-3 rounded-2xl font-extrabold text-sm text-white transition-all"
          style={{
            background: cognome.trim().length < 3 ? '#e2e8f0' : 'linear-gradient(135deg,#f093fb,#f5576c)',
            color: cognome.trim().length < 3 ? '#94a3b8' : '#fff',
          }}>
          {loading ? '...' : '🔓 Apri Area Genitori'}
        </motion.button>

        <button onClick={onClose} className="text-xs text-gray-400 hover:text-gray-600 transition-colors">
          Annulla
        </button>
      </motion.div>
    </motion.div>
  )
}

// ── Header ────────────────────────────────────────────────────────────────────

export default function Header() {
  const router = useRouter()
  const [now,         setNow]         = useState<Date | null>(null)
  const [avatar,      setAvatar]      = useState<string | null>(null)
  const [clockNow,    setClockNow]    = useState<Date>(() => new Date())
  const [modalOpen,   setModalOpen]   = useState(false)
  const [authChild,   setAuthChild]   = useState<AuthChild | null>(null)
  const [authUser,    setAuthUser]    = useState<User | null>(null)
  const [showPinModal,   setShowPinModal]   = useState(false)
  const [showParentPanel, setShowParentPanel] = useState(false)

  const [showClock,    setShowClock]    = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [showSeasons,  setShowSeasons]  = useState(false)

  const dismissRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    void fetch('/api/auth/me')
      .then(r => r.json())
      .then((data: { user?: User | null; child?: AuthChild | null }) => {
        setAuthChild(data.child ?? null)
        setAuthUser(data.user ?? null)
      })
      .catch(() => {})
  }, [])

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    setAuthChild(null); setAuthUser(null)
    router.push('/login')
  }

  // Minute timer
  useEffect(() => {
    const tick = () => setNow(new Date())
    tick()
    const ms = 60_000 - (Date.now() % 60_000)
    let intervalId: ReturnType<typeof setInterval>
    const t = setTimeout(() => { tick(); intervalId = setInterval(tick, 60_000) }, ms)
    return () => { clearTimeout(t); clearInterval(intervalId) }
  }, [])

  // Second timer — only while clock tooltip is open
  useEffect(() => {
    if (!showClock) return
    const tick = () => setClockNow(new Date())
    tick()
    const i = setInterval(tick, 1000)
    return () => clearInterval(i)
  }, [showClock])

  function mobileTouch(
    set: (v: boolean) => void,
    current: boolean,
    others: ((v: boolean) => void)[],
  ) {
    others.forEach(s => s(false))
    if (dismissRef.current) clearTimeout(dismissRef.current)
    if (current) { set(false); return }
    set(true)
    dismissRef.current = setTimeout(() => set(false), 3000)
  }

  const isParentViewing = authUser?.role === 'parent' && !!authChild
  const isChildOnly     = !!authChild && !authUser

  const season    = now ? getSeason(now.getMonth(), now.getDate()) : null
  const timeStr   = now ? `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}` : null
  const dateFull  = now ? `${DAYS_IT[now.getDay()]}, ${now.getDate()} ${MONTHS_IT[now.getMonth()]} ${now.getFullYear()}` : null
  const dateAbbr  = now ? `${DAYS_SHORT[now.getDay()]}, ${now.getDate()} ${MONTHS_SH[now.getMonth()]} ${now.getFullYear()}` : null
  const dateStrip = now ? `${DAYS_SHORT[now.getDay()]}, ${now.getDate()} ${MONTHS_SH[now.getMonth()]}` : null

  return (
    <>
    <header className="fixed top-0 left-0 right-0 z-50 shadow-sm"
      style={{ backgroundColor:'#ffffff', borderBottom:'1px solid #e2eaf6' }}>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 py-2 sm:h-16 sm:py-0">

        {/* Logo */}
        <Link href="/" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="SchoolQuest – torna alla home"
          className="flex items-center gap-0.5 select-none shrink-0">
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-gray-800">School</span>
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-blue-500">Quest</span>
        </Link>

        {/* Date · Time · Season */}
        <div className="hidden sm:flex items-center gap-2 flex-1 justify-center">
          {dateFull && timeStr && season ? (
            <>
              <div style={{ position:'relative' }}
                onMouseEnter={() => setShowCalendar(true)}
                onMouseLeave={() => setShowCalendar(false)}>
                <span className="hidden md:inline text-sm font-medium text-gray-600 whitespace-nowrap cursor-default select-none">{dateFull}</span>
                <span className="inline md:hidden text-sm font-medium text-gray-600 whitespace-nowrap cursor-default select-none">{dateAbbr}</span>
                <AnimatePresence>
                  {showCalendar && now && (
                    <motion.div {...ANIM} style={{ ...TOOLTIP, left:'50%', marginLeft:'-138px' }}>
                      <CalendarTooltip date={now} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div style={{ position:'relative' }}
                onMouseEnter={() => setShowClock(true)}
                onMouseLeave={() => setShowClock(false)}>
                <span className="text-sm font-semibold tabular-nums px-2.5 py-0.5 rounded-full cursor-default select-none"
                  style={{ backgroundColor:'#dbeafe', color:'#1d4ed8' }}>
                  {timeStr}
                </span>
                <AnimatePresence>
                  {showClock && (
                    <motion.div {...ANIM} style={{ ...TOOLTIP, left:'50%', marginLeft:'-106px' }}>
                      <ClockTooltip time={clockNow} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div style={{ position:'relative' }}
                onMouseEnter={() => setShowSeasons(true)}
                onMouseLeave={() => setShowSeasons(false)}>
                <span className="text-sm font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap cursor-default select-none"
                  style={{ backgroundColor: season.bg, color: season.text }}>
                  {season.emoji} {season.name}
                </span>
                <AnimatePresence>
                  {showSeasons && (
                    <motion.div {...ANIM} style={{ ...TOOLTIP, right:0 }}>
                      <SeasonsTooltip current={season.name} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <span className="text-sm text-gray-400">Caricamento...</span>
          )}
        </div>

        {/* Auth section */}
        {(isParentViewing || isChildOnly) && authChild ? (
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => setModalOpen(true)}
              aria-label={`Profilo di ${authChild.name}`}
              className="w-9 h-9 rounded-full overflow-hidden border-2 border-blue-300 hover:border-blue-500 transition-colors focus:outline-none flex items-center justify-center shrink-0"
              style={{ backgroundColor:'#eff6ff' }}>
              {avatar
                ? <Image src={avatar} alt={authChild.name} width={36} height={36} sizes="36px"
                    className="w-full h-full object-cover" priority unoptimized />
                : <span style={{ fontSize:'20px', lineHeight:1 }}>{authChild.avatar}</span>
              }
            </button>
            <span className="hidden sm:block text-sm font-semibold text-gray-700">
              {authChild.name.split(' ')[0]}
            </span>

            {/* Lock button — only for parent */}
            {isParentViewing && (
              <motion.button
                whileTap={{ scale: 0.88 }}
                onClick={() => setShowPinModal(true)}
                aria-label="Area Genitori"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-base transition-colors"
                style={{ backgroundColor: '#fef9c3', border: '1px solid #fde047' }}>
                🔒
              </motion.button>
            )}

            <button onClick={() => void handleLogout()}
              aria-label="Esci"
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border transition-colors"
              style={{ borderColor:'#e2e8f0', color:'#64748b', backgroundColor:'#f8fafc' }}>
              Esci
            </button>
          </div>
        ) : authUser ? (
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
              style={{ backgroundColor:'#eff6ff', color:'#2563eb' }}>
              {(authUser.name?.charAt(0) ?? '?').toUpperCase()}
            </div>
            <span className="hidden sm:block text-sm font-semibold text-gray-700 max-w-[140px] truncate">
              {authUser.name}
            </span>
            <button onClick={() => void handleLogout()}
              aria-label="Esci"
              className="text-xs font-semibold px-3 py-1.5 rounded-xl border transition-colors"
              style={{ borderColor:'#e2e8f0', color:'#64748b', backgroundColor:'#f8fafc' }}>
              Esci
            </button>
          </div>
        ) : (
          <a href="/login" aria-label="Accedi"
            className="shrink-0 w-9 h-9 rounded-full border-2 border-dashed border-gray-300 hover:border-blue-400 transition-colors flex items-center justify-center"
            style={{ backgroundColor:'#f8fafc', textDecoration:'none' }}>
            <span style={{ fontSize:'18px', opacity:0.45 }}>👤</span>
          </a>
        )}
      </div>

      {/* Mobile info strip */}
      <div className="sm:hidden border-t"
        style={{
          position:        'relative',
          minHeight:       '33px',
          backgroundColor: season?.bg    ?? '#f8fafc',
          borderColor:     season?.border ?? '#e2e8f0',
        }}>
        {season && timeStr && dateStrip && now && (
          <div className="flex items-center justify-center gap-3 px-4 py-1.5 h-full">
            <div onTouchStart={e => { e.stopPropagation(); mobileTouch(setShowCalendar, showCalendar, [setShowClock, setShowSeasons]) }}>
              <span className="text-xs font-medium whitespace-nowrap select-none" style={{ color: season.text }}>
                🗓 {dateStrip}
              </span>
            </div>
            <span className="text-gray-300 select-none">·</span>
            <div onTouchStart={e => { e.stopPropagation(); mobileTouch(setShowClock, showClock, [setShowCalendar, setShowSeasons]) }}>
              <span className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-full select-none"
                style={{ backgroundColor:'#dbeafe', color:'#1d4ed8' }}>
                {timeStr}
              </span>
            </div>
            <span className="text-gray-300 select-none">·</span>
            <div onTouchStart={e => { e.stopPropagation(); mobileTouch(setShowSeasons, showSeasons, [setShowCalendar, setShowClock]) }}>
              <span className="text-xs font-medium whitespace-nowrap select-none" style={{ color: season.text }}>
                {season.emoji} {season.name}
              </span>
            </div>

            <AnimatePresence>
              {showCalendar && (
                <motion.div {...ANIM} style={{ ...TOOLTIP, left:'50%', marginLeft:'-138px' }}
                  onTouchStart={e => e.stopPropagation()}>
                  <CalendarTooltip date={now} />
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {showClock && (
                <motion.div {...ANIM} style={{ ...TOOLTIP, left:'50%', marginLeft:'-106px' }}
                  onTouchStart={e => e.stopPropagation()}>
                  <ClockTooltip time={clockNow} />
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {showSeasons && (
                <motion.div {...ANIM} style={{ ...TOOLTIP, left:'50%', marginLeft:'-136px' }}
                  onTouchStart={e => e.stopPropagation()}>
                  <SeasonsTooltip current={season.name} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </header>

    {/* Profile modal */}
    <AnimatePresence>
      {modalOpen && (
        <ProfileModal key="profile-modal" onClose={() => setModalOpen(false)}
          avatarSrc={avatar ?? ''} onAvatarChange={url => setAvatar(url)} />
      )}
    </AnimatePresence>

    {/* PIN modal */}
    <AnimatePresence>
      {showPinModal && (
        <PinModal key="pin-modal"
          onSuccess={() => { setShowPinModal(false); setShowParentPanel(true) }}
          onClose={() => setShowPinModal(false)} />
      )}
    </AnimatePresence>

    {/* Parent drawer */}
    <AnimatePresence>
      {showParentPanel && authUser && (
        <ParentDrawer key="parent-drawer"
          user={{ id: authUser.id ?? '', name: authUser.name ?? '', email: authUser.email ?? '', role: authUser.role ?? '' }}
          authChild={authChild}
          onClose={() => setShowParentPanel(false)} />
      )}
    </AnimatePresence>
    </>
  )
}
