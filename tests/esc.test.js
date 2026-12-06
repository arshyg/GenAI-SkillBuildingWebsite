// esc() in js/client.js is what keeps user-entered text from being run as HTML.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { read } from './helpers.js'

const sandbox = { supabase: { createClient: () => ({}) } }
vm.runInNewContext(read('js/client.js'), sandbox)
const { esc } = sandbox

test('esc escapes HTML special characters', () => {
  assert.equal(esc('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;')
  assert.equal(esc("Tom & Jerry's"), 'Tom &amp; Jerry&#39;s')
})

test('esc handles empty and non-string values', () => {
  assert.equal(esc(null), '')
  assert.equal(esc(undefined), '')
  assert.equal(esc(42), '42')
})
