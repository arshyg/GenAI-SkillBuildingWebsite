// ─── nav.js — the top navigation bar on student pages ────────────────────────
// A page adds <nav class="site-nav" data-page="dashboard"></nav> and loads this
// file with `defer` after js/client.js. data-page is the NAV_LINKS key to highlight.
// Links marked instructorOnly appear only for instructors. Hiding a link is not
// security: the database's RLS policies are what keep student data private.

const NAV_LINKS = [
  { key: 'dashboard', href: 'dashboard.html', label: 'Dashboard' },
  { key: 'prelabs', href: 'prelabs.html', label: 'Prelabs' },
  { key: 'labs', href: 'labs.html', label: 'Labs' },
  { key: 'leaderboard', href: 'leaderboard.html', label: 'Leaderboard' },
  { key: 'grades', href: 'instructor.html', label: 'Grades', instructorOnly: true },
]

// The signed-in user's role, remembered for this browser tab so the Grades link
// shows straight away on every page after the first.
const ROLE_KEY = 'genai-role'

function renderSiteNav() {
  const nav = document.querySelector('nav.site-nav')
  if (!nav) return
  const links = NAV_LINKS.map(l => {
    const current = l.key === nav.dataset.page ? ' aria-current="page"' : ''
    const hidden = l.instructorOnly ? ' data-instructor hidden' : ''
    return `<a class="nav-link" href="${sitePath(l.href)}"${current}${hidden}>${l.label}</a>`
  }).join('')

  nav.innerHTML = `
    <a class="nav-logo" href="${sitePath('dashboard.html')}">GenAI <span>SkillBuilding</span><span class="nav-badge" data-instructor hidden>Instructor</span></a>
    <div class="nav-links">${links}</div>
    <div class="nav-right">
      <span class="nav-email"></span>
      <button class="logout" type="button">Log out</button>
    </div>`
  nav.querySelector('.logout').addEventListener('click', () => {
    sessionStorage.removeItem(ROLE_KEY)
    logout()
  })

  const showInstructorLinks = role => {
    nav.querySelectorAll('[data-instructor]').forEach(el => { el.hidden = role !== 'instructor' })
  }
  const cached = JSON.parse(sessionStorage.getItem(ROLE_KEY) || 'null')

  db.auth.getSession().then(async ({ data: { session } }) => {
    if (!session) return
    nav.querySelector('.nav-email').textContent = session.user.email
    if (cached?.userId === session.user.id) { showInstructorLinks(cached.role); return }
    const { data } = await db.from('profiles').select('role').eq('id', session.user.id).single()
    if (!data) return
    sessionStorage.setItem(ROLE_KEY, JSON.stringify({ userId: session.user.id, role: data.role }))
    showInstructorLinks(data.role)
  })
}

renderSiteNav()
