<template>
  <footer class="bw-footer">
    <div class="bw-container bw-footer__top">
      <div class="bw-footer__brand">
        <RouterLink to="/" class="bw-footer__logo-wrap">
          <img :src="logo" alt="BookWeave" />
        </RouterLink>
        <p class="bw-footer__tagline bw-serif">{{ t('brand.footerNote') }}</p>
        <p class="bw-footer__desc">
          Independent book publishing, digital reading, and transparent royalty tracking for storytellers worldwide.
        </p>

        <form class="bw-footer__news" @submit.prevent="subscribe">
          <label for="bw-footer-email" class="bw-footer__news-label">New releases &amp; author notes</label>
          <div class="bw-footer__news-row">
            <input
              id="bw-footer-email"
              v-model="email"
              type="email"
              required
              placeholder="Enter your email"
              class="bw-footer__news-input"
              :disabled="submitting"
            />
            <BwButton variant="primary" size="md" native-type="submit" :loading="submitting">
              Subscribe
            </BwButton>
          </div>
          <p v-if="statusMsg" class="bw-footer__news-msg" :class="{ 'is-error': statusErr }">
            {{ statusMsg }}
          </p>
        </form>
      </div>

      <div>
        <h3 class="bw-footer__heading">Explore</h3>
        <ul class="bw-footer__list">
          <li><RouterLink to="/books">{{ t('nav.books') }}</RouterLink></li>
          <li><RouterLink to="/authors">{{ t('nav.authors') }}</RouterLink></li>
          <li><RouterLink to="/services">{{ t('nav.services') }}</RouterLink></li>
          <li><RouterLink to="/about">{{ t('nav.about') }}</RouterLink></li>
        </ul>
      </div>

      <div>
        <h3 class="bw-footer__heading">Authors &amp; Readers</h3>
        <ul class="bw-footer__list">
          <li><RouterLink to="/author/publish">{{ t('nav.publish') }}</RouterLink></li>
          <li><RouterLink to="/author">{{ t('nav.authorStudio') }}</RouterLink></li>
          <li><RouterLink to="/library">{{ t('nav.library') }}</RouterLink></li>
          <li><RouterLink to="/wishlist">{{ t('nav.wishlist') }}</RouterLink></li>
          <li><RouterLink to="/contact">{{ t('nav.contact') }}</RouterLink></li>
        </ul>
      </div>

      <div>
        <h3 class="bw-footer__heading">Policies</h3>
        <ul class="bw-footer__list">
          <li><RouterLink to="/privacy-policy">Privacy Policy</RouterLink></li>
          <li><RouterLink to="/terms">Terms of Service</RouterLink></li>
          <li><RouterLink to="/refund-policy">Refund Policy</RouterLink></li>
          <li><RouterLink to="/royalty-policy">Royalty Policy</RouterLink></li>
        </ul>
      </div>

      <div>
        <h3 class="bw-footer__heading">Connect</h3>
        <ul class="bw-footer__list">
          <li><a href="https://www.instagram.com/bookweave_?exln=ZXlzdnZ3YzR1cmdp" target="_blank" rel="noopener noreferrer">Instagram</a></li>
          <li><a href="https://wa.me/918929818310" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
          <li><a href="https://www.threads.com/@bookweave_" target="_blank" rel="noopener noreferrer">Threads</a></li>
          <li><a href="https://www.facebook.com/profile.php?id=61595033846124" target="_blank" rel="noopener noreferrer">Facebook</a></li>
        </ul>
      </div>
    </div>

    <div class="bw-footer__bar">
      <div class="bw-container bw-footer__bar-inner">
        <span>© {{ year }} {{ t('common.copyright') }}</span>
        <span>thebookweave.com</span>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import logo from '@/assets/bookweave-logo.png'
import { apiRequest } from '@/api/client'
import { useAppStore } from '@/stores/app'
import BwButton from '@/components/ui/BwButton.vue'

const { t } = useI18n()
const appStore = useAppStore()
const year = new Date().getFullYear()

const email = ref('')
const submitting = ref(false)
const statusMsg = ref('')
const statusErr = ref(false)

async function subscribe() {
  if (!email.value.trim()) return
  submitting.value = true
  statusMsg.value = ''
  statusErr.value = false
  try {
    const res = await apiRequest<{ message: string }>('/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email: email.value.trim(), locale: appStore.locale, source: 'footer' }),
    })
    statusMsg.value = res.message || 'Subscribed!'
    email.value = ''
  } catch (err: any) {
    statusErr.value = true
    statusMsg.value = err?.message || 'Unable to subscribe right now.'
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-footer {
  width: 100%;
  background: #202c23;
  color: rgba(247, 238, 220, 0.86);
}

.bw-footer__top {
  padding-block: clamp(48px, 6vw, 72px) clamp(36px, 4vw, 52px);
  display: grid;
  grid-template-columns: 1.7fr 1fr 1fr 1fr 0.9fr;
  gap: 36px;
}

.bw-footer__logo-wrap {
  display: inline-flex;
  padding: 8px 14px;
  border-radius: 8px;
  background: #fff;

  img {
    height: 30px;
    width: auto;
  }
}

.bw-footer__tagline {
  margin: 16px 0 6px;
  font-style: italic;
  font-size: 18px;
  color: #f7eedc;
}

.bw-footer__desc {
  margin: 0;
  max-width: 340px;
  font-size: 13.5px;
  line-height: 1.65;
  color: rgba(247, 238, 220, 0.68);
}

.bw-footer__news {
  margin-top: 22px;
  max-width: 360px;
}

.bw-footer__news-label {
  display: block;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #f7eedc;
  margin-bottom: 8px;
}

.bw-footer__news-row {
  display: flex;
  gap: 8px;
}

.bw-footer__news-input {
  flex: 1;
  min-width: 0;
  height: 40px;
  padding: 0 12px;
  border-radius: var(--bw-radius-sm);
  border: 1px solid rgba(247, 238, 220, 0.2);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  font-size: 13.5px;
  outline: none;
  transition: border-color 150ms ease, background 150ms ease;

  &::placeholder {
    color: rgba(247, 238, 220, 0.5);
  }

  &:focus {
    border-color: #9dc286;
    background: rgba(255, 255, 255, 0.12);
  }
}

.bw-footer__news-msg {
  margin: 8px 0 0;
  font-size: 12.5px;
  color: #b7dfa0;

  &.is-error {
    color: #f3a4a4;
  }
}

.bw-footer__heading {
  font-family: var(--bw-font-sans);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #f7eedc;
  margin: 0 0 16px;
}

.bw-footer__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 14px;

  a {
    color: rgba(247, 238, 220, 0.72);
    transition: color 150ms ease;

    &:hover {
      color: #fff;
    }
  }
}

.bw-footer__bar {
  border-top: 1px solid rgba(247, 238, 220, 0.12);
}

.bw-footer__bar-inner {
  padding-block: 18px;
  display: flex;
  justify-content: space-between;
  font-size: 12.5px;
  color: rgba(247, 238, 220, 0.55);
}

@media (max-width: 1060px) {
  .bw-footer__top {
    grid-template-columns: 1.5fr 1fr 1fr;
  }
  .bw-footer__brand {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .bw-footer__top {
    grid-template-columns: 1fr 1fr;
    gap: 28px;
  }
  .bw-footer__news-row {
    flex-direction: column;
  }
  .bw-footer__bar-inner {
    flex-direction: column;
    gap: 6px;
    text-align: center;
  }
}
</style>
