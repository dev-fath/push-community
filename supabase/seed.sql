-- Design Ref: §8.4 — dev seed (run after migrations + bootstrap:admin)

INSERT INTO app_config (key, value) VALUES
  ('termsVersion', '"1.0.0"'::jsonb),
  ('privacyVersion', '"1.0.0"'::jsonb),
  ('termsContent', '"<h1>이용약관</h1><p>Push Community P0 개발용 약관입니다.</p>"'::jsonb),
  ('privacyContent', '"<h1>개인정보처리방침</h1><p>Push Community P0 개발용 개인정보처리방침입니다.</p>"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

INSERT INTO blocked_words (word) VALUES ('금지어테스트')
ON CONFLICT (word) DO NOTHING;

DO $$
DECLARE
  v_admin UUID;
  v_published UUID;
  v_archived UUID;
BEGIN
  SELECT id INTO v_admin FROM admins LIMIT 1;
  IF v_admin IS NULL THEN
    RAISE NOTICE 'posts/comments seed skipped — run: pnpm bootstrap:admin';
    RETURN;
  END IF;

  SELECT id INTO v_published FROM posts WHERE title = 'P0 공지 (published)' LIMIT 1;
  IF v_published IS NULL THEN
    INSERT INTO posts (title, body, status, published_at, created_by)
    VALUES (
      'P0 공지 (published)',
      '개발/QA용 published 게시글입니다.',
      'published',
      NOW() - INTERVAL '1 day',
      v_admin
    )
    RETURNING id INTO v_published;
  END IF;

  SELECT id INTO v_archived FROM posts WHERE title = 'P0 보관 (archived)' LIMIT 1;
  IF v_archived IS NULL THEN
    INSERT INTO posts (title, body, status, published_at, created_by)
    VALUES (
      'P0 보관 (archived)',
      'archived 딥링크/댓글 read-only 테스트용.',
      'archived',
      NOW() - INTERVAL '2 days',
      v_admin
    )
    RETURNING id INTO v_archived;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM comments WHERE post_id = v_published AND user_id = 'seed-user-active'
  ) THEN
    INSERT INTO comments (post_id, user_id, user_display_name, content, status, report_count, hidden_at)
    VALUES
      (v_published, 'seed-user-active', '시드 사용자', 'active 댓글 샘플', 'active', 0, NULL),
      (v_published, 'seed-user-hidden', '신고대상', 'hidden stub 테스트', 'hidden', 5, NOW()),
      (v_published, 'seed-user-deleted', '삭제됨', 'deleted stub 테스트', 'deleted', 0, NULL);
  END IF;

  INSERT INTO fcm_tokens (token, user_id, platform, active, push_consent, push_consent_at)
  VALUES (
    'seed-device-token-dev-only',
    'seed-anonymous-uid',
    'android',
    TRUE,
    TRUE,
    NOW()
  )
  ON CONFLICT (token) DO NOTHING;
END $$;
