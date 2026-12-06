// Shared helpers in js/client.js. esc() keeps user-entered text from being run as HTML.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { read } from './helpers.js'

const sandbox = {
  supabase: { createClient: () => ({}) },
  document: { currentScript: { src: 'https://example.com/js/client.js' } },
  URL,
}
vm.createContext(sandbox)
vm.runInContext(read('js/client.js'), sandbox)
const get = name => vm.runInContext(name, sandbox) // const/let names aren't sandbox properties
const esc = get('esc')

test('esc escapes HTML special characters', () => {
  assert.equal(esc('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;')
  assert.equal(esc("Tom & Jerry's"), 'Tom &amp; Jerry&#39;s')
})

test('esc handles empty and non-string values', () => {
  assert.equal(esc(null), '')
  assert.equal(esc(undefined), '')
  assert.equal(esc(42), '42')
})

test('sitePath resolves pages from the site root', () => {
  assert.equal(get('sitePath')('index.html'), 'https://example.com/index.html')
  assert.equal(get('sitePath')('dashboard.html'), 'https://example.com/dashboard.html')
})
