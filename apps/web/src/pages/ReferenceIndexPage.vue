<script setup lang="ts">
import ReviewNotice from '@/components/ReviewNotice.vue'
import { topicPath } from '@/content/pages'
import { glossary, topicGroups, type Topic } from '@/content/reference'
import { messages } from '@/lib/language'

const t = messages.referencePage

/** "Book 1" or "Books 1 and 4" */
const sources = (topic: Topic) => t.books([...new Set(topic.tables.map((table) => table.book))].sort())
</script>

<template>
  <div class="reference wrap">
    <header>
      <h1>{{ messages.pages.reference.title }}</h1>
      <p>{{ t.lead }}</p>
    </header>

    <RouterLink class="glossary" :to="topicPath(glossary)">
      <strong>{{ messages.topics[glossary.id] }}</strong>
      <span>{{ t.glossary }}</span>
    </RouterLink>

    <div class="groups">
      <section v-for="(group, i) in topicGroups" :key="group.id" :aria-labelledby="`group-${i}`">
        <h2 :id="`group-${i}`">{{ messages.topicGroups[group.id] }}</h2>
        <ul>
          <li v-for="topic in group.topics" :key="topic.id">
            <RouterLink :to="topicPath(topic)">{{ messages.topics[topic.id] }}</RouterLink>
            <span class="source">{{ sources(topic) }}</span>
          </li>
        </ul>
      </section>
    </div>

    <ReviewNotice>{{ t.notice }}</ReviewNotice>
  </div>
</template>

<style scoped>
.reference {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2.5rem;
  padding-block: clamp(2rem, 5vw, 3.5rem) clamp(3rem, 7vw, 5rem);
}

h1 {
  font-size: clamp(min(2rem, var(--h1-most)), 4.8vw, 3.2rem);
  font-variation-settings: 'opsz' 72;
  letter-spacing: -0.01em;
  margin-block-end: 0.9rem;
}

.glossary {
  display: grid;
  gap: 0.15rem;
  max-inline-size: var(--measure);
  padding: 0.9rem 1.1rem;
  border: 1px solid var(--ink-soft);
  border-radius: 3px;
  text-decoration: none;
}

.glossary strong {
  font-size: var(--h3);
  font-weight: 600;
  line-height: 1.3;
}

.glossary:hover strong {
  text-decoration: underline;
}

/* As many columns as fit, each at least 24rem wide, or the whole width on a narrow screen. */
.groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  gap: 2.5rem 3.5rem;
}

h2 {
  font-size: min(1.5rem, var(--h2-most));
}

ul {
  list-style: none;
  margin: 0.6rem 0 0;
  padding: 0;
}

li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0 1rem;
  padding-block: 0.55rem;
  border-block-end: 1px solid var(--paper-edge);
}

li a {
  font-weight: 500;
}

.source {
  font-size: var(--small);
  color: var(--ink-soft);
}
</style>
