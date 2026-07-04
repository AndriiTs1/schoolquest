import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { children } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export async function GET(req: NextRequest) {
  const classId  = req.nextUrl.searchParams.get('classId')
  const parentId = req.nextUrl.searchParams.get('parentId')

  if (classId) {
    const rows = await db.select().from(children).where(eq(children.classId, classId))
    return NextResponse.json({ children: rows })
  }

  if (parentId) {
    const rows = await db.select().from(children)
    const filtered = rows.filter(c => {
      const ids = c.parentIds as string[]
      return Array.isArray(ids) && ids.includes(parentId)
    })
    return NextResponse.json({ children: filtered })
  }

  return NextResponse.json({ error: 'classId or parentId required' }, { status: 400 })
}
