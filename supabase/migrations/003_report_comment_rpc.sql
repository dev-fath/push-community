-- Design Ref: §2.4.2 — atomic comment report + auto-hidden

CREATE OR REPLACE FUNCTION report_comment(p_comment_id UUID, p_user_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_comment comments%ROWTYPE;
  v_count INT;
  v_inserted INT;
  v_status comment_status;
BEGIN
  SELECT * INTO v_comment FROM comments WHERE id = p_comment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND';
  END IF;

  IF v_comment.status <> 'active' THEN
    RAISE EXCEPTION 'INVALID_TARGET';
  END IF;

  IF v_comment.user_id = p_user_id THEN
    RAISE EXCEPTION 'OWN_COMMENT';
  END IF;

  INSERT INTO comment_reports (comment_id, user_id)
  VALUES (p_comment_id, p_user_id)
  ON CONFLICT DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN
    RAISE EXCEPTION 'ALREADY_REPORTED';
  END IF;

  SELECT COUNT(*)::INT INTO v_count
    FROM comment_reports
   WHERE comment_id = p_comment_id;

  v_status := v_comment.status;
  IF v_count >= 5 THEN
    v_status := 'hidden';
    UPDATE comments
       SET report_count = v_count,
           status = 'hidden',
           hidden_at = NOW(),
           updated_at = NOW()
     WHERE id = p_comment_id;
  ELSE
    UPDATE comments
       SET report_count = v_count,
           updated_at = NOW()
     WHERE id = p_comment_id;
  END IF;

  RETURN jsonb_build_object('reportCount', v_count, 'status', v_status);
END;
$$;
