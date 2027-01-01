import { watch } from 'vue'
import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router'

import {
  adult,
  forChildren,
  isIn,
  nextPage,
  openFamily,
  restore,
  session,
  startDemo,
} from '@/session'
import HomeView from '@/views/HomeView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /**
     * Who may open the page; anyone when left out. The others are sent where they have to go on.
     * - family: whoever looks at one, children included
     * - parent: an adult, or someone trying the made-up family, unless the phone is lent to a child
     * - owner: an adult signed in, in a real family
     * - adult: someone signed in
     */
    needs?: 'family' | 'parent' | 'owner' | 'adult'
    /** What the tab of the browser says, and what is said aloud when the page opens. */
    title?: string
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // A page opens at its top, and going back finds the place one left
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      // A link to send to anyone: it opens the made-up family at once, without an account
      path: '/essai',
      name: 'trial',
      component: HomeView,
      beforeEnter: async () => {
        // Not from a tablet of the house, nor from a phone lent to a child
        if (!forChildren.value) await startDemo()
        return { name: nextPage.value }
      },
    },
    {
      path: '/tableau-de-bord',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
      meta: { title: 'Écran commun', needs: 'family' },
    },
    {
      path: '/cagnotte',
      name: 'pot',
      component: () => import('@/views/PotView.vue'),
      meta: { title: 'La cagnotte', needs: 'family' },
    },
    {
      path: '/enfant/:childId',
      name: 'child',
      component: () => import('@/views/ChildView.vue'),
      props: true,
      meta: { title: "Page d'un enfant", needs: 'family' },
    },
    {
      path: '/enfant/:childId/simulateur',
      name: 'simulator',
      component: () => import('@/views/SimulatorView.vue'),
      props: true,
      meta: { title: 'Le simulateur', needs: 'family' },
    },
    {
      path: '/parent',
      name: 'parent',
      component: () => import('@/views/ParentView.vue'),
      meta: { title: 'Parent', needs: 'parent' },
    },
    {
      path: '/banque',
      name: 'bank',
      component: () => import('@/views/BankView.vue'),
      meta: { title: 'Banque', needs: 'parent' },
    },
    {
      path: '/catalogue',
      name: 'catalogue',
      component: () => import('@/views/CatalogueView.vue'),
      meta: { title: 'Catalogue', needs: 'parent' },
    },
    {
      path: '/catalogue/prix',
      name: 'prices',
      component: () => import('@/views/PricesView.vue'),
      meta: { title: 'Les prix', needs: 'parent' },
    },
    {
      path: '/reglages',
      name: 'settings',
      component: () => import('@/views/SettingsView.vue'),
      meta: { title: 'Réglages', needs: 'parent' },
    },
    {
      path: '/familles/nouvelle',
      name: 'new-family',
      component: () => import('@/views/NewFamilyView.vue'),
      meta: { title: 'Nouvelle famille', needs: 'adult' },
    },
    {
      path: '/rejoindre/:familyId/:token',
      name: 'join',
      component: () => import('@/views/JoinView.vue'),
      props: true,
      meta: { title: 'Rejoindre une famille' },
    },
    {
      path: '/appareil',
      name: 'device',
      component: () => import('@/views/DeviceView.vue'),
      meta: { title: 'Cet appareil' },
    },
    {
      path: '/relier/:deviceId',
      name: 'link-device',
      component: () => import('@/views/LinkDeviceView.vue'),
      props: true,
      meta: { title: 'Relier un appareil', needs: 'owner' },
    },
    {
      path: '/infos',
      name: 'about',
      component: () => import('@/views/AboutView.vue'),
      meta: { title: 'Comment ça marche ?' },
    },
    {
      path: '/notifications',
      name: 'notification-help',
      component: () => import('@/views/NotificationHelpView.vue'),
      meta: { title: 'Être prévenu' },
    },
    {
      path: '/confidentialite',
      name: 'privacy',
      component: () => import('@/views/PrivacyView.vue'),
      meta: { title: 'Confidentialité' },
    },
    { path: '/un-instant', name: 'leaving', component: () => import('@/views/LeavingView.vue') },
    { path: '/:unknown(.*)*', redirect: '/' },
  ],
})

const allowed = {
  family: () => session.value !== null,
  parent: () => session.value !== null && !forChildren.value,
  owner: () => session.value?.demo === false && !forChildren.value,
  adult: () => adult.value !== null && !forChildren.value,
}

/** Whether this page is for this person, now. The home page is for those who have nowhere to go on. */
function isOpen({ name, meta }: RouteLocationNormalized): boolean {
  if (name === 'home' || name === 'leaving') return nextPage.value === name
  // Preparing a device signs it in on its own: not on the phone of an adult
  if (name === 'device') return adult.value === null && !session.value?.demo
  return meta.needs ? allowed[meta.needs]() : true
}

router.beforeEach(async (to) => {
  await restore()
  // From a notification, which may be about another family than the last one
  const { famille, ...query } = to.query
  if (typeof famille === 'string') {
    if (!forChildren.value && isIn(famille)) await openFamily(famille)
    return { path: to.path, query, replace: true }
  }
  if (!isOpen(to)) return { name: nextPage.value }
})

router.afterEach(({ meta }) => {
  document.title = meta.title ? `${meta.title} · Kidébarrasse` : 'Kidébarrasse'
})

// Someone signs in or out, a device is linked, the trial starts or stops: they go on from there
watch(nextPage, (page) => {
  const here = router.currentRoute.value
  const linked = here.name === 'device' && page === 'dashboard'
  if (linked || !isOpen(here)) void router.replace({ name: page })
})

export default router
