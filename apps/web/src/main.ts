import { createApp } from 'vue'
import { createWebHistory } from 'vue-router'
import './styles/main.css'
import App from './App.vue'
import { followSettings } from './lib/appearance'
import { reloadSchedule } from './lib/card-schedule'
import { followClock } from './lib/clock'
import { reloadStudy } from './lib/daily-goal'
import { baseOf, language } from './lib/language'
import { followNavigation } from './lib/navigation'
import { saveForOffline } from './lib/offline'
import { reloadResults } from './lib/practice-results'
import { reloadProgress } from './lib/progress'
import { reloadSettings } from './lib/settings'
import { load } from './lib/storage'
import { followStudyTime } from './lib/study-time'
import { createAppRouter } from './router'

// Someone who chose Albanian opens the plain address, for example from the home screen.
if (location.pathname === baseOf('en') && load('language') === 'sq') location.replace(baseOf('sq') + location.search + location.hash)
// Without a connection every address gets the same HTML file, which says English.
document.documentElement.lang = language

const router = createAppRouter(createWebHistory(baseOf(language)), followNavigation)
followSettings()

function reloadAll() {
  reloadProgress()
  reloadResults()
  reloadSchedule()
  reloadSettings()
  reloadStudy()
}
// Another tab has saved something. The tab that saved it doesn't get this event itself.
window.addEventListener('storage', reloadAll)
// The Back button can bring back a page from memory, which has missed those events.
window.addEventListener('pageshow', reloadAll)

// The Albanian list of books is a file of its own. It has to be there before the pages ask for it:
// see language.ts. The English one is part of books.ts, so nobody has to wait for it.
if (language !== 'en') await import('./lib/books')

createApp(App).use(router).mount('#app')
followClock()
followStudyTime(router)
saveForOffline()
