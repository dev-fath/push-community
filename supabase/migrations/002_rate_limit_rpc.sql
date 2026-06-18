-- Design Ref: §6.2 — atomic rate limit check (P0 PostgreSQL bucket)

CREATE OR REPLACE FUNCTION check_rate_limit(
  p_bucket_key TEXT,
  p_limit INT,
  p_window_seconds INT
) RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_count INT;
  v_window_start TIMESTAMPTZ;
BEGIN
  SELECT count, window_start
    INTO v_count, v_window_start
    FROM rate_limit_buckets
   WHERE bucket_key = p_bucket_key
   FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO rate_limit_buckets (bucket_key, count, window_start)
    VALUES (p_bucket_key, 1, v_now);
    RETURN TRUE;
  END IF;

  IF v_window_start + (p_window_seconds || ' seconds')::INTERVAL <= v_now THEN
    UPDATE rate_limit_buckets
       SET count = 1, window_start = v_now
     WHERE bucket_key = p_bucket_key;
    RETURN TRUE;
  END IF;

  IF v_count >= p_limit THEN
    RETURN FALSE;
  END IF;

  UPDATE rate_limit_buckets
     SET count = v_count + 1
   WHERE bucket_key = p_bucket_key;

  RETURN TRUE;
END;
$$;
