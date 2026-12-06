// ─── prelab-kit.js — section gating for prelab pages ─────────────────────────
// Load order on a page: js/client.js (head) → page config <script> → this file →
// js/prelab.js → <script>injectTopNav(); initAuth()</script>
//
// The page defines, before this file:
//   PRELAB_ID, PRELAB_LABEL, MAX_SECTION, DASHBOARD_MILESTONES
//   QUIZZES  = { key: { q, opts: [...], ans: <index>, exp, hint? } }   (optional)
//   CHECKS   = { name: () => ({ ok: bool, msg: string }) }             (optional)
//
// Every interactive component inside <div class="section" id="sN"> is a requirement
// for section N. Next stays disabled until all of them are complete:
//   <div class="mcq" data-quiz="key">                 answered correctly
//   <div class="read-check"> … <a href="…">Open ↗</a>  link opened, then box ticked
//   <div class="select-set"> <select data-answer="x">   every dropdown correct
//   <div class="multi-check" data-answer="a,c">         exact set of boxes, then Check
//   <ol class="order-list" data-answer="a,b,c">         items put in order, then Check
//   <textarea data-min-words="30">                      at least N words written
//   <div class="design-check" data-check="name">        CHECKS[name]() returns ok
//   <div class="flip-card" data-required>               flipped at least once
//   <div class="reveal-set">  [data-reveal] items       every item opened
//   <div class="checklist" data-required>               every box ticked
//   <span data-req="name"></span>                       page calls Kit.satisfy('name')

let sectionDone = new Set()
let unlockedUpTo = 0
let currentSection = 0

