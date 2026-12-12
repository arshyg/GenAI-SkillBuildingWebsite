-- Lock down who can read and change what.
--
-- Before this migration:
--   * Anyone with the public anon key, signed in or not, could read every profile
--     (names, emails, roles).
--   * Every signed-in student could read every other student's progress, quiz
--     answers and scores, and written activity responses.
--   * A student could update their own profile, including `role`, and make
--     themselves an instructor.
--   * A student could update or delete their own quiz results.
--
-- After it:
--   * Students read only their own rows. Instructors read everything.
--   * Students can add progress and quiz results for themselves, and add or edit
--     their own activity responses and reflections. Nothing else.
--   * Profiles are created only by the sign-up trigger. Nobody can change a role
--     through the API; change roles in the Supabase dashboard.
--   * One quiz submission per student per quiz.
--   * The anon key (signed-out visitors) can't touch any table.

-- ─── Helper ──────────────────────────────────────────────────────────────────

-- True when the signed-in user is an instructor. SECURITY DEFINER so it can read
-- profiles without going through the profiles policies (which call it).
create or replace function public.is_instructor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'instructor')
$$;

revoke execute on function public.is_instructor() from public, anon;
grant execute on function public.is_instructor() to authenticated;

-- handle_new_user only ever runs as the sign-up trigger.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ─── Table privileges ────────────────────────────────────────────────────────
-- Grant only what the site uses. Policies below then pick the rows.

revoke all on all tables in schema public from anon, authenticated;

grant select                 on public.profiles, public.leaderboard          to authenticated;
grant select, insert         on public.progress, public.quiz_results         to authenticated;
grant select, insert, update on public.activity_responses, public.reflections to authenticated;

-- New tables get no access by default; grant it in their migration.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;

-- ─── Old policies ────────────────────────────────────────────────────────────

drop policy if exists "Instructors see all profiles" on public.profiles;
drop policy if exists "Users see own profile" on public.profiles;
drop policy if exists "Instructors see all progress" on public.progress;
drop policy if exists "Users can insert own progress" on public.progress;
drop policy if exists "Users can update own progress" on public.progress;
drop policy if exists "Users see own progress" on public.progress;
drop policy if exists "Instructors see all quiz results" on public.quiz_results;
drop policy if exists "Users see own quiz results" on public.quiz_results;
drop policy if exists "Instructors see all responses" on public.activity_responses;
drop policy if exists "Users manage own responses" on public.activity_responses;
drop policy if exists "Instructors see all reflections" on public.reflections;
drop policy if exists "Users manage own reflections" on public.reflections;
drop policy if exists "Logged-in users can read leaderboard" on public.leaderboard;

-- ─── New policies ────────────────────────────────────────────────────────────

-- profiles: read your own; instructors read all. No writes (the trigger inserts).
create policy "Read own profile, instructors read all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_instructor()));

-- progress: read your own (instructors all); add rows only for yourself.
create policy "Read own progress, instructors read all" on public.progress
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_instructor()));
create policy "Add own progress" on public.progress
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- quiz_results: read your own (instructors all); submit only for yourself.
create policy "Read own quiz results, instructors read all" on public.quiz_results
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_instructor()));
create policy "Submit own quiz results" on public.quiz_results
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- One submission per student per quiz (the quiz page already says "submitted once").
alter table public.quiz_results
  add constraint quiz_results_user_id_quiz_id_key unique (user_id, quiz_id);

-- activity_responses: read your own (instructors all); add and edit your own (autosave upserts).
create policy "Read own responses, instructors read all" on public.activity_responses
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_instructor()));
create policy "Add own responses" on public.activity_responses
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Edit own responses" on public.activity_responses
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- reflections: no page uses this table any more; same rules as activity_responses.
create policy "Read own reflections, instructors read all" on public.reflections
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_instructor()));
create policy "Add own reflections" on public.reflections
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Edit own reflections" on public.reflections
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- leaderboard: signed-in users read it. It is written with the service role key,
-- which skips these rules.
create policy "Signed-in users read the leaderboard" on public.leaderboard
  for select to authenticated
  using (true);
