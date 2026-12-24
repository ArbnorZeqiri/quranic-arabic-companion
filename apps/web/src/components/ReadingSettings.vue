<script setup lang="ts">
import MessageText from '@/components/MessageText.vue'
import { messages } from '@/lib/language'
import { changeSettings, resetSettings, settings, SIZES, THEMES } from '@/lib/settings'

const t = messages.settings
</script>

<template>
  <div class="settings">
    <!-- `popover` is built into the browser: the button opens and closes the panel, and so do
         Escape and a click outside it. -->
    <button type="button" class="open" popovertarget="reading-settings">
      <span class="icon" aria-hidden="true">Aa</span>
      <span class="name">{{ t.title }}</span>
    </button>

    <div id="reading-settings" class="panel" popover role="group" :aria-label="t.title">
      <fieldset>
        <legend>{{ t.arabicSize }}</legend>
        <label v-for="size in SIZES" :key="size">
          <input
            type="radio"
            name="arabic-size"
            :checked="settings.arabic === size"
            @change="changeSettings({ arabic: size })"
          />
          {{ t.sizes[size] }}
        </label>
      </fieldset>
      <fieldset>
        <legend>{{ t.textSize }}</legend>
        <label v-for="size in SIZES" :key="size">
          <input
            type="radio"
            name="english-size"
            :checked="settings.english === size"
            @change="changeSettings({ english: size })"
          />
          {{ t.sizes[size] }}
        </label>
      </fieldset>
      <fieldset>
        <legend>{{ t.colours }}</legend>
        <label v-for="theme in THEMES" :key="theme">
          <input
            type="radio"
            name="theme"
            :checked="settings.theme === theme"
            @change="changeSettings({ theme })"
          />
          {{ t.themes[theme] }}
        </label>
      </fieldset>

      <button type="button" class="reset" @click="resetSettings">{{ t.reset }}</button>

      <!-- Last, so that nothing moves away from under the pointer when it grows. -->
      <p class="preview"><MessageText :text="t.preview" /></p>
    </div>
  </div>
</template>

<style scoped>
button {
  padding: 0.3em 0.7em;
  border: 1px solid var(--on-lapis-line);
  border-radius: 3px;
  background: none;
  color: var(--on-lapis);
  font: inherit;
  cursor: pointer;
}

button:hover {
  border-color: currentColor;
}

.open {
  display: flex;
  align-items: baseline;
  gap: 0.5em;
}

.icon {
  font-weight: 600;
}

/* An open popover lies above the page and is placed in the window, not in its parent. */
.panel {
  inset-block: 4.4em auto;
  inset-inline: auto max(var(--gutter), (100vw - var(--page)) / 2 + var(--gutter));
  inline-size: min(25em, 100vw - 2 * var(--gutter));
  max-block-size: calc(100vh - 5.6em);
  margin: 0;
  padding: 1.1em 1.25em 1.25em;
  overflow-y: auto;
  border: 1px solid var(--control-line);
  border-radius: 3px;
  background: var(--paper);
  color: var(--ink);
  --focus: var(--ink);
}

fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35em 1.1em;
  margin: 0;
  padding: 0;
  border: 0;
}

fieldset + fieldset {
  margin-block-start: 1.1em;
}

legend {
  padding: 0;
  margin-block-end: 0.35em;
  font-weight: 600;
}

label {
  display: flex;
  align-items: center;
  gap: 0.4em;
  cursor: pointer;
}

input {
  inline-size: 1.1em;
  block-size: 1.1em;
  margin: 0;
  accent-color: var(--ink);
}

.reset {
  margin-block-start: 1.2em;
  border-color: var(--control-line);
  color: inherit;
}

/* The only thing in the panel that has the size of the text on the page. */
.preview {
  margin-block-start: 1em;
  padding-block-start: 0.8em;
  border-block-start: 1px solid var(--paper-edge);
  font-size: var(--text);
}

@media (max-width: 40rem) {
  /* Only the icon shows. The name is still there for screen readers. */
  .name {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

/* A browser that doesn't know popovers, such as Firefox before 125, would show the panel all the
   time, over the page. There the settings are left out. */
@supports not selector(:popover-open) {
  .settings {
    display: none;
  }
}
</style>
