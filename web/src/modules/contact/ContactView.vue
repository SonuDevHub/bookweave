<template>
  <div>
    <section class="bw-page-head">
      <div class="bw-container">
        <p class="bw-eyebrow">Editorial Enquiry</p>
        <h1>Tell us about your book.</h1>
        <p class="bw-lead">
          Share your manuscript details and publishing goals. Our team responds personally with clear next steps.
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
            <h3 class="bw-serif">Ready to upload now?</h3>
            <p class="bw-muted">If your cover and PDF are already prepared, skip the queue and submit directly.</p>
            <BwButton to="/author/publish" variant="primary" block>Open Author Studio</BwButton>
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
            <div class="bw-form-grid">
              <BwInput v-model="form.authorName" label="Full Name" placeholder="Your full name" required />
              <BwInput v-model="form.email" type="email" label="Email Address" placeholder="you@example.com" required />
            </div>

            <div class="bw-form-grid">
              <BwInput v-model="form.phone" label="Phone Number" placeholder="+91 ..." />
              <BwInput v-model="form.bookTitle" label="Working Book Title" placeholder="Title of your book" />
            </div>

            <div class="bw-form-grid">
              <BwSelect v-model="form.genre" label="Genre" placeholder="Select genre" :options="genreOptions" clearable />
              <BwSelect v-model="form.manuscriptStatus" label="Manuscript Stage" placeholder="Current stage" :options="stageOptions" clearable />
            </div>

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
              label="Tell us about your project"
              :maxlength="3000"
              placeholder="Share your goals, timeline, or questions..."
              required
            />

            <div>
              <BwButton variant="primary" size="lg" native-type="submit" :loading="submitting">
                Submit Enquiry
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
  bookTitle: '',
  genre: '',
  manuscriptStatus: '',
  services: [] as string[],
  message: '',
})

const serviceOptions = [
  'Editing & Proofreading',
  'Book Cover & Design',
  'Publishing & ISBN Support',
  'Printing & Distribution',
]

const genreOptions = [
  { label: 'Fiction', value: 'Fiction' },
  { label: 'Non-fiction', value: 'Non-fiction' },
  { label: 'Poetry', value: 'Poetry' },
  { label: 'Personal Growth', value: 'Personal Growth' },
  { label: 'Academic', value: 'Academic' },
  { label: 'Memoir', value: 'Memoir' },
  { label: "Children's", value: 'Children' },
  { label: 'Other', value: 'Other' },
]

const stageOptions = [
  { label: 'I have an idea', value: 'Idea' },
  { label: 'Still writing', value: 'In Progress' },
  { label: 'Needs editing', value: 'Editing' },
  { label: 'Manuscript is ready', value: 'Ready' },
]

function resetForm() {
  submitted.value = false
  form.authorName = ''
  form.email = ''
  form.phone = ''
  form.bookTitle = ''
  form.genre = ''
  form.manuscriptStatus = ''
  form.services = []
  form.message = ''
}

async function handleSubmit() {
  if (!form.authorName.trim() || !form.email.trim()) {
    ElMessage.warning('Please enter your name and email.')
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
      body: JSON.stringify(form),
    })
    submitted.value = true
    ElMessage.success('Your enquiry has been received.')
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
  gap: 18px;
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
