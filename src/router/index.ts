import { createRouter, createWebHistory } from 'vue-router'

import HomeView from '@/views/HomeView.vue'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/parent', name: 'parent', component: () => import('@/views/ParentView.vue') },
    {
      path: '/tableau-de-bord',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
    },
    { path: '/:unknown(.*)*', redirect: '/' },
  ],
})
