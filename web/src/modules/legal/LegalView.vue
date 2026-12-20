<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Policies &amp; Transparency</p>
        <h1>{{ content.title }}</h1>
        <p class="bw-lead">{{ content.summary }}</p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container bw-legal-layout">
        <aside class="bw-legal-nav">
          <RouterLink v-for="item in navItems" :key="item.to" :to="item.to" class="bw-legal-nav__link" active-class="is-active">
            {{ item.label }}
          </RouterLink>
        </aside>

        <article class="bw-legal-body">
          <p class="bw-legal-updated">Last updated: {{ content.updated }}</p>
          <section v-for="sec in content.sections" :key="sec.heading" class="bw-legal-section">
            <h2>{{ sec.heading }}</h2>
            <p v-for="para in sec.paragraphs" :key="para">{{ para }}</p>
          </section>
          <div class="bw-legal-contact">
            <p>Have questions about this policy? Reach our publishing desk at <a href="mailto:contact@thebookweave.com">contact@thebookweave.com</a>.</p>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ doc: 'privacy' | 'terms' | 'refund' | 'royalty' }>()

const navItems = [
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms of Service' },
  { to: '/refund-policy', label: 'Refund Policy' },
  { to: '/royalty-policy', label: 'Royalty Policy' },
]

const DOCS = {
  privacy: {
    title: 'Privacy Policy',
    summary: 'How BookWeave collects, stores, and protects reader and author information.',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        paragraphs: [
          'When you create a BookWeave account, submit an enquiry, or subscribe to our newsletter, we collect the details you provide such as your name, email address, phone number, and optional profile photo.',
          'For authors submitting books, we securely store manuscript PDF files, cover artwork, ISBN metadata, and optional payout details needed to record royalties.',
        ],
      },
      {
        heading: '2. Cookies & Sessions',
        paragraphs: [
          'BookWeave uses secure HttpOnly session cookies strictly for authentication, locale and currency preferences, and wishlist persistence. We do not sell your personal information to third parties.',
        ],
      },
      {
        heading: '3. Data Protection & Deletion',
        paragraphs: [
          'All passwords and one-time verification codes are cryptographically hashed, and expired OTPs are purged automatically. You may request account updates or removal anytime via contact@thebookweave.com.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    summary: 'Clear guidelines for readers, independent authors, and digital editions on BookWeave.',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Account Responsibilities',
        paragraphs: [
          'You are responsible for keeping your login credentials confidential and ensuring submitted contact and billing information is accurate.',
        ],
      },
      {
        heading: '2. Digital Editions & Licensing',
        paragraphs: [
          'Free and purchased eBooks unlocked in your BookWeave Library are licensed for personal, non-commercial reading in our online reader. Redistributing, scraping, or reselling protected PDF editions is prohibited.',
        ],
      },
      {
        heading: '3. Author Submissions & Rights',
        paragraphs: [
          'Authors retain full underlying copyright in their original manuscripts. By submitting a book to BookWeave, you confirm that you hold publishing rights to the text and cover artwork and authorize BookWeave to display and distribute the approved edition.',
        ],
      },
    ],
  },
  refund: {
    title: 'Refund Policy',
    summary: 'Fair cancellation and refund guidelines for digital books and publishing orders.',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Unpaid Reserved Orders',
        paragraphs: [
          'Orders placed while online payments are in reservation mode can be cancelled freely at any time from your Library before confirmation.',
        ],
      },
      {
        heading: '2. Digital eBooks',
        paragraphs: [
          'Because digital editions provide immediate reading access once fulfilled, paid eBooks are generally non-refundable. Exceptions are honoured for duplicate charges or verified technical defects where our team cannot deliver a readable copy.',
        ],
      },
      {
        heading: '3. Physical Editions via Partner Stores',
        paragraphs: [
          'Physical copies purchased through external bookstores such as Amazon or Flipkart follow the respective store’s return and refund policy.',
        ],
      },
    ],
  },
  royalty: {
    title: 'Royalty Policy',
    summary: 'How author earnings are calculated, logged monthly, and paid out transparently.',
    updated: 'December 2026',
    sections: [
      {
        heading: '1. Royalty Rates',
        paragraphs: [
          'Each published book displays its agreed royalty percentage inside Author Studio (typically 70% on net BookWeave digital sales unless otherwise agreed in writing).',
        ],
      },
      {
        heading: '2. Monthly Ledger Updates',
        paragraphs: [
          'Automated BookWeave digital orders and manually verified external print/distribution sales are logged by month in your Author Studio ledger, where you can export full CSV statements anytime.',
        ],
      },
      {
        heading: '3. Payout Schedule',
        paragraphs: [
          'Accrued balances are settled via bank transfer or UPI according to the payout details on your author profile. Reference IDs and paid dates are recorded directly on your Author Studio dashboard.',
        ],
      },
    ],
  },
}

const content = computed(() => DOCS[props.doc] || DOCS.privacy)
</script>

<style scoped lang="scss">
.bw-legal-layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: clamp(28px, 4vw, 56px);
  align-items: start;
}

.bw-legal-nav {
  position: sticky;
  top: 94px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  background: var(--bw-cream-subtle);
  border: 1px solid var(--bw-border);
  border-radius: var(--bw-radius-lg);
}

.bw-legal-nav__link {
  padding: 10px 14px;
  border-radius: var(--bw-radius-sm);
  font-size: 14px;
  font-weight: 500;
  color: var(--bw-muted);
  transition: all 140ms ease;

  &:hover {
    background: #fff;
    color: var(--bw-ink);
  }

  &.is-active {
    background: var(--bw-primary);
    color: #fff;
    font-weight: 600;
  }
}

.bw-legal-body {
  max-width: 780px;
}

.bw-legal-updated {
  font-size: 13px;
  font-weight: 600;
  color: var(--bw-secondary);
  margin: 0 0 24px;
}

.bw-legal-section {
  margin-bottom: 30px;

  h2 {
    font-size: 24px;
    margin-bottom: 10px;
  }

  p {
    margin: 0 0 12px;
    font-size: 15.5px;
    line-height: 1.75;
    color: var(--bw-text);
  }
}

.bw-legal-contact {
  margin-top: 32px;
  padding: 20px 22px;
  border-radius: var(--bw-radius);
  background: var(--bw-cream-subtle);
  border: 1px solid var(--bw-border);
  font-size: 14.5px;

  p { margin: 0; }
  a { color: var(--bw-primary); font-weight: 600; }
}

@media (max-width: 820px) {
  .bw-legal-layout {
    grid-template-columns: 1fr;
  }
  .bw-legal-nav {
    position: static;
    flex-direction: row;
    flex-wrap: nowrap;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    padding-bottom: 4px;

    &::-webkit-scrollbar { display: none; }
    .bw-legal-nav__link { white-space: nowrap; flex-shrink: 0; }
  }
}
</style>
