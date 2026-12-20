<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Account Settings</p>
        <h1>My Profile</h1>
        <p class="bw-lead">Manage your photo, contact details, reading preferences, and account security.</p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container bw-profile-grid">
        <!-- Sidebar Identity Card -->
        <aside class="bw-profile-card">
          <div class="bw-profile-card__avatar">
            <BwAvatar
              :name="auth.user?.name || 'R'"
              :src="auth.user?.profileImage?.url"
              :color="auth.user?.avatarColor"
              size="xl"
            />
          </div>
          <h2 class="bw-serif">{{ auth.user?.name }}</h2>
          <p class="bw-muted bw-profile-card__email">{{ auth.user?.email }}</p>

          <div class="bw-profile-card__badges">
            <BwBadge :tone="auth.user?.isAuthor ? 'teal' : 'sage'">
              {{ auth.user?.isAuthor ? 'Author Account' : 'Reader Account' }}
            </BwBadge>
            <BwBadge :tone="auth.user?.emailVerified ? 'success' : 'warning'">
              {{ auth.user?.emailVerified ? 'Email Verified' : 'Unverified' }}
            </BwBadge>
          </div>

          <div class="bw-profile-card__actions">
            <label class="bw-upload-label">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                :disabled="uploadingAvatar"
                @change="onAvatarSelected"
              />
              <span class="bw-upload-btn" :class="{ 'is-disabled': uploadingAvatar }">
                <Upload :size="15" />
                {{ uploadingAvatar ? 'Uploading...' : 'Upload Photo' }}
              </span>
            </label>
            <BwButton
              v-if="auth.user?.profileImage?.url"
              variant="danger"
              size="sm"
              block
              :loading="uploadingAvatar"
              @click="removeAvatar"
            >
              Remove Photo
            </BwButton>
          </div>
          <p class="bw-profile-card__hint">
            When no photo is uploaded, your first initial is displayed on a high-contrast background.
          </p>
        </aside>

        <!-- Main Forms -->
        <div class="bw-profile-forms">
          <section v-if="auth.user && !auth.user.emailVerified" class="bw-verify-banner">
            <div>
              <strong>Verify your email address</strong>
              <p>Confirm your email to protect your library and receive publishing updates.</p>
            </div>
            <div class="bw-verify-banner__actions">
              <BwButton variant="outline" size="sm" :loading="sendingOtp" @click="resendOtp">
                Send Code
              </BwButton>
              <BwButton v-if="otpSent" variant="primary" size="sm" @click="verifyModal = true">
                Enter OTP
              </BwButton>
            </div>
          </section>

          <section class="bw-surface-card bw-profile-panel">
            <h2 class="bw-serif">Personal Details &amp; Preferences</h2>
            <p class="bw-muted bw-panel-sub">Update how your name appears on reviews and choose default language &amp; currency.</p>

            <form class="bw-form-grid" @submit.prevent="saveProfile">
              <BwInput v-model="form.name" label="Full Name" required />
              <BwInput v-model="form.phone" label="Phone Number" placeholder="+91 ..." />
              <BwSelect v-model="form.preferredLocale" label="Language" :options="localeOptions" />
              <BwSelect v-model="form.preferredCurrency" label="Preferred Currency" :options="currencyOptions" />

              <div class="bw-form-actions">
                <BwButton variant="primary" native-type="submit" :loading="savingProfile">
                  Save Changes
                </BwButton>
              </div>
            </form>
          </section>

          <section class="bw-surface-card bw-profile-panel">
            <h2 class="bw-serif">Change Password</h2>
            <p class="bw-muted bw-panel-sub">Use at least 8 characters. Active sessions on other devices remain protected.</p>

            <form class="bw-form-grid" @submit.prevent="changePassword">
              <BwInput v-model="pwd.currentPassword" type="password" label="Current Password" show-password required />
              <BwInput v-model="pwd.newPassword" type="password" label="New Password" show-password required placeholder="Min 8 characters" />

              <div class="bw-form-actions">
                <BwButton variant="primary" native-type="submit" :loading="savingPwd">
                  Update Password
                </BwButton>
              </div>
            </form>
          </section>
        </div>
      </div>
    </section>

    <BwModal v-model="verifyModal" title="Verify Email Address" subtitle="Enter the 6-digit code sent to your inbox." width="420px">
      <form @submit.prevent="submitVerifyOtp">
        <BwInput v-model="otpCode" label="Verification Code" placeholder="123456" :maxlength="6" required />
        <div class="bw-modal-form-actions">
          <BwButton variant="neutral" @click="verifyModal = false">Cancel</BwButton>
          <BwButton variant="primary" native-type="submit" :loading="verifyingOtp">Verify</BwButton>
        </div>
      </form>
    </BwModal>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { Upload } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { apiRequest } from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import type { Currency, Locale, UserDTO } from '@/types'
import BwAvatar from '@/components/ui/BwAvatar.vue'
import BwBadge from '@/components/ui/BwBadge.vue'
import BwButton from '@/components/ui/BwButton.vue'
import BwInput from '@/components/ui/BwInput.vue'
import BwSelect from '@/components/ui/BwSelect.vue'
import BwModal from '@/components/ui/BwModal.vue'

const auth = useAuthStore()
const appStore = useAppStore()

const uploadingAvatar = ref(false)
const savingProfile = ref(false)
const savingPwd = ref(false)
const sendingOtp = ref(false)
const otpSent = ref(false)
const verifyModal = ref(false)
const verifyingOtp = ref(false)
const otpCode = ref('')

