-- 017_agent_permission_auction_xp_badge.sql
-- (written as 016 on 16 Dec 2026; renumbered because 016_page_views.sql
-- reached main first. SQL below is unchanged.)
-- Agent Permission Auction (/challenge/agent-permission-auction):
-- register the lab in the Labs gamification schema so its runs can be
-- saved (anonymous_challenge_sessions.challenge_key has a foreign key to
-- challenges.key) and claimed as XP + a badge, like every other
-- Decision Lab. Same shape as 014 (AI Data Exposure).
--
-- RUN THIS IN THE SUPABASE SQL EDITOR BEFORE MERGING the branch
-- john/2026-12-21-auction-migration-017. Until it runs, that branch's lab
-- still plays, but every save fails on the foreign key and the player
-- sees "We could not save this result". The play-only branch
-- john/2026-12-15-agent-permission-auction does NOT need this migration.
--
-- Rows added: 1 challenges, 2 challenge_translations, 1 badges,
-- 2 badge_translations. Nothing is updated or deleted.
-- Idempotent: safe to run twice. Undo block at the end (commented out).

insert into challenges (key, lab_id, challenge_type, difficulty, xp_reward, status)
values ('agent_permission_auction_least_privilege', null, 'scenario', 'intermediate', 150, 'published')
on conflict (key) do nothing;

insert into challenge_translations (challenge_id, locale, title, description)
select id, 'en',
  'Agent Permission Auction: What Will You Let the Agent Touch?',
  'An AI agent for the accounts-payable inbox bids for eight permissions. Spend a risk budget of 8 points, deploy it, and watch a poisoned invoice test every permission you granted.'
from challenges c
where key = 'agent_permission_auction_least_privilege'
  and not exists (select 1 from challenge_translations t where t.challenge_id = c.id and t.locale = 'en');

insert into challenge_translations (challenge_id, locale, title, description)
select id, 'ar',
  'مزاد صلاحيات الوكيل: ما الذي ستسمح للوكيل بلمسه؟',
  'وكيل ذكاء اصطناعي لصندوق الحسابات الدائنة يزايد على ثماني صلاحيات. أنفق ميزانية مخاطر من 8 نقاط، وشغّله، وشاهد فاتورة مسمومة تختبر كل صلاحية منحتها.'
from challenges c
where key = 'agent_permission_auction_least_privilege'
  and not exists (select 1 from challenge_translations t where t.challenge_id = c.id and t.locale = 'ar');

insert into badges (key, criteria, icon_url, xp_bonus)
values (
    'agent_permission_broker',
    jsonb_build_object('type', 'challenge_completed', 'challenge_key', 'agent_permission_auction_least_privilege', 'min_score', 80),
    null,
    50
  )
on conflict (key) do nothing;

insert into badge_translations (badge_id, locale, name, description)
select id, 'en',
  'CyberAbeer Agent Permission Broker',
  'Awarded for deploying an AI agent that does all three of its jobs with least privilege (score 80% or more) in the Agent Permission Auction.'
from badges b
where key = 'agent_permission_broker'
  and not exists (select 1 from badge_translations t where t.badge_id = b.id and t.locale = 'en');

insert into badge_translations (badge_id, locale, name, description)
select id, 'ar',
  'وسيط صلاحيات الوكلاء من CyberAbeer',
  'تُمنح عند تشغيل وكيل ذكاء اصطناعي ينجز مهامه الثلاث بأقل صلاحية ممكنة (نتيجة 80% أو أكثر) في مزاد صلاحيات الوكيل.'
from badges b
where key = 'agent_permission_broker'
  and not exists (select 1 from badge_translations t where t.badge_id = b.id and t.locale = 'ar');

-- UNDO (only if no player has saved a run yet; check first:
--   select count(*) from anonymous_challenge_sessions where challenge_key = 'agent_permission_auction_least_privilege';
--   select count(*) from user_badges ub join badges b on b.id = ub.badge_id where b.key = 'agent_permission_broker';)
-- delete from badge_translations where badge_id in (select id from badges where key = 'agent_permission_broker');
-- delete from badges where key = 'agent_permission_broker';
-- delete from challenge_translations where challenge_id in (select id from challenges where key = 'agent_permission_auction_least_privilege');
-- delete from challenges where key = 'agent_permission_auction_least_privilege';
