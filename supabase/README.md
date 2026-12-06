# Database (Supabase)

The site is static HTML. Everything it stores lives in one Supabase project
(`jfjegonhtmmuublikxpk`), which the pages reach through `js/client.js`.

**The SQL that creates these tables, their Row Level Security (RLS) policies and
the trigger that creates `profiles` rows is not in this repo yet.** It only
exists in the Supabase dashboard. To bring it in:

```sh
npx supabase login
npx supabase link --project-ref jfjegonhtmmuublikxpk
npx supabase db dump --schema public -f supabase/schema.sql
```

Commit `supabase/schema.sql`. After that, make database changes as files in
`supabase/migrations/` (`npx supabase migration new <name>`) and review them in
pull requests like any other code.

## Tables the site uses

The columns below are the ones the code reads or writes. The real tables may have more.

| Table | Columns used | Written by | Read by |
|---|---|---|---|
| `profiles` | `id` (= auth user id), `email`, `full_name`, `role` (`student` / `instructor`), `created_at` | sign-up trigger | dashboard, instructor, student-detail |
| `progress` | `user_id`, `prelab_id`, `section_id`, `completed_at` | `js/prelab.js` (insert) | dashboard, instructor, student-detail |
| `activity_responses` | `user_id`, `prelab_id`, `field_id`, `response`, `updated_at`; unique on `(user_id, prelab_id, field_id)` | `js/prelab.js` (upsert) | `js/prelab.js` |
| `quiz_results` | `user_id`, `quiz_id`, `score`, `total`, `answers`, `submitted_at` | `js/quiz.js` (insert) | dashboard, quiz pages, instructor, student-detail |
| `leaderboard` | `team_name`, `score`, `raw_total`, `raw_possible`, `updated_on` | outside this site | leaderboard |

## RLS checklist

The anon key in `js/client.js` is public by design: anyone can read it from the
page source. **RLS is the only thing stopping a student from reading or
changing other students' data.** The instructor pages redirect non-instructors in
the browser, but that is not a security boundary: anyone can call the API
directly with the anon key. Check each of these in the dashboard
(Authentication → Policies):

- [ ] RLS is **enabled** on every table above.
- [ ] `profiles`: a user can read their own row; instructors can read all rows.
      Students **cannot update `role`** (otherwise anyone can make themselves an instructor).
- [ ] `progress`, `activity_responses`, `quiz_results`: a user can insert/read only
      rows where `user_id = auth.uid()`; instructors can read all rows.
      No one can update or delete rows unless that is intended.
- [ ] `leaderboard`: signed-in users can read; nobody can write with the anon key.

A helper that policies can share:

```sql
create or replace function public.is_instructor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'instructor')
$$;
```

## Known limitation: quiz scores are computed in the browser

`js/quiz.js` grades the quiz in the browser and inserts `score` directly, and the
correct answers ship in the page source. A determined student can submit any
score. If grades start to matter, move grading into a Postgres function (or
Edge Function) that takes the answers, grades them with its own answer key, and
writes the row. Then remove insert access to `quiz_results` for students.
