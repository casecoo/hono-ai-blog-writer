-- migrations/0003_add_streaming_support.sql

ALTER TABLE blog_requests ADD COLUMN "isStreaming" INTEGER DEFAULT 0;
ALTER TABLE blog_responses ADD COLUMN "streamingDuration" INTEGER;
ALTER TABLE blog_responses ADD COLUMN "chunkCount" INTEGER DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_blog_requests_streaming ON blog_requests("isStreaming");
