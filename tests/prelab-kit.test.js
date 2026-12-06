// Checks the declarative markup that js/prelab-kit.js turns into gated sections.
// A typo here (a quiz key, a dropdown answer, a section with nothing to complete)
// would otherwise only show up as a section students can never finish.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { read, extractConst } from './helpers.js'

const KIT_PAGES = [2, 3, 4, 5, 7, 8, 9].map(n => `prelabs/prelab${n}.html`)

// Markup that registers a requirement in prelab-kit.js
const REQUIREMENT = /class="[^"]*\b(mcq|read-check|select-set|multi-check|order-list|design-check|reveal-set)\b|data-min-words=|class="[^"]*\b(flip-card|checklist)\b[^"]*"[^>]*data-required|data-req="/

const attrs = (src, re) => [...src.matchAll(re)].map(m => m[1])

for (const page of KIT_PAGES) {
  const src = read(page)
  const max = extractConst(page, 'MAX_SECTION')

  test(`${page}: sections and sidebar line up`, () => {
    assert.ok(src.includes('../js/prelab-kit.js'), 'loads prelab-kit.js')
    const range = Array.from({ length: max + 1 }, (_, i) => String(i))
    assert.deepEqual(attrs(src, /class="nav-item[^"]*" data-section="(\d+)"/g), range, 'one nav item per section')
    assert.deepEqual(attrs(src, /<div class="section[^"]*" id="s(\d+)">/g), range, 'sections s0..sN in order')
    for (const k of Object.keys(extractConst(page, 'DASHBOARD_MILESTONES'))) assert.ok(+k <= max, `milestone ${k} is a real section`)
    assert.match(src, /id="final-submit-btn"[^>]*onclick="submitPrelab\(\)"/)
  })

  test(`${page}: every section has something to complete`, () => {
    const parts = src.split(/<div class="section[^"]*" id="s\d+">/).slice(1)
    parts.forEach((html, i) => assert.match(html, REQUIREMENT, `section ${i} has no requirement`))
  })

  test(`${page}: quizzes, dropdowns, readings and checks are wired up`, () => {
    const quizzes = src.includes('const QUIZZES') ? extractConst(page, 'QUIZZES') : {}
    for (const key of attrs(src, /data-quiz="([^"]+)"/g)) {
      const q = quizzes[key]
      assert.ok(q, `QUIZZES.${key} exists`)
      assert.ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length, `QUIZZES.${key} answer in range`)
      assert.ok(q.exp, `QUIZZES.${key} has an explanation`)
    }
    const options = src.includes('const SELECT_OPTIONS') ? extractConst(page, 'SELECT_OPTIONS') : {}
    for (const [, tag] of src.matchAll(/(<select[^>]*>)/g)) {
      const opts = /data-opts="([^"]+)"/.exec(tag)?.[1]
      const answer = /data-answer="([^"]+)"/.exec(tag)?.[1]
      if (opts) assert.ok(options[opts], `SELECT_OPTIONS.${opts} exists`)
      if (opts && answer) assert.ok(options[opts].some(([v]) => v === answer), `"${answer}" is an option in SELECT_OPTIONS.${opts}`)
    }
    for (const block of src.split('class="read-check"').slice(1)) {
      assert.match(block.slice(0, block.indexOf('</div>')), /<a href="https?:\/\//, 'each reading has a link')
    }
    for (const name of attrs(src, /data-check="([^"]+)"/g)) {
      assert.match(src, new RegExp(`\\b${name}\\s*\\(\\)\\s*\\{`), `CHECKS.${name} is defined`)
    }
    for (const id of attrs(src, /<ol class="order-list" id="([^"]+)"/g)) {
      assert.ok(src.includes(`data-for="${id}"`), `order list ${id} has a check button and result`)
    }
  })
}
