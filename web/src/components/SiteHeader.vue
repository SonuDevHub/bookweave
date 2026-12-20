<template>
  <header class="bw-header" :class="{ 'is-scrolled': scrolled }">
    <div class="bw-container bw-header__inner">
      <RouterLink to="/" class="bw-header__brand" aria-label="BookWeave home">
        <img :src="logo" alt="BookWeave" class="bw-header__logo" />
      </RouterLink>

      <nav class="bw-header__nav" aria-label="Primary navigation">
        <RouterLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="bw-header__link"
          exact-active-class="is-active"
          active-class="is-active"
        >
          {{ t(link.key) }}
        </RouterLink>
      </nav>

      <div class="bw-header__actions">
        <button
          type="button"
          class="bw-icon-btn"
          aria-label="Search books"
          title="Search books"
          @click="openSearch"
        >
          <Search :size="18" />
        </button>

        <!-- Custom Locale & Currency Popover -->
        <div ref="prefsRef" class="bw-popover-wrap bw-header__desktop-only">
          <button
            type="button"
            class="bw-prefs-btn"
            :aria-expanded="prefsOpen"
            @click="prefsOpen = !prefsOpen"
          >
            <Globe :size="15" />
            <span>{{ appStore.locale.toUpperCase() }}</span>
            <span class="bw-prefs-sep">·</span>
            <span>{{ appStore.currency }}</span>
            <ChevronDown :size="13" />
          </button>

          <Transition name="bw-pop">
            <div v-if="prefsOpen" class="bw-popover-panel">
              <div class="bw-popover-section">
                <div class="bw-popover-label">Language</div>
                <div class="bw-chip-row">
                  <button
                    v-for="loc in locales"
                    :key="loc.value"
                    type="button"
                    class="bw-chip"
                    :class="{ 'is-active': appStore.locale === loc.value }"
                    @click="appStore.setLocale(loc.value)"
                  >
                    {{ loc.label }}
                  </button>
                </div>
              </div>
              <div class="bw-popover-section">
                <div class="bw-popover-label">Currency</div>
                <div class="bw-chip-row">
                  <button
                    v-for="cur in currencies"
                    :key="cur.value"
                    type="button"
                    class="bw-chip"
                    :class="{ 'is-active': appStore.currency === cur.value }"
                    @click="appStore.setCurrency(cur.value)"
                  >
                    {{ cur.label }}
                  </button>
                </div>
              </div>
            </div>
          </Transition>
        </div>

        <RouterLink to="/wishlist" class="bw-icon-btn" :aria-label="t('nav.wishlist')" :title="t('nav.wishlist')">
          <Heart :size="18" />
          <span v-if="wishlist.count > 0" class="bw-icon-btn__count bw-tabular">
            {{ wishlist.count }}
          </span>
        </RouterLink>

        <!-- Account Menu -->
        <div v-if="auth.isAuthenticated" ref="accountRef" class="bw-popover-wrap bw-header__desktop-only">
          <button
            type="button"
            class="bw-account-btn"
            :aria-expanded="accountOpen"
            @click="accountOpen = !accountOpen"
          >
            <BwAvatar
              :name="auth.user?.name || 'R'"
              :src="auth.user?.profileImage?.url"
              :color="auth.user?.avatarColor"
              size="xs"
            />
            <span class="bw-account-btn__name">{{ firstName }}</span>
            <ChevronDown :size="14" />
          </button>

          <Transition name="bw-pop">
            <div v-if="accountOpen" class="bw-popover-panel bw-account-menu">
              <div class="bw-account-menu__head">
                <BwAvatar
                  :name="auth.user?.name || 'R'"
                  :src="auth.user?.profileImage?.url"
                  :color="auth.user?.avatarColor"
                  size="sm"
                />
                <div class="bw-account-menu__meta">
                  <strong>{{ auth.user?.name }}</strong>
                  <span>{{ auth.user?.email }}</span>
                </div>
              </div>
              <div class="bw-menu-divider" />
              <RouterLink to="/profile" class="bw-menu-item" @click="accountOpen = false">
                <UserRound :size="15" /> My Profile
              </RouterLink>
              <RouterLink to="/library" class="bw-menu-item" @click="accountOpen = false">
                <BookMarked :size="15" /> {{ t('nav.library') }}
              </RouterLink>
              <RouterLink to="/author" class="bw-menu-item" @click="accountOpen = false">
                <Feather :size="15" /> {{ t('nav.authorStudio') }}
              </RouterLink>
              <div class="bw-menu-divider" />
              <button type="button" class="bw-menu-item is-danger" @click="handleSignOut">
                <LogOut :size="15" /> {{ t('nav.signOut') }}
              </button>
            </div>
          </Transition>
        </div>

        <RouterLink v-else to="/login" class="bw-header__signin bw-header__desktop-only">
          {{ t('nav.signIn') }}
        </RouterLink>

        <BwButton :to="auth.isAuthenticated && auth.isAuthor ? '/author/publish' : '/contact'" variant="primary" size="sm" class="bw-header__cta bw-header__desktop-only">
          {{ t('nav.publish') }}
        </BwButton>

        <button
          type="button"
          class="bw-header__menu-btn"
          :aria-label="drawerOpen ? 'Close menu' : 'Open menu'"
          @click="drawerOpen = !drawerOpen"
        >
          <X v-if="drawerOpen" :size="22" />
          <Menu v-else :size="22" />
        </button>
      </div>
    </div>

    <!-- Mobile Navigation Drawer -->
    <Transition name="bw-fade">
      <div v-if="drawerOpen" class="bw-drawer-backdrop" @mousedown.self="drawerOpen = false">
        <aside class="bw-drawer">
          <div class="bw-drawer__head">
            <img :src="logo" alt="BookWeave" style="height: 28px; width: auto" />
            <button type="button" class="bw-icon-btn" aria-label="Close menu" @click="drawerOpen = false">
              <X :size="20" />
            </button>
          </div>

          <div class="bw-drawer__body">
            <RouterLink
              v-for="link in navLinks"
              :key="link.to"
              :to="link.to"
              class="bw-drawer__link"
              @click="drawerOpen = false"
            >
              {{ t(link.key) }}
            </RouterLink>
            <RouterLink to="/contact" class="bw-drawer__link" @click="drawerOpen = false">
              {{ t('nav.contact') }}
            </RouterLink>
            <RouterLink to="/wishlist" class="bw-drawer__link" @click="drawerOpen = false">
              {{ t('nav.wishlist') }} ({{ wishlist.count }})
            </RouterLink>

            <div class="bw-menu-divider" />

            <div class="bw-popover-section">
              <div class="bw-popover-label">Language</div>
              <div class="bw-chip-row">
                <button
                  v-for="loc in locales"
                  :key="loc.value"
                  type="button"
                  class="bw-chip"
                  :class="{ 'is-active': appStore.locale === loc.value }"
                  @click="appStore.setLocale(loc.value)"
                >
                  {{ loc.label }}
                </button>
              </div>
            </div>

            <div class="bw-popover-section">
              <div class="bw-popover-label">Currency</div>
              <div class="bw-chip-row">
                <button
                  v-for="cur in currencies"
                  :key="cur.value"
                  type="button"
                  class="bw-chip"
                  :class="{ 'is-active': appStore.currency === cur.value }"
                  @click="appStore.setCurrency(cur.value)"
                >
                  {{ cur.label }}
                </button>
              </div>
            </div>

            <div class="bw-menu-divider" />

            <template v-if="auth.isAuthenticated">
              <div class="bw-account-menu__head" style="padding: 6px 0">
                <BwAvatar :name="auth.user?.name || 'R'" :src="auth.user?.profileImage?.url" :color="auth.user?.avatarColor" size="sm" />
                <div class="bw-account-menu__meta">
                  <strong>{{ auth.user?.name }}</strong>
                  <span>{{ auth.user?.email }}</span>
                </div>
              </div>
              <RouterLink to="/profile" class="bw-drawer__link" @click="drawerOpen = false">My Profile</RouterLink>
              <RouterLink to="/library" class="bw-drawer__link" @click="drawerOpen = false">{{ t('nav.library') }}</RouterLink>
              <RouterLink to="/author" class="bw-drawer__link" @click="drawerOpen = false">{{ t('nav.authorStudio') }}</RouterLink>
              <BwButton variant="danger" block @click="handleSignOut">{{ t('nav.signOut') }}</BwButton>
            </template>
            <template v-else>
              <BwButton variant="neutral" block @click="() => { drawerOpen = false; router.push('/login') }">
                {{ t('nav.signIn') }}
              </BwButton>
            </template>

            <BwButton variant="primary" block @click="() => { drawerOpen = false; router.push(auth.isAuthenticated && auth.isAuthor ? '/author/publish' : '/contact') }">
              {{ t('nav.publish') }}
            </BwButton>
          </div>
        </aside>
      </div>
    </Transition>

    <!-- Quick Search Modal -->
    <BwModal v-model="searchModal" title="Search Catalogue" width="520px">
      <form class="bw-quick-search" @submit.prevent="submitSearch">
        <BwInput
          v-model="searchQuery"
          placeholder="Search book title, author, or genre..."
          size="lg"
          clearable
          autofocus
        >
          <template #prefix><Search :size="17" /></template>
        </BwInput>
        <div class="bw-quick-search__actions">
          <span class="bw-muted" style="font-size: 12.5px">Try: fiction, poetry, self-help, or an author name</span>
          <BwButton variant="primary" native-type="submit">Search</BwButton>
        </div>
      </form>
    </BwModal>
  </header>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import {
  BookMarked,
  ChevronDown,
  Feather,
  Globe,
  Heart,
  LogOut,
  Menu,
  Search,
  UserRound,
  X,
} from 'lucide-vue-next'
import logo from '@/assets/bookweave-logo.png'
import { useAuthStore } from '@/stores/auth'
import { useWishlistStore } from '@/stores/wishlist'
import { useAppStore } from '@/stores/app'
import type { Currency, Locale } from '@/types'
import BwButton from '@/components/ui/BwButton.vue'
import BwAvatar from '@/components/ui/BwAvatar.vue'
import BwModal from '@/components/ui/BwModal.vue'
import BwInput from '@/components/ui/BwInput.vue'

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()
const wishlist = useWishlistStore()
const appStore = useAppStore()

