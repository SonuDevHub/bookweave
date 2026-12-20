import { createRouter, createWebHistory } from 'vue-router'
import { useAdminAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory('/admin/'),
  routes: [
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
    { path: '/forgot-password', name: 'forgot', component: () => import('@/views/ForgotPasswordView.vue') },
    {
      path: '/',
      component: () => import('@/layouts/AdminShell.vue'),
      meta: { requiresAdmin: true },
      children: [
        { path: '', name: 'dashboard', meta: { title: 'Dashboard', perm: ['dashboard', 'view'] }, component: () => import('@/views/DashboardView.vue') },
        { path: '403', name: 'forbidden', meta: { title: 'Access Denied' }, component: () => import('@/views/ForbiddenView.vue') },

        // Books (index / create / edit / view)
        { path: 'books', name: 'books', meta: { title: 'Books & Submissions', perm: ['books', 'view'] }, component: () => import('@/views/books/index.vue') },
        { path: 'books/create', name: 'books-create', meta: { title: 'Create Book', activeMenu: '/books', perm: ['books', 'create'] }, component: () => import('@/views/books/create.vue') },
        { path: 'books/edit/:id', name: 'books-edit', meta: { title: 'Edit Book', activeMenu: '/books', perm: ['books', 'edit'] }, component: () => import('@/views/books/create.vue') },
        { path: 'books/view/:id', name: 'books-view', meta: { title: 'Book Details', activeMenu: '/books', perm: ['books', 'view'] }, component: () => import('@/views/books/view.vue') },

        // Authors (index / create / edit / view)
        { path: 'authors', name: 'authors', meta: { title: 'Authors', perm: ['authors', 'view'] }, component: () => import('@/views/authors/index.vue') },
        { path: 'authors/create', name: 'authors-create', meta: { title: 'Create Author', activeMenu: '/authors', perm: ['authors', 'create'] }, component: () => import('@/views/authors/create.vue') },
        { path: 'authors/edit/:id', name: 'authors-edit', meta: { title: 'Edit Author', activeMenu: '/authors', perm: ['authors', 'edit'] }, component: () => import('@/views/authors/create.vue') },
        { path: 'authors/view/:id', name: 'authors-view', meta: { title: 'Author Details', activeMenu: '/authors', perm: ['authors', 'view'] }, component: () => import('@/views/authors/view.vue') },

        // Revenue (index / create / edit / view)
        { path: 'revenue', name: 'revenue', meta: { title: 'Revenue & Payouts', perm: ['revenue', 'view'] }, component: () => import('@/views/revenue/index.vue') },
        { path: 'revenue/create', name: 'revenue-create', meta: { title: 'Add Revenue Entry', activeMenu: '/revenue', perm: ['revenue', 'create'] }, component: () => import('@/views/revenue/create.vue') },
        { path: 'revenue/edit/:id', name: 'revenue-edit', meta: { title: 'Edit Revenue Entry', activeMenu: '/revenue', perm: ['revenue', 'edit'] }, component: () => import('@/views/revenue/create.vue') },
        { path: 'revenue/view/:id', name: 'revenue-view', meta: { title: 'Revenue Details', activeMenu: '/revenue', perm: ['revenue', 'view'] }, component: () => import('@/views/revenue/view.vue') },

        // Roles (RBAC)
        { path: 'roles', name: 'roles', meta: { title: 'Roles (RBAC)', perm: ['roles', 'view'] }, component: () => import('@/views/roles/index.vue') },
        { path: 'roles/create', name: 'roles-create', meta: { title: 'Create Role', activeMenu: '/roles', perm: ['roles', 'create'] }, component: () => import('@/views/roles/create.vue') },
        { path: 'roles/edit/:id', name: 'roles-edit', meta: { title: 'Edit Role', activeMenu: '/roles', perm: ['roles', 'edit'] }, component: () => import('@/views/roles/create.vue') },
        { path: 'roles/view/:id', name: 'roles-view', meta: { title: 'Role Details', activeMenu: '/roles', perm: ['roles', 'view'] }, component: () => import('@/views/roles/view.vue') },

        // Sub-Admins
        { path: 'subadmins', name: 'subadmins', meta: { title: 'Sub-Admins', perm: ['subadmins', 'view'] }, component: () => import('@/views/subadmins/index.vue') },
        { path: 'subadmins/create', name: 'subadmins-create', meta: { title: 'Create Sub-Admin', activeMenu: '/subadmins', perm: ['subadmins', 'create'] }, component: () => import('@/views/subadmins/create.vue') },
        { path: 'subadmins/edit/:id', name: 'subadmins-edit', meta: { title: 'Edit Sub-Admin', activeMenu: '/subadmins', perm: ['subadmins', 'edit'] }, component: () => import('@/views/subadmins/create.vue') },
        { path: 'subadmins/view/:id', name: 'subadmins-view', meta: { title: 'Sub-Admin Details', activeMenu: '/subadmins', perm: ['subadmins', 'view'] }, component: () => import('@/views/subadmins/view.vue') },

        // Orders, Enquiries, Users, Reviews, Newsletter, Settings, Audit, Profile
        { path: 'orders', name: 'orders', meta: { title: 'Orders & Invoices', perm: ['orders', 'view'] }, component: () => import('@/views/orders/index.vue') },
        { path: 'orders/view/:id', name: 'orders-view', meta: { title: 'Order Details', activeMenu: '/orders', perm: ['orders', 'view'] }, component: () => import('@/views/orders/view.vue') },
        { path: 'enquiries', name: 'enquiries', meta: { title: 'Enquiries', perm: ['enquiries', 'view'] }, component: () => import('@/views/enquiries/index.vue') },
        { path: 'enquiries/view/:id', name: 'enquiries-view', meta: { title: 'Enquiry Details', activeMenu: '/enquiries', perm: ['enquiries', 'view'] }, component: () => import('@/views/enquiries/view.vue') },
        { path: 'users', name: 'users', meta: { title: 'Users', perm: ['users', 'view'] }, component: () => import('@/views/users/index.vue') },
        { path: 'users/create', name: 'users-create', meta: { title: 'Create User', activeMenu: '/users', perm: ['users', 'create'] }, component: () => import('@/views/users/create.vue') },
        { path: 'users/edit/:id', name: 'users-edit', meta: { title: 'Edit User', activeMenu: '/users', perm: ['users', 'edit'] }, component: () => import('@/views/users/create.vue') },
        { path: 'users/view/:id', name: 'users-view', meta: { title: 'User Details', activeMenu: '/users', perm: ['users', 'view'] }, component: () => import('@/views/users/view.vue') },
        { path: 'reviews', name: 'reviews', meta: { title: 'Reviews Moderation', perm: ['reviews', 'view'] }, component: () => import('@/views/ReviewsView.vue') },
        { path: 'reviews/view/:id', name: 'reviews-view', meta: { title: 'Review Details', activeMenu: '/reviews', perm: ['reviews', 'view'] }, component: () => import('@/views/reviews/view.vue') },
        { path: 'newsletter', name: 'newsletter', meta: { title: 'Newsletter Subscribers', perm: ['newsletter', 'view'] }, component: () => import('@/views/newsletter/index.vue') },
        { path: 'settings', name: 'settings', meta: { title: 'Platform Settings', perm: ['settings', 'view'] }, component: () => import('@/views/SettingsView.vue') },
        { path: 'audit-logs', name: 'audit-logs', meta: { title: 'Audit Logs', perm: ['audit_logs', 'view'] }, component: () => import('@/views/AuditLogsView.vue') },
        { path: 'profile', name: 'profile', meta: { title: 'My Profile' }, component: () => import('@/views/ProfileView.vue') },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAdminAuthStore()
  if (!auth.initialized) await auth.fetchMe()

  if (to.meta.requiresAdmin && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if ((to.name === 'login' || to.name === 'forgot') && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }
  const perm = to.meta.perm as [string, string] | undefined
  if (perm && auth.isAuthenticated && !auth.can(perm[0], perm[1])) {
    return { name: 'forbidden' }
  }
  return true
})

export default router
