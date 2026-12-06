// ─── Supabase client — shared across all pages ───────────────────────────────
const SUPABASE_URL = 'https://jfjegonhtmmuublikxpk.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpmamVnb25odG1tdXVibGlreHBrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTExMTAxMDEsImV4cCI6MjEwNjY4NjEwMX0.1xEklI15Df1nRSgc9JmIz7dytqS2uWB_hV9ec2PFofM'
const { createClient } = supabase
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Escape text before putting it into innerHTML. Use it for anything a user typed
// or anything read from the database, so names like "<b>" show as text instead of HTML.
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// ─── Auth helpers — shared across all pages ──────────────────────────────────
// The site root, worked out from where this file is served (…/js/client.js → …/),
// so the helpers work from top-level pages and from prelabs/ and quizzes/ alike.
const SITE_ROOT = new URL('..', document.currentScript.src)
const sitePath = page => new URL(page, SITE_ROOT).href

// Returns the signed-in session, or sends the visitor to the sign-in page and returns null.
async function requireSession() {
  const { data: { session } } = await db.auth.getSession()
  if (!session) { window.location.href = sitePath('index.html'); return null }
  return session
}

// Like requireSession, but also sends non-instructors to their dashboard.
// This only controls what the page shows; the database's RLS policies are what
// actually keep student data private (see supabase/README.md).
async function requireInstructor() {
  const session = await requireSession()
  if (!session) return null
  let profile = null
  for (let i = 0; i < 3 && !profile; i++) { // retry: the profile row can lag right after sign-up
    if (i) await new Promise(r => setTimeout(r, 500))
    const { data } = await db.from('profiles').select('role').eq('id', session.user.id).single()
    profile = data
  }
  if (!profile) { alert('Could not load your profile. Try refreshing the page.'); return null }
  if (profile.role !== 'instructor') { window.location.href = sitePath('dashboard.html'); return null }
  return session
}

async function logout() {
  await db.auth.signOut()
  window.location.href = sitePath('index.html')
}
