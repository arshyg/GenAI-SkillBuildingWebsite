// ─── course.js — the course outline and the cards built from it ──────────────
// Used by dashboard.html, prelabs.html and labs.html. Load it after js/client.js.
//
// COURSE is the one place that lists every week's prelab, quiz and lab.
// To add a lab, put its page in labs/ and set `lab` on its week, for example
//   lab: { href: 'labs/lab5.html', title: 'Challenge title', desc: 'One line for the card.' }
// A week with `lab: null` shows "Instructions coming soon".
// `sections` must equal the prelab's MAX_SECTION + 1 (npm test checks this).

const COURSE = [
  {
    week: 1,
    topic: 'Prompt Engineering & Agent Skills',
    prelab: {
      id: 'prelab-1', href: 'prelabs/prelab1.html', sections: 14,
      title: 'Intro to Prompt Engineering & Agent Skills',
      desc: 'Zero-shot vs few-shot, chain of thought, agents, and writing your first agent skill.',
    },
    quiz: { id: 'prelab-1-quiz', href: 'quizzes/prelab1-quiz.html', questions: 10 },
    lab: { href: 'labs/lab1.html', title: 'Ticketing', desc: 'Write a skill that sorts support tickets into Urgent and Routine.' },
  },
  {
    week: 2,
    topic: 'Single-Agent Workflows',
    prelab: {
      id: 'prelab-2', href: 'prelabs/prelab2.html', sections: 12,
      title: 'Single-Agent Workflows & Runtime Loops',
      desc: 'Hosting the agent loop in Python, failure modes, structured outputs, and deterministic guardrails.',
    },
    quiz: { id: 'prelab-2-quiz', href: 'quizzes/prelab2-quiz.html', questions: 10 },
    lab: { href: 'labs/lab2.html', title: 'Research Dossier: Single Agent', desc: 'Answer multi-hop research questions with one agent, and cite your evidence.' },
  },
  {
    week: 3,
    topic: 'Multi-Agent Workflows',
    prelab: {
      id: 'prelab-3', href: 'prelabs/prelab3.html', sections: 12,
      title: 'Multi-Agent Workflows & Orchestration',
      desc: 'Supervisors and subagents, context isolation, typed handoffs, and when not to go multi-agent.',
    },
    quiz: { id: 'prelab-3-quiz', href: 'quizzes/prelab3-quiz.html', questions: 10 },
    lab: { href: 'labs/lab3.html', title: 'Research Dossier: Multi-Agent', desc: 'Rebuild Lab 2 with a supervisor, readers and a critic.' },
  },
  {
    week: 4,
    topic: 'Evaluations & Optimization',
    prelab: {
      id: 'prelab-4', href: 'prelabs/prelab4.html', sections: 11,
      title: 'Evaluating & Optimizing Agent Skills',
      desc: 'Eval suites, pass@k, LLM-as-a-judge, GEPA, observability, and tracing.',
    },
    quiz: { id: 'prelab-4-quiz', href: 'quizzes/prelab4-quiz.html', questions: 10 },
    lab: { href: 'labs/lab4.html', title: 'The Broken Skill', desc: 'Build an eval suite for a broken skill, then repair it.' },
  },
  {
    week: 5,
    topic: 'MCP, Skills, RAG & Memory',
    prelab: {
      id: 'prelab-5', href: 'prelabs/prelab5.html', sections: 10,
      title: 'MCP, Skills, RAG & Memory',
      desc: 'Plugging in MCP servers and skills, grounding answers with RAG, and remembering users.',
    },
    quiz: { id: 'prelab-5-quiz', href: 'quizzes/prelab5-quiz.html', questions: 10 },
    lab: { href: 'labs/lab5.html', title: 'Orca Lite', desc: 'Wire two tools into an MCP server and answer only from evidence.' },
  },
  {
    week: 7,
    topic: 'Graph Workflows',
    prelab: {
      id: 'prelab-7', href: 'prelabs/prelab7.html', sections: 6,
      title: 'Graph-Based Agentic Workflows',
      desc: 'Separating control from reasoning with graph workflows in Google ADK.',
    },
    quiz: null,
    lab: null,
  },
  {
    week: 8,
    topic: 'Agent Harnesses',
    prelab: {
      id: 'prelab-8', href: 'prelabs/prelab8.html', sections: 6,
      title: 'AI Agent Harnesses & Meta-Harnesses',
      desc: 'Model vs harness, harness engineering, and meta-harnesses that optimize or orchestrate them.',
    },
    quiz: null,
    lab: null,
  },
  {
    week: 9,
    topic: 'RAG with Subagents',
    prelab: {
      id: 'prelab-9', href: 'prelabs/prelab9.html', sections: 9,
      title: 'RAG Pipelines with Subagents',
      desc: 'Building a RAG pipeline, then splitting retrieval across parallel subagents.',
    },
    quiz: null,
    lab: null,
  },
]

// ─── Cards ───────────────────────────────────────────────────────────────────

