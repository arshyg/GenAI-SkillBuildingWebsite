// Every local link, script, stylesheet and redirect in the site points at a file that exists.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join, dirname, normalize } from 'node:path'
import { ROOT, read, htmlPages, extractConst } from './helpers.js'

const REF = /(?:href|src)=["']([^"'#?]+)|location\.href\s*=\s*['"`]([^'"`?#$]+)/g

for (const page of htmlPages()) {
  test(`${page}: local links resolve`, () => {
    const missing = []
    for (const m of read(page).matchAll(REF)) {
      const ref = m[1] || m[2]
      if (/^(https?:|mailto:|data:|javascript:)/.test(ref) || ref.includes('${')) continue
      if (!existsSync(join(ROOT, normalize(join(dirname(page), ref))))) missing.push(ref)
    }
    assert.deepEqual(missing, [])
  })
}

// Links built in JavaScript (the nav bar and the course cards) also point at real pages.
test('js/nav.js and js/course.js link to pages that exist', () => {
  const navLinks = extractConst('js/nav.js', 'NAV_LINKS').map(l => l.href)
  const courseLinks = extractConst('js/course.js', 'COURSE')
    .flatMap(w => [w.prelab, w.quiz, w.lab]).filter(Boolean).map(item => item.href)
  const missing = [...navLinks, ...courseLinks].filter(href => !existsSync(join(ROOT, href)))
  assert.deepEqual(missing, [])
})
