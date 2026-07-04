import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { assignments } from '@/lib/db/schema'
import { and, gt, isNull, ne, or, sql, eq } from 'drizzle-orm'

export async function GET(req: NextRequest) {
  const childId    = req.nextUrl.searchParams.get('childId')
  const createdBy  = req.nextUrl.searchParams.get('createdBy')

  try {
    // Parent view: all assignments they created
    if (createdBy) {
      const rows = await db.execute(sql`
        SELECT id, title, description, subject, reward_stars, deadline, status, created_at, completed_at
        FROM assignments
        WHERE created_by = ${createdBy}::uuid
        ORDER BY created_at DESC
      `)
      return NextResponse.json(rows.rows)
    }

    // Child view: assignments targeting this child
    if (!childId) return NextResponse.json({ error: 'childId or createdBy required' }, { status: 400 })

    const rows = await db.select().from(assignments).where(
      and(
        sql`${assignments.targetIds} @> ${JSON.stringify([childId])}::jsonb`,
        ne(assignments.status, 'expired'),
        or(isNull(assignments.deadline), gt(assignments.deadline, new Date()))
      )
    )
    return NextResponse.json(rows)
  } catch (e) {
    console.error('assignments GET error:', e)
    return NextResponse.json([], { status: 200 })
  }
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get('sq_session')?.value
  if (!token) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })

  const sessionRows = await db.execute(sql`
    SELECT user_id FROM sessions WHERE token = ${token} AND expires_at > NOW() LIMIT 1
  `)
  const session = sessionRows.rows[0] as { user_id: string } | undefined
  if (!session) return NextResponse.json({ error: 'Session expired' }, { status: 401 })

  const userId = session.user_id

  const body = await req.json() as {
    title: string
    description?: string
    subject: string
    targetIds: string[]
    rewardStars?: number
    deadline?: string
    source?: string
  }

  if (!body.title || !body.subject || !body.targetIds?.length) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  const rows = await db.execute(sql`
    INSERT INTO assignments (title, description, subject, source, target_type, target_ids, created_by, reward_stars, deadline, status)
    VALUES (
      ${body.title},
      ${body.description ?? null},
      ${body.subject},
      ${body.source ?? 'parent'},
      'child',
      ${JSON.stringify(body.targetIds)}::jsonb,
      ${userId}::uuid,
      ${body.rewardStars ?? 5},
      ${body.deadline ? body.deadline : null}::timestamptz,
      'pending'
    )
    RETURNING id
  `)

  return NextResponse.json({ ok: true, id: (rows.rows[0] as { id: string }).id })
}
