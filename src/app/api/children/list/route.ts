import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { children } from '@/lib/db/schema'

export async function GET() {
  try {
    const kids = await db
      .select({ id: children.id, name: children.name, avatar: children.avatar })
      .from(children)
    return NextResponse.json(kids)
  } catch (e) {
    console.error('Children list error:', e)
    return NextResponse.json({ error: 'Errore del server' }, { status: 500 })
  }
}
