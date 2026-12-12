// Helpers for reading the site's pages from Node tests.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

export const read = rel => readFileSync(join(ROOT, rel), 'utf8')

/** Every HTML page in the site, as paths relative to the repo root. */
export function htmlPages() {
  const top = readdirSync(ROOT).filter(f => f.endsWith('.html'))
  const nested = ['prelabs', 'quizzes', 'labs'].filter(dir => existsSync(join(ROOT, dir))).flatMap(dir =>
    readdirSync(join(ROOT, dir)).filter(f => f.endsWith('.html')).map(f => `${dir}/${f}`))
  return [...top, ...nested]
}

/**
 * Evaluate the literal assigned to `const NAME = ...` in a page's script and
 * return it. Only works for plain data literals (arrays, objects, strings, numbers).
 */
export function extractConst(rel, name) {
  const src = read(rel)
  const match = new RegExp(`const\\s+${name}\\s*=\\s*`).exec(src)
  if (!match) throw new Error(`${rel}: no "const ${name} ="`)
  const start = match.index + match[0].length
  const end = findLiteralEnd(src, start)
  // JSON round trip: values from another VM context fail deepStrictEqual on prototype checks.
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${src.slice(start, end)})`)))
}

// Scan forward from `start` to the end of one JS literal, skipping brackets inside strings and comments.
function findLiteralEnd(src, start) {
  const open = src[start]
  if (open !== '[' && open !== '{') {
    const nl = src.slice(start).search(/[\n;]/)
    return start + (nl === -1 ? src.length - start : nl)
  }
  let depth = 0
  for (let i = start; i < src.length; i++) {
    const c = src[i]
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++
    } else if (c === '/' && src[i + 1] === '/') {
      i = src.indexOf('\n', i)
    } else if (c === '/' && src[i + 1] === '*') {
      i = src.indexOf('*/', i) + 1
    } else if (c === '[' || c === '{') {
      depth++
    } else if (c === ']' || c === '}') {
      if (--depth === 0) return i + 1
    }
  }
  throw new Error('unterminated literal')
}