const Kit = (() => {
  const reqs = {}        // section -> Map(key -> satisfied)
  const sectionOf = el => {
    const s = el.closest('.section')
    return s ? parseInt(s.id.slice(1), 10) : null
  }
  let uid = 0
  function register(el, key) {
    const n = sectionOf(el)
    if (n === null) return null
    key = key || ('r' + (uid++))
    ;(reqs[n] = reqs[n] || new Map()).set(key, false)
    el.dataset.reqKey = key
    return { n, key }
  }
  function set(n, key, ok) {
    if (!reqs[n] || !reqs[n].has(key)) return
    reqs[n].set(key, ok)
    if (ok && [...reqs[n].values()].every(Boolean)) markDone(n)
  }
  const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake') }
  const words = t => (t || '').trim().split(/\s+/).filter(Boolean).length

  // ── Multiple choice ────────────────────────────────────────────────────────
  function initQuiz(el) {
    const data = (typeof QUIZZES !== 'undefined') && QUIZZES[el.dataset.quiz]
    if (!data) { el.textContent = 'Missing question: ' + el.dataset.quiz; return }
    const r = register(el, 'quiz:' + el.dataset.quiz)
    el.innerHTML = `<div style="margin-bottom:10px;font-size:14px;font-weight:500;color:var(--text);">${data.q}</div>` +
      data.opts.map((o, i) => `<div class="quiz-option" role="button" tabindex="0" data-i="${i}"><div class="letter">${'ABCD'[i]}</div><div>${o}</div></div>`).join('') +
      '<div class="quiz-feedback"></div>'
    const fb = el.querySelector('.quiz-feedback')
    const answer = i => {
      el.querySelectorAll('.quiz-option').forEach(o => o.classList.remove('correct', 'wrong'))
      const opt = el.querySelector(`.quiz-option[data-i="${i}"]`)
      if (i === data.ans) {
        opt.classList.add('correct')
        fb.className = 'quiz-feedback show correct'
        fb.textContent = '✓ Correct! ' + data.exp
        set(r.n, r.key, true)
      } else {
        opt.classList.add('wrong')
        fb.className = 'quiz-feedback show wrong'
        fb.textContent = '✗ Not quite. ' + (data.hint || 'Re-read the page above and try another option.')
      }
    }
    el.addEventListener('click', e => { const o = e.target.closest('.quiz-option'); if (o) answer(+o.dataset.i) })
    el.addEventListener('keydown', e => {
      const o = e.target.closest('.quiz-option')
      if (o && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); answer(+o.dataset.i) }
    })
  }

  // ── Readings: open the link before the box will tick ───────────────────────
  function initRead(el) {
    const r = register(el)
    if (!el.querySelector('.box')) el.insertAdjacentHTML('afterbegin', '<div class="box">✓</div>')
    let opened = false
    const link = el.querySelector('a')
    link.target = '_blank'
    link.rel = 'noopener'
    link.addEventListener('click', e => { e.stopPropagation(); opened = true })
    el.addEventListener('click', () => {
      if (!opened && !el.classList.contains('checked')) { shake(el); return }
      el.classList.toggle('checked')
      set(r.n, r.key, el.classList.contains('checked'))
    })
  }

  // ── Dropdown sets ──────────────────────────────────────────────────────────
  function initSelectSet(el) {
    const r = register(el)
    const selects = [...el.querySelectorAll('select[data-answer]')]
    const result = el.querySelector('.result')
    selects.forEach(sel => {
      if (sel.dataset.opts && typeof SELECT_OPTIONS !== 'undefined') {
        sel.innerHTML = '<option value="">Choose one…</option>' +
          SELECT_OPTIONS[sel.dataset.opts].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')
      }
      const hint = document.createElement('div')
      hint.className = 'select-hint'
      ;(sel.closest('.classify-row') || sel).insertAdjacentElement('afterend', hint)
      sel.addEventListener('change', () => {
        sel.classList.remove('correct', 'wrong')
        hint.style.display = 'none'
        if (!sel.value) return
        const ok = sel.value === sel.dataset.answer
        sel.classList.add(ok ? 'correct' : 'wrong')
        if (!ok && sel.dataset.hint) { hint.textContent = 'Hint: ' + sel.dataset.hint; hint.style.display = 'block' }
        const all = selects.every(s => s.value === s.dataset.answer)
        if (result) { result.className = 'result' + (all ? ' ok' : ''); result.textContent = all ? (el.dataset.success || '✓ All correct.') : '' }
        el.closest('.activity')?.classList.toggle('done', all)
        set(r.n, r.key, all)
      })
    })
  }

  // ── Multi-select ("select all that apply") ─────────────────────────────────
  function initMulti(el) {
    const r = register(el)
    const want = new Set(el.dataset.answer.split(','))
    const result = el.querySelector('.result')
    el.querySelector('button.check').addEventListener('click', () => {
      const boxes = [...el.querySelectorAll('input[type=checkbox]')]
      let ok = true
      boxes.forEach(b => {
        const row = b.closest('.multi-option')
        row.classList.remove('correct', 'wrong')
        const should = want.has(b.value)
        if (b.checked !== should) ok = false
        if (b.checked) row.classList.add(should ? 'correct' : 'wrong')
      })
      result.className = 'result ' + (ok ? 'ok' : 'bad')
      result.textContent = ok ? (el.dataset.success || '✓ Correct.') : '✗ ' + (el.dataset.hint || 'Not quite. Some choices are missing or extra.')
      el.closest('.activity')?.classList.toggle('done', ok)
      set(r.n, r.key, ok)
    })
  }

  // ── Put items in order ─────────────────────────────────────────────────────
  function initOrder(el) {
    const r = register(el)
    const answer = el.dataset.answer.split(',')
    el.querySelectorAll('.order-item').forEach(li => {
      li.insertAdjacentHTML('beforeend', '<span class="moves"><button type="button" data-d="-1" aria-label="Move up">↑</button><button type="button" data-d="1" aria-label="Move down">↓</button></span>')
    })
    const result = el.parentElement.querySelector('.result[data-for="' + el.id + '"]')
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-d]')
      if (!b) return
      const li = b.closest('.order-item')
      if (b.dataset.d === '-1' && li.previousElementSibling) el.insertBefore(li, li.previousElementSibling)
      if (b.dataset.d === '1' && li.nextElementSibling) el.insertBefore(li.nextElementSibling, li)
      if (result) result.textContent = ''
      set(r.n, r.key, false)
    })
    document.querySelector('button.check[data-for="' + el.id + '"]').addEventListener('click', () => {
      const got = [...el.querySelectorAll('.order-item')].map(li => li.dataset.id)
      const ok = got.join(',') === answer.join(',')
      result.className = 'result ' + (ok ? 'ok' : 'bad')
      result.textContent = ok ? (el.dataset.success || '✓ Correct order.') : '✗ ' + (el.dataset.hint || 'Not quite. Try again.')
      set(r.n, r.key, ok)
      updateActivity(el)
    })
  }

  // ── Written answers ────────────────────────────────────────────────────────
  function initText(el) {
    const r = register(el)
    const min = parseInt(el.dataset.minWords, 10)
    const counter = document.createElement('div')
    counter.className = 'word-count'
    el.insertAdjacentElement('afterend', counter)
    const update = () => {
      const n = words(el.value)
      const ok = n >= min
      counter.className = 'word-count' + (ok ? ' met' : '')
      counter.textContent = ok ? `✓ ${n} words` : `${n} / ${min} words minimum`
      set(r.n, r.key, ok)
      updateActivity(el)
    }
    el.addEventListener('input', update)
    update()
  }

  // ── Free-form checks with a page-defined validator ─────────────────────────
  function initDesign(el) {
    const r = register(el)
    const result = el.querySelector('.result')
    el.querySelector('button.check').addEventListener('click', () => {
      const fn = (typeof CHECKS !== 'undefined') && CHECKS[el.dataset.check]
      const { ok, msg } = fn ? fn() : { ok: false, msg: 'Missing check ' + el.dataset.check }
      result.className = 'result ' + (ok ? 'ok' : 'bad')
      result.textContent = msg
      set(r.n, r.key, ok)
      updateActivity(el)
    })
  }

  function initFlip(el) {
    const r = register(el)
    el.addEventListener('click', () => { el.classList.toggle('flipped'); set(r.n, r.key, true) })
  }

  function initReveal(el) {
    const r = register(el)
    const items = [...el.querySelectorAll('[data-reveal]')]
    const seen = new Set()
    items.forEach(it => it.addEventListener('click', () => {
      seen.add(it)
      if (seen.size === items.length) set(r.n, r.key, true)
    }))
  }

  function initChecklist(el) {
    const r = register(el)
    el.addEventListener('change', () => {
      const boxes = [...el.querySelectorAll('input[type=checkbox]')]
      boxes.forEach(b => b.closest('.checklist-item')?.classList.toggle('done', b.checked))
      set(r.n, r.key, boxes.every(b => b.checked))
    })
  }

  // An activity card is "done" once every requirement inside it is satisfied.
  function updateActivity(el) {
    const act = el.closest('.activity')
    if (!act) return
    const n = sectionOf(act)
    const keys = [...act.querySelectorAll('[data-req-key]')].map(x => x.dataset.reqKey)
    act.classList.toggle('done', keys.every(k => reqs[n].get(k)))
  }

  function satisfy(name) {
    const el = document.querySelector(`[data-req="${name}"]`)
    if (!el) return
    const n = sectionOf(el)
    set(n, 'custom:' + name, true)
    updateActivity(el)
  }

  // ── Navigation buttons and sidebar state ───────────────────────────────────
  function buildNav() {
    const titles = {}
    document.querySelectorAll('.nav-item[data-section]').forEach(it => { titles[it.dataset.section] = it.textContent.trim() })
    document.querySelectorAll('.section').forEach(sec => {
      const n = parseInt(sec.id.slice(1), 10)
      const bar = document.createElement('div')
      bar.className = 'nav-buttons'
      if (n > 0) bar.insertAdjacentHTML('beforeend', `<button class="btn" type="button" onclick="goTo(${n - 1})">← Back</button>`)
      if (n < MAX_SECTION) {
        bar.insertAdjacentHTML('beforeend', `<button class="btn btn-primary" type="button" id="next-${n}" disabled onclick="goTo(${n + 1})">Next: ${titles[n + 1] || ''} →</button>`)
        bar.insertAdjacentHTML('beforeend', '<span class="gate-hint">Finish every check on this page to continue.</span>')
      }
      sec.appendChild(bar)
    })
    const side = document.querySelector('.sidebar')
    if (side) side.insertAdjacentHTML('beforeend', '<div class="progress-mini">Progress <span id="kit-pct">0%</span><div class="bar"><i id="kit-bar"></i></div></div>')
    document.querySelectorAll('.nav-item[data-section]').forEach(it => it.addEventListener('click', () => goTo(+it.dataset.section)))
  }

  function refreshChrome() {
    const pct = Math.round(sectionDone.size / (MAX_SECTION + 1) * 100)
    const p = document.getElementById('kit-pct'), b = document.getElementById('kit-bar')
    if (p) p.textContent = pct + '%'
    if (b) b.style.width = pct + '%'
    document.querySelectorAll('.nav-item[data-section]').forEach(it => {
      const n = +it.dataset.section
      it.classList.toggle('done', sectionDone.has(n))
      it.classList.toggle('locked', n > unlockedUpTo)
    })
    // Sections restored from the database skip markDone(), so unlock them here too.
    sectionDone.forEach(n => {
      const next = document.getElementById('next-' + n)
      if (next) { next.removeAttribute('disabled'); next.closest('.nav-buttons')?.classList.add('req-done') }
    })
    const submit = document.getElementById('final-submit-btn')
    if (submit && !submit.textContent.includes('Submitted')) submit.disabled = sectionDone.size < MAX_SECTION + 1
  }

  function init() {
    buildNav()
    document.querySelectorAll('.mcq[data-quiz]').forEach(initQuiz)
    document.querySelectorAll('.read-check').forEach(initRead)
    document.querySelectorAll('.select-set').forEach(initSelectSet)
    document.querySelectorAll('.multi-check').forEach(initMulti)
    document.querySelectorAll('.order-list').forEach(initOrder)
    document.querySelectorAll('textarea[data-min-words]').forEach(initText)
    document.querySelectorAll('.design-check').forEach(initDesign)
    document.querySelectorAll('.flip-card[data-required]').forEach(initFlip)
    document.querySelectorAll('.reveal-set').forEach(initReveal)
    document.querySelectorAll('.checklist[data-required]').forEach(initChecklist)
    document.querySelectorAll('[data-req]').forEach(el => register(el, 'custom:' + el.dataset.req))
    for (let n = 0; n <= MAX_SECTION; n++) {
      if (!reqs[n] || reqs[n].size === 0) console.warn(`Section ${n} has no requirements; it can never be completed.`)
    }
    refreshChrome()
  }

  return { init, satisfy, refreshChrome, requirements: () => reqs }
})()

function markDone(n) {
  if (sectionDone.has(n)) return
  sectionDone.add(n)
  const next = document.getElementById('next-' + n)
  if (next) { next.removeAttribute('disabled'); next.closest('.nav-buttons')?.classList.add('req-done') }
  while (sectionDone.has(unlockedUpTo)) unlockedUpTo++
  Kit.refreshChrome()
  if (typeof saveProgress === 'function') saveProgress(n)
}

function goTo(n) {
  if (n > unlockedUpTo) {
    const item = document.querySelector('.nav-item[data-section="' + n + '"]')
    if (item) { item.classList.remove('shake'); void item.offsetWidth; item.classList.add('shake') }
    return
  }
  currentSection = n
  document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === 's' + n))
  document.querySelectorAll('.nav-item[data-section]').forEach(el => el.classList.toggle('active', +el.dataset.section === n))
  window.scrollTo(0, 0)
}

Kit.init()
