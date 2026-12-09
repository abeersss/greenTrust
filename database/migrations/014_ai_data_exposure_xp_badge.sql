-- 014_ai_data_exposure_xp_badge.sql
-- AI Data Exposure Challenge (/challenge/ai-data-exposure): register the
-- lab in the Labs gamification schema so its runs can be saved
-- (anonymous_challenge_sessions.challenge_key has a foreign key to
-- challenges.key) and claimed as XP + a badge, like every other
-- Decision Lab.
--
-- RUN THIS IN THE SUPABASE SQL EDITOR BEFORE MERGING the branch
-- john/2026-12-09-ai-exposure-xp-badge. Until it runs, the lab still
-- plays normally, the save is silently skipped (best-effort), and the
-- "save your XP" box would fail after sign-up.
--
-- Idempotent: safe to run twice.

insert into challenges (key, lab_id, challenge_type, difficulty, xp_reward, status)
values ('ai_data_exposure_redact_before_send', null, 'scenario', 'beginner', 150, 'published')
on conflict (key) do nothing;

insert into challenge_translations (challenge_id, locale, title, description)
select id, 'en',
  'AI Data Exposure: Would You Hit Send?',
  'An employee is about to paste sensitive notes into an AI assistant. Decide what to redact in one minute, see what leaks, and take away the 3R rule for AI prompts.'
from challenges c
where key = 'ai_data_exposure_redact_before_send'
  and not exists (select 1 from challenge_translations t where t.challenge_id = c.id and t.locale = 'en');

insert into challenge_translations (challenge_id, locale, title, description)
select id, 'ar',
  'تسرّب البيانات إلى الذكاء الاصطناعي: هل كنت ستضغط إرسال؟',
  'موظفة على وشك لصق ملاحظات حساسة في مساعد ذكاء اصطناعي. قرر ما تحجبه خلال دقيقة، واكتشف ما الذي تسرّب، واخرج بقاعدة الخطوات الثلاث لأوامر الذكاء الاصطناعي.'
from challenges c
where key = 'ai_data_exposure_redact_before_send'
  and not exists (select 1 from challenge_translations t where t.challenge_id = c.id and t.locale = 'ar');

insert into badges (key, criteria, icon_url, xp_bonus)
values (
    'ai_prompt_guardian',
    jsonb_build_object('type', 'challenge_completed', 'challenge_key', 'ai_data_exposure_redact_before_send', 'min_score', 80),
    null,
    50
  )
on conflict (key) do nothing;

insert into badge_translations (badge_id, locale, name, description)
select id, 'en',
  'CyberAbeer AI Prompt Guardian',
  'Awarded for sending a useful AI prompt with zero secrets leaked (score 80% or more) in the AI Data Exposure Challenge.'
from badges b
where key = 'ai_prompt_guardian'
  and not exists (select 1 from badge_translations t where t.badge_id = b.id and t.locale = 'en');

insert into badge_translations (badge_id, locale, name, description)
select id, 'ar',
  'حارس أوامر الذكاء الاصطناعي من CyberAbeer',
  'تُمنح عند إرسال أمر مفيد إلى الذكاء الاصطناعي دون تسريب أي سر (نتيجة 80% أو أكثر) في تحدي تسرّب البيانات إلى الذكاء الاصطناعي.'
from badges b
where key = 'ai_prompt_guardian'
  and not exists (select 1 from badge_translations t where t.badge_id = b.id and t.locale = 'ar');
