# Arabic typography

## Fonts

| Use | Font | Class |
|---|---|---|
| Āyāt (Uthmani script) | Amiri Quran | `.quran` |
| Other Arabic (examples, labels, roots) | Amiri | `.ar`, `.ar-inline`, or any `:lang(ar)` element |
| Latin text | Literata (variable, with optical sizes) | default |

All three are self-hosted woff2 files in `apps/web/public/fonts/`.

## Rules

1. Every Arabic element gets `lang="ar"`. Block-level Arabic also gets `dir="rtl"`.
2. Arabic inside an English sentence goes in an element with `unicode-bidi: isolate` (`.ar-inline` does this), so punctuation around it stays in the right place.
3. Use logical CSS properties everywhere: `margin-inline-start`, `padding-block-end`, `inset-inline-start`, `text-align: start`.
4. Give Arabic more line height than Latin (1.9 to 2.2 for āyāt), so vowel marks above and below never collide with the next line.
5. Size Arabic about 1.3 times the surrounding Latin text, and multiply every Arabic `font-size` by `var(--arabic-scale)`: `calc(1.9rem * var(--arabic-scale))`. Without it, Arabic follows the English size and not its own. Text inside `InlineText.vue` or `.ar-inline` already has it.
6. Never apply italic or synthetic bold to Arabic. Set `font-style: normal` on Arabic inside italic text.
7. Do not letter-space Arabic: it breaks joining.
8. For keyboard navigation through right-to-left content, ArrowLeft moves forward (to the next word) and ArrowRight moves back.

9. The sign U+FDFA (one character for the blessing on the Prophet) isn't in Literata. In the published translation, `TranslationText.vue` gives it the class `ar-inline`, so Amiri draws it.

## Testing checklist

- Vowel marks and the small Quranic signs (small high seen, small waw, the end-of-āyah sign) render and do not overlap.
- Open tanween displays correctly in āyāt that contain it (for example al-Kahf 18:2).
- Mixed lines (English with Arabic) keep the right word order.
- Check in Chrome, Firefox and Safari, and on an Android phone and an iPhone.
