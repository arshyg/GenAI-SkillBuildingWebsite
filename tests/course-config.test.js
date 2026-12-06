// The quiz questions and prelab section counts are copied into several pages.
// These tests fail if one copy is edited without the others.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractConst } from './helpers.js'

const PRELABS = [1, 2, 3, 4]
const studentDetailQuestions = extractConst('student-detail.html', 'QUIZ_QUESTIONS')
const studentDetailQuizzes = extractConst('student-detail.html', 'QUIZ_CONFIG')
const studentDetailPrelabs = extractConst('student-detail.html', 'PRELAB_CONFIG')
const dashboardPrelabs = extractConst('dashboard.html', 'PRELAB_CONFIG')
const dashboardQuizzes = extractConst('dashboard.html', 'QUIZ_CONFIG')
const instructorTotals = extractConst('instructor.html', 'PRELAB_TOTALS')

for (const n of PRELABS) {
  const quizPage = `quizzes/prelab${n}-quiz.html`
  const quizId = `prelab-${n}-quiz`

  test(`${quizPage}: questions are well-formed`, () => {
    assert.equal(extractConst(quizPage, 'QUIZ_ID'), quizId)
    const questions = extractConst(quizPage, 'QUESTIONS')
    const explanations = extractConst(quizPage, 'EXPLANATIONS')
    assert.ok(questions.length > 0)
    assert.equal(explanations.length, questions.length, 'one explanation per question')
    questions.forEach((q, i) => {
      assert.ok(q.q, `Q${i + 1} has text`)
      assert.ok(q.opts.length >= 2, `Q${i + 1} has options`)
      assert.ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length, `Q${i + 1} answer index is in range`)
    })
  })

  test(`${quizPage}: student-detail.html has the same questions and answers`, () => {
    const questions = extractConst(quizPage, 'QUESTIONS').map(({ q, opts, ans }) => ({ q, opts, ans }))
    assert.deepEqual(studentDetailQuestions[quizId], questions)
    const cfg = studentDetailQuizzes.find(c => c.id === quizId)
    assert.ok(cfg, `${quizId} listed in student-detail QUIZ_CONFIG`)
    assert.equal(cfg.total, questions.length)
    assert.ok(dashboardQuizzes[quizId], `${quizId} listed in dashboard QUIZ_CONFIG`)
  })

  test(`prelab ${n}: section count matches on every page`, () => {
    const prelabId = `prelab-${n}`
    const sections = extractConst(`prelabs/prelab${n}.html`, 'MAX_SECTION') + 1
    assert.equal(dashboardPrelabs[prelabId].total, sections, 'dashboard.html')
    assert.equal(instructorTotals[prelabId], sections, 'instructor.html')
    const milestones = studentDetailPrelabs.find(p => p.id === prelabId).milestones.map(m => m.id)
    assert.deepEqual(milestones, Array.from({ length: sections }, (_, i) => `section-${i}`), 'student-detail.html')
  })
}
