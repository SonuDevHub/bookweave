<template>
  <section class="bw-auth-page">
    <div class="bw-auth-card">
      <RouterLink to="/" class="bw-auth-card__logo">
        <img :src="logo" alt="BookWeave" />
      </RouterLink>

      <template v-if="props.mode === 'login'">
        <h1>Sign in to BookWeave</h1>
        <p class="bw-auth-sub">Access your library, reading progress, or Author Studio.</p>
        <form class="bw-auth-form" @submit.prevent="handleLogin">
          <BwInput v-model="form.email" type="email" label="Email Address" autocomplete="email" required />
          <BwInput v-model="form.password" type="password" label="Password" show-password autocomplete="current-password" required />
          <div style="text-align: right; margin-top: -6px">
            <RouterLink to="/forgot-password" class="bw-auth-link">Forgot password?</RouterLink>
          </div>
          <BwButton variant="primary" size="lg" block native-type="submit" :loading="loading">
            Sign in
          </BwButton>
        </form>
        <p class="bw-auth-switch">
          New to BookWeave?
          <RouterLink :to="{ path: '/register', query: route.query }">Create an account</RouterLink>
        </p>
      </template>

      <template v-else-if="props.mode === 'register'">
        <h1>Create your account</h1>
        <p class="bw-auth-sub">Read digital editions, save your wishlist, or publish your own book.</p>
        <form class="bw-auth-form" @submit.prevent="handleRegister">
          <BwInput v-model="form.name" label="Full Name" required />
          <BwInput v-model="form.email" type="email" label="Email Address" autocomplete="email" required />
          <BwInput v-model="form.phone" label="Phone (optional)" placeholder="+91 ..." />
          <BwInput v-model="form.password" type="password" label="Password (min. 8 characters)" show-password required />
          <BwButton variant="primary" size="lg" block native-type="submit" :loading="loading">
            Create Account
          </BwButton>
        </form>
        <p class="bw-auth-switch">
          Already have an account?
          <RouterLink :to="{ path: '/login', query: route.query }">Sign in</RouterLink>
        </p>
      </template>

      <template v-else>
        <h1>Reset password</h1>
        <p class="bw-auth-sub">
          {{ forgotStep === 1 ? 'Enter your email to receive a 6-digit code.' : `Enter the code sent to ${form.email}.` }}
        </p>

        <form v-if="forgotStep === 1" class="bw-auth-form" @submit.prevent="handleForgotSend">
          <BwInput v-model="form.email" type="email" label="Email Address" required />
          <BwButton variant="primary" size="lg" block native-type="submit" :loading="loading">
            Send Reset Code
          </BwButton>
        </form>

        <form v-else class="bw-auth-form" @submit.prevent="handleResetSubmit">
          <BwInput v-model="form.otp" label="6-Digit OTP" :maxlength="6" placeholder="000000" required />
          <BwInput v-model="form.password" type="password" label="New Password" show-password required />
          <BwButton variant="primary" size="lg" block native-type="submit" :loading="loading">
            Update Password
          </BwButton>
        </form>
        <p class="bw-auth-switch">
          <RouterLink to="/login">Back to sign in</RouterLink>
        </p>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import logo from '@/assets/bookweave-logo.png'
import { useAuthStore } from '@/stores/auth'
import { apiRequest } from '@/api/client'
import BwInput from '@/components/ui/BwInput.vue'
import BwButton from '@/components/ui/BwButton.vue'

const props = defineProps<{ mode: 'login' | 'register' | 'forgot' }>()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const loading = ref(false)
const forgotStep = ref(1)
const form = reactive({
  name: '',
  email: '',
  phone: '',
  password: '',
  otp: '',
})

async function handleLogin() {
  loading.value = true
  try {
    await auth.login(form.email, form.password)
    ElMessage.success('Welcome back!')
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/library'
    router.replace(redirect)
  } catch (err: any) {
    ElMessage.error(err?.message || 'Sign in failed.')
  } finally {
    loading.value = false
  }
}

async function handleRegister() {
  loading.value = true
  try {
    const res = await auth.register({
      name: form.name,
      email: form.email,
      password: form.password,
      phone: form.phone,
    })
    ElMessage.success(res.message)
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
      ? route.query.redirect
      : '/library'
    router.replace(redirect)
  } catch (err: any) {
    ElMessage.error(err?.message || 'Registration failed.')
  } finally {
    loading.value = false
  }
}

async function handleForgotSend() {
  loading.value = true
  try {
    const res = await apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: form.email }),
    })
    ElMessage.success(res.message)
    forgotStep.value = 2
  } catch (err: any) {
    ElMessage.error(err?.message || 'Could not send reset code.')
  } finally {
    loading.value = false
  }
}

async function handleResetSubmit() {
  loading.value = true
  try {
    const res = await apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email: form.email, otp: form.otp, password: form.password }),
    })
    ElMessage.success(res.message)
    router.replace('/login')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Password reset failed.')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-auth-page {
  width: 100%;
  min-height: calc(100vh - 70px);
  display: grid;
  place-items: center;
  padding: 44px 18px;
  background: linear-gradient(180deg, var(--bw-cream) 0%, var(--bw-cream-subtle) 100%);
}

.bw-auth-card {
  width: 100%;
  max-width: 440px;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-xl);
  padding: 38px 34px;
  box-shadow: var(--bw-shadow-md);

  h1 {
    font-size: 30px;
    line-height: 1.15;
  }
}

.bw-auth-card__logo {
  display: inline-block;
  margin-bottom: 22px;

  img {
    height: 32px;
    width: auto;
  }
}

.bw-auth-sub {
  margin: 8px 0 24px;
  font-size: 14.5px;
  color: var(--bw-muted);
}

.bw-auth-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.bw-auth-link {
  font-size: 13px;
  font-weight: 600;
  color: var(--bw-primary);

  &:hover { text-decoration: underline; }
}

.bw-auth-switch {
  margin: 22px 0 0;
  text-align: center;
  font-size: 13.5px;
  color: var(--bw-muted);

  a {
    color: var(--bw-primary);
    font-weight: 600;
  }
}
</style>
