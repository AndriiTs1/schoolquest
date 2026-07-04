import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'
import { sessions } from '@/lib/db/schema'
import bcrypt from 'bcryptjs'

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path:     '/',
}

export async function POST(req: NextRequest) {
  try {
    const { childName, cognome } = await req.json() as { childName: string; cognome: string }

    if (!childName?.trim() || !cognome?.trim()) {
      return NextResponse.json({ error: 'Dati mancanti' }, { status: 400 })
    }

    const cognameLower = cognome.toLowerCase().trim()
    const firstNameLower = childName.toLowerCase().trim()

    // Find candidates by first name (case-insensitive match on first word of name)
    const rows = await db.execute(sql`
      SELECT id, name, avatar, grade, stars_total, streak_days, pin
      FROM children
      WHERE LOWER(SPLIT_PART(name, ' ', 1)) = ${firstNameLower}
         OR LOWER(name) = ${firstNameLower}
      LIMIT 10
    `)

    const candidates = rows.rows as Array<{
      id: string; name: string; avatar: string; grade: number;
      stars_total: number; streak_days: number; pin: string | null
    }>

    // Find the one whose pin matches cognome
    let matched: typeof candidates[number] | null = null
    for (const c of candidates) {
      if (!c.pin) continue

      let ok = false
      if (c.pin.startsWith('$2')) {
        ok = await bcrypt.compare(cognameLower, c.pin)
      } else {
        ok = c.pin.toLowerCase() === cognameLower
      }

      if (ok) { matched = c; break }
    }

    if (!matched) {
      return NextResponse.json({ error: 'Nome o cognome non corretti' }, { status: 401 })
    }

    const token     = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    await db.insert(sessions).values({ childId: matched.id, token, expiresAt })

    const res = NextResponse.json({
      ok:    true,
      child: { id: matched.id, name: matched.name, avatar: matched.avatar },
    })

    res.cookies.set('sq_child', token, { ...COOKIE_OPTS, expires: expiresAt })
    return res
  } catch (e) {
    console.error('Child name login error:', e)
    return NextResponse.json({ error: 'Errore del server' }, { status: 500 })
  }
}
