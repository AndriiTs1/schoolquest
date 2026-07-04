import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { organizations, classes, users, sessions } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path:     '/',
}

function joinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, password, className } = await req.json() as {
      name: string; email: string; password: string; className: string
    }

    const [existing] = await db.select().from(users)
      .where(eq(users.email, email.toLowerCase().trim())).limit(1)
    if (existing) {
      return NextResponse.json({ error: 'Email già registrata' }, { status: 409 })
    }

    const hash = await bcrypt.hash(password, 10)
    const code = joinCode()

    const [org] = await db.insert(organizations)
      .values({ type: 'school', name: className }).returning()

    const [cls] = await db.insert(classes).values({
      organizationId: org.id,
      name:           className,
      grade:          3,
      year:           new Date().getFullYear(),
      joinCode:       code,
    }).returning()

    const [user] = await db.insert(users).values({
      email:        email.toLowerCase().trim(),
      passwordHash: hash,
      name,
      role:         'teacher',
      classIds:     [cls.id],
      childIds:     [],
    }).returning()

    await db.update(classes).set({ teacherId: user.id }).where(eq(classes.id, cls.id))

    const token     = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await db.insert(sessions).values({ userId: user.id, token, expiresAt })

    const res = NextResponse.json({
      ok:   true,
      user: { id: user.id, name: user.name, role: user.role, classIds: [cls.id], childIds: [] },
      cls:  { id: cls.id, name: cls.name, grade: cls.grade, year: cls.year,
              joinCode: cls.joinCode, organizationId: org.id, teacherId: user.id,
              students: [], createdAt: cls.createdAt?.toISOString() ?? new Date().toISOString() },
    })

    res.cookies.set('sq_session', token, { ...COOKIE_OPTS, expires: expiresAt })
    return res
  } catch (e) {
    console.error('Register teacher error:', e)
    return NextResponse.json({ error: 'Errore del server' }, { status: 500 })
  }
}
