<script setup lang="ts">
import { messages } from '@/lib/language'
import { isOnline } from '@/lib/offline'
import { publicUrl } from '@/lib/site'

defineProps<{ file: string }>()
</script>

<template>
  <!-- The app itself is saved on the device, but the PDFs are too big for that. -->
  <a class="btn" :href="publicUrl(`books/${file}`)" download>
    <slot /><template v-if="!isOnline">{{ ` ${messages.frame.needsConnection}` }}</template>
  </a>
</template>
