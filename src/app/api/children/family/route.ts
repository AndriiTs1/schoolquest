import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'
import { sessions } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'

export async function GET(req: NextRequest) {
  try {
    const sessionToken = req.cookies.get('sq_session')?.value
    if (!sessionToken) return NextResponse.json({ children: [] })

    const [session] = await db
      .select().from(sessions)
      .where(and(eq(sessions.token, sessionToken), gt(sessions.expiresAt, new Date())))
      .limit(1)

    if (!session?.userId) return NextResponse.json({ children: [] })

    const userId = session.userId
    const rows = await db.execute(sql`
      SELECT id, name, avatar, grade, stars_total, streak_days
      FROM children
      WHERE family_id = ${userId}::uuid
         OR parent_ids @> ${JSON.stringify([userId])}::jsonb
      ORDER BY created_at ASC
    `)

    const kids = (rows.rows as Array<{
      id: string; name: string; avatar: string; grade: number;
      stars_total: number; streak_days: number
    }>).map(r => ({
      id:         r.id,
      name:       r.name,
      avatar:     r.avatar,
      grade:      r.grade,
      starsTotal: Number(r.stars_total),
      streakDays: Number(r.streak_days),
    }))

    return NextResponse.json({ children: kids })
  } catch {
    return NextResponse.json({ children: [] })
  }
}
