import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { users, children, sessions } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path:     '/',
}

export async function POST(req: NextRequest) {
  try {
    const { email, password, childName, childAvatar, cognome } = await req.json() as {
      email: string; password: string
      childName: string; childAvatar?: string; cognome?: string
    }

    if (!email || !password || !childName) {
      return NextResponse.json({ error: 'Dati mancanti' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password min. 6 caratteri' }, { status: 400 })
    }

    const [existing] = await db.select().from(users)
      .where(eq(users.email, email.toLowerCase().trim())).limit(1)
    if (existing) {
      return NextResponse.json({ error: 'Email già registrata' }, { status: 409 })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const cognameLower = cognome ? cognome.toLowerCase().trim() : null
    const pinHash      = cognameLower ? await bcrypt.hash(cognameLower, 10) : null

    const name = email.split('@')[0].replace(/[._\-+]/g, ' ').trim()

    // Create parent user
    const [user] = await db.insert(users).values({
      email:        email.toLowerCase().trim(),
      passwordHash: passwordHash,
      name:         name,
      role:         'parent',
      classIds:     [],
      childIds:     [],
      parentPin:    pinHash,
    }).returning()

    // Create child — same cognome hash for child.pin
    const [child] = await db.insert(children).values({
      name:       childName.trim(),
      grade:      3,
      avatar:     childAvatar ?? '🌟',
      pin:        pinHash,
      familyId:   user.id,
      parentIds:  [user.id],
      starsTotal: 0,
      streakDays: 0,
    }).returning()

    await db.update(users).set({ childIds: [child.id] }).where(eq(users.id, user.id))

    const expiresAt   = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    const parentToken = crypto.randomUUID()
    const childToken  = crypto.randomUUID()

    await db.insert(sessions).values({ userId: user.id, token: parentToken, expiresAt })
    await db.insert(sessions).values({ childId: child.id, token: childToken, expiresAt })

    const res = NextResponse.json({
      ok:    true,
      user:  { id: user.id, name: user.name, role: user.role },
      child: { id: child.id, name: child.name, avatar: child.avatar },
    })

    res.cookies.set('sq_session', parentToken, { ...COOKIE_OPTS, expires: expiresAt })
    res.cookies.set('sq_child',   childToken,  { ...COOKIE_OPTS, expires: expiresAt })
    return res
  } catch (e) {
    console.error('Register error:', e)
    return NextResponse.json({ error: 'Errore del server' }, { status: 500 })
  }
}
