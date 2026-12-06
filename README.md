# GenAI SkillBuilding: Prelab Portal

A website for the GenAI SkillBuilding course. Students sign in, work through
interactive prelabs, take a quiz after each one and see a team leaderboard.
Instructors get a dashboard of every student's progress and quiz answers.

It is plain HTML, CSS and JavaScript with no build step. Data and sign-in are
handled by [Supabase](https://supabase.com).

## Run it locally

You need Node.js 20 or newer.

```sh
npm install      # dev tools only: linters and tests
npm start        # serves the site at http://localhost:5500
```

Any static file server works. Opening the files directly (`file://`) does not,
because sign-in needs a real URL.

## Check your changes

```sh
npm run lint     # ESLint (including scripts inside pages) and HTML validation
npm test         # Node tests in tests/
npm run check    # both
```

GitHub Actions runs both on every pull request (`.github/workflows/ci.yml`).

## Project layout

```
index.html            sign-in page
dashboard.html        student home: prelab progress and quiz scores
leaderboard.html      team leaderboard
instructor.html       instructor view of all students
student-detail.html   instructor view of one student
prelabs/              one page per prelab
quizzes/              one page per quiz
css/app.css           styles shared by the dashboard, leaderboard and instructor pages
css/prelab.css        styles shared by every prelab (each prelab keeps its own color theme inline)
css/quiz.css          styles for every quiz page
js/client.js          Supabase client, esc(), requireSession(), requireInstructor() and logout()
js/prelab.js          shared prelab logic: auth, progress saving, activity autosave
js/quiz.js            shared quiz logic: auth, grading, saving results
tests/                Node tests (node --test)
supabase/README.md    the database tables and the security checklist
```

## Adding a prelab or quiz

Some course data is copied into more than one page. `npm test` fails if the
copies stop matching.

- **New prelab:** add `prelabs/prelabN.html` (copy an existing one), then add it
  to `PRELAB_CONFIG` in `dashboard.html` and `student-detail.html` and to
  `PRELAB_TOTALS` in `instructor.html`. The section count is `MAX_SECTION + 1`.
- **New quiz:** add `quizzes/prelabN-quiz.html`, then copy its questions into
  `QUIZ_QUESTIONS` in `student-detail.html` and add it to `QUIZ_CONFIG` there
  and in `dashboard.html`, plus a column in `instructor.html`.

## Conventions

- Put styles used by more than one page in `css/`. Keep only page-specific styles in a page's `<style>`.
- Pages check sign-in with `requireSession()` (or `requireInstructor()`) and log out with `logout()`
  from `js/client.js`. Don't copy those into new pages.
- Anything typed by a user or read from the database must go through `esc()`
  before it goes into `innerHTML`. Prefer `textContent` when there is no markup.
- Branch per change and open a pull request into `main`. Don't push to `main` directly.
- The Supabase anon key in `js/client.js` is meant to be public. Never commit a
  `service_role` key or any other secret.