function prelabCard(week) {
  const p = week.prelab
  if (!p) return '<div></div>'
  return `
    <a class="prelab-card" href="${esc(p.href)}" data-prelab="${esc(p.id)}">
      <div class="card-top">
        <div class="prelab-number">Prelab ${week.week}</div>
        <span class="badge not-started" data-role="badge">Not started</span>
      </div>
      <div class="prelab-title">${esc(p.title)}</div>
      <div class="prelab-desc">${esc(p.desc)}</div>
      <div class="progress-bar-bg"><div class="progress-bar-fill" data-role="bar" style="width:0%"></div></div>
      <div class="progress-label" data-role="label">Not started</div>
    </a>`
}

function quizCard(week) {
  const q = week.quiz
  if (!q) return '<div></div>'
  return `
    <a class="quiz-card" href="${esc(q.href)}" data-quiz="${esc(q.id)}">
      <div class="quiz-tag">📝 Graded Quiz</div>
      <div class="quiz-title">Prelab ${week.week} Quiz</div>
      <div class="quiz-meta" data-role="meta">${q.questions} questions · Based on readings</div>
      <div class="quiz-score" data-role="score" style="display:none"></div>
      <div class="quiz-score-label" data-role="score-label"></div>
      <div class="card-action" data-role="action">Start quiz →</div>
    </a>`
}

function labCard(week) {
  const lab = week.lab
  if (!lab) {
    return `
      <div class="lab-card soon">
        <div class="lab-tag">🧪 Lab ${week.week}</div>
        <div class="lab-title">Instructions coming soon</div>
      </div>`
  }
  return `
    <a class="lab-card" href="${esc(lab.href)}">
      <div class="lab-tag">🧪 Lab ${week.week}</div>
      <div class="lab-title">${esc(lab.title)}</div>
      ${lab.desc ? `<div class="lab-desc">${esc(lab.desc)}</div>` : ''}
      <div class="card-action">Open instructions →</div>
    </a>`
}

// Fill `el` with one block per week. `show` picks the cards: { prelab, quiz, lab }.
function renderCourse(el, show) {
  const kinds = ['prelab', 'quiz', 'lab'].filter(k => show[k])
  el.innerHTML = COURSE
    .filter(week => kinds.some(k => k === 'lab' || week[k]))
    .map(week => `
      <section class="week-block">
        <h2 class="week-label">Week ${week.week} — ${esc(week.topic)}</h2>
        <div class="row cols-${kinds.join('-')}">
          ${show.prelab ? prelabCard(week) : ''}
          ${show.quiz ? quizCard(week) : ''}
          ${show.lab ? labCard(week) : ''}
        </div>
      </section>`)
    .join('')
}

// ─── Progress and quiz scores ────────────────────────────────────────────────

// Mark each prelab and quiz card on the page with the signed-in student's progress.
async function loadCourseStatus(userId) {
  const [progress, quizzes] = await Promise.all([
    db.from('progress').select('prelab_id, section_id').eq('user_id', userId),
    db.from('quiz_results').select('quiz_id, score, total, submitted_at').eq('user_id', userId),
  ])
  if (progress.data) showPrelabProgress(progress.data)
  if (quizzes.data) showQuizScores(quizzes.data)
}

function showPrelabProgress(rows) {
  const byPrelab = {}
  rows.forEach(r => (byPrelab[r.prelab_id] ||= new Set()).add(r.section_id))

  COURSE.forEach(({ prelab }) => {
    const card = prelab && document.querySelector(`[data-prelab="${prelab.id}"]`)
    if (!card) return
    const completed = byPrelab[prelab.id] || new Set()
    // Count only section IDs (section-0, section-1, …); 'submitted' means the whole prelab is done.
    const done = [...completed].filter(s => /^section-\d+$/.test(s)).length
    const pct = completed.has('submitted') ? 100 : Math.round((Math.min(done, prelab.sections) / prelab.sections) * 100)

    card.querySelector('[data-role="bar"]').style.width = pct + '%'
    const badge = card.querySelector('[data-role="badge"]')
    const label = card.querySelector('[data-role="label"]')
    if (pct === 0) {
      label.textContent = 'Not started'
      badge.textContent = 'Not started'; badge.className = 'badge not-started'
    } else if (pct === 100) {
      label.textContent = '✓ Complete'
      badge.textContent = 'Complete'; badge.className = 'badge complete'
    } else {
      label.textContent = `${done} of ${prelab.sections} sections done`
      badge.textContent = 'In progress'; badge.className = 'badge in-progress'
    }
  })
}

function showQuizScores(rows) {
  const latest = {}
  rows.forEach(r => {
    if (!latest[r.quiz_id] || r.submitted_at > latest[r.quiz_id].submitted_at) latest[r.quiz_id] = r
  })

  document.querySelectorAll('[data-quiz]').forEach(card => {
    const result = latest[card.dataset.quiz]
    if (!result) return
    const pct = Math.round((result.score / result.total) * 100)
    card.querySelector('[data-role="meta"]').style.display = 'none'
    const score = card.querySelector('[data-role="score"]')
    score.textContent = `${result.score}/${result.total}`
    score.style.display = 'block'
    card.querySelector('[data-role="score-label"]').textContent = `${pct}% · Submitted`
    card.querySelector('[data-role="action"]').textContent = 'Review answers →'
    card.classList.add('submitted')
  })
}
