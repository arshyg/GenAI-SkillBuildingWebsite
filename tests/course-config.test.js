// The quiz questions and prelab section counts are copied into several pages.
// These tests fail if one copy is edited without the others.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractConst } from './helpers.js'

// Prelab numbers match course weeks (there is no Week 6 prelab). Prelabs 1–5 have quizzes.
const PRELABS = [1, 2, 3, 4, 5, 7, 8, 9]
const QUIZZES = [1, 2, 3, 4, 5]
const studentDetailQuestions = extractConst('student-detail.html', 'QUIZ_QUESTIONS')
const studentDetailQuizzes = extractConst('student-detail.html', 'QUIZ_CONFIG')
const studentDetailPrelabs = extractConst('student-detail.html', 'PRELAB_CONFIG')
const course = extractConst('js/course.js', 'COURSE')
const coursePrelabs = Object.fromEntries(course.filter(w => w.prelab).map(w => [w.prelab.id, w.prelab]))
const courseQuizzes = Object.fromEntries(course.filter(w => w.quiz).map(w => [w.quiz.id, w.quiz]))
const instructorTotals = extractConst('instructor.html', 'PRELAB_TOTALS')

for (const n of QUIZZES) {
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
    assert.ok(courseQuizzes[quizId], `${quizId} listed in js/course.js`)
    assert.equal(courseQuizzes[quizId].href, quizPage, 'js/course.js links to the quiz page')
    assert.equal(courseQuizzes[quizId].questions, questions.length, 'js/course.js question count')
  })
}

test('every quiz listed in js/course.js and student-detail.html has a quiz page', () => {
  assert.deepEqual(Object.keys(courseQuizzes).sort(), QUIZZES.map(n => `prelab-${n}-quiz`).sort())
  assert.deepEqual(studentDetailQuizzes.map(q => q.id).sort(), QUIZZES.map(n => `prelab-${n}-quiz`).sort())
  assert.deepEqual(Object.keys(studentDetailQuestions).sort(), QUIZZES.map(n => `prelab-${n}-quiz`).sort())
})

test('every prelab is listed in js/course.js, instructor.html and student-detail.html', () => {
  const ids = PRELABS.map(n => `prelab-${n}`)
  assert.deepEqual(Object.keys(coursePrelabs), ids)
  assert.deepEqual(Object.keys(instructorTotals), ids)
  assert.deepEqual(studentDetailPrelabs.map(p => p.id), ids)
})

for (const n of PRELABS) {
  test(`prelab ${n}: section count matches on every page`, () => {
    const prelabId = `prelab-${n}`
    const sections = extractConst(`prelabs/prelab${n}.html`, 'MAX_SECTION') + 1
    assert.equal(coursePrelabs[prelabId].sections, sections, 'js/course.js')
    assert.equal(coursePrelabs[prelabId].href, `prelabs/prelab${n}.html`, 'js/course.js links to the prelab page')
    assert.equal(instructorTotals[prelabId], sections, 'instructor.html')
    const milestones = studentDetailPrelabs.find(p => p.id === prelabId).milestones.map(m => m.id)
    assert.deepEqual(milestones, Array.from({ length: sections }, (_, i) => `section-${i}`), 'student-detail.html')
  })
}
