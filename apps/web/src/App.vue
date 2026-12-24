<script setup lang="ts">
import { useTemplateRef } from 'vue'
import MessageText from '@/components/MessageText.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import SiteHeader from '@/components/SiteHeader.vue'
import UpdateNotice from '@/components/UpdateNotice.vue'
import { messages } from '@/lib/language'
import { navigation, openAfresh } from '@/lib/navigation'

const t = messages.frame
const main = useTemplateRef<HTMLElement>('main')
</script>

<template>
  <a class="skip" href="#main" @click.prevent="main?.focus()">{{ t.skip }}</a>
  <SiteHeader />
  <p class="status" role="status">{{ navigation.isSlow ? t.loading : '' }}</p>

  <main id="main" ref="main" tabindex="-1">
    <div v-if="navigation.failed" class="failed wrap">
      <h1>{{ messages.pages.failed }}</h1>
      <p>
        <MessageText :text="t.failed">
          <template #again="{ text }"><a :href="navigation.failed" @click.prevent="openAfresh(navigation.failed)">{{ text }}</a></template>
        </MessageText>
      </p>
    </div>
    <RouterView v-else />
  </main>

  <SiteFooter />
  <UpdateNotice />
</template>

<style scoped>
.skip {
  position: absolute;
  inset-inline-start: 1rem;
  inset-block-start: -3rem;
  background: var(--gold);
  color: var(--on-gold);
  padding: 0.5rem 0.9rem;
  z-index: 10;
  --focus: var(--gold);
}

.skip:focus {
  inset-block-start: 1rem;
}

.status:not(:empty) {
  position: fixed;
  inset-block-start: 0.75rem;
  inset-inline: 0;
  inline-size: fit-content;
  margin-inline: auto;
  padding: 0.4rem 1rem;
  border-radius: 3px;
  background: var(--gold);
  color: var(--on-gold);
  z-index: 5;
}

main {
  flex: 1;
}

.failed {
  display: grid;
  gap: 1rem;
  padding-block: 4rem;
}
</style>
