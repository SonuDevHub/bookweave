<template>
  <section class="business-page-shell" v-bind="$attrs">
    <slot name="header">
      <PageHeader
        :eyebrow="eyebrow"
        :title="resolvedTitle"
        :description="description"
        :show-back="showBack"
        :breadcrumbs="resolvedBreadcrumbs"
        @back="$emit('back')"
      >
        <template v-if="$slots.actions" #actions><slot name="actions" /></template>
      </PageHeader>
    </slot>
    <slot />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader/index.vue'

defineOptions({ name: 'PageShell', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    title?: string
    eyebrow?: string
    description?: string
    showBack?: boolean
    breadcrumbs?: Array<{ label: string; to?: string }>
  }>(),
  { title: '', eyebrow: '', description: '', showBack: false, breadcrumbs: () => [] }
)

defineEmits(['back'])

const route = useRoute()
const router = useRouter()

const resolvedTitle = computed(() => props.title || String(route.meta.title || 'BookWeave Admin'))

const resolvedBreadcrumbs = computed(() => {
  if (props.breadcrumbs.length) return props.breadcrumbs
  const activeMenu = route.meta.activeMenu as string | undefined
  if (!activeMenu || activeMenu === route.path) return []
  const parentTitle = String(router.resolve(activeMenu).meta.title || activeMenu)
  return [{ label: parentTitle, to: activeMenu }, { label: resolvedTitle.value }]
})
</script>
