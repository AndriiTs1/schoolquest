'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

// ── Typewriter hook ────────────────────────────────────────────────────────────

function useTypewriter(text: string, speed = 40) {
  const [prevText, setPrevText] = useState(text)
  const [displayed, setDisplayed] = useState('')
  const [done, setDone] = useState(false)

  if (text !== prevText) {
    setPrevText(text)
    setDisplayed('')
    setDone(false)
  }

  useEffect(() => {
    let i = 0
    const t = setInterval(() => {
      if (i < text.length) {
        setDisplayed(text.slice(0, ++i))
      } else {
        setDone(true)
        clearInterval(t)
      }
    }, speed)
    return () => clearInterval(t)
  }, [text, speed])

  return { displayed, done }
}

function sleep(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

// ── Confetti ─────────────────────────────────────────────────────────────────

const CONFETTI_COLORS = ['#FDE68A', '#F87171', '#6EE7B7', '#93C5FD', '#C4B5FD']

type ConfettiPiece = { id: number; left: number; color: string; delay: number; duration: number; rotate: number }

function Confetti({ pieces }: { pieces: ConfettiPiece[] }) {
  return (
    <>
      {pieces.map(p => (
        <div key={p.id} style={{
          position: 'fixed', top: '-20px', left: `${p.left}%`,
          width: '10px', height: '14px', backgroundColor: p.color,
          transform: `rotate(${p.rotate}deg)`,
          animation: `sq-confetti-fall ${p.duration}s linear ${p.delay}s forwards`,
          borderRadius: '2px', pointerEvents: 'none', zIndex: 200,
        }} />
      ))}
    </>
  )
}

// ── Robot (untouched SVG) ──────────────────────────────────────────────────────

function RobotSvg() {
  return (
    <svg width="100%" viewBox="0 0 680 580" role="img">
      <defs>
        <radialGradient id="hG" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#60A5FA"/>
          <stop offset="100%" stopColor="#2563EB"/>
        </radialGradient>
        <radialGradient id="bG" cx="50%" cy="20%" r="75%">
          <stop offset="0%" stopColor="#34D399"/>
          <stop offset="100%" stopColor="#059669"/>
        </radialGradient>
        <radialGradient id="eG" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FDE68A"/>
          <stop offset="60%" stopColor="#F59E0B"/>
          <stop offset="100%" stopColor="#D97706"/>
        </radialGradient>
        <radialGradient id="cheekG" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.8"/>
          <stop offset="100%" stopColor="#FCA5A5" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="antG" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FDE68A"/>
          <stop offset="100%" stopColor="#F59E0B"/>
        </radialGradient>
      </defs>

      <g>
        <animateTransform attributeName="transform" type="translate"
          values="0,0;0,-8;0,0" dur="3.5s" repeatCount="indefinite"
          calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>

        <ellipse cx="340" cy="548" rx="90" ry="11" fill="#1e293b" opacity="0.18"/>

        <rect x="288" y="448" width="48" height="58" rx="20" fill="#2563EB" stroke="#93C5FD" strokeWidth="2"/>
        <rect x="344" y="448" width="48" height="58" rx="20" fill="#2563EB" stroke="#93C5FD" strokeWidth="2"/>
        <rect x="274" y="492" width="76" height="26" rx="16" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="2"/>
        <rect x="330" y="492" width="76" height="26" rx="16" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="2"/>
        <rect x="282" y="496" width="28" height="7" rx="4" fill="#60A5FA" opacity="0.5"/>
        <rect x="338" y="496" width="28" height="7" rx="4" fill="#60A5FA" opacity="0.5"/>

        <rect x="230" y="278" width="220" height="176" rx="36" fill="url(#bG)" stroke="#6EE7B7" strokeWidth="2.5"/>
        <rect x="252" y="290" width="176" height="28" rx="16" fill="white" opacity="0.15"/>
        <rect x="262" y="308" width="156" height="110" rx="22" fill="#064E3B" opacity="0.35"/>
        <rect x="270" y="316" width="140" height="94" rx="18" fill="#022C22" opacity="0.5"/>

        <path d="M340 370 C340 370 310 350 310 334 C310 324 320 318 330 322 C334 324 338 328 340 332 C342 328 346 324 350 322 C360 318 370 324 370 334 C370 350 340 370 340 370Z" fill="#F87171">
          <animate attributeName="d"
            values="M340 370 C340 370 310 350 310 334 C310 324 320 318 330 322 C334 324 338 328 340 332 C342 328 346 324 350 322 C360 318 370 324 370 334 C370 350 340 370 340 370Z;M340 365 C340 365 306 344 306 326 C306 314 318 307 330 312 C334 314 338 319 340 324 C342 319 346 314 350 312 C362 307 374 314 374 326 C374 344 340 365 340 365Z;M340 370 C340 370 310 350 310 334 C310 324 320 318 330 322 C334 324 338 328 340 332 C342 328 346 324 350 322 C360 318 370 324 370 334 C370 350 340 370 340 370Z"
            dur="1.2s" repeatCount="indefinite"/>
        </path>

        <circle cx="282" cy="396" r="7" fill="#FCD34D"><animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite"/></circle>
        <circle cx="302" cy="396" r="7" fill="#6EE7B7"><animate attributeName="opacity" values="1;0.3;1" dur="1s" begin="0.2s" repeatCount="indefinite"/></circle>
        <circle cx="322" cy="396" r="7" fill="#FCA5A5"><animate attributeName="opacity" values="1;0.3;1" dur="1.4s" begin="0.4s" repeatCount="indefinite"/></circle>
        <circle cx="342" cy="396" r="7" fill="#93C5FD"><animate attributeName="opacity" values="1;0.3;1" dur="0.9s" begin="0.6s" repeatCount="indefinite"/></circle>
        <circle cx="362" cy="396" r="7" fill="#C4B5FD"><animate attributeName="opacity" values="1;0.3;1" dur="1.3s" begin="0.1s" repeatCount="indefinite"/></circle>

        <g>
          <animateTransform attributeName="transform" type="rotate"
            values="-5,228,295;10,228,295;-5,228,295" dur="3.5s" repeatCount="indefinite"
            calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1"/>
          <circle cx="228" cy="295" r="20" fill="#059669" stroke="#6EE7B7" strokeWidth="2"/>
          <rect x="162" y="280" width="68" height="30" rx="15" fill="#34D399" stroke="#6EE7B7" strokeWidth="2"/>
          <circle cx="155" cy="295" r="22" fill="#6EE7B7" stroke="#34D399" strokeWidth="2"/>
          <circle cx="138" cy="280" r="9" fill="#34D399" stroke="#6EE7B7" strokeWidth="1.5"/>
          <circle cx="134" cy="295" r="9" fill="#34D399" stroke="#6EE7B7" strokeWidth="1.5"/>
          <circle cx="138" cy="310" r="9" fill="#34D399" stroke="#6EE7B7" strokeWidth="1.5"/>
          <circle cx="152" cy="274" r="8" fill="#34D399" stroke="#6EE7B7" strokeWidth="1.5"/>
        </g>

        <circle cx="452" cy="295" r="20" fill="#059669" stroke="#6EE7B7" strokeWidth="2"/>
        <rect x="450" y="280" width="68" height="30" rx="15" fill="#34D399" stroke="#6EE7B7" strokeWidth="2"/>
        <circle cx="525" cy="295" r="22" fill="#6EE7B7" stroke="#34D399" strokeWidth="2"/>
        <circle cx="542" cy="280" r="9" fill="#34D399" stroke="#6EE7B7" strokeWidth="1.5"/>
        <circle cx="546" cy="295" r="9" fill="#34D399" stroke="#6EE7B7" strokeWidth="1.5"/>
        <circle cx="542" cy="310" r="9" fill="#34D399" stroke="#6EE7B7" strokeWidth="1.5"/>
        <circle cx="528" cy="274" r="8" fill="#34D399" stroke="#6EE7B7" strokeWidth="1.5"/>

        <rect x="316" y="258" width="48" height="24" rx="10" fill="#047857" stroke="#6EE7B7" strokeWidth="1.5"/>
        <circle cx="330" cy="270" r="5" fill="#6EE7B7" opacity="0.6"/>
        <circle cx="340" cy="270" r="5" fill="#6EE7B7" opacity="0.6"/>
        <circle cx="350" cy="270" r="5" fill="#6EE7B7" opacity="0.6"/>

        <rect x="238" y="105" width="204" height="158" rx="50" fill="url(#hG)" stroke="#93C5FD" strokeWidth="3"/>
        <rect x="262" y="116" width="156" height="36" rx="22" fill="white" opacity="0.18"/>
        <circle cx="238" cy="168" r="22" fill="#2563EB" stroke="#93C5FD" strokeWidth="2"/>
        <circle cx="238" cy="168" r="12" fill="#1D4ED8"/>
        <circle cx="442" cy="168" r="22" fill="#2563EB" stroke="#93C5FD" strokeWidth="2"/>
        <circle cx="442" cy="168" r="12" fill="#1D4ED8"/>

        <ellipse cx="298" cy="172" rx="38" ry="36" fill="#0C1445"/>
        <ellipse cx="382" cy="172" rx="38" ry="36" fill="#0C1445"/>
        <ellipse cx="298" cy="172" rx="30" ry="30" fill="url(#eG)"/>
        <ellipse cx="382" cy="172" rx="30" ry="30" fill="url(#eG)"/>
        <ellipse cx="298" cy="172" rx="18" ry="18" fill="#92400E"/>
        <ellipse cx="382" cy="172" rx="18" ry="18" fill="#92400E"/>
        <ellipse cx="298" cy="172" rx="11" ry="11" fill="#1C1917"/>
        <ellipse cx="382" cy="172" rx="11" ry="11" fill="#1C1917"/>
        <circle cx="290" cy="162" r="8" fill="white" opacity="0.95"/>
        <circle cx="374" cy="162" r="8" fill="white" opacity="0.95"/>
        <circle cx="304" cy="178" r="4" fill="white" opacity="0.5"/>
        <circle cx="388" cy="178" r="4" fill="white" opacity="0.5"/>
        <circle cx="290" cy="162" r="3" fill="#FEF3C7" opacity="0.8"/>
        <circle cx="374" cy="162" r="3" fill="#FEF3C7" opacity="0.8"/>

        <ellipse cx="298" cy="172" rx="38" ry="36" fill="#0C1445" opacity="0">
          <animate attributeName="opacity" values="0;0;0;0;0;0;1;0" dur="6s" repeatCount="indefinite"/>
        </ellipse>
        <ellipse cx="382" cy="172" rx="38" ry="36" fill="#0C1445" opacity="0">
          <animate attributeName="opacity" values="0;0;0;0;0;0;1;0" dur="6s" repeatCount="indefinite"/>
        </ellipse>

        <ellipse cx="255" cy="205" rx="22" ry="14" fill="url(#cheekG)"/>
        <ellipse cx="425" cy="205" rx="22" ry="14" fill="url(#cheekG)"/>

        <path d="M272 215 Q340 258 408 215" stroke="#FDE68A" strokeWidth="5" fill="none" strokeLinecap="round"/>
        <circle cx="272" cy="215" r="5" fill="#FDE68A"/>
        <circle cx="408" cy="215" r="5" fill="#FDE68A"/>

        <rect x="336" y="68" width="8" height="42" rx="4" fill="#93C5FD"/>
        <rect x="320" y="104" width="40" height="10" rx="5" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1.5"/>
        <circle cx="340" cy="58" r="20" fill="url(#antG)" stroke="#FDE68A" strokeWidth="2.5">
          <animate attributeName="r" values="20;24;20" dur="2s" repeatCount="indefinite"/>
        </circle>
        <circle cx="340" cy="58" r="11" fill="#FEF3C7"/>
        <text x="340" y="64" textAnchor="middle" fontSize="16" fill="#D97706">★</text>
        <circle cx="340" cy="58" r="30" fill="#FDE68A" opacity="0.15">
          <animate attributeName="r" values="30;38;30" dur="2s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.15;0.05;0.15" dur="2s" repeatCount="indefinite"/>
        </circle>

      </g>
    </svg>
  )
}

// ── Page ────────────────────────────────────────────────────────────────────

type Step = 'name' | 'surname'

export default function LoginPage() {
  const router = useRouter()

  const [step, setStep] = useState<Step>('name')
  const [name, setName] = useState('')
  const [input, setInput] = useState('')
  const [botMessage, setBotMessage] = useState('Ciao! Come ti chiami? 👋')
  const [locked, setLocked] = useState(false)
  const [awaitingServer, setAwaitingServer] = useState(false)
  const [found, setFound] = useState(false)
  const [confettiPieces, setConfettiPieces] = useState<ConfettiPiece[]>([])

  const { displayed, done } = useTypewriter(botMessage, 40)

  function launchConfetti() {
    setConfettiPieces(Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      delay: Math.random() * 0.4,
      duration: 1.6 + Math.random(),
      rotate: Math.random() * 360,
    })))
  }

  async function handleSend(overrideValue?: string) {
    const value = (overrideValue ?? input).trim()
    if (!value || locked) return
    setInput('')
    setLocked(true)

    if (step === 'name') {
      const cleanName = value
        .replace(/^mi chiamo\s+/i, '')
        .replace(/^sono\s+/i, '')
        .replace(/^chiamami\s+/i, '')
        .trim()
      setName(cleanName)
      setBotMessage(`Ciao ${cleanName}! 😊`)
      await sleep(1200)
      setBotMessage('Qual è il cognome \ndella tua famiglia?')
      setStep('surname')
      setLocked(false)
      return
    }

    setAwaitingServer(true)
    console.log('Sending:', { childName: name, surname: value })
    try {
      const res  = await fetch('/api/auth/child-login-name', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childName: name, cognome: value.toLowerCase() }),
      })
      const data = await res.json() as { ok?: boolean }
      console.log('Response:', data)
      setAwaitingServer(false)

      if (res.ok && data.ok) {
        setFound(true)
        setBotMessage('Perfetto! 🌟')
        await sleep(600)
        setBotMessage(`Bentornata ${name}! 🎉`)
        launchConfetti()
        await sleep(2000)
        router.push('/')
        return
      }

      setBotMessage('Hmm... non ti trovo 😅')
      await sleep(800)
      setBotMessage('Riprova! Come ti chiami?')
      setName('')
      setStep('name')
      setLocked(false)
    } catch {
      setAwaitingServer(false)
      setBotMessage('Hmm... non ti trovo 😅')
      await sleep(800)
      setBotMessage('Riprova! Come ti chiami?')
      setName('')
      setStep('name')
      setLocked(false)
    }
  }

  const typing = !done

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px 160px',
      boxSizing: 'border-box',
      overflowX: 'hidden',
      width: '100%',
    }}>
      <style>{`
        @keyframes sq-wiggle {
          0%, 100% { transform: rotate(0deg); }
          25%      { transform: rotate(-4deg); }
          75%      { transform: rotate(4deg); }
        }
        @keyframes sq-bounce {
          0%   { transform: translateY(0); }
          30%  { transform: translateY(-28px); }
          50%  { transform: translateY(0); }
          70%  { transform: translateY(-10px); }
          100% { transform: translateY(0); }
        }
        @keyframes sq-blink {
          0%, 49%  { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        @keyframes sq-confetti-fall {
          0%   { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(360deg); opacity: 0.8; }
        }
      `}</style>

      <p style={{ fontWeight: 'bold', color: '#fff', fontSize: 32, marginBottom: '8px' }}>SchoolQuest</p>

      <div style={{
        width: '100%', maxWidth: 340,
        animation: typing ? 'sq-wiggle 0.5s ease-in-out infinite' : found ? 'sq-bounce 0.6s ease' : 'none',
      }}>
        <RobotSvg />
      </div>

      <div style={{
        background: '#fff',
        borderRadius: '20px',
        padding: '16px 24px',
        marginTop: '8px',
        maxWidth: '320px',
        width: '100%',
        boxSizing: 'border-box',
        fontSize: '16px',
        fontWeight: 600,
        color: '#4a3f8c',
        textAlign: 'center',
        whiteSpace: 'pre-line',
        lineHeight: 1.5,
        boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
      }}>
        {awaitingServer ? 'typing...' : (
          <>
            {displayed}
            {!done && <span style={{ animation: 'sq-blink 1s step-start infinite' }}>|</span>}
          </>
        )}
      </div>

      <Confetti pieces={confettiPieces} />

      <div style={{
        position: 'fixed',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '90%',
        maxWidth: '480px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
      }}>
        <div style={{
          width: '100%',
          background: '#fff',
          borderRadius: '999px',
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
        }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') void handleSend() }}
            placeholder="Scrivi qui..."
            disabled={locked}
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: '15px', color: '#111827', background: 'transparent' }}
          />
          <button onClick={() => void handleSend()} aria-label="Invia" disabled={locked || !input.trim()}
            style={{
              border: 'none', background: 'none', cursor: 'pointer', fontSize: '20px', lineHeight: 1, padding: 0,
              color: input.trim() ? '#764ba2' : '#d1d5db', fontWeight: 800,
            }}>
            →
          </button>
        </div>
      </div>
    </div>
  )
}
