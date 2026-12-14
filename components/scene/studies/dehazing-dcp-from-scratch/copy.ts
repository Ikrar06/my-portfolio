import type { Locale } from '@/i18n/routing'

/** What a screen reader is told the scene shows, in the words of the study. */
export const ALT: Record<Locale, string> = {
  en: 'A hazy city image is read patch by patch; the darkest colour channel of each patch becomes the dark channel, which gives the atmospheric light and the transmission map, and the guided filter refines the map before the haze is lifted.',
  id: 'Citra kota berkabut dibaca petak demi petak; kanal warna tergelap di tiap petak menjadi dark channel, yang memberi cahaya atmosfer dan peta transmisi, lalu guided filter menghaluskan peta itu sebelum kabutnya diangkat.',
}

/** Names set over the drawing. They are the study's own symbols and terms, the same in both languages. */
export const EQUATION = 'I(x) = J(x) t(x) + A (1 - t(x))'
export const NAMES = { hazy: 'I(x)', clear: 'J(x)', dark: 'dark channel', transmission: 't(x)', atmosphere: 'A', filter: 'guided filter' } as const
