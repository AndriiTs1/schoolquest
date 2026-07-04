import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sessions, users, children } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'

export async function GET(req: NextRequest) {
  try {
    let user: typeof users.$inferSelect | null = null
    let child: typeof children.$inferSelect | null = null

    // Check adult session
    const sessionToken = req.cookies.get('sq_session')?.value
    if (sessionToken) {
      const [session] = await db
        .select().from(sessions)
        .where(and(eq(sessions.token, sessionToken), gt(sessions.expiresAt, new Date())))
        .limit(1)
      if (session?.userId) {
        const [u] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1)
        if (u) user = u
      }
    }

    // Check child session
    const childToken = req.cookies.get('sq_child')?.value
    if (childToken) {
      const [session] = await db
        .select().from(sessions)
        .where(and(eq(sessions.token, childToken), gt(sessions.expiresAt, new Date())))
        .limit(1)
      if (session?.childId) {
        const [c] = await db.select().from(children).where(eq(children.id, session.childId)).limit(1)
        if (c) child = c
      }
    }

    const resp: Record<string, unknown> = { user: null, child: null }

    if (user) {
      resp.user = {
        id:       user.id,
        name:     user.name,
        email:    user.email,
        role:     user.role,
        classIds: user.classIds,
        childIds: user.childIds,
      }
    }

    if (child) {
      resp.child = {
        id:         child.id,
        name:       child.name,
        avatar:     child.avatar,
        grade:      child.grade,
        starsTotal: child.starsTotal,
        streakDays: child.streakDays,
      }
    }

    return NextResponse.json(resp)
  } catch {
    return NextResponse.json({ user: null, child: null })
  }
}
