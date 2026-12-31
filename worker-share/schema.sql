-- D1 schema of the submission intake. Times are Unix seconds.
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  received_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  ip_hash TEXT,                  -- NULL a day after the submission is finished
  body_sha256 TEXT NOT NULL,
  body TEXT,                     -- exactly as sent; NULL once cleared
  body_bytes INTEGER NOT NULL DEFAULT 0, -- size of body; 0 once cleared
  kind TEXT,                     -- set by the job; the Worker does not parse the body
  state TEXT NOT NULL DEFAULT 'queued'
    CHECK (state IN ('queued', 'waiting_second_install', 'published', 'refused')),
  reasons TEXT,                  -- JSON array of reason codes
  pr_url TEXT
);
-- A resend of an open submission is the same submission.
CREATE UNIQUE INDEX IF NOT EXISTS submissions_open
  ON submissions (ip_hash, body_sha256)
  WHERE state IN ('queued', 'waiting_second_install');
CREATE INDEX IF NOT EXISTS submissions_by_ip ON submissions (ip_hash, received_at);
CREATE INDEX IF NOT EXISTS submissions_by_time ON submissions (received_at);
CREATE INDEX IF NOT EXISTS submissions_stored
  ON submissions (body_bytes) WHERE body_bytes > 0;
-- Covers the job's walk over stored text, so a page never opens a body.
CREATE INDEX IF NOT EXISTS submissions_stored_by_time
  ON submissions (received_at, id, body_bytes) WHERE body_bytes > 0;
CREATE INDEX IF NOT EXISTS submissions_by_state ON submissions (state, received_at);

CREATE INDEX IF NOT EXISTS submissions_finished
  ON submissions (state, updated_at);

CREATE TABLE IF NOT EXISTS takedowns (
  id TEXT PRIMARY KEY,
  received_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  ip_hash TEXT,
  request_sha256 TEXT NOT NULL,
  show TEXT NOT NULL,
  episode TEXT NOT NULL,
  reason TEXT NOT NULL,
  contact TEXT,
  state TEXT NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'notified', 'closed'))
);
CREATE UNIQUE INDEX IF NOT EXISTS takedowns_open
  ON takedowns (ip_hash, request_sha256) WHERE state <> 'closed';
CREATE INDEX IF NOT EXISTS takedowns_by_ip ON takedowns (ip_hash, received_at);
CREATE INDEX IF NOT EXISTS takedowns_by_time ON takedowns (received_at);
CREATE INDEX IF NOT EXISTS takedowns_by_state
  ON takedowns (state, received_at, id);