const scrolled = ref(false)
const drawerOpen = ref(false)
const prefsOpen = ref(false)
const accountOpen = ref(false)
const searchModal = ref(false)
const searchQuery = ref('')

const prefsRef = ref<HTMLElement | null>(null)
const accountRef = ref<HTMLElement | null>(null)

const firstName = computed(() => (auth.user?.name || 'Account').trim().split(' ')[0])

const navLinks = [
  { key: 'nav.home', to: '/' },
  { key: 'nav.books', to: '/books' },
  { key: 'nav.authors', to: '/authors' },
  { key: 'nav.services', to: '/services' },
  { key: 'nav.about', to: '/about' },
]

const locales: Array<{ label: string; value: Locale }> = [
  { label: 'English', value: 'en' },
  { label: 'हिन्दी', value: 'hi' },
]

const currencies: Array<{ label: string; value: Currency }> = [
  { label: '₹ INR', value: 'INR' },
  { label: '$ USD', value: 'USD' },
  { label: '€ EUR', value: 'EUR' },
  { label: '£ GBP', value: 'GBP' },
]

function openSearch() {
  searchQuery.value = ''
  searchModal.value = true
}

function submitSearch() {
  searchModal.value = false
  const q = searchQuery.value.trim()
  router.push(q ? { path: '/books', query: { q } } : { path: '/books' })
}

