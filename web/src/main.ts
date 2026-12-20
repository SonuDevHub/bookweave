import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'element-plus/dist/index.css'
import './styles/tokens.scss'
import './styles/element-theme.scss'
import './styles/motion.scss'
import './styles/main.scss'

import App from './App.vue'
import router from './router'
import { i18n } from './i18n'
import { useAppStore } from './stores/app'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(i18n)
app.use(router)

useAppStore().loadPublicConfig()

app.mount('#app')
