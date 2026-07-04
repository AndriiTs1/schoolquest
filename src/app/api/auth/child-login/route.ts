import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { children, sessions } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path:     '/',
}

export async function POST(req: NextRequest) {
  try {
    const { childId, pin } = await req.json() as { childId: string; pin: string }

    if (!childId || !pin) {
      return NextResponse.json({ error: 'Dati mancanti' }, { status: 400 })
    }

    const [child] = await db.select().from(children)
      .where(eq(children.id, childId)).limit(1)

    if (!child) {
      return NextResponse.json({ error: 'Studente non trovato' }, { status: 404 })
    }

    if (!child.pin) {
      return NextResponse.json({ error: 'PIN non configurato. Chiedi ai tuoi genitori!' }, { status: 401 })
    }

    if (pin !== child.pin) {
      return NextResponse.json({ error: 'PIN non corretto' }, { status: 401 })
    }

    const token     = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    await db.insert(sessions).values({ childId: child.id, token, expiresAt })

    const res = NextResponse.json({
      ok:    true,
      child: {
        id:         child.id,
        name:       child.name,
        avatar:     child.avatar,
        grade:      child.grade,
        starsTotal: child.starsTotal,
        streakDays: child.streakDays,
      },
    })

    res.cookies.set('sq_child', token, { ...COOKIE_OPTS, expires: expiresAt })
    return res
  } catch (e) {
    console.error('Child login error:', e)
    return NextResponse.json({ error: 'Errore del server' }, { status: 500 })
  }
}
