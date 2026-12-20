<template>
  <div class="bw-admin">
    <aside class="bw-sidebar">
      <div class="bw-sidebar__brand">
        <img :src="logo" alt="BookWeave" />
        <span class="bw-sidebar__pill">ADMIN</span>
      </div>

      <nav class="bw-sidebar__nav">
        <template v-for="group in visibleGroups" :key="group.label">
          <p class="bw-sidebar__group-label">{{ group.label }}</p>
          <RouterLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="bw-sidebar__link"
            :class="{ 'is-active': isNavActive(item.to) }"
          >
            <component :is="item.icon" :size="17" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </template>
      </nav>

      <div class="bw-sidebar__foot">
        <a href="/" target="_blank" rel="noopener" class="bw-sidebar__ext">
          Open Live Website <ExternalLink :size="13" />
        </a>
      </div>
    </aside>

    <div class="bw-admin__main">
      <header class="bw-topbar">
        <button type="button" class="bw-mobile-btn" aria-label="Open menu" @click="mobileOpen = true">
          <Menu :size="20" />
        </button>

        <div class="bw-topbar__role">
          <ShieldCheck :size="14" />
          <span>{{ auth.admin?.roleName || 'Admin' }}</span>
        </div>

        <div style="flex: 1" />

        <el-dropdown trigger="click" placement="bottom-end">
          <button type="button" class="bw-admin-user">
            <AppAvatar
              :name="auth.admin?.name || 'Admin'"
              :src="auth.admin?.profileImage?.url || ''"
              :color="auth.admin?.avatarColor"
              size="sm"
            />
            <span class="bw-admin-user__name">{{ auth.admin?.name || 'Admin' }}</span>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="router.push('/profile')">
                <UserRound :size="14" style="margin-right: 8px" /> My Profile
              </el-dropdown-item>
              <el-dropdown-item divided @click="signOut">
                <LogOut :size="14" style="margin-right: 8px" /> Sign out
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </header>

      <main class="bw-admin__content">
        <RouterView />
      </main>
    </div>

    <el-drawer v-model="mobileOpen" direction="ltr" size="270px" title="BookWeave Admin">
      <nav class="bw-sidebar__nav">
        <template v-for="group in visibleGroups" :key="group.label">
          <p class="bw-sidebar__group-label">{{ group.label }}</p>
          <RouterLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="bw-sidebar__link"
            :class="{ 'is-active': isNavActive(item.to) }"
            @click="mobileOpen = false"
          >
            <component :is="item.icon" :size="17" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </template>
      </nav>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  BookOpen,
  ClipboardList,
  ExternalLink,
  History,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  UserCog,
  UserRound,
  Users,
} from 'lucide-vue-next'
import logo from '@/assets/bookweave-logo.png'
import { useAdminAuthStore } from '@/stores/auth'
import AppAvatar from '@/components/Avatar/index.vue'

const auth = useAdminAuthStore()
const route = useRoute()
const router = useRouter()
const mobileOpen = ref(false)

const navGroups = [
  {
    label: 'Publishing',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, perm: 'dashboard' },
      { label: 'Books & Submissions', to: '/books', icon: BookOpen, perm: 'books' },
      { label: 'Authors', to: '/authors', icon: Users, perm: 'authors' },
      { label: 'Enquiries', to: '/enquiries', icon: MessageSquare, perm: 'enquiries' },
      { label: 'Reviews', to: '/reviews', icon: Star, perm: 'reviews' },
    ],
  },
  {
    label: 'Commerce & Users',
    items: [
      { label: 'Revenue & Payouts', to: '/revenue', icon: IndianRupee, perm: 'revenue' },
      { label: 'Orders & Invoices', to: '/orders', icon: ClipboardList, perm: 'orders' },
      { label: 'Users', to: '/users', icon: UserRound, perm: 'users' },
      { label: 'Newsletter', to: '/newsletter', icon: Mail, perm: 'newsletter' },
    ],
  },
  {
    label: 'Access & System',
    items: [
      { label: 'Roles (RBAC)', to: '/roles', icon: Shield, perm: 'roles' },
      { label: 'Sub-Admins', to: '/subadmins', icon: UserCog, perm: 'subadmins' },
      { label: 'Settings', to: '/settings', icon: Settings, perm: 'settings' },
      { label: 'Audit Logs', to: '/audit-logs', icon: History, perm: 'audit_logs' },
    ],
  },
]

const visibleGroups = computed(() =>
  navGroups
    .map((g) => ({ ...g, items: g.items.filter((it) => auth.can(it.perm, 'view')) }))
    .filter((g) => g.items.length > 0)
)

function isNavActive(to: string) {
  if (to === '/') return route.path === '/'
  const activeMenu = route.meta.activeMenu as string | undefined
  if (activeMenu === to) return true
  return route.path === to || route.path.startsWith(`${to}/`)
}

async function signOut() {
  await auth.logout()
  router.replace('/login')
}
</script>

<style scoped lang="scss">
.bw-admin {
  min-height: 100vh;
  display: flex;
}

.bw-sidebar {
  width: 248px;
  flex-shrink: 0;
  background: #fff;
  border-right: 1px solid var(--bw-border);
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100vh;
}

.bw-sidebar__brand {
  height: 64px;
  padding: 0 18px;
  border-bottom: 1px solid var(--bw-border-light);
  display: flex;
  align-items: center;
  justify-content: space-between;

  img { height: 28px; width: auto; }
}

.bw-sidebar__pill {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.1em;
  padding: 3px 7px;
  border-radius: 5px;
  background: var(--bw-cream);
  color: var(--bw-primary);
}

.bw-sidebar__nav {
  flex: 1;
  padding: 12px 10px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bw-sidebar__group-label {
  margin: 14px 10px 6px;
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #8b958e;

  &:first-child { margin-top: 4px; }
}

.bw-sidebar__link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 8px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--bw-muted);
  transition: background 0.14s ease, color 0.14s ease;

  &:hover {
    background: var(--bw-cream-subtle);
    color: var(--bw-ink);
  }

  &.is-active {
    background: var(--bw-primary);
    color: #fff;
    box-shadow: 0 1px 3px rgba(94, 127, 73, 0.25);
  }
}

.bw-sidebar__foot {
  padding: 14px 18px;
  border-top: 1px solid var(--bw-border-light);
}

.bw-sidebar__ext {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--bw-primary);
}

.bw-admin__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.bw-topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 64px;
  padding: 0 24px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--bw-border-light);
  display: flex;
  align-items: center;
  gap: 12px;
}

.bw-topbar__role {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bw-primary-soft);
  color: var(--bw-primary);
  font-size: 12px;
  font-weight: 600;
}

.bw-mobile-btn {
  display: none;
  background: transparent;
  border: 0;
  padding: 6px;
  cursor: pointer;
}

.bw-admin-user {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: 999px;
  padding: 3px 14px 3px 3px;
  font-size: 13px;
  font-weight: 600;
  color: var(--bw-ink);
  cursor: pointer;
}

.bw-admin__content {
  padding: 20px 24px 36px;
  width: 100%;
}

@media (max-width: 960px) {
  .bw-sidebar { display: none; }
  .bw-mobile-btn { display: grid; place-items: center; }
  .bw-admin__content { padding: 16px; }
}
</style>
