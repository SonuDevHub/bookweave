<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Publication Enquiry</p>
        <h1>Tell us about yourself &amp; your book.</h1>
        <p class="bw-lead">
          Share your details, manuscript info, and publishing goals. Our team will review your submission, contact you personally, and create your BookWeave account and book.
        </p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container bw-contact-layout">
        <aside class="bw-contact-info">
          <div class="bw-contact-info__card">
            <h2 class="bw-serif">Direct Desk</h2>
            <p class="bw-muted">Prefer a quick conversation before submitting your manuscript?</p>
            <ul>
              <li><Mail :size="16" /> <a href="mailto:contact@thebookweave.com">contact@thebookweave.com</a></li>
              <li><MessageCircle :size="16" /> <a href="https://wa.me/918929818310" target="_blank" rel="noopener noreferrer">WhatsApp Support</a></li>
              <li><Clock :size="16" /> <span>Typical reply within 1 business day</span></li>
            </ul>
          </div>
          <div class="bw-contact-info__card is-cream">
            <h3 class="bw-serif">How onboarding works</h3>
            <ol class="bw-onboard-steps">
              <li>Submit this form with your details &amp; book info.</li>
              <li>Our editorial desk reviews and contacts you personally.</li>
              <li>We create your author account, add your book, and send your login details.</li>
            </ol>
            <BwButton to="/login" variant="neutral" block>Already have an account? Sign in</BwButton>
          </div>
        </aside>

        <div class="bw-surface-card bw-contact-form-wrap">
          <div v-if="submitted" class="bw-submitted">
            <span class="bw-submitted__icon"><CheckCircle2 :size="30" /></span>
            <h2 class="bw-serif">Enquiry received</h2>
            <p class="bw-muted">Thank you for reaching out to BookWeave. Our editorial team will contact you shortly.</p>
            <div style="display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; margin-top: 8px">
              <BwButton to="/books" variant="primary">Explore Books</BwButton>
              <BwButton variant="neutral" @click="resetForm">Send another</BwButton>
            </div>
          </div>

          <form v-else class="bw-form" @submit.prevent="handleSubmit">
            <div class="bw-form-section">
              <h2 class="bw-form-section__title">1. About You</h2>
              <div class="bw-form-grid">
                <BwInput v-model="form.authorName" label="Full Name" placeholder="Your full name" required />
                <BwInput v-model="form.email" type="email" label="Email Address" placeholder="you@example.com" required />
              </div>

              <div class="bw-form-grid">
                <BwInput v-model="form.phone" label="Phone / WhatsApp Number" placeholder="+91 ..." required />
                <BwInput v-model="form.city" label="City &amp; Country" placeholder="e.g. Jaipur, India" />
              </div>

              <BwInput
                v-model="form.websiteOrSocial"
                label="Website or Social Profile (optional)"
                placeholder="https://instagram.com/... or portfolio link"
              />

              <BwInput
                v-model="form.authorBio"
                type="textarea"
                :rows="3"
                :maxlength="2500"
                label="Short Author Bio (optional)"
                placeholder="Tell readers a little about yourself, your background, or writing journey..."
              />
            </div>

            <div class="bw-form-section">
              <h2 class="bw-form-section__title">2. About Your Book</h2>
              <div class="bw-form-grid">
                <BwInput v-model="form.bookTitle" label="Working Book Title" placeholder="Title of your book" required />
                <BwSelect v-model="form.genre" label="Genre" placeholder="Select genre" :options="genreOptions" clearable />
              </div>

              <div class="bw-form-grid">
                <BwSelect v-model="form.language" label="Book Language" :options="languageOptions" />
                <BwSelect v-model="form.manuscriptStatus" label="Manuscript Stage" placeholder="Current stage" :options="stageOptions" clearable />
              </div>

              <div class="bw-form-grid">
                <BwInput
                  v-model="form.estimatedPages"
                  type="number"
                  label="Estimated Pages (optional)"
                  placeholder="e.g. 180"
                />
                <BwSelect v-model="form.publishingGoal" label="Publishing Format" placeholder="Select format" :options="formatOptions" clearable />
              </div>

              <div class="bw-form-grid">
                <BwSelect v-model="form.isbnStatus" label="ISBN Status" placeholder="Select option" :options="isbnOptions" clearable />
                <BwSelect v-model="form.targetLaunchTimeline" label="Target Launch Timeline" placeholder="When do you want to publish?" :options="timelineOptions" clearable />
              </div>
            </div>

            <div class="bw-form-section">
              <h2 class="bw-form-section__title">3. Services &amp; Project Details</h2>
              <div>
                <label class="bw-field-label">Services you're interested in</label>
                <div class="bw-svc-checks">
                  <label v-for="s in serviceOptions" :key="s" class="bw-check-pill" :class="{ 'is-checked': form.services.includes(s) }">
                    <input type="checkbox" :value="s" v-model="form.services" hidden />
                    <span>{{ s }}</span>
                  </label>
                </div>
              </div>

              <BwInput
                v-model="form.message"
                type="textarea"
                :rows="5"
                label="About your book &amp; publishing goals"
                :maxlength="5000"
                placeholder="Share a short summary of your book, target audience, or any questions for our editorial team..."
                required
              />
            </div>

            <div>
              <BwButton variant="primary" size="lg" native-type="submit" :loading="submitting">
                Submit Publication Enquiry
              </BwButton>
            </div>
          </form>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { CheckCircle2, Clock, Mail, MessageCircle } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { apiRequest } from '@/api/client'
