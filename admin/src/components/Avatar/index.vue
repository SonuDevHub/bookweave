<template>
  <span
    class="bw-avatar"
    :class="[`bw-avatar--${size}`, shape === 'rounded' && 'is-rounded']"
    :style="src && !imgFailed ? undefined : { backgroundColor: bgColor }"
    :title="name"
  >
    <img v-if="src && !imgFailed" :src="src" :alt="name" @error="imgFailed = true" />
    <span v-else class="bw-avatar__letter">{{ initial }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { deterministicColor } from '@/utils/format'

defineOptions({ name: 'AppAvatar' })

const props = withDefaults(
  defineProps<{
    name?: string
    src?: string
    color?: string
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
    shape?: 'circle' | 'rounded'
  }>(),
  { name: 'U', src: '', color: '', size: 'md', shape: 'circle' }
)

const imgFailed = ref(false)
watch(() => props.src, () => { imgFailed.value = false })

const initial = computed(() => (props.name || 'U').trim().charAt(0).toUpperCase() || 'U')
const bgColor = computed(() => props.color || deterministicColor(props.name || 'U'))
</script>

<style scoped lang="scss">
.bw-avatar {
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  color: #fff;
  font-weight: 700;
  letter-spacing: 0.02em;
  border: 1px solid rgba(38, 51, 41, 0.08);
  user-select: none;

  &.is-rounded { border-radius: 9px; }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  &--xs { width: 26px; height: 26px; font-size: 11px; }
  &--sm { width: 32px; height: 32px; font-size: 13px; }
  &--md { width: 40px; height: 40px; font-size: 15px; }
  &--lg { width: 56px; height: 56px; font-size: 21px; }
  &--xl { width: 84px; height: 84px; font-size: 32px; }
}
</style>
