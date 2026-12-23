<script setup lang="ts">
import { changeSettings, settings, SIZES, THEMES } from '@/lib/settings'

// `Record` with the type of the list: TypeScript reports a choice that has no name here.
const sizeNames: Record<(typeof SIZES)[number], string> = {
  normal: 'Normal',
  large: 'Large',
  larger: 'Larger',
  largest: 'Largest',
}
const themeNames: Record<(typeof THEMES)[number], string> = {
  device: 'Same as my device',
  light: 'Light',
  dark: 'Dark',
}
</script>

<template>
  <div class="settings">
    <!-- `popover` is built into the browser: the button opens and closes the panel, and so do
         Escape and a click outside it. -->
    <button type="button" popovertarget="reading-settings">
      <span class="icon" aria-hidden="true">Aa</span>
      <span class="name">Reading settings</span>
    </button>

    <div id="reading-settings" class="panel" popover role="group" aria-label="Reading settings">
      <fieldset>
        <legend>Arabic text size</legend>
        <label v-for="size in SIZES" :key="size">
          <input
            type="radio"
            name="arabic-size"
            :checked="settings.arabic === size"
            @change="changeSettings({ arabic: size })"
          />
          {{ sizeNames[size] }}
        </label>
      </fieldset>
      <fieldset>
        <legend>English text size</legend>
        <label v-for="size in SIZES" :key="size">
          <input
            type="radio"
            name="english-size"
            :checked="settings.english === size"
            @change="changeSettings({ english: size })"
          />
          {{ sizeNames[size] }}
        </label>
      </fieldset>
      <fieldset>
        <legend>Colours</legend>
        <label v-for="theme in THEMES" :key="theme">
          <input
            type="radio"
            name="theme"
            :checked="settings.theme === theme"
            @change="changeSettings({ theme })"
          />
          {{ themeNames[theme] }}
        </label>
      </fieldset>
    </div>
  </div>
</template>

<style scoped>
button {
  display: flex;
  align-items: baseline;
  gap: 0.5em;
  padding: 0.3em 0.7em;
  border: 1px solid var(--on-lapis-line);
  border-radius: 3px;
  background: none;
  color: var(--on-lapis);
  font: inherit;
  cursor: pointer;
}

button:hover {
  border-color: var(--on-lapis);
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

@media (max-width: 40rem) {
  .panel {
    inset-block-start: 6.6em;
  }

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
</style>
