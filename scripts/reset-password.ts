import bcrypt from 'bcryptjs'
import { db } from '../src/lib/db'
import { users } from '../src/lib/db/schema'
import { eq } from 'drizzle-orm'

async function resetPassword() {
  const newPassword = 'schoolquest2026'
  const hash = await bcrypt.hash(newPassword, 10)

  await db.update(users)
    .set({ passwordHash: hash })
    .where(eq(users.email, 'curupa8888@gmail.com'))

  console.log('✅ Password aggiornata!')
  console.log('Email: curupa8888@gmail.com')
  console.log('Password: schoolquest2026')
  process.exit(0)
}

resetPassword().catch(console.error)
