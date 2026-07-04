import bcrypt from 'bcryptjs'
import { db } from '../src/lib/db'
import { children } from '../src/lib/db/schema'
import { eq } from 'drizzle-orm'

async function updatePin() {
  const hash = await bcrypt.hash('tsiurupa', 10)

  await db.update(children)
    .set({ pin: hash })
    .where(eq(children.name, 'Eva Tsiurupa'))

  console.log('✅ PIN обновлён')
  process.exit(0)
}

updatePin().catch(console.error)
