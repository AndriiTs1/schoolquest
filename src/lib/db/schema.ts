import {
  pgTable, text, integer, boolean,
  timestamp, jsonb, uuid,
} from 'drizzle-orm/pg-core'

export const organizations = pgTable('organizations', {
  id:        uuid('id').primaryKey().defaultRandom(),
  type:      text('type').notNull(),
  name:      text('name').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

export const classes = pgTable('classes', {
  id:             uuid('id').primaryKey().defaultRandom(),
  organizationId: uuid('organization_id'),
  teacherId:      uuid('teacher_id'),
  name:           text('name').notNull(),
  grade:          integer('grade').notNull().default(3),
  year:           integer('year').notNull().default(2026),
  joinCode:       text('join_code').notNull().unique(),
  createdAt:      timestamp('created_at').defaultNow(),
})

export const users = pgTable('users', {
  id:           uuid('id').primaryKey().defaultRandom(),
  email:        text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name:         text('name').notNull(),
  role:         text('role').notNull(),
  classIds:     jsonb('class_ids').default([]),
  childIds:     jsonb('child_ids').default([]),
  parentPin:    text('parent_pin'),
  createdAt:    timestamp('created_at').defaultNow(),
})

export const children = pgTable('children', {
  id:           uuid('id').primaryKey().defaultRandom(),
  name:         text('name').notNull(),
  grade:        integer('grade').notNull().default(3),
  avatar:       text('avatar').notNull().default('🌟'),
  pin:          text('pin'),
  parentIds:    jsonb('parent_ids').default([]),
  classId:      uuid('class_id'),
  familyId:     uuid('family_id'),
  starsTotal:   integer('stars_total').default(0),
  streakDays:   integer('streak_days').default(0),
  lastActiveAt: timestamp('last_active_at').defaultNow(),
  createdAt:    timestamp('created_at').defaultNow(),
})

export const assignments = pgTable('assignments', {
  id:           uuid('id').primaryKey().defaultRandom(),
  title:        text('title').notNull(),
  description:  text('description'),
  subject:      text('subject').notNull(),
  source:       text('source').notNull().default('manual'),
  targetType:   text('target_type').notNull().default('child'),
  targetIds:    jsonb('target_ids').default([]),
  createdBy:    uuid('created_by'),
  exercises:    jsonb('exercises').notNull().default([]),
  rewardStars:  integer('reward_stars').default(5),
  deadline:     timestamp('deadline'),
  status:       text('status').notNull().default('pending'),
  aiGenerated:  boolean('ai_generated').default(false),
  createdAt:    timestamp('created_at').defaultNow(),
  completedAt:  timestamp('completed_at'),
})

export const attempts = pgTable('attempts', {
  id:           uuid('id').primaryKey().defaultRandom(),
  childId:      uuid('child_id'),
  assignmentId: uuid('assignment_id'),
  score:        integer('score').notNull(),
  total:        integer('total').notNull(),
  starsEarned:  integer('stars_earned').default(0),
  timeSeconds:  integer('time_seconds').default(0),
  mistakes:     jsonb('mistakes').default([]),
  completedAt:  timestamp('completed_at').defaultNow(),
})

export const mistakes = pgTable('mistakes', {
  id:            uuid('id').primaryKey().defaultRandom(),
  childId:       uuid('child_id'),
  subject:       text('subject').notNull(),
  topic:         text('topic'),
  exerciseText:  text('exercise_text'),
  correctAnswer: text('correct_answer'),
  childAnswer:   text('child_answer'),
  resolved:      boolean('resolved').default(false),
  createdAt:     timestamp('created_at').defaultNow(),
})

export const sessions = pgTable('sessions', {
  id:        uuid('id').primaryKey().defaultRandom(),
  userId:    uuid('user_id'),
  childId:   uuid('child_id'),
  token:     text('token').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})
