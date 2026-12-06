-- Performance optimization indexes
-- Migration: 20261110_performance_indexes

-- Leaderboard query optimization
-- Speeds up queries that fetch top scores per course
CREATE INDEX IF NOT EXISTS idx_tests_leaderboard 
ON tests("courseId", mode, "finishedAt" DESC, score DESC) 
WHERE passed = true AND mode = 'EXAM';

-- User dashboard active enrollments
-- Optimizes fetching user's active courses
CREATE INDEX IF NOT EXISTS idx_enrollments_user_active 
ON enrollments("userId", status, "expiresAt" DESC) 
WHERE status = 'ACTIVE';

-- Progress tracking queries
-- Speeds up lesson completion checks
CREATE INDEX IF NOT EXISTS idx_lesson_progress_tracking 
ON lesson_progress("userId", "lessonId", completed, "updatedAt" DESC);

-- Course catalog with published status
-- Optimizes public course listing
CREATE INDEX IF NOT EXISTS idx_courses_catalog 
ON courses("isPublished", section, "order", "createdAt" DESC) 
WHERE "isPublished" = true AND "archivedAt" IS NULL;

-- Question bank queries
-- Speeds up test generation for courses
CREATE INDEX IF NOT EXISTS idx_questions_course_published 
ON questions("courseId", "isPublished", difficulty, "order") 
WHERE "isPublished" = true;

-- Ticket-based questions
-- Optimizes exam ticket question lookup
CREATE INDEX IF NOT EXISTS idx_questions_tickets 
ON questions("courseId", ticket, "order") 
WHERE ticket IS NOT NULL;

-- User test history
-- Speeds up student's test result history
CREATE INDEX IF NOT EXISTS idx_tests_user_history 
ON tests("userId", "courseId", "finishedAt" DESC, mode);

-- Notification queries
-- Optimizes unread notification counts
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread 
ON notifications("userId", "readAt", "createdAt" DESC) 
WHERE "readAt" IS NULL;

-- Telegram reminder scheduling
-- Speeds up finding notifications that need to be sent
CREATE INDEX IF NOT EXISTS idx_notifications_telegram_pending 
ON notifications("telegramNextAt") 
WHERE "telegramNextAt" IS NOT NULL;

-- Audit log queries by date range
-- Optimizes admin audit log filtering
CREATE INDEX IF NOT EXISTS idx_audit_logs_date 
ON audit_logs("createdAt" DESC, action, entity);

-- Active refresh tokens
-- Speeds up session validation
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_active 
ON refresh_tokens("userId", "expiresAt" DESC, "revokedAt") 
WHERE "revokedAt" IS NULL AND "usedAt" IS NULL;

-- Group schedule queries
-- Optimizes finding upcoming lessons
CREATE INDEX IF NOT EXISTS idx_schedule_slots_upcoming 
ON schedule_slots("groupId", "startsAt", status) 
WHERE status = 'PLANNED';

-- Order expiration cleanup
-- Speeds up finding expired unpaid orders
CREATE INDEX IF NOT EXISTS idx_orders_expiration 
ON orders(status, "expiresAt") 
WHERE status = 'PENDING' AND "expiresAt" IS NOT NULL;

-- Popular courses analytics
-- Speeds up enrollment statistics
CREATE INDEX IF NOT EXISTS idx_enrollments_analytics 
ON enrollments("courseId", status, "createdAt" DESC);

-- Price lookup for active packages
-- Optimizes checkout price queries
CREATE INDEX IF NOT EXISTS idx_prices_active 
ON prices("packageId", "isActive", "validFrom" DESC, "validTo") 
WHERE "isActive" = true;

-- Comment: These indexes improve query performance for the most common operations.
-- Monitor query performance with EXPLAIN ANALYZE and adjust as needed.
-- Index maintenance: PostgreSQL auto-vacuums, but consider manual REINDEX for large tables.
