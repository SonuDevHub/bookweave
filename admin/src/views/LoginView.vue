<template>
  <main class="bw-login">
    <section class="bw-login__card">
      <img :src="logo" alt="BookWeave" class="bw-login__logo" />
      <h1>Admin Sign In</h1>
      <p class="bw-muted" style="font-size: 13.5px; margin: 6px 0 24px">
        Manage publishing, authors, revenue, roles, and sub-admins.
      </p>

      <el-form label-position="top" @submit.prevent="submit">
        <el-form-item label="Email Address">
          <AppInput v-model="email" type="email" autocomplete="username" placeholder="admin@thebookweave.com" required />
        </el-form-item>
        <el-form-item label="Password">
          <AppInput v-model="password" type="password" show-password autocomplete="current-password" placeholder="Enter password" required />
        </el-form-item>
        <div style="text-align: right; margin: -6px 0 18px">
          <RouterLink to="/forgot-password" style="font-size: 13px; font-weight: 500; color: var(--bw-primary)">
            Forgot password?
          </RouterLink>
        </div>
        <AppButton variant="primary" size="large" native-type="submit" :loading="loading" class="w-100">
          Sign In
        </AppButton>
      </el-form>

      <div style="text-align: center; margin-top: 22px">
        <a href="/" style="font-size: 12.5px; color: var(--bw-muted)">← Back to live website</a>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import logo from '@/assets/bookweave-logo.png'
import { useAdminAuthStore } from '@/stores/auth'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'

const auth = useAdminAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const loading = ref(false)

async function submit() {
  loading.value = true
  try {
    await auth.login(email.value, password.value)
    ElMessage.success('Signed in successfully')
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/'
    router.replace(redirect)
  } catch (err: any) {
    ElMessage.error(err?.message || 'Sign in failed')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-login {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: var(--bw-cream);
}

.bw-login__card {
  width: 100%;
  max-width: 420px;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: 12px;
  padding: 36px 32px;
  box-shadow: var(--bw-shadow-md);
}

.bw-login__logo { height: 32px; margin-bottom: 22px; }
.bw-login__card h1 { margin: 0; font-family: var(--bw-font-serif); font-size: 28px; color: var(--bw-ink); }
</style>
