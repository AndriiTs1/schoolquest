import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sql } from 'drizzle-orm'
import { generateDailyPlan, getDayState } from '@/lib/daily-plan'

export async function GET(req: NextRequest) {
  const childToken = req.cookies.get('sq_child')?.value
  if (!childToken) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const sessionRows = await db.execute(sql`
    SELECT s.child_id, c.name, c.avatar, c.stars_total, c.streak_days, c.last_active_at
    FROM sessions s
    JOIN children c ON c.id = s.child_id
    WHERE s.token = ${childToken}
    AND s.expires_at > NOW()
    LIMIT 1
  `)

  const child = sessionRows.rows[0] as Record<string, unknown> | undefined
  if (!child) return NextResponse.json({ error: 'Child not found' }, { status: 404 })

  const childId = child.child_id as string
  const today   = new Date().toISOString().split('T')[0]

  // Check existing plan
  const existingRows = await db.execute(sql`
    SELECT subjects, day_state FROM daily_plans
    WHERE child_id = ${childId}::uuid AND date = ${today}::date
    LIMIT 1
  `)

  // Subject progress for cards
  const progressRows = await db.execute(sql`
    SELECT subject_id, COUNT(*) as lessons_done, COALESCE(SUM(stars), 0) as stars_total
    FROM lesson_progress WHERE child_id = ${childId}::uuid
    GROUP BY subject_id
  `)
  const progress: Record<string, { lessonsDone: number; stars: number }> = {}
  for (const row of progressRows.rows as Array<{ subject_id: string; lessons_done: number; stars_total: number }>) {
    progress[row.subject_id] = { lessonsDone: Number(row.lessons_done), stars: Number(row.stars_total) }
  }

  // Unfinished subjects from last 2 days (safe — empty array on any error)
  let unfinished: { subjectId: string; date: string; daysAgo: number }[] = []
  try {
    const unfinishedRows = await db.execute(sql`
      SELECT
        p.date::text AS date,
        s.subject_id,
        (CURRENT_DATE - p.date) AS days_ago
      FROM daily_plans p
      CROSS JOIN jsonb_array_elements_text(p.subjects) AS s(subject_id)
      LEFT JOIN lesson_progress lp
        ON lp.child_id    = p.child_id
        AND lp.subject_id  = s.subject_id
        AND lp.completed_at::date = p.date
      WHERE p.child_id = ${childId}::uuid
        AND p.date >= CURRENT_DATE - INTERVAL '2 days'
        AND p.date  < CURRENT_DATE
        AND lp.id IS NULL
      ORDER BY p.date DESC
    `)
    unfinished = (unfinishedRows.rows as Array<{ date: string; subject_id: string; days_ago: number }>).map(r => ({
      subjectId: r.subject_id,
      date:      r.date,
      daysAgo:   Number(r.days_ago),
    }))
  } catch { /* non-critical */ }

  // Active assignments from parent/teacher (safe — empty array on any error)
  let parentAssignments: {
    id: string; title: string; description: string | null; subject: string;
    rewardStars: number; deadline: string | null; parentName: string;
  }[] = []
  try {
    const parentRows = await db.execute(sql`
      SELECT a.id, a.title, a.description, a.subject, a.reward_stars, a.deadline, u.name AS parent_name
      FROM assignments a
      JOIN users u ON u.id = a.created_by
      WHERE a.target_ids @> ${JSON.stringify([childId])}::jsonb
        AND a.status = 'pending'
        AND (a.deadline IS NULL OR a.deadline > NOW())
      ORDER BY a.created_at DESC
    `)
    parentAssignments = (parentRows.rows as Array<{
      id: string; title: string; description: string | null; subject: string;
      reward_stars: number; deadline: string | null; parent_name: string;
    }>).map(r => ({
      id:          r.id,
      title:       r.title,
      description: r.description,
      subject:     r.subject,
      rewardStars: Number(r.reward_stars),
      deadline:    r.deadline,
      parentName:  r.parent_name,
    }))
  } catch { /* non-critical */ }

  const childData = {
    name:         child.name as string,
    avatar:       child.avatar as string,
    starsTotal:   Number(child.stars_total) || 0,
    streakDays:   Number(child.streak_days) || 0,
    lastActiveAt: child.last_active_at as string | null,
  }

  if (existingRows.rows.length > 0) {
    const plan = existingRows.rows[0] as { subjects: string[]; day_state: string }
    return NextResponse.json({
      subjects: plan.subjects, dayState: plan.day_state, cached: true,
      child: childData, progress, unfinished, parentAssignments,
    })
  }

  // Is first day? (no lesson_progress rows)
  const countRows = await db.execute(sql`
    SELECT COUNT(*) as cnt FROM lesson_progress WHERE child_id = ${childId}::uuid
  `)
  const isFirstDay = Number((countRows.rows[0] as { cnt: string }).cnt) === 0

  // Recent subjects (last 3 days)
  const recentRows = await db.execute(sql`
    SELECT DISTINCT subject_id FROM lesson_progress
    WHERE child_id = ${childId}::uuid AND completed_at > NOW() - INTERVAL '3 days'
  `)
  const recentSubjects = (recentRows.rows as Array<{ subject_id: string }>).map(r => r.subject_id)

  // Weak subjects (avg score < 60)
  const weakRows = await db.execute(sql`
    SELECT subject_id FROM lesson_progress
    WHERE child_id = ${childId}::uuid
    GROUP BY subject_id HAVING AVG(score) < 60
    ORDER BY AVG(score) ASC LIMIT 3
  `)
  const weakSubjects = (weakRows.rows as Array<{ subject_id: string }>).map(r => r.subject_id)

  const subjects = generateDailyPlan(new Date(), recentSubjects, weakSubjects)
  const dayState = getDayState(childData.lastActiveAt, isFirstDay)

  let daysMissed = 0
  if (dayState === 'back' && childData.lastActiveAt) {
    const diff = new Date().getTime() - new Date(childData.lastActiveAt).getTime()
    daysMissed = Math.floor(diff / (1000 * 60 * 60 * 24))
  }

  await db.execute(sql`
    INSERT INTO daily_plans (child_id, date, subjects, day_state)
    VALUES (${childId}::uuid, ${today}::date, ${JSON.stringify(subjects)}::jsonb, ${dayState})
    ON CONFLICT (child_id, date) DO NOTHING
  `)

  return NextResponse.json({
    subjects, dayState, daysMissed, cached: false,
    child: childData, progress, unfinished, parentAssignments,
  })
}
