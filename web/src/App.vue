<template>
  <div class="bw-app-shell">
    <SiteHeader v-if="!hideChrome" />
    <main class="bw-app-main">
      <RouterView v-slot="{ Component }">
        <Transition name="bw-page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
    <SiteFooter v-if="!hideChrome" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'

const route = useRoute()
const hideChrome = computed(() => Boolean(route.meta.hideChrome))
</script>

<style scoped>
.bw-app-shell {
  width: 100%;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.bw-app-main {
  width: 100%;
  flex: 1;
}
</style>
