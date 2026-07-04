import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'

export async function POST(req: NextRequest) {
  const childToken = req.cookies.get('sq_child')?.value
  if (!childToken) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const { subjectId, lessonId, stars, score } = await req.json() as {
    subjectId: string; lessonId: string; stars: number; score: number
  }

  if (!subjectId || !lessonId) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  // Resolve childId from session
  const sessionRows = await db.execute(sql`
    SELECT child_id FROM sessions
    WHERE token = ${childToken} AND expires_at > NOW()
    LIMIT 1
  `)
  const session = sessionRows.rows[0] as { child_id: string } | undefined
  if (!session) return NextResponse.json({ error: 'Session expired' }, { status: 401 })

  const childId = session.child_id

  // Upsert lesson_progress (keep best result)
  await db.execute(sql`
    INSERT INTO lesson_progress (child_id, subject_id, lesson_id, stars, score)
    VALUES (${childId}::uuid, ${subjectId}, ${lessonId}, ${stars}, ${score})
    ON CONFLICT (child_id, lesson_id)
    DO UPDATE SET stars = GREATEST(lesson_progress.stars, EXCLUDED.stars),
                  score = GREATEST(lesson_progress.score, EXCLUDED.score),
                  completed_at = NOW()
  `)

  // Update streak and stars
  await db.execute(sql`
    UPDATE children SET
      stars_total    = stars_total + ${stars},
      last_active_at = NOW(),
      streak_days    = CASE
        WHEN last_active_at::date = (NOW() - INTERVAL '1 day')::date THEN streak_days + 1
        WHEN last_active_at::date = NOW()::date                        THEN streak_days
        ELSE 1
      END
    WHERE id = ${childId}::uuid
  `)

  // Auto-complete pending parent assignments for this subject
  const pendingRows = await db.execute(sql`
    SELECT id, reward_stars FROM assignments
    WHERE target_ids @> ${JSON.stringify([childId])}::jsonb
      AND subject = ${subjectId}
      AND status = 'pending'
  `)

  for (const row of pendingRows.rows as Array<{ id: string; reward_stars: number }>) {
    await db.execute(sql`
      UPDATE assignments SET status = 'completed', completed_at = NOW()
      WHERE id = ${row.id}::uuid
    `)
    await db.execute(sql`
      UPDATE children SET stars_total = stars_total + ${Number(row.reward_stars)}
      WHERE id = ${childId}::uuid
    `)
  }

  return NextResponse.json({ ok: true, assignmentsCompleted: pendingRows.rows.length })
}
