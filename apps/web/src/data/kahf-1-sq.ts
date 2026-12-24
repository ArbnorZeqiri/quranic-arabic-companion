/**
 * The analysis of al-Kahf 18:1 in Albanian. It holds only the texts: the words and their forms come
 * from `kahf-1.ts`, so the two can't differ in their Arabic. The terms are in docs/ALBANIAN.md.
 */
import { kahf1, type AnalysedWord } from './kahf-1.ts'

export const kahf1MeaningSq =
  'Gjithë lavdërimi i përket Allahut, i Cili e zbriti Librin mbi robin e Tij dhe nuk vuri në të asnjë shtrembërim.'

const values: Record<string, string> = {
  'raf‘': 'raf‘',
  naṣb: 'naṣb',
  jarr: 'jarr',
  jazm: 'jazm',
  'jarr (in place)': 'jarr (në vend)',
  singular: 'njëjës',
  masculine: 'mashkullore',
  'masculine (in grammar only)': 'mashkullore (vetëm në gramatikë)',
  flexible: 'i ndryshueshëm',
  'non-flexible': 'i pandryshueshëm',
}

/** The meaning and the role of each part, in the order of `kahf-1.ts`. */
const texts: [gloss: string, role: string][] = [
  ['lavdërimi', 'Kryefjala (mubtada’) e fjalisë. E shquar për shkak të الْ.'],
  ['për, i takon', 'Pjesëz e jarr-it: emri pas saj është majrūr.'],
  ['Allahu', 'Majrūr pas لِـ. Bashkë me të, لِلّٰهِ është njoftimi (khabar) për الْحَمْدُ.'],
  ['i cili', 'Fjalë lidhore që përshkruan اللّٰهِ. Mbaresa e saj nuk ndryshon kurrë, prandaj statusi i saj është vetëm “në vend”.'],
  ['Ai zbriti', 'Folje në të shkuarën e Familjes IV (أَفْعَلَ: shkaktoj). Vepruesi i saj është përemri i fshehur هُوَ.'],
  ['mbi', 'Pjesëz e jarr-it.'],
  ['rob', 'Majrūr pas عَلَى. Nuk ka as tanwīn, as الْ (është “i lehtë”), sepse zotërohet nga fjala pasuese.'],
  ['i Tij', 'Zotëruesi (muḍāf ilayhi): “robi i Tij”. Ḍammah-ja e tij bëhet kasrah pas kasrah-s para saj.'],
  ['Libri', 'Kundrinori i أَنْزَلَ. Vjen pas عَلَى عَبْدِهِ, që është vënë përpara për të nderuar Pejgamberin ﷺ.'],
  ['dhe', 'Lidh fjalinë pasuese me atë para saj.'],
  ['nuk', 'Mohon të shkuarën dhe e vë në jazm foljen në të tashmen pas saj.'],
  ['bëj, vë', 'Folje në të tashmen në jazm (sukūn te shkronja e fundit) për shkak të لَمْ. Vepruesi i saj është هُوَ i fshehur.'],
  ['për, në', 'Pjesëz e jarr-it; para një përemri merr fatḥah.'],
  ['ai', 'I referohet Librit.'],
  ['shtrembërim', 'Kundrinori i يَجْعَلْ. I pashquar pas një mohimi: asnjë shtrembërim fare.'],
]

function translated(value: string | undefined): string | undefined {
  if (value === undefined) return
  const text = values[value]
  if (!text) throw new Error(`kahf-1-sq.ts has no Albanian word for "${value}"`)
  return text
}

let next = 0
export const kahf1Sq: AnalysedWord[] = kahf1.map(({ token, parts }) => ({
  token,
  parts: parts.map((part) => {
    const [gloss, role] = texts[next++]!
    return {
      ...part,
      gloss,
      role,
      status: translated(part.status),
      number: translated(part.number),
      gender: translated(part.gender),
      type: translated(part.type),
    }
  }),
}))
