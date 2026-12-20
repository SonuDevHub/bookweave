import { onMounted, onUnmounted, ref } from 'vue'

export function useReveal(threshold = 0.12) {
  const elRef = ref<HTMLElement | null>(null)
  const visible = ref(false)
  let observer: IntersectionObserver | null = null

  onMounted(() => {
    if (!elRef.value || typeof IntersectionObserver === 'undefined') {
      visible.value = true
      return
    }
    observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          visible.value = true
          observer?.disconnect()
        }
      },
      { threshold, rootMargin: '0px 0px -24px 0px' }
    )
    observer.observe(elRef.value)
  })

  onUnmounted(() => observer?.disconnect())

  return { elRef, visible }
}