async function handleSignOut() {
  accountOpen.value = false
  drawerOpen.value = false
  await auth.logout()
  router.push('/')
}

function onScroll() {
  scrolled.value = window.scrollY > 8
}

function onOutsideClick(e: MouseEvent) {
  const target = e.target as Node
  if (prefsOpen.value && prefsRef.value && !prefsRef.value.contains(target)) prefsOpen.value = false
  if (accountOpen.value && accountRef.value && !accountRef.value.contains(target)) accountOpen.value = false
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('mousedown', onOutsideClick)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('mousedown', onOutsideClick)
})
</script>

<style scoped lang="scss">
.bw-header {
  position: sticky;
  top: 0;
  z-index: 60;
  width: 100%;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--bw-border);
  transition: box-shadow 200ms var(--bw-ease), background 200ms var(--bw-ease);

  &.is-scrolled {
    background: rgba(255, 255, 255, 0.98);
    box-shadow: 0 4px 20px rgba(38, 51, 41, 0.06);
  }
}

.bw-header__inner {
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.bw-header__brand {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.bw-header__logo {
  height: 36px;
  width: auto;
  object-fit: contain;
}

.bw-header__nav {
  display: flex;
  align-items: center;
  gap: 26px;
}

.bw-header__link {
  position: relative;
  font-size: 14px;
  font-weight: 500;
  color: var(--bw-muted);
  padding: 6px 0;
  white-space: nowrap;
  transition: color 150ms ease;

  &:hover,
  &.is-active {
    color: var(--bw-ink);
    font-weight: 600;
  }

  &.is-active::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -2px;
    height: 2px;
    background: var(--bw-primary);
    border-radius: 2px;
  }
}

.bw-header__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.bw-icon-btn {
  position: relative;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: var(--bw-radius-sm);
  background: transparent;
  display: grid;
  place-items: center;
  color: var(--bw-text);
  cursor: pointer;
  transition: background 150ms ease, color 150ms ease;

  &:hover {
    background: var(--bw-cream);
    color: var(--bw-primary);
  }
}

.bw-icon-btn__count {
  position: absolute;
  top: 2px;
  right: 1px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 99px;
  background: var(--bw-primary);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.bw-popover-wrap {
  position: relative;
}

.bw-prefs-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-sm);
  background: #fff;
  color: var(--bw-ink);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 150ms ease, background 150ms ease;

  &:hover {
    border-color: var(--bw-primary);
    background: var(--bw-cream-subtle);
  }
}

