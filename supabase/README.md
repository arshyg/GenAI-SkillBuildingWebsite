# Database (Supabase)

The site is static HTML. Everything it stores lives in one Supabase project
(`jfjegonhtmmuublikxpk`), which the pages reach through `js/client.js`.

## Files

```
migrations/20261212000000_initial_schema.sql   the database as it was before this repo tracked it
migrations/20261212000100_lock_down_rls.sql    the security rules (who can read and change what)
tests/rls_checks.sql                           checks those rules as a signed-out visitor, a student and an instructor
config.jsonc                                   Supabase CLI settings
```

Make every database change as a new file in `migrations/`, never by hand in the
dashboard, so the repo always matches the live database:

```sh
npx supabase migration new <short_name>    # creates migrations/<timestamp>_<short_name>.sql
npm run test:db                             # runs every migration and the checks in Docker
npx supabase db push --dry-run              # shows what would run on the live database
npx supabase db push                        # runs it
```

`npx supabase login` and `npx supabase link --project-ref jfjegonhtmmuublikxpk`
are needed once per computer before `db push`.

## Tables

| Table | What it holds | Written by | Read by |
|---|---|---|---|
| `profiles` | one row per account: `id` (= auth user id), `email`, `full_name`, `role` (`student` / `instructor`) | sign-up trigger only | the nav (own role), dashboard, Grades pages |
| `progress` | prelab sections a student finished: `user_id`, `prelab_id`, `section_id` | `js/prelab.js` | dashboard, Prelabs page, Grades pages |
| `activity_responses` | written answers in prelabs, autosaved; unique on `(user_id, prelab_id, field_id)` | `js/prelab.js` (upsert) | `js/prelab.js`, Grades pages |
| `quiz_results` | one row per student per quiz: `score`, `total`, `answers`; unique on `(user_id, quiz_id)` | `js/quiz.js` | dashboard, quiz pages, Grades pages |
| `leaderboard` | team scores | the grading script, with the service role key | Leaderboard page |
| `reflections` | older written answers; no page uses it now | nobody | nobody |

## Who can do what

The anon key in `js/client.js` is public by design: anyone can read it from the
page source. These rules are what keep student data private. Hiding a page or a
nav link in the browser is not.

| | Signed out | Student | Instructor |
|---|---|---|---|
| Read profiles | no | own | all |
| Read progress, quiz results, written answers | no | own | all |
| Add progress | no | own | own |
| Add or edit written answers | no | own | own |
| Submit a quiz | no | own, once per quiz | own, once per quiz |
| Change or delete a quiz result | no | no | no |
| Change anyone's role | no | no | no |
| Read the leaderboard | no | yes | yes |
| Change the leaderboard | no | no | no |

To make someone an instructor, change their `role` in the Supabase dashboard
(Table Editor → profiles). The service role key, used by the grading script and the
dashboard, skips these rules; never put it in the site.

New tables get no access by default: grant it, and add policies, in the migration
that creates the table, then add checks to `tests/rls_checks.sql`.

## Known limitation: quiz scores are computed in the browser

`js/quiz.js` grades the quiz in the browser and inserts `score` directly, and the
correct answers ship in the page source. A student can only submit once and can't
change it afterwards, but a determined student could submit a made-up score as
their one submission. If grades start to matter, move grading into a Postgres
function that takes the answers, grades them with its own answer key, and writes
the row. Then remove insert access to `quiz_results` for students.
