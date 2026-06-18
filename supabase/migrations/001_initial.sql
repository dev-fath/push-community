-- Design Ref: §3.2 — push-community initial schema

CREATE TYPE post_status AS ENUM ('published', 'archived');
CREATE TYPE comment_status AS ENUM ('active', 'hidden', 'deleted');
CREATE TYPE consent_type AS ENUM ('push', 'terms');
CREATE TYPE platform_type AS ENUM ('ios', 'android');

CREATE TABLE admins (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email            VARCHAR(255) NOT NULL UNIQUE,
  password_hash    TEXT NOT NULL,
  role             VARCHAR(32) NOT NULL DEFAULT 'admin',
  mfa_secret       TEXT,
  mfa_enrolled_at  TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE posts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         VARCHAR(40) NOT NULL,
  body          VARCHAR(100) NOT NULL,
  status        post_status NOT NULL DEFAULT 'published',
  push_sent_at  TIMESTAMPTZ,
  push_stats    JSONB,
  published_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by    UUID NOT NULL REFERENCES admins(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT posts_title_body_nonempty CHECK (
    length(trim(title)) >= 1 AND length(trim(body)) >= 1
  )
);

CREATE INDEX idx_posts_status_published_at ON posts (status, published_at DESC);

CREATE TABLE comments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id           UUID NOT NULL REFERENCES posts(id),
  user_id           VARCHAR(128) NOT NULL,
  user_display_name VARCHAR(64),
  content           TEXT NOT NULL,
  status            comment_status NOT NULL DEFAULT 'active',
  report_count      INT NOT NULL DEFAULT 0,
  like_count        INT NOT NULL DEFAULT 0,
  deleted_by        VARCHAR(128),
  deleted_at        TIMESTAMPTZ,
  hidden_at         TIMESTAMPTZ,
  hidden_by         UUID REFERENCES admins(id),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT comments_content_len CHECK (
    char_length(content) <= 200 AND length(trim(content)) >= 1
  )
);

CREATE INDEX idx_comments_post_created ON comments (post_id, created_at DESC);
CREATE INDEX idx_comments_status ON comments (status);

CREATE TABLE comment_edit_history (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id     UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  content_before TEXT NOT NULL,
  content_after  TEXT NOT NULL,
  edited_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_comment_edit_history_comment ON comment_edit_history (comment_id);

CREATE TABLE comment_reports (
  comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id    VARCHAR(128) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (comment_id, user_id)
);

CREATE TABLE fcm_tokens (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token            TEXT NOT NULL UNIQUE,
  user_id          VARCHAR(128) NOT NULL,
  platform         platform_type NOT NULL,
  active           BOOLEAN NOT NULL DEFAULT TRUE,
  push_consent     BOOLEAN NOT NULL DEFAULT FALSE,
  push_consent_at  TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_fcm_tokens_user ON fcm_tokens (user_id);
CREATE INDEX idx_fcm_tokens_push ON fcm_tokens (active, push_consent) WHERE active = TRUE;

CREATE TABLE consent_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type        consent_type NOT NULL,
  uid         VARCHAR(128),
  device_id   VARCHAR(64),
  version     VARCHAR(32) NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_settings (
  user_id            VARCHAR(128) PRIMARY KEY,
  terms_accepted_at  TIMESTAMPTZ NOT NULL,
  terms_version      VARCHAR(32) NOT NULL,
  merged_from_uid    VARCHAR(128),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE blocked_words (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word       VARCHAR(64) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT blocked_words_min_len CHECK (char_length(trim(word)) >= 2)
);

CREATE TABLE rate_limit_buckets (
  bucket_key   VARCHAR(255) PRIMARY KEY,
  count        INT NOT NULL DEFAULT 0,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE app_config (
  key   VARCHAR(64) PRIMARY KEY,
  value JSONB NOT NULL
);
