<template>
  <PageShell>
    <el-form label-position="top">
      <div class="pagebordersection">
        <div class="pagebordersectionheading">
          <span>Profile Photo &amp; Identity</span>
          <StatusTag status="info" :label="auth.admin?.roleName || auth.admin?.role || 'Administrator'" />
        </div>

        <div class="profile-avatar-row">
          <AppAvatar
            :name="auth.admin?.name || auth.admin?.email || 'A'"
            :src="auth.admin?.profileImage?.url"
            :color="auth.admin?.avatarColor"
            size="xl"
          />
          <div class="profile-avatar-meta">
            <div class="view-large-content">{{ auth.admin?.name || 'Administrator' }}</div>
            <div class="bw-muted" style="font-size: 13px; margin-bottom: 10px">{{ auth.admin?.email }}</div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap">
              <label class="upload-trigger">
                <input type="file" accept="image/png,image/jpeg,image/webp" hidden :disabled="uploadingAvatar" @change="onAvatarSelected" />
                <AppButton variant="outline" size="small" :loading="uploadingAvatar" tag="span">
                  <Upload :size="14" style="margin-right: 5px" /> Upload Photo
                </AppButton>
              </label>
              <AppButton v-if="auth.admin?.profileImage?.url" variant="danger" size="small" :loading="uploadingAvatar" @click="removeAvatar">
                Remove Photo
              </AppButton>
            </div>
            <p class="bw-muted" style="font-size: 12px; margin: 6px 0 0">PNG, JPG, or WebP. When no photo is set, your initial appears on a personal colour badge.</p>
          </div>
        </div>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading"><span>Account Details</span></div>
        <el-row :gutter="20">
          <el-col :md="10" :sm="12" :xs="24">
            <el-form-item label="Full Name"><AppInput v-model="profileForm.name" /></el-form-item>
          </el-col>
          <el-col :md="4" :sm="6" :xs="8">
            <el-form-item label="Code"><AppInput v-model="profileForm.mobilePrefix" placeholder="+91" /></el-form-item>
          </el-col>
          <el-col :md="10" :sm="18" :xs="16">
            <el-form-item label="Mobile"><AppInput v-model="profileForm.mobile" placeholder="Phone number" /></el-form-item>
          </el-col>
        </el-row>
        <div class="actions-centered" style="justify-content: flex-start; margin-top: 8px">
          <AppButton variant="primary" :loading="savingProfile" @click="updateProfile">Save Profile</AppButton>
        </div>
      </div>

      <div class="pagebordersection">
        <div class="pagebordersectionheading"><span>Change Password</span></div>
        <el-row :gutter="20">
          <el-col :md="12" :sm="12" :xs="24">
            <el-form-item label="Current Password"><AppInput v-model="pwd.currentPassword" type="password" show-password /></el-form-item>
          </el-col>
          <el-col :md="12" :sm="12" :xs="24">
            <el-form-item label="New Password (min 8 characters)"><AppInput v-model="pwd.newPassword" type="password" show-password /></el-form-item>
          </el-col>
        </el-row>
        <div class="actions-centered" style="justify-content: flex-start; margin-top: 8px">
          <AppButton variant="primary" :loading="savingPwd" @click="changePassword">Update Password</AppButton>
        </div>
      </div>
    </el-form>
  </PageShell>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Upload } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api/client'
import { useAdminAuthStore } from '@/stores/auth'
import PageShell from '@/components/PageShell/index.vue'
import AppAvatar from '@/components/Avatar/index.vue'
import AppButton from '@/components/Button/index.vue'
import AppInput from '@/components/Input/index.vue'
import StatusTag from '@/components/StatusTag/index.vue'

defineOptions({ name: 'ProfileView' })

const auth = useAdminAuthStore()
const savingProfile = ref(false)
const uploadingAvatar = ref(false)
const savingPwd = ref(false)

const profileForm = reactive({
  name: auth.admin?.name || '',
  mobilePrefix: auth.admin?.mobilePrefix || '+91',
  mobile: auth.admin?.mobile || '',
})

const pwd = reactive({ currentPassword: '', newPassword: '' })

async function updateProfile() {
  savingProfile.value = true
  try {
    const res = await adminApi<{ data: { admin: any } }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(profileForm),
    })
    auth.admin = res.data.admin
    ElMessage.success('Profile updated')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Update failed')
  } finally {
    savingProfile.value = false
  }
}

async function onAvatarSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadingAvatar.value = true
  try {
    const fd = new FormData()
    fd.append('avatar', file)
    const res = await adminApi<{ data: { admin: any } }>('/auth/profile/avatar', {
      method: 'POST',
      body: fd,
    })
    auth.admin = res.data.admin
    ElMessage.success('Profile photo updated')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Upload failed')
  } finally {
    uploadingAvatar.value = false
    input.value = ''
  }
}

async function removeAvatar() {
  uploadingAvatar.value = true
  try {
    const res = await adminApi<{ data: { admin: any } }>('/auth/profile/avatar', { method: 'DELETE' })
    auth.admin = res.data.admin
    ElMessage.success('Profile photo removed')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Failed to remove photo')
  } finally {
    uploadingAvatar.value = false
  }
}

async function changePassword() {
  if (pwd.newPassword.length < 8) {
    ElMessage.warning('New password must be at least 8 characters')
    return
  }
  savingPwd.value = true
  try {
    await adminApi('/auth/password', {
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
</script>

<style scoped lang="scss">
.profile-avatar-row {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}
.profile-avatar-meta {
  flex: 1;
  min-width: 220px;
}
.upload-trigger {
  display: inline-flex;
  cursor: pointer;
}
</style>