const form = reactive({
  name: auth.user?.name || '',
  phone: auth.user?.phone || '',
  preferredLocale: (auth.user?.preferredLocale || appStore.locale) as Locale,
  preferredCurrency: (auth.user?.preferredCurrency || appStore.currency) as Currency,
})

const pwd = reactive({ currentPassword: '', newPassword: '' })

const localeOptions = [
  { label: 'English', value: 'en' },
  { label: 'हिन्दी (Hindi)', value: 'hi' },
]

const currencyOptions = [
  { label: 'INR (₹)', value: 'INR' },
  { label: 'USD ($)', value: 'USD' },
  { label: 'EUR (€)', value: 'EUR' },
  { label: 'GBP (£)', value: 'GBP' },
]

watch(
  () => auth.user,
  (u) => {
    if (!u) return
    form.name = u.name || ''
    form.phone = u.phone || ''
    form.preferredLocale = (u.preferredLocale || 'en') as Locale
    form.preferredCurrency = (u.preferredCurrency || 'INR') as Currency
  }
)

async function onAvatarSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadingAvatar.value = true
  try {
    const fd = new FormData()
    fd.append('avatar', file)
    const res = await apiRequest<{ data: { user: UserDTO } }>('/auth/me/avatar', {
      method: 'POST',
      body: fd,
    })
    auth.user = res.data.user
    ElMessage.success('Profile photo updated')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to upload photo')
  } finally {
    uploadingAvatar.value = false
    input.value = ''
  }
}

async function removeAvatar() {
  uploadingAvatar.value = true
  try {
    const res = await apiRequest<{ data: { user: UserDTO } }>('/auth/me/avatar', {
      method: 'DELETE',
    })
    auth.user = res.data.user
    ElMessage.success('Profile photo removed')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to remove photo')
  } finally {
    uploadingAvatar.value = false
  }
}

async function saveProfile() {
  savingProfile.value = true
  try {
    const res = await apiRequest<{ data: { user: UserDTO } }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify({
        name: form.name.trim(),
        phone: form.phone.trim(),
        preferredLocale: form.preferredLocale,
        preferredCurrency: form.preferredCurrency,
      }),
    })
    auth.user = res.data.user
    appStore.setLocale(form.preferredLocale)
    appStore.setCurrency(form.preferredCurrency)
    ElMessage.success('Profile saved')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Could not save profile')
  } finally {
    savingProfile.value = false
  }
}

async function changePassword() {
  if (pwd.newPassword.length < 8) {
    ElMessage.warning('New password must be at least 8 characters')
    return
  }
  savingPwd.value = true
  try {
    await apiRequest('/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify(pwd),
    })
    pwd.currentPassword = ''
    pwd.newPassword = ''
    ElMessage.success('Password updated successfully')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Password update failed')
  } finally {
    savingPwd.value = false
  }
}

async function resendOtp() {
  if (!auth.user?.email) return
  sendingOtp.value = true
  try {
    const res = await apiRequest<{ message: string }>('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email: auth.user.email }),
    })
    otpSent.value = true
    ElMessage.success(res.message || 'Verification code sent')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to send code')
  } finally {
    sendingOtp.value = false
  }
}

async function submitVerifyOtp() {
  if (!auth.user?.email) return
  verifyingOtp.value = true
  try {
    const res = await apiRequest<{ data: { user: UserDTO } }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email: auth.user.email, otp: otpCode.value.trim() }),
    })
    auth.user = res.data.user
    verifyModal.value = false
    otpCode.value = ''
    ElMessage.success('Email verified!')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Invalid verification code')
  } finally {
    verifyingOtp.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-profile-grid {
  display: grid;
  grid-template-columns: 310px 1fr;
  gap: 28px;
  align-items: start;
}

.bw-profile-card {
  padding: 28px 24px;
  background: #fff;
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
  box-shadow: var(--bw-shadow-xs);
  text-align: center;

  h2 {
    font-size: 24px;
    margin-top: 14px;
  }
}

.bw-profile-card__avatar {
  display: flex;
  justify-content: center;
}

.bw-profile-card__email {
  margin: 4px 0 14px;
  font-size: 13.5px;
  word-break: break-all;
}

.bw-profile-card__badges {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 20px;
}

.bw-profile-card__actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bw-upload-label {
  display: block;
}

.bw-upload-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 38px;
  border-radius: var(--bw-radius-sm);
  border: 1px solid var(--bw-primary);
  background: var(--bw-primary-soft);
  color: var(--bw-primary-hover);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 150ms ease;

  &:hover {
    background: var(--bw-primary);
    color: #fff;
  }

  &.is-disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.bw-profile-card__hint {
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--bw-muted);
}

.bw-profile-forms {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.bw-verify-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 16px 20px;
  border-radius: var(--bw-radius);
  background: var(--bw-warning-soft);
  border: 1px solid rgba(158, 107, 27, 0.25);

  strong {
    display: block;
    font-size: 14.5px;
    color: var(--bw-ink);
  }

  p {
    margin: 2px 0 0;
    font-size: 13px;
    color: var(--bw-muted);
  }
}

.bw-verify-banner__actions {
  display: flex;
  gap: 8px;
}

.bw-profile-panel {
  padding: 26px 28px;

  h2 { font-size: 24px; }
}

.bw-panel-sub {
  margin: 6px 0 20px;
  font-size: 14px;
}

.bw-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.bw-form-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-start;
  padding-top: 4px;
}

.bw-modal-form-actions {
  margin-top: 18px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 860px) {
  .bw-profile-grid {
    grid-template-columns: 1fr;
  }
  .bw-form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
