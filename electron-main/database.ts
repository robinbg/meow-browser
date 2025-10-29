import Database from 'better-sqlite3'
import path from 'path'
import { app, ipcMain } from 'electron'
import fs from 'fs'

let db: Database.Database | null = null

function getDatabase(): Database.Database {
  if (!db) {
    if (!app || !app.getPath) {
      throw new Error('[Database] Electron app is not initialized yet')
    }
    const userDataPath = app.getPath('userData')
    const dbPath = path.join(userDataPath, 'meow-browser.db')

    console.log('[Database] Opening database at:', dbPath)

    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')

    // Initialize schema
    initializeSchema(db)
  }

  return db
}

function initializeSchema(database: Database.Database) {
  const schema = `
    -- 用户提交记录
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      problem_id TEXT NOT NULL,
      problem_name TEXT,
      problem_tags TEXT,
      problem_rating INTEGER,
      code TEXT NOT NULL,
      language TEXT NOT NULL,
      verdict TEXT,
      execution_time INTEGER,
      memory_used INTEGER,
      tests_passed INTEGER,
      total_tests INTEGER,
      contest_id TEXT,
      is_contest_time INTEGER DEFAULT 0,
      oj_platform TEXT DEFAULT 'codeforces'
    );

    CREATE INDEX IF NOT EXISTS idx_submissions_user ON submissions(user_id);
    CREATE INDEX IF NOT EXISTS idx_submissions_problem ON submissions(problem_id);
    CREATE INDEX IF NOT EXISTS idx_submissions_timestamp ON submissions(timestamp);

    -- 比赛记录
    CREATE TABLE IF NOT EXISTS contests (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      contest_id TEXT,
      name TEXT NOT NULL,
      title TEXT,
      platform TEXT NOT NULL,
      start_time INTEGER NOT NULL,
      end_time INTEGER,
      duration INTEGER,
      participated_at INTEGER,
      rank INTEGER,
      rating INTEGER,
      rating_change INTEGER,
      participation_type TEXT,
      contest_data TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_contests_user ON contests(user_id);
    CREATE INDEX IF NOT EXISTS idx_contests_participated ON contests(participated_at);

    -- 辅导会话
    CREATE TABLE IF NOT EXISTS tutor_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      problem_id TEXT NOT NULL,
      start_time INTEGER NOT NULL,
      end_time INTEGER,
      messages TEXT,
      hints_given INTEGER DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_tutor_sessions_user ON tutor_sessions(user_id);

    -- 用户画像
    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id TEXT PRIMARY KEY,
      competition_type TEXT DEFAULT 'xcpc',
      profile_data TEXT,
      last_updated INTEGER NOT NULL,
      updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
    );

    -- 代码模板
    CREATE TABLE IF NOT EXISTS code_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      language TEXT NOT NULL,
      code TEXT NOT NULL,
      shortcuts TEXT,
      usage_count INTEGER DEFAULT 0
    );

    -- 设置
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    -- 爬虫权限
    CREATE TABLE IF NOT EXISTS scraping_permissions (
      platform_id TEXT PRIMARY KEY,
      granted INTEGER NOT NULL DEFAULT 0,
      username TEXT,
      granted_at TEXT
    );

    -- 题目信息
    CREATE TABLE IF NOT EXISTS problems (
      id TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      problem_id TEXT NOT NULL,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      difficulty TEXT,
      rating INTEGER,
      tags TEXT,
      accepted_count INTEGER,
      submission_count INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_problems_platform ON problems(platform);
    CREATE INDEX IF NOT EXISTS idx_problems_rating ON problems(rating);
  `

  database.exec(schema)
  console.log('[Database] Schema initialized')
}

// IPC Handlers for database operations
export function registerDatabaseHandlers() {
  ipcMain.handle('db:get-submissions', async (event, userId: string) => {
    const database = getDatabase()
    const stmt = database.prepare(`
      SELECT * FROM submissions
      WHERE user_id = ?
      ORDER BY timestamp DESC
    `)
    return stmt.all(userId)
  })

  ipcMain.handle('db:save-submission', async (event, submission: any) => {
  const database = getDatabase()
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO submissions (
      id, user_id, timestamp, problem_id, problem_name, problem_tags,
      problem_rating, code, language, verdict, execution_time, memory_used,
      tests_passed, total_tests, contest_id, is_contest_time, oj_platform
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  stmt.run(
    submission.id,
    submission.user_id,
    submission.timestamp,
    submission.problem_id,
    submission.problem_name,
    JSON.stringify(submission.problem_tags || []),
    submission.problem_rating,
    submission.code,
    submission.language,
    submission.verdict,
    submission.execution_time,
    submission.memory_used,
    submission.tests_passed,
    submission.total_tests,
    submission.contest_id,
    submission.is_contest_time ? 1 : 0,
    submission.oj_platform || 'codeforces'
  )

  console.log('[Database] Saved submission:', submission.id)
})

ipcMain.handle('db:get-profile', async (event, userId: string) => {
  const database = getDatabase()
  const stmt = database.prepare(`
    SELECT * FROM user_profiles WHERE user_id = ?
  `)
  const row = stmt.get(userId) as any

  if (row && row.profile_data) {
    return {
      ...row,
      profile_data: JSON.parse(row.profile_data)
    }
  }

  return null
})

ipcMain.handle('db:save-profile', async (event, profile: any) => {
  const database = getDatabase()
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO user_profiles (user_id, competition_type, profile_data, last_updated)
    VALUES (?, ?, ?, ?)
  `)

  stmt.run(
    profile.user_id,
    profile.competition_type || 'xcpc',
    JSON.stringify(profile.profile_data),
    Date.now()
  )

  console.log('[Database] Saved profile for user:', profile.user_id)
})

ipcMain.handle('db:get-contests', async (event, userId: string) => {
  const database = getDatabase()
  const stmt = database.prepare(`
    SELECT * FROM contests
    WHERE user_id = ?
    ORDER BY start_time DESC
  `)
  const rows = stmt.all(userId) as any[]

  return rows.map(row => ({
    ...row,
    contest_data: row.contest_data ? JSON.parse(row.contest_data) : null
  }))
})

ipcMain.handle('db:save-contest', async (event, contest: any) => {
  const database = getDatabase()
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO contests (
      id, user_id, name, platform, start_time, end_time, participation_type, contest_data
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)

  stmt.run(
    contest.id,
    contest.user_id,
    contest.name,
    contest.platform,
    contest.start_time,
    contest.end_time,
    contest.participation_type,
    JSON.stringify(contest.contest_data || {})
  )

  console.log('[Database] Saved contest:', contest.id)
})

  // Generic query handler for scrapers
  ipcMain.handle('db:query', async (event, sql: string, params: any[] = []) => {
    const database = getDatabase()

    try {
      // Check if it's a SELECT query
      if (sql.trim().toUpperCase().startsWith('SELECT')) {
        const stmt = database.prepare(sql)
        return stmt.all(...params)
      } else {
        // INSERT, UPDATE, DELETE
        const stmt = database.prepare(sql)
        const result = stmt.run(...params)
        return { changes: result.changes, lastInsertRowid: result.lastInsertRowid }
      }
    } catch (error: any) {
      console.error('[Database] Query error:', error)
      throw new Error(`Database query failed: ${error.message}`)
    }
  })
}

export { getDatabase }
