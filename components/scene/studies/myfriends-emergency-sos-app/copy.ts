/**
 * The words of the MyFriends scene, each as the study writes it in its own
 * language (content/en|id/projects/myfriend.mdx). The threshold and the
 * cancel payload are the same in both.
 */
type Words = { en: string; id: string }

/** The widget, after "Slide-to-Send Widget" / "Widget Geser-untuk-Kirim". */
export const SLIDE: Words = { en: 'slide to send', id: 'geser untuk kirim' }

/** The 80% drag threshold of the slide. */
export const THRESHOLD_LABEL = '80%'

/** The payload that tears every layer down. */
export const CANCELLED = 'sos_cancelled'

/**
 * The three layers, as the study names them, top to bottom, and the one word
 * of each name that is kept on a phone-sized card.
 */
export const LAYERS: readonly (Words & { short: Words })[] = [
  { en: 'foreground timer', id: 'timer latar depan', short: { en: 'timer', id: 'timer' } },
  { en: 'background isolate', id: 'isolate latar belakang', short: { en: 'isolate', id: 'isolate' } },
  { en: 'scheduled alarms', id: 'alarm terjadwal', short: { en: 'alarms', id: 'alarm' } },
]

/** The phone states of the study's tests, left to right, as its takeaways list them. */
export const STATES: readonly Words[] = [
  { en: 'foreground', id: 'latar depan' },
  { en: 'background', id: 'latar belakang' },
  { en: 'terminated', id: 'dimatikan' },
]

export const ALT: Words = {
  en: 'An SOS slid past 80% goes out through three notification layers: a foreground timer, a background isolate and scheduled alarms. Each reaches the phone states it was built for, until phones in the foreground, in the background and terminated all ring, and one cancel stops all three layers at once.',
  id: 'SOS yang digeser melewati 80% dikirim lewat tiga lapis notifikasi: timer latar depan, isolate latar belakang, dan alarm terjadwal. Tiap lapis menjangkau keadaan ponsel yang menjadi tugasnya, sampai ponsel di latar depan, di latar belakang, dan yang aplikasinya dimatikan semuanya berbunyi, lalu satu pembatalan menghentikan ketiga lapis sekaligus.',
}
