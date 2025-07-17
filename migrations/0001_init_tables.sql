-- migrations/0001_init_tables.sql

CREATE TABLE IF NOT EXISTS blog_requests (
    "id" TEXT PRIMARY KEY,
    "productTitle" TEXT NOT NULL,
    "productDescription" TEXT,
    "language" TEXT DEFAULT 'tr',
    "createdAt" TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS blog_responses (
    "id" TEXT PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "tags" TEXT,
    "status" TEXT DEFAULT 'completed' CHECK("status" IN ('processing', 'completed', 'failed')),
    "createdAt" TEXT DEFAULT (datetime('now')),
    FOREIGN KEY ("requestId") REFERENCES blog_requests("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_blog_requests_createdAt ON blog_requests("createdAt");
CREATE INDEX IF NOT EXISTS idx_blog_responses_requestId ON blog_responses("requestId");
