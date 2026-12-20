<template>
  <header class="business-page-header">
    <div class="business-page-header__main">
      <button
        v-if="showBack"
        type="button"
        class="business-page-header__back"
        aria-label="Go back"
        @click="onBack"
      >
        <ArrowLeft :size="17" />
      </button>
      <div class="business-page-header__content">
        <nav v-if="breadcrumbs.length" class="business-breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li v-for="(item, idx) in breadcrumbs" :key="item.label">
              <RouterLink v-if="item.to && idx < breadcrumbs.length - 1" :to="item.to">
                {{ item.label }}
              </RouterLink>
              <span v-else aria-current="page">{{ item.label }}</span>
              <span v-if="idx < breadcrumbs.length - 1" class="business-breadcrumb__separator">/</span>
            </li>
          </ol>
        </nav>
        <p v-if="eyebrow" class="business-page-header__eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <p v-if="description">{{ description }}</p>
      </div>
    </div>
    <div v-if="$slots.actions" class="business-page-header__aside">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowLeft } from 'lucide-vue-next'

defineOptions({ name: 'PageHeader' })

const props = withDefaults(
  defineProps<{
    title: string
    eyebrow?: string
    description?: string
    showBack?: boolean
    breadcrumbs?: Array<{ label: string; to?: string }>
  }>(),
  { eyebrow: '', description: '', showBack: false, breadcrumbs: () => [] }
)

const emit = defineEmits(['back'])
const router = useRouter()

function onBack() {
  emit('back')
  if (props.breadcrumbs.length >= 2 && props.breadcrumbs[props.breadcrumbs.length - 2].to) {
    router.push(props.breadcrumbs[props.breadcrumbs.length - 2].to!)
  } else {
    router.back()
  }
}
</script>
