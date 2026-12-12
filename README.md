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
npm run test:db  # database security rules, in a throwaway Docker database (needs Docker)
```

GitHub Actions runs both on every pull request (`.github/workflows/ci.yml`).

## Project layout

```
index.html            sign-in page
dashboard.html        student home: every week's prelab, quiz and lab
prelabs.html          all prelabs and quizzes, with the student's progress
labs.html             lab instructions for each week
leaderboard.html      team leaderboard
instructor.html       Grades tab (instructors only): every student's progress
student-detail.html   instructor view of one student
prelabs/              one page per prelab
quizzes/              one page per quiz
labs/                 one page of instructions per lab
css/app.css           base styles shared by the dashboard, prelabs, labs, leaderboard and instructor pages
css/nav.css           the top nav bar and accent bar, loaded by every page
css/course.css        week blocks and prelab, quiz and lab cards (dashboard, prelabs, labs)
css/prelab.css        styles shared by every prelab (each prelab keeps its own color theme inline)
css/prelab-kit.css    component styles for prelabs built on js/prelab-kit.js
css/quiz.css          styles for every quiz page
js/client.js          Supabase client, esc(), requireSession(), requireInstructor() and logout()
js/course.js          COURSE: every week's prelab, quiz and lab, and the cards built from it
js/nav.js             the top nav bar on every page (prelabs add it through injectTopNav()); instructors also get Grades
js/prelab.js          shared prelab logic: auth, progress saving, activity autosave
js/prelab-kit.js      section gating for prelabs 2–9: quizzes, readings, activities and Next buttons from markup
js/quiz.js            shared quiz logic: auth, grading, saving results
tests/                Node tests (node --test)
supabase/             migrations (database changes), security rule checks and the database notes in supabase/README.md
```

## Adding a prelab, quiz or lab

Some course data is copied into more than one page. `npm test` fails if the
copies stop matching.

- **New prelab:** add `prelabs/prelabN.html` (copy one of prelabs 2–9, which use
  `js/prelab-kit.js`), then add it to its week in `COURSE` in `js/course.js`, to
  `PRELAB_CONFIG` in `student-detail.html`, to `PRELAB_TOTALS` and a column in `instructor.html`, and to
  `PRELABS` in `tests/course-config.test.js`. The section count is `MAX_SECTION + 1`.
  Prelab numbers follow course weeks, so there is no Prelab 6.
- **Gating in kit prelabs:** every quiz (`.mcq[data-quiz]`), reading (`.read-check`
  with a link), dropdown set, ordering task, written answer (`data-min-words`) or
  design check inside `<div class="section" id="sN">` must be completed before
  section N's Next button unlocks. The comment at the top of `js/prelab-kit.js`
  lists every component. `tests/prelab-kit.test.js` checks the answer keys.
- **New quiz:** add `quizzes/prelabN-quiz.html`, then copy its questions into
  `QUIZ_QUESTIONS` in `student-detail.html` and add it to `QUIZ_CONFIG` there,
  set `quiz` on its week in `js/course.js`, and add a column in `instructor.html`.
- **New lab:** add `labs/labN.html` and set `lab: { href, title, desc }` on its
  week in `js/course.js`. It then shows on the dashboard and the Labs page.
  Weeks with `lab: null` show "Instructions coming soon".

## Conventions

- Put styles used by more than one page in `css/`. Keep only page-specific styles in a page's `<style>`.
- Pages check sign-in with `requireSession()` (or `requireInstructor()`) and log out with `logout()`
  from `js/client.js`. Don't copy those into new pages.
- Anything typed by a user or read from the database must go through `esc()`
  before it goes into `innerHTML`. Prefer `textContent` when there is no markup.
- Branch per change and open a pull request into `main`. Don't push to `main` directly.
- The Supabase anon key in `js/client.js` is meant to be public. Never commit a
  `service_role` key or any other secret.
