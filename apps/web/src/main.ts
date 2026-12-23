import { createApp } from 'vue'
import { createWebHistory } from 'vue-router'
import './styles/main.css'
import App from './App.vue'
import { followNavigation } from './lib/navigation'
import { createAppRouter } from './router'

const router = createAppRouter(createWebHistory(import.meta.env.BASE_URL))
followNavigation(router)

createApp(App).use(router).mount('#app')
