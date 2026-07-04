import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'

export async function GET(req: NextRequest) {
  const childToken = req.cookies.get('sq_child')?.value
  if (!childToken) return NextResponse.json({ stars: 0, streak: 0, medals: 0 })

  const sessionRows = await db.execute(sql`
    SELECT s.child_id, c.stars_total, c.streak_days
    FROM sessions s
    JOIN children c ON c.id = s.child_id
    WHERE s.token = ${childToken} AND s.expires_at > NOW()
    LIMIT 1
  `)

  const child = sessionRows.rows[0] as { child_id: string; stars_total: number; streak_days: number } | undefined
  if (!child) return NextResponse.json({ stars: 0, streak: 0, medals: 0 })

  const medalRows = await db.execute(sql`
    SELECT COUNT(DISTINCT lesson_id) as cnt
    FROM lesson_progress WHERE child_id = ${child.child_id}::uuid
  `)
  const medals = Number((medalRows.rows[0] as { cnt: string }).cnt) || 0

  return NextResponse.json({
    stars:  Number(child.stars_total) || 0,
    streak: Number(child.streak_days) || 0,
    medals,
  })
}
