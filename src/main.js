/**
 * Punto de entrada.
 * Pinia debe registrarse antes que el Router porque los guards de navegación usan stores.
 */
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

createApp(App)
  .use(createPinia())
  .use(router)
  .mount('#app')
