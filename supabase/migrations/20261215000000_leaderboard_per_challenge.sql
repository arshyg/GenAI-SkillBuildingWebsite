-- Leaderboard per challenge.
--
-- Before: one leaderboard row per team, for Challenge 1 only (primary key team_name).
-- After:  one row per (challenge, team), and a `challenges` table that the leaderboard page
--         reads for its tabs. Adding a challenge is one INSERT here; the page doesn't change.
--
-- Access: signed-in users read both tables; nobody writes through the API. The grading
-- workflow writes the leaderboard with the service role key, which skips these rules.

-- ─── Challenges ──────────────────────────────────────────────────────────────

create table if not exists public.challenges (
  id          text primary key,   -- the folder name in the challenge repos, e.g. challenge_1b
  title       text not null,      -- what the leaderboard tab shows
  sort_order  int  not null
);

insert into public.challenges (id, title, sort_order) values
  ('challenge_1',  'Challenge 1 · Ticket triage',                          1),
  ('challenge_2',  'Challenge 2 · Single-agent research',                  2),
  ('challenge_3',  'Challenge 3 · Multi-agent research',                   3),
  ('challenge_4',  'Challenge 4 · The broken skill',                       4),
  ('challenge_5',  'Challenge 5 · Orca Lite',                              5),
  ('challenge_1b', 'Challenge 1b · Ticket triage pipeline (extra credit)', 6)
on conflict (id) do update set title = excluded.title, sort_order = excluded.sort_order;

alter table public.challenges enable row level security;

-- New tables get no access by default (see 20261212000100_lock_down_rls.sql).
grant select on public.challenges to authenticated;

drop policy if exists "Signed-in users read the challenges" on public.challenges;
create policy "Signed-in users read the challenges" on public.challenges
  for select to authenticated
  using (true);

-- ─── Leaderboard: one row per challenge and team ─────────────────────────────

-- Existing rows are all Challenge 1.
alter table public.leaderboard add column if not exists challenge text not null default 'challenge_1';

alter table public.leaderboard drop constraint if exists leaderboard_pkey;
alter table public.leaderboard add constraint leaderboard_pkey primary key (challenge, team_name);

alter table public.leaderboard drop constraint if exists leaderboard_challenge_fkey;
alter table public.leaderboard add constraint leaderboard_challenge_fkey
  foreign key (challenge) references public.challenges (id);

-- The read policy ("Signed-in users read the leaderboard") and grants from
-- 20261212000100_lock_down_rls.sql already cover the new column.
