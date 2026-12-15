-- Who can read and change what. Run against a database with the migrations applied:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/rls_checks.sql
-- Everything runs in one transaction that is rolled back, so it leaves no data behind.
-- Each check acts as a signed-out visitor (anon), a student or an instructor, the same
-- way requests from the site do, and prints PASS or FAIL against what should happen.

begin;

-- Test people. Inserting into auth.users fires the sign-up trigger, which creates profiles.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'student.a@test.local', '{"full_name":"Student A"}'),
  ('00000000-0000-0000-0000-00000000000b', 'student.b@test.local', '{"full_name":"Student B"}'),
  ('00000000-0000-0000-0000-00000000000c', 'teacher@test.local',   '{"full_name":"Teacher"}');
update public.profiles set role = 'instructor' where id = '00000000-0000-0000-0000-00000000000c';

insert into public.progress (user_id, prelab_id, section_id) values
  ('00000000-0000-0000-0000-00000000000a', 'prelab-1', 'section-0'),
  ('00000000-0000-0000-0000-00000000000b', 'prelab-1', 'section-0');
insert into public.quiz_results (user_id, quiz_id, score, total, answers) values
  ('00000000-0000-0000-0000-00000000000a', 'prelab-1-quiz', 6, 10, '[]'),
  ('00000000-0000-0000-0000-00000000000b', 'prelab-1-quiz', 9, 10, '[]');
insert into public.activity_responses (user_id, prelab_id, field_id, response) values
  ('00000000-0000-0000-0000-00000000000a', 'prelab-1', 'f1', 'A wrote this'),
  ('00000000-0000-0000-0000-00000000000b', 'prelab-1', 'f1', 'B wrote this');
insert into public.leaderboard (team_name, score, raw_total, raw_possible, updated_on) values
  ('Team 1', 0.9, 9, 10, current_date), ('Team 2', 0.7, 7, 10, current_date);

-- Run `stmt` as `who` ('anon', or a user id) and undo it. Returns 'rows:N' or 'blocked'.
create function pg_temp.attempt(who text, stmt text) returns text language plpgsql as $$
declare n bigint; outcome text;
begin
  begin
    if who = 'anon' then
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
      perform set_config('request.jwt.claim.sub', '', true);
      perform set_config('request.jwt.claim.role', 'anon', true);
      set local role anon;
    else
      perform set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', who, true);  -- older auth.uid() and auth.role() read these
      perform set_config('request.jwt.claim.role', 'authenticated', true);
      set local role authenticated;
    end if;
    execute stmt;
    get diagnostics n = row_count;
    raise exception 'undo' using detail = 'rows:' || n;
  exception when others then
    get stacked diagnostics outcome = pg_exception_detail;
    if sqlerrm <> 'undo' then outcome := 'blocked'; end if;
  end;
  reset role;
  return outcome;
end $$;

