<template>
  <main class="bw-login">
    <section class="bw-login__card">
      <h1>Reset Admin Password</h1>
      <p class="bw-muted" style="font-size: 13.5px; margin: 8px 0 22px">
        {{ step === 1 ? 'Enter your administrator email to receive a 6-digit OTP.' : `Enter the OTP sent to ${email}.` }}
      </p>

      <el-form v-if="step === 1" label-position="top" @submit.prevent="sendOtp">
        <el-form-item label="Admin Email">
          <AppInput v-model="email" type="email" required />
        </el-form-item>
        <AppButton variant="primary" size="large" native-type="submit" :loading="loading" class="w-100">
          Send OTP
        </AppButton>
      </el-form>

      <el-form v-else label-position="top" @submit.prevent="reset">
        <el-form-item label="6-Digit OTP">
          <AppInput v-model="otp" maxlength="6" placeholder="000000" required />
        </el-form-item>
        <el-form-item label="New Password">
          <AppInput v-model="password" type="password" show-password placeholder="Min. 8 characters" required />
        </el-form-item>
        <AppButton variant="primary" size="large" native-type="submit" :loading="loading" class="w-100">
          Reset Password
        </AppButton>
      </el-form>

      <div style="text-align: center; margin-top: 20px">
        <RouterLink to="/login" style="font-size: 13px; color: var(--bw-primary); font-weight: 500">
          ← Back to login
        </RouterLink>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api/client'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'

const router = useRouter()
const step = ref(1)
const email = ref('')
const otp = ref('')
const password = ref('')
const loading = ref(false)

async function sendOtp() {
  loading.value = true
  try {
    const res = await adminApi<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: email.value }),
    })
    ElMessage.success(res.message)
    step.value = 2
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to send OTP')
  } finally {
    loading.value = false
  }
}

async function reset() {
  loading.value = true
  try {
    const res = await adminApi<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email: email.value, otp: otp.value, password: password.value }),
    })
    ElMessage.success(res.message)
    router.replace('/login')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Reset failed')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-login { min-height: 100vh; display: grid; place-items: center; background: var(--bw-cream); padding: 24px; }
.bw-login__card { width: 100%; max-width: 420px; background: #fff; border: 1px solid var(--bw-border); border-radius: 12px; padding: 34px 30px; box-shadow: var(--bw-shadow-md); }
.bw-login__card h1 { margin: 0; font-family: var(--bw-font-serif); font-size: 26px; color: var(--bw-ink); }
</style>
