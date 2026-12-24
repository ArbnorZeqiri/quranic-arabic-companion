import { createApp } from 'vue'
import { createWebHistory } from 'vue-router'
import './styles/main.css'
import App from './App.vue'
import { followSettings } from './lib/appearance'
import { reloadSchedule } from './lib/card-schedule'
import { followClock } from './lib/clock'
import { reloadStudy } from './lib/daily-goal'
import { followNavigation } from './lib/navigation'
import { saveForOffline } from './lib/offline'
import { reloadResults } from './lib/practice-results'
import { reloadProgress } from './lib/progress'
import { reloadSettings } from './lib/settings'
import { followStudyTime } from './lib/study-time'
import { createAppRouter } from './router'

const router = createAppRouter(createWebHistory(import.meta.env.BASE_URL), followNavigation)
followSettings()

// Another tab has saved something. The tab that saved it doesn't get this event itself.
window.addEventListener('storage', () => {
  reloadProgress()
  reloadResults()
  reloadSchedule()
  reloadSettings()
  reloadStudy()
})

createApp(App).use(router).mount('#app')
followClock()
followStudyTime(router)
saveForOffline()
