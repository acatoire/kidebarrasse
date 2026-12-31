import { watch } from 'vue'
import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'

import { adult, nextPage, restore, session } from '@/session'
import HomeView from '@/views/HomeView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Who may open the page; anyone when left out. The others are sent where they have to go on. */
    needs?: 'family' | 'real-family' | 'adult'
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/parent',
      name: 'parent',
      component: () => import('@/views/ParentView.vue'),
      meta: { needs: 'family' },
    },
    {
      path: '/tableau-de-bord',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
      meta: { needs: 'family' },
    },
    {
      path: '/inviter',
      name: 'invite',
      component: () => import('@/views/InviteView.vue'),
      meta: { needs: 'real-family' },
    },
    {
      path: '/familles/nouvelle',
      name: 'new-family',
      component: () => import('@/views/NewFamilyView.vue'),
      meta: { needs: 'adult' },
    },
    {
      path: '/rejoindre/:token',
      name: 'join',
      component: () => import('@/views/JoinView.vue'),
      props: true,
    },
    { path: '/:unknown(.*)*', redirect: '/' },
  ],
})

const allowed = {
  family: () => session.value !== null,
  'real-family': () => session.value?.demo === false,
  adult: () => adult.value !== null,
}

/** Whether this page is for this person, now. The home page is for those who have nowhere to go on. */
function isOpen({ name, meta }: RouteLocationNormalized): boolean {
  if (name === 'home') return nextPage.value === 'home'
  return meta.needs ? allowed[meta.needs]() : true
}

router.beforeEach(async (to) => {
  await restore()
  if (!isOpen(to)) return { name: nextPage.value }
})

// Someone signs in or out, starts or leaves the trial: they go on from there
watch(nextPage, (page) => {
  if (!isOpen(router.currentRoute.value)) void router.replace({ name: page })
})

export default router