create temp table checks (n serial, who text, label text, stmt text, expected text);
insert into checks (who, label, stmt, expected) values
  -- Signed-out visitors (anyone with the public key)
  ('anon', 'Signed out: read profiles (names, emails)',  'select * from profiles', 'blocked'),
  ('anon', 'Signed out: read quiz results',               'select * from quiz_results', 'blocked'),
  ('anon', 'Signed out: read the leaderboard',            'select * from leaderboard', 'blocked'),
  ('anon', 'Signed out: read the challenge list',         'select * from challenges', 'blocked'),
  -- Student A trying things they should not do
  ('A', 'Student: read every profile',                    'select * from profiles', 'rows:1'),
  ('A', 'Student: read other students'' quiz results',    'select * from quiz_results where user_id <> ''00000000-0000-0000-0000-00000000000a''', 'rows:0'),
  ('A', 'Student: read other students'' written answers', 'select * from activity_responses where user_id <> ''00000000-0000-0000-0000-00000000000a''', 'rows:0'),
  ('A', 'Student: read other students'' progress',        'select * from progress where user_id <> ''00000000-0000-0000-0000-00000000000a''', 'rows:0'),
  ('A', 'Student: make themselves an instructor',         'update profiles set role = ''instructor'' where id = ''00000000-0000-0000-0000-00000000000a''', 'blocked'),
  ('A', 'Student: raise their own quiz score',            'update quiz_results set score = 10 where user_id = ''00000000-0000-0000-0000-00000000000a''', 'blocked'),
  ('A', 'Student: delete their quiz result to retake it', 'delete from quiz_results where user_id = ''00000000-0000-0000-0000-00000000000a''', 'blocked'),
  ('A', 'Student: submit a quiz a second time',           'insert into quiz_results (user_id, quiz_id, score, total) values (''00000000-0000-0000-0000-00000000000a'', ''prelab-1-quiz'', 10, 10)', 'blocked'),
  ('A', 'Student: submit a quiz as someone else',         'insert into quiz_results (user_id, quiz_id, score, total) values (''00000000-0000-0000-0000-00000000000b'', ''prelab-2-quiz'', 0, 10)', 'blocked'),
  ('A', 'Student: change another student''s answer',      'update activity_responses set response = ''x'' where user_id = ''00000000-0000-0000-0000-00000000000b''', 'rows:0'),
  ('A', 'Student: delete progress',                       'delete from progress where user_id = ''00000000-0000-0000-0000-00000000000a''', 'blocked'),
  ('A', 'Student: change the leaderboard',                'update leaderboard set score = 1', 'blocked'),
  -- What the site does for a student, which must keep working
  ('A', 'Site: student reads own profile',                'select * from profiles where id = ''00000000-0000-0000-0000-00000000000a''', 'rows:1'),
  ('A', 'Site: student reads own progress',               'select * from progress where user_id = ''00000000-0000-0000-0000-00000000000a''', 'rows:1'),
  ('A', 'Site: student saves progress',                   'insert into progress (user_id, prelab_id, section_id) values (''00000000-0000-0000-0000-00000000000a'', ''prelab-1'', ''section-1'')', 'rows:1'),
  ('A', 'Site: student autosaves a new answer',           'insert into activity_responses (user_id, prelab_id, field_id, response) values (''00000000-0000-0000-0000-00000000000a'', ''prelab-1'', ''f2'', ''new'') on conflict (user_id, prelab_id, field_id) do update set response = excluded.response', 'rows:1'),
  ('A', 'Site: student autosaves an edited answer',       'insert into activity_responses (user_id, prelab_id, field_id, response) values (''00000000-0000-0000-0000-00000000000a'', ''prelab-1'', ''f1'', ''edited'') on conflict (user_id, prelab_id, field_id) do update set response = excluded.response', 'rows:1'),
  ('A', 'Site: student submits a new quiz',               'insert into quiz_results (user_id, quiz_id, score, total, answers) values (''00000000-0000-0000-0000-00000000000a'', ''prelab-2-quiz'', 7, 10, ''[]'')', 'rows:1'),
  ('A', 'Site: student reads own quiz results',           'select * from quiz_results where user_id = ''00000000-0000-0000-0000-00000000000a''', 'rows:1'),
  ('A', 'Site: student reads the leaderboard',            'select * from leaderboard', 'rows:2'),
  ('A', 'Site: student reads the challenge list',         'select * from challenges', 'rows:6'),
  ('A', 'Student: rename a challenge',                    'update challenges set title = ''x''', 'blocked'),
  ('A', 'Student: add a leaderboard row',                 'insert into leaderboard (challenge, team_name, score, raw_total, raw_possible, updated_on) values (''challenge_2'', ''Team 1'', 1, 1, 1, current_date)', 'blocked'),
  -- Instructor
  ('C', 'Site: instructor reads every profile',           'select * from profiles', 'rows:3'),
  ('C', 'Site: instructor reads all progress',            'select * from progress', 'rows:2'),
  ('C', 'Site: instructor reads all quiz results',        'select * from quiz_results', 'rows:2'),
  ('C', 'Site: instructor reads all written answers',     'select * from activity_responses', 'rows:2'),
  ('C', 'Instructor: change roles through the site',      'update profiles set role = ''instructor'' where id = ''00000000-0000-0000-0000-00000000000b''', 'blocked'),
  ('C', 'Instructor: change a student''s quiz score',     'update quiz_results set score = 10', 'blocked');

select n, label, expected, got,
       case when got = expected then 'PASS' else 'FAIL' end as result
from (
  select n, label, expected,
         pg_temp.attempt(case who when 'A' then '00000000-0000-0000-0000-00000000000a'
                                  when 'C' then '00000000-0000-0000-0000-00000000000c'
                                  else who end, stmt) as got
  from checks
) t
order by n;

-- The sign-up trigger gives new accounts a student profile.
select 'Sign-up creates a student profile' as label,
       case when exists (select 1 from profiles where id = '00000000-0000-0000-0000-00000000000b' and role = 'student')
            then 'PASS' else 'FAIL' end as result;

rollback;
