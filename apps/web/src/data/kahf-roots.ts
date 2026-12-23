/**
 * Roots and verb families of words in al-Kahf 1–10. Book 1 explains these āyāt but teaches no
 * roots yet, so they come from Book 2, and only where it states them for this word or for
 * another form of it that it lists under the same root. `label` is the word as it stands in the
 * word table of Book 1, and `chapter` and `section` say where Book 2 gives the root.
 * `apps/web/test/reader.test.ts` checks both.
 */
export interface KahfRoot {
  ayah: number
  label: string
  root: string
  /** Only for verbs, and for nouns that Book 2 lists under a family. */
  family?: string
  chapter: string
  /** Missing when the root stands before the first section of the chapter. */
  section?: string
}

const WRITING = { chapter: '1', section: 'what-is-a-root' }
const FINDING = { chapter: '1', section: 'finding-the-root-letters' }
const MEANINGS = { chapter: '1', section: 'root-meanings-are-families-of-meaning' }
const WORKED = { chapter: '8', section: 'worked-examples-from-surat-al-kahf' }

export const kahfRoots: KahfRoot[] = [
  { ayah: 1, label: 'أَنْزَلَ', root: 'ن ز ل', ...WRITING },
  { ayah: 1, label: 'عَبْدِ', root: 'ع ب د', ...FINDING },
  { ayah: 1, label: 'الْكِتَابَ', root: 'ك ت ب', ...WRITING },
  { ayah: 1, label: 'يَجْعَلْ', root: 'ج ع ل', family: 'I', ...WORKED },
  { ayah: 2, label: 'يُنْذِرَ', root: 'ن ذ ر', family: 'IV', ...WORKED },
  { ayah: 2, label: 'يُبَشِّرَ', root: 'ب ش ر', family: 'II', ...WORKED },
  { ayah: 2, label: 'الْمُؤْمِنِينَ', root: 'أ م ن', family: 'IV', ...WORKED },
  { ayah: 2, label: 'يَعْمَلُونَ', root: 'ع م ل', ...FINDING },
  { ayah: 2, label: 'الصَّالِحَاتِ', root: 'ص ل ح', ...FINDING },
  { ayah: 4, label: 'يُنْذِرَ', root: 'ن ذ ر', family: 'IV', ...WORKED },
  { ayah: 4, label: 'قَالُوا', root: 'ق و ل', ...WRITING },
  { ayah: 4, label: 'اتَّخَذَ', root: 'أ خ ذ', family: 'VIII', ...WORKED },
  { ayah: 5, label: 'عِلْمٍ', root: 'ع ل م', chapter: 'introduction' },
  { ayah: 5, label: 'كَبُرَتْ', root: 'ك ب ر', ...MEANINGS },
  { ayah: 5, label: 'أَفْوَاهِ', root: 'ف و ه', ...FINDING },
  { ayah: 5, label: 'يَقُولُونَ', root: 'ق و ل', ...WRITING },
  { ayah: 6, label: 'بَاخِعٌ', root: 'ب خ ع', family: 'I', ...WORKED },
  { ayah: 6, label: 'يُؤْمِنُوا', root: 'أ م ن', family: 'IV', ...WORKED },
  { ayah: 7, label: 'جَعَلْنَا', root: 'ج ع ل', family: 'I', ...WORKED },
  { ayah: 7, label: 'نَبْلُوَ', root: 'ب ل و', family: 'I', ...WORKED },
  { ayah: 8, label: 'جَاعِلُونَ', root: 'ج ع ل', family: 'I', ...WORKED },
  { ayah: 9, label: 'الْكَهْفِ', root: 'ك ه ف', ...WRITING },
  { ayah: 10, label: 'الْكَهْفِ', root: 'ك ه ف', ...WRITING },
  { ayah: 10, label: 'قَالُوا', root: 'ق و ل', ...WRITING },
  { ayah: 10, label: 'رَحْمَةً', root: 'ر ح م', ...WRITING },
  { ayah: 10, label: 'هَيِّئْ', root: 'ه ي أ', family: 'II', ...WORKED },
  { ayah: 10, label: 'رَشَدًا', root: 'ر ش د', ...MEANINGS },
]
