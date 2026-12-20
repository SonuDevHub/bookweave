<template>
  <PageShell title="Access Denied" :show-back="true">
    <div class="pagebordersection" style="text-align: center; padding: 56px 24px">
      <ShieldOff :size="44" color="#b43c3c" />
      <h2 style="margin: 16px 0 8px; font-family: var(--bw-font-serif); font-size: 28px">
        Permission Required
      </h2>
      <p class="bw-muted" style="max-width: 440px; margin: 0 auto 24px">
        Your current role ({{ auth.admin?.roleName }}) does not allow access to this module.
        Contact a Super Admin if you need additional permissions.
      </p>
      <RouterLink to="/">
        <AppButton variant="primary">Back to Dashboard</AppButton>
      </RouterLink>
    </div>
  </PageShell>
</template>

<script setup lang="ts">
import { ShieldOff } from 'lucide-vue-next'
import PageShell from '@/components/PageShell/index.vue'
import AppButton from '@/components/Button/index.vue'
import { useAdminAuthStore } from '@/stores/auth'

const auth = useAdminAuthStore()
</script>
