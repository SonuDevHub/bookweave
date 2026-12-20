<template>
  <div>
    <section class="bw-page-head bw-page-head--centered">
      <div class="bw-container bw-container--narrow">
        <p class="bw-eyebrow bw-eyebrow--sage">Publication Enquiry</p>
        <h1>Tell us about your book.</h1>
        <p class="bw-lead">
          Share your details, manuscript info, and publishing goals. Our team reviews every submission, contacts you personally, and creates your author account and book.
        </p>
      </div>
    </section>

    <section class="bw-section bw-section--compact">
      <div class="bw-container bw-contact-wrap">
        <div v-if="submitted" class="bw-submitted">
          <span class="bw-submitted__icon"><CheckCircle2 :size="30" /></span>
          <h2>Enquiry received</h2>
          <p class="bw-muted">
            Thank you for reaching out to BookWeave. Our editorial team will contact you personally and set up your account and book.
          </p>
          <div class="bw-submitted__actions">
            <BwButton to="/books" variant="primary" size="lg">Explore Books</BwButton>
            <BwButton variant="neutral" size="lg" @click="resetForm">Send another</BwButton>
          </div>
        </div>

        <template v-else>
          <div class="bw-contact-intro">
            <div>
              <h2>Your project details</h2>
              <p>Fields marked with * are required. Reply typically within 1 business day.</p>
            </div>
            <div class="bw-contact-direct">
              <a href="mailto:contact@thebookweave.com"><Mail :size="15" /> Email Desk</a>
              <a href="https://wa.me/918929818310" target="_blank" rel="noopener noreferrer"><MessageCircle :size="15" /> WhatsApp</a>
            </div>
          </div>

          <form class="bw-form" @submit.prevent="handleSubmit">
            <!-- 01 — About You -->
            <fieldset class="bw-fieldset">
              <legend class="bw-legend">01 — About you</legend>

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
            </fieldset>

            <!-- 02 — About Your Book -->
            <fieldset class="bw-fieldset">
              <legend class="bw-legend">02 — About your book</legend>

              <div class="bw-form-grid">
                <BwInput v-model="form.bookTitle" label="Working Book Title" placeholder="Title of your book" required />
                <BwSelect v-model="form.genre" label="Genre" placeholder="Choose a genre" :options="genreOptions" clearable />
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
            </fieldset>

            <!-- 03 — Services -->
            <fieldset class="bw-fieldset">
              <legend class="bw-legend">03 — How can we help?</legend>
              <p class="bw-fieldset-hint">Select any services you would like to discuss.</p>
              <div class="bw-svc-list">
                <label
                  v-for="s in serviceOptions"
                  :key="s"
                  class="bw-svc-check"
                  :class="{ 'is-checked': form.services.includes(s) }"
                >
                  <input type="checkbox" :value="s" v-model="form.services" />
                  <span>{{ s }}</span>
                </label>
              </div>
            </fieldset>

            <!-- 04 — Anything else -->
            <fieldset class="bw-fieldset">
              <legend class="bw-legend">04 — Anything else?</legend>
              <BwInput
                v-model="form.message"
                type="textarea"
                :rows="5"
                label="About your book &amp; publishing goals"
                :maxlength="5000"
                placeholder="Share a short summary of your book, target audience, or any questions for our editorial team..."
                required
              />
              <p class="bw-char-count bw-tabular">{{ form.message.length }}/5000</p>
            </fieldset>

            <!-- Submit -->
            <div class="bw-submit-band">
              <BwButton variant="primary" size="lg" native-type="submit" :loading="submitting" class="bw-submit-btn">
                Send your enquiry
                <ArrowRight :size="16" />
              </BwButton>

              <p class="bw-submit-note">
                <CheckCircle2 :size="15" />
                <span>Our team will contact you personally and create your BookWeave account &amp; book listing.</span>
              </p>

              <p class="bw-signin-hint">
                Already have an account?
                <RouterLink to="/login">Sign in to Author Studio</RouterLink>
              </p>
            </div>
          </form>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ArrowRight, CheckCircle2, Mail, MessageCircle } from 'lucide-vue-next'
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
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err: any) {
    ElMessage.error(err?.message || 'Unable to submit enquiry.')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.bw-contact-wrap {
  max-width: 780px;
}

.bw-contact-intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding-bottom: 24px;
  margin-bottom: 32px;
  border-bottom: 1px solid var(--bw-border);

  h2 {
    font-size: clamp(24px, 3vw, 30px);
    font-weight: 400;
  }

  p {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--bw-muted);
  }
}

.bw-contact-direct {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;

  a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--bw-primary);

    &:hover {
      color: var(--bw-primary-hover);
      text-decoration: underline;
    }
  }
}

.bw-form {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.bw-fieldset {
  border: 0;
  margin: 0;
  padding: 28px 0 0;
  border-top: 1px solid var(--bw-border);
  display: flex;
  flex-direction: column;
  gap: 18px;

  &:first-child {
    border-top: 0;
    padding-top: 0;
  }
}

.bw-legend {
  float: left;
  width: 100%;
  margin-bottom: 6px;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--bw-ink);
}

.bw-fieldset-hint {
  margin: -6px 0 0;
  font-size: 14px;
  color: var(--bw-muted);
}

.bw-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}

.bw-svc-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 32px;
}

.bw-svc-check {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px 0;
  border-bottom: 1px solid var(--bw-border);
  font-size: 14px;
  color: var(--bw-ink);
  cursor: pointer;
  transition: color 160ms ease;

  input {
    width: 17px;
    height: 17px;
    accent-color: var(--bw-primary);
    cursor: pointer;
  }

  &.is-checked {
    color: var(--bw-primary);
    font-weight: 600;
  }
}

.bw-char-count {
  margin: -10px 0 0;
  text-align: right;
  font-size: 12px;
  color: var(--bw-muted);
}

.bw-submit-band {
  border-top: 1px solid var(--bw-border);
  padding-top: 26px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}

.bw-submit-note {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--bw-muted);

  svg {
    color: var(--bw-primary);
    flex-shrink: 0;
    margin-top: 2px;
  }
}

.bw-signin-hint {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: var(--bw-muted);

  a {
    color: var(--bw-primary);
    font-weight: 600;
    margin-left: 4px;

    &:hover { text-decoration: underline; }
  }
}

.bw-submitted {
  padding: 56px 20px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;

  h2 {
    font-size: 32px;
    font-weight: 400;
  }

  p {
    margin: 0;
    max-width: 440px;
    font-size: 15px;
    line-height: 1.65;
  }
}

.bw-submitted__icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: var(--bw-success-soft);
  color: var(--bw-success);
  display: grid;
  place-items: center;
}

.bw-submitted__actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 10px;
}

@media (max-width: 640px) {
  .bw-form-grid,
  .bw-svc-list {
    grid-template-columns: 1fr;
  }

  .bw-submit-btn {
    width: 100%;
  }
}
</style>