import BwInput from '@/components/ui/BwInput.vue'
import BwSelect from '@/components/ui/BwSelect.vue'
import BwButton from '@/components/ui/BwButton.vue'

const submitting = ref(false)
const submitted = ref(false)

const form = reactive({
  authorName: '',
  email: '',
  phone: '',
  city: '',
  websiteOrSocial: '',
  authorBio: '',
  bookTitle: '',
  genre: '',
  language: 'en',
  manuscriptStatus: '',
  estimatedPages: '',
  publishingGoal: '',
  isbnStatus: '',
  targetLaunchTimeline: '',
  services: [] as string[],
  message: '',
})

const serviceOptions = [
  'Editing & Proofreading',
  'Book Cover & Design',
  'Publishing & ISBN Support',
  'Printing & Distribution',
  'Marketing & Launch',
]

const genreOptions = [
  { label: 'Fiction', value: 'Fiction' },
  { label: 'Literary', value: 'Literary' },
  { label: 'Non-fiction', value: 'Non-fiction' },
  { label: 'Poetry', value: 'Poetry' },
  { label: 'Personal Growth', value: 'Personal Growth' },
  { label: 'Academic', value: 'Academic' },
  { label: 'Memoir', value: 'Memoir' },
  { label: 'Biography', value: 'Biography' },
  { label: 'Business', value: 'Business' },
  { label: "Children's", value: 'Children' },
  { label: 'Other', value: 'Other' },
]

const languageOptions = [
  { label: 'English', value: 'en' },
  { label: 'Hindi', value: 'hi' },
  { label: 'Other', value: 'other' },
]

const stageOptions = [
  { label: 'I have an idea', value: 'Idea' },
  { label: 'Still writing', value: 'In Progress' },
  { label: 'First draft complete', value: 'First Draft' },
  { label: 'Needs editing', value: 'Editing' },
  { label: 'Manuscript is ready', value: 'Ready' },
]

const formatOptions = [
  { label: 'eBook Only', value: 'eBook Only' },
  { label: 'Print + eBook', value: 'Print + eBook' },
  { label: 'Print Only', value: 'Print Only' },
  { label: 'Not Sure Yet', value: 'Not Sure Yet' },
]

