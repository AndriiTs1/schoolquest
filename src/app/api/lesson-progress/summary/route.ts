import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'

const TOTAL_PER_SUBJECT = 5

export async function GET(req: NextRequest) {
  const childToken = req.cookies.get('sq_child')?.value
  if (!childToken) return NextResponse.json({})

  const sessionRows = await db.execute(sql`
    SELECT child_id FROM sessions
    WHERE token = ${childToken} AND expires_at > NOW()
    LIMIT 1
  `)
  const session = sessionRows.rows[0] as { child_id: string } | undefined
  if (!session) return NextResponse.json({})

  const rows = await db.execute(sql`
    SELECT subject_id,
           COUNT(DISTINCT lesson_id) as completed,
           COALESCE(SUM(stars), 0)   as stars
    FROM lesson_progress
    WHERE child_id = ${session.child_id}::uuid
    GROUP BY subject_id
  `)

  const result: Record<string, { completed: number; total: number; stars: number }> = {}
  for (const row of rows.rows as Array<{ subject_id: string; completed: string; stars: string }>) {
    result[row.subject_id] = {
      completed: Number(row.completed),
      total:     TOTAL_PER_SUBJECT,
      stars:     Number(row.stars),
    }
  }

  return NextResponse.json(result)
}
