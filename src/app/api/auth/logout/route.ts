import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sessions } from '@/lib/db/schema'
import { eq, or } from 'drizzle-orm'

export async function POST(req: NextRequest) {
  try {
    const sessionToken = req.cookies.get('sq_session')?.value
    const childToken   = req.cookies.get('sq_child')?.value
    const toDelete     = [sessionToken, childToken].filter(Boolean) as string[]

    if (toDelete.length === 1) {
      await db.delete(sessions).where(eq(sessions.token, toDelete[0]))
    } else if (toDelete.length === 2) {
      await db.delete(sessions).where(
        or(eq(sessions.token, toDelete[0]), eq(sessions.token, toDelete[1]))
      )
    }
  } catch { /* ignore DB errors on logout */ }

  const res = NextResponse.json({ ok: true })
  res.cookies.delete('sq_session')
  res.cookies.delete('sq_child')
  return res
}
