import type { Locale } from '@/i18n/routing'

/**
 * Every word the self-driving scene shows besides the names DQN and PPO, as
 * the study says it (content/en and content/id, projects/self-driving-car-rl.mdx):
 * "seven ray-cast distance sensors" and "nine discrete actions".
 */
export const COPY: Record<Locale, { sensors: string; actions: string; alt: string }> = {
  en: {
    sensors: '7 sensors',
    actions: '9 actions',
    alt: 'A DQN agent and a PPO agent learn to drive the same track side by side. Each car reads seven distance sensors and picks one of nine actions; the first try ends at the wall, the next one makes the lap.',
  },
  id: {
    sensors: '7 sensor',
    actions: '9 aksi',
    alt: 'Agen DQN dan agen PPO belajar mengemudi di lintasan yang sama secara berdampingan. Tiap mobil membaca tujuh sensor jarak dan memilih satu dari sembilan aksi; percobaan pertama berakhir di dinding, percobaan berikutnya menyelesaikan satu putaran.',
  },
}
