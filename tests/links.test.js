// Every local link, script, stylesheet and redirect in the site points at a file that exists.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join, dirname, normalize } from 'node:path'
import { ROOT, read, htmlPages } from './helpers.js'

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
