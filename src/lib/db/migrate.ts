import { neon } from '@neondatabase/serverless'

const sql = neon(process.env.DATABASE_URL!)

async function migrate() {
  console.log('Running migration...')

  await sql`
    CREATE TABLE IF NOT EXISTS organizations (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      type       TEXT NOT NULL,
      name       TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS classes (
      id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id UUID,
      teacher_id      UUID,
      name            TEXT NOT NULL,
      grade           INTEGER NOT NULL DEFAULT 3,
      year            INTEGER NOT NULL DEFAULT 2026,
      join_code       TEXT NOT NULL UNIQUE,
      created_at      TIMESTAMPTZ DEFAULT NOW()
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name          TEXT NOT NULL,
      role          TEXT NOT NULL,
      class_ids     JSONB DEFAULT '[]',
      child_ids     JSONB DEFAULT '[]',
      created_at    TIMESTAMPTZ DEFAULT NOW()
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS children (
      id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name           TEXT NOT NULL,
      grade          INTEGER NOT NULL DEFAULT 3,
      avatar         TEXT NOT NULL DEFAULT '🌟',
      pin            TEXT,
      parent_ids     JSONB DEFAULT '[]',
      class_id       UUID,
      stars_total    INTEGER DEFAULT 0,
      streak_days    INTEGER DEFAULT 0,
      last_active_at TIMESTAMPTZ DEFAULT NOW(),
      created_at     TIMESTAMPTZ DEFAULT NOW()
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS assignments (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title        TEXT NOT NULL,
      description  TEXT,
      subject      TEXT NOT NULL,
      source       TEXT NOT NULL DEFAULT 'manual',
      target_type  TEXT NOT NULL DEFAULT 'child',
      target_ids   JSONB DEFAULT '[]',
      created_by   UUID,
      exercises    JSONB NOT NULL DEFAULT '[]',
      reward_stars INTEGER DEFAULT 5,
      deadline     TIMESTAMPTZ,
      status       TEXT NOT NULL DEFAULT 'pending',
      ai_generated BOOLEAN DEFAULT FALSE,
      created_at   TIMESTAMPTZ DEFAULT NOW(),
      completed_at TIMESTAMPTZ
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS attempts (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      child_id      UUID,
      assignment_id UUID,
      score         INTEGER NOT NULL,
      total         INTEGER NOT NULL,
      stars_earned  INTEGER DEFAULT 0,
      time_seconds  INTEGER DEFAULT 0,
      mistakes      JSONB DEFAULT '[]',
      completed_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS mistakes (
      id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      child_id       UUID,
      subject        TEXT NOT NULL,
      topic          TEXT,
      exercise_text  TEXT,
      correct_answer TEXT,
      child_answer   TEXT,
      resolved       BOOLEAN DEFAULT FALSE,
      created_at     TIMESTAMPTZ DEFAULT NOW()
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id    UUID,
      child_id   UUID,
      token      TEXT NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS daily_plans (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      child_id     UUID NOT NULL,
      date         DATE NOT NULL,
      subjects     JSONB NOT NULL DEFAULT '[]',
      day_state    TEXT NOT NULL DEFAULT 'normal',
      generated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(child_id, date)
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS lesson_progress (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      child_id     UUID NOT NULL,
      subject_id   TEXT NOT NULL,
      lesson_id    TEXT NOT NULL,
      stars        INTEGER DEFAULT 0,
      score        INTEGER DEFAULT 0,
      completed_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(child_id, lesson_id)
    )
  `

  // New columns for family auth system
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS parent_pin TEXT`
  await sql`ALTER TABLE children ADD COLUMN IF NOT EXISTS family_id UUID REFERENCES users(id)`

  console.log('✅ All tables created (or already exist)')
}

migrate().catch(e => { console.error(e); process.exit(1) })
