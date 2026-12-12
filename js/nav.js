// ─── nav.js — the top navigation bar on student pages ────────────────────────
// A page adds <nav class="site-nav" data-page="dashboard"></nav> and loads this
// file with `defer` after js/client.js. data-page is the NAV_LINKS key to highlight.

const NAV_LINKS = [
  { key: 'dashboard', href: 'dashboard.html', label: 'Dashboard' },
  { key: 'prelabs', href: 'prelabs.html', label: 'Prelabs' },
  { key: 'labs', href: 'labs.html', label: 'Labs' },
  { key: 'leaderboard', href: 'leaderboard.html', label: 'Leaderboard' },
]

function renderSiteNav() {
  const nav = document.querySelector('nav.site-nav')
  if (!nav) return
  const links = NAV_LINKS.map(l => {
    const current = l.key === nav.dataset.page ? ' aria-current="page"' : ''
    return `<a class="nav-link" href="${sitePath(l.href)}"${current}>${l.label}</a>`
  }).join('')

  nav.innerHTML = `
    <a class="nav-logo" href="${sitePath('dashboard.html')}">GenAI <span>SkillBuilding</span></a>
    <div class="nav-links">${links}</div>
    <div class="nav-right">
      <span class="nav-email"></span>
      <button class="logout" type="button">Log out</button>
    </div>`
  nav.querySelector('.logout').addEventListener('click', logout)

  db.auth.getSession().then(({ data: { session } }) => {
    if (session) nav.querySelector('.nav-email').textContent = session.user.email
  })
}

renderSiteNav()
