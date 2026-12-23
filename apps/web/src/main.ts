import { createApp } from 'vue'
import { createWebHistory } from 'vue-router'
import './styles/main.css'
import App from './App.vue'
import { followNavigation } from './lib/navigation'
import { reloadProgress } from './lib/progress'
import { createAppRouter } from './router'

const router = createAppRouter(createWebHistory(import.meta.env.BASE_URL))
followNavigation(router)

// Another tab has saved something. The tab that saved it doesn't get this event itself.
window.addEventListener('storage', reloadProgress)

createApp(App).use(router).mount('#app')
