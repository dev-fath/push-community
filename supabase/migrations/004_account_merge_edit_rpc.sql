-- Design Ref: §2.4.3, §2.4.4, §3.4 — atomic account delete, auth merge, comment edit

CREATE OR REPLACE FUNCTION delete_user_account(p_uid TEXT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM fcm_tokens WHERE user_id = p_uid;
  DELETE FROM user_settings WHERE user_id = p_uid;
  UPDATE comments
     SET user_display_name = '탈퇴한 사용자',
         updated_at = NOW()
   WHERE user_id = p_uid;
END;
$$;

CREATE OR REPLACE FUNCTION merge_anonymous_accounts(
  p_from_uid TEXT,
  p_to_uid TEXT,
  p_terms_accepted_at TIMESTAMPTZ DEFAULT NOW(),
  p_terms_version TEXT DEFAULT '1.0.0'
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
BEGIN
  IF p_from_uid = p_to_uid THEN
    RAISE EXCEPTION 'MERGE_SAME_UID';
  END IF;

  IF EXISTS (
    SELECT 1 FROM user_settings
     WHERE user_id = p_to_uid AND merged_from_uid IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'MERGE_ALREADY_DONE';
  END IF;

  -- toUid token wins on UNIQUE(token) conflict
  UPDATE fcm_tokens
     SET active = FALSE,
         updated_at = NOW()
   WHERE user_id = p_from_uid
     AND token IN (SELECT token FROM fcm_tokens WHERE user_id = p_to_uid);

  DELETE FROM fcm_tokens
   WHERE user_id = p_from_uid
     AND token IN (SELECT token FROM fcm_tokens WHERE user_id = p_to_uid);

  UPDATE fcm_tokens
     SET user_id = p_to_uid,
         updated_at = NOW()
   WHERE user_id = p_from_uid;

  UPDATE consent_logs
     SET uid = p_to_uid
   WHERE uid = p_from_uid;

  INSERT INTO user_settings (
    user_id,
    terms_accepted_at,
    terms_version,
    merged_from_uid,
    updated_at
  )
  VALUES (
    p_to_uid,
    COALESCE(
      (SELECT terms_accepted_at FROM user_settings WHERE user_id = p_from_uid),
      p_terms_accepted_at
    ),
    COALESCE(
      (SELECT terms_version FROM user_settings WHERE user_id = p_from_uid),
      p_terms_version
    ),
    p_from_uid,
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    terms_accepted_at = EXCLUDED.terms_accepted_at,
    terms_version = EXCLUDED.terms_version,
    merged_from_uid = EXCLUDED.merged_from_uid,
    updated_at = NOW();

  DELETE FROM user_settings WHERE user_id = p_from_uid;

  RETURN jsonb_build_object('merged', TRUE, 'fromUid', p_from_uid, 'toUid', p_to_uid);
END;
$$;

CREATE OR REPLACE FUNCTION update_comment_content(
  p_comment_id UUID,
  p_user_id TEXT,
  p_content TEXT
)
RETURNS comments
LANGUAGE plpgsql
AS $$
DECLARE
  v_comment comments%ROWTYPE;
BEGIN
  SELECT * INTO v_comment FROM comments WHERE id = p_comment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND';
  END IF;

  IF v_comment.user_id <> p_user_id THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  IF v_comment.status <> 'active' THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  INSERT INTO comment_edit_history (comment_id, content_before, content_after)
  VALUES (p_comment_id, v_comment.content, p_content);

  UPDATE comments
     SET content = p_content,
         updated_at = NOW()
   WHERE id = p_comment_id
   RETURNING * INTO v_comment;

  RETURN v_comment;
END;
$$;