.bw-prefs-sep {
  opacity: 0.45;
}

.bw-account-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 10px 0 5px;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-sm);
  background: #fff;
  color: var(--bw-ink);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 150ms ease;

  &:hover {
    border-color: var(--bw-primary);
  }
}

.bw-popover-panel {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 90;
  min-width: 228px;
  padding: 12px;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius);
  box-shadow: var(--bw-shadow-md);
}

.bw-popover-section + .bw-popover-section {
  margin-top: 12px;
}

.bw-popover-label {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--bw-muted);
  margin-bottom: 6px;
}

.bw-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bw-chip {
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--bw-border);
  background: #fff;
  color: var(--bw-text);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 140ms ease;

  &:hover {
    border-color: var(--bw-primary);
  }

  &.is-active {
    background: var(--bw-primary);
    border-color: var(--bw-primary);
    color: #fff;
  }
}

.bw-account-menu {
  padding: 8px;
  min-width: 236px;
}

.bw-account-menu__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
}

.bw-account-menu__meta {
  display: flex;
  flex-direction: column;
  min-width: 0;

  strong {
    font-size: 13.5px;
    color: var(--bw-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  span {
    font-size: 11.5px;
    color: var(--bw-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.bw-menu-divider {
  height: 1px;
  background: var(--bw-border);
  margin: 6px 0;
}

.bw-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--bw-ink);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: background 120ms ease, color 120ms ease;

  &:hover {
    background: var(--bw-cream-subtle);
    color: var(--bw-primary);
  }

  &.is-danger {
    color: var(--bw-danger);
    &:hover { background: var(--bw-danger-soft); }
  }
}

.bw-header__signin {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--bw-ink);
  padding: 0 10px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  border-radius: var(--bw-radius-sm);
  transition: background 140ms ease, color 140ms ease;

  &:hover {
    color: var(--bw-primary);
    background: var(--bw-primary-soft);
  }
}

.bw-header__menu-btn {
  display: none;
  background: transparent;
  border: 0;
  color: var(--bw-ink);
  padding: 6px;
  border-radius: var(--bw-radius-sm);
  cursor: pointer;

  &:hover { background: var(--bw-surface-muted); }
}

.bw-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 180;
  background: rgba(24, 34, 27, 0.44);
  backdrop-filter: blur(3px);
  display: flex;
  justify-content: flex-end;
}

.bw-drawer {
  width: min(320px, 88vw);
  height: 100vh;
  background: #fff;
  box-shadow: var(--bw-shadow-lg);
  display: flex;
  flex-direction: column;
}

.bw-drawer__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--bw-border);
}

.bw-drawer__body {
  padding: 16px 20px 28px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}

.bw-drawer__link {
  padding: 10px 4px;
  font-size: 15px;
  font-weight: 500;
  color: var(--bw-ink);
  border-bottom: 1px solid var(--bw-border);
}

.bw-quick-search {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.bw-quick-search__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

@media (max-width: 1120px) {
  .bw-header__nav { gap: 18px; }
}

@media (max-width: 980px) {
  .bw-header__desktop-only,
  .bw-header__nav {
    display: none;
  }
  .bw-header__menu-btn {
    display: grid;
    place-items: center;
  }
}
</style>