const isbnOptions = [
  { label: 'Need ISBN Support', value: 'Need ISBN' },
  { label: 'Already Have ISBN', value: 'Already Have ISBN' },
  { label: 'Not Sure', value: 'Not Sure' },
]

const timelineOptions = [
  { label: 'Within 1 month', value: 'Within 1 month' },
  { label: '1–3 months', value: '1-3 months' },
  { label: '3–6 months', value: '3-6 months' },
  { label: 'Flexible', value: 'Flexible' },
]

function resetForm() {
  submitted.value = false
  form.authorName = ''
  form.email = ''
  form.phone = ''
  form.city = ''
  form.websiteOrSocial = ''
  form.authorBio = ''
  form.bookTitle = ''
  form.genre = ''
  form.language = 'en'
  form.manuscriptStatus = ''
  form.estimatedPages = ''
  form.publishingGoal = ''
  form.isbnStatus = ''
  form.targetLaunchTimeline = ''
  form.services = []
  form.message = ''
}

async function handleSubmit() {
  if (!form.authorName.trim() || !form.email.trim()) {
    ElMessage.warning('Please enter your name and email.')
    return
  }
  if (!form.phone.trim()) {
    ElMessage.warning('Please provide a phone or WhatsApp number so our team can reach you.')
    return
  }
  if (!form.bookTitle.trim()) {
    ElMessage.warning('Please enter your working book title.')
    return
  }
  if (form.message.trim().length < 10) {
    ElMessage.warning('Please share at least 10 characters about your book.')
    return
  }
  submitting.value = true
  try {
    await apiRequest('/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        estimatedPages: form.estimatedPages ? Number(form.estimatedPages) : null,
      }),
    })
    submitted.value = true
    ElMessage.success('Your publication enquiry has been received.')
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to submit enquiry.')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-contact-layout {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 28px;
  align-items: start;
}

.bw-contact-info {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.bw-contact-info__card {
  padding: 24px;
  border-radius: var(--bw-radius-lg);
  border: 1px solid var(--bw-border);
  background: #fff;
  box-shadow: var(--bw-shadow-xs);

  &.is-cream { background: var(--bw-cream-subtle); }

  h2 { font-size: 24px; }
  h3 { font-size: 21px; }
  p { margin: 8px 0 18px; font-size: 14px; line-height: 1.6; }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 14px;

    li {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--bw-text);

      svg { color: var(--bw-primary); flex-shrink: 0; }
      a:hover { color: var(--bw-primary); }
    }
  }
}

.bw-contact-form-wrap {
  padding: 32px;
}

.bw-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.bw-form-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--bw-border);

  &:last-of-type {
    padding-bottom: 0;
    border-bottom: 0;
  }
}

.bw-form-section__title {
  margin: 0;
  font-family: var(--bw-font-serif);
  font-size: 20px;
  color: var(--bw-ink);
}

.bw-onboard-steps {
  margin: 10px 0 18px;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--bw-muted);
}

.bw-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.bw-field-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: var(--bw-ink);
  margin-bottom: 8px;
}

.bw-svc-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bw-check-pill {
  padding: 8px 14px;
  border-radius: var(--bw-radius-sm);
  border: 1px solid var(--bw-border-strong);
  background: #fff;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--bw-text);
  cursor: pointer;
  transition: all 140ms ease;

  &:hover { border-color: var(--bw-primary); }
  &.is-checked {
    background: var(--bw-primary-soft);
    border-color: var(--bw-primary);
    color: var(--bw-primary-hover);
    font-weight: 600;
  }
}

.bw-submitted {
  padding: 40px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;

  h2 { font-size: 28px; }
  p { margin: 0; max-width: 420px; }
}

.bw-submitted__icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--bw-success-soft);
  color: var(--bw-success);
  display: grid;
  place-items: center;
}

@media (max-width: 860px) {
  .bw-contact-layout { grid-template-columns: 1fr; }
  .bw-form-grid { grid-template-columns: 1fr; }
}
</style>
