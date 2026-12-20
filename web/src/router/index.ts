import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory('/'),
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition || { top: 0 }
  },
  routes: [
    { path: '/', name: 'home', component: () => import('@/modules/home/HomeView.vue') },
    { path: '/books', name: 'books', component: () => import('@/modules/books/BooksView.vue') },
    { path: '/books/:slug', name: 'book-detail', component: () => import('@/modules/books/BookDetailView.vue') },
    { path: '/authors', name: 'authors', component: () => import('@/modules/authors/AuthorsView.vue') },
    { path: '/authors/:slug', name: 'author-detail', component: () => import('@/modules/authors/AuthorDetailView.vue') },
    { path: '/services', name: 'services', component: () => import('@/modules/services/ServicesView.vue') },
    { path: '/about', name: 'about', component: () => import('@/modules/about/AboutView.vue') },
    { path: '/contact', name: 'contact', component: () => import('@/modules/contact/ContactView.vue') },
    { path: '/wishlist', name: 'wishlist', component: () => import('@/modules/library/WishlistView.vue') },

    // Legal & policy pages
    { path: '/privacy-policy', name: 'privacy-policy', component: () => import('@/modules/legal/LegalView.vue'), props: { doc: 'privacy' } },
    { path: '/terms', name: 'terms', component: () => import('@/modules/legal/LegalView.vue'), props: { doc: 'terms' } },
    { path: '/refund-policy', name: 'refund-policy', component: () => import('@/modules/legal/LegalView.vue'), props: { doc: 'refund' } },
    { path: '/royalty-policy', name: 'royalty-policy', component: () => import('@/modules/legal/LegalView.vue'), props: { doc: 'royalty' } },

    { path: '/login', name: 'login', component: () => import('@/modules/auth/AuthView.vue'), props: { mode: 'login' } },
    { path: '/register', name: 'register', component: () => import('@/modules/auth/AuthView.vue'), props: { mode: 'register' } },
    { path: '/forgot-password', name: 'forgot-password', component: () => import('@/modules/auth/AuthView.vue'), props: { mode: 'forgot' } },

    {
      path: '/profile',
      name: 'profile',
      meta: { requiresAuth: true },
      component: () => import('@/modules/profile/ProfileView.vue'),
    },
    {
      path: '/library',
      name: 'library',
      meta: { requiresAuth: true },
      component: () => import('@/modules/library/LibraryView.vue'),
    },
    {
      path: '/checkout/:slug',
      name: 'checkout',
      meta: { requiresAuth: true },
      component: () => import('@/modules/checkout/CheckoutView.vue'),
    },
    {
      path: '/read/:slug',
      name: 'reader',
      meta: { hideChrome: true },
      component: () => import('@/modules/reader/ReaderView.vue'),
    },
    {
      path: '/author',
      name: 'author-studio',
      meta: { requiresAuth: true },
      component: () => import('@/modules/author-studio/AuthorStudioView.vue'),
    },
    {
      path: '/author/publish',
      name: 'author-publish',
      meta: { requiresAuth: true },
      component: () => import('@/modules/author-studio/PublishWizardView.vue'),
    },
    { path: '/author/books', redirect: '/author' },
    { path: '/author/revenue', redirect: '/author?tab=revenue' },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/modules/home/NotFoundView.vue'),
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.initialized) {
    await auth.fetchMe()
  }
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  return true
})

export default router
