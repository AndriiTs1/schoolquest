import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sessions, users } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'
import bcrypt from 'bcryptjs'

export async function POST(req: NextRequest) {
  try {
    const { pin } = await req.json() as { pin: string }
    if (!pin || pin.length !== 4) {
      return NextResponse.json({ ok: false })
    }

    const sessionToken = req.cookies.get('sq_session')?.value
    if (!sessionToken) return NextResponse.json({ ok: false })

    const [session] = await db
      .select().from(sessions)
      .where(and(eq(sessions.token, sessionToken), gt(sessions.expiresAt, new Date())))
      .limit(1)

    if (!session?.userId) return NextResponse.json({ ok: false })

    const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1)
    if (!user?.parentPin) return NextResponse.json({ ok: false })

    const ok = await bcrypt.compare(pin, user.parentPin)
    return NextResponse.json({ ok })
  } catch {
    return NextResponse.json({ ok: false })
  }
}
