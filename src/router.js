import { createRouter, createWebHashHistory } from 'vue-router'
import SpindleView from './views/SpindleView.vue'
import LogView from './views/LogView.vue'
import CompassView from './views/CompassView.vue'
import AvenuesView from './views/AvenuesView.vue'
import SupportView from './views/SupportView.vue'
import AboutView from './views/AboutView.vue'
import NotFoundView from './views/NotFoundView.vue'

// Hash history works on GitHub Pages without server-side rewrites.
export const routes = [
  { path: '/', component: SpindleView, meta: { title: 'spindle.title' } },
  { path: '/log', component: LogView, meta: { title: 'log.title' } },
  { path: '/compass', component: CompassView, meta: { title: 'compass.title' } },
  { path: '/avenues', component: AvenuesView, meta: { title: 'avenues.title' } },
  { path: '/support', component: SupportView, meta: { title: 'support.title' } },
  { path: '/about', component: AboutView, meta: { title: 'about.title' } },
  { path: '/:pathMatch(.*)*', component: NotFoundView, meta: { title: 'notFound.title' } },
]

export function createAppRouter() {
  return createRouter({
    history: createWebHashHistory(),
    routes,
    scrollBehavior: () => ({ top: 0 }),
  })
}
