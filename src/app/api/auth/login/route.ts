import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'
import { users, sessions, classes } from '@/lib/db/schema'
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
    const { email, password } = await req.json() as { email: string; password: string }

    const [user] = await db
      .select().from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
      .limit(1)

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json({ error: 'Email o password non corretti' }, { status: 401 })
    }

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    // Parent session
    const token = crypto.randomUUID()
    await db.insert(sessions).values({ userId: user.id, token, expiresAt })

    const extra: Record<string, unknown> = {}

    if (user.role === 'teacher') {
      const [cls] = await db.select().from(classes)
        .where(eq(classes.teacherId, user.id)).limit(1)
      if (cls) {
        extra.cls = {
          id: cls.id, organizationId: cls.organizationId, teacherId: cls.teacherId,
          name: cls.name, grade: cls.grade, year: cls.year, joinCode: cls.joinCode,
          students: [], createdAt: cls.createdAt?.toISOString() ?? new Date().toISOString(),
        }
      }
    }

    const res = NextResponse.json({
      ok:   true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role,
              classIds: user.classIds, childIds: user.childIds },
      ...extra,
    })

    res.cookies.set('sq_session', token, { ...COOKIE_OPTS, expires: expiresAt })

    // For parents: auto-set sq_child to their first linked child
    if (user.role === 'parent') {
      try {
        const childRows = await db.execute(sql`
          SELECT id FROM children
          WHERE family_id = ${user.id}::uuid
             OR parent_ids @> ${JSON.stringify([user.id])}::jsonb
          ORDER BY created_at ASC
          LIMIT 1
        `)
        const childRow = childRows.rows[0] as { id: string } | undefined
        if (childRow) {
          const childToken = crypto.randomUUID()
          await db.insert(sessions).values({ childId: childRow.id, token: childToken, expiresAt })
          res.cookies.set('sq_child', childToken, { ...COOKIE_OPTS, expires: expiresAt })
        }
      } catch { /* non-critical */ }
    }

    return res
  } catch (e) {
    console.error('Login error:', e)
    return NextResponse.json({ error: 'Errore del server' }, { status: 500 })
  }
}
