import type { Locale } from '@/i18n/routing'

/**
 * Every word agent-hub's scene sets in type, as the study itself writes it
 * (content/en and content/id, projects/agent-hub.mdx). The command and the
 * names of Git things are the same in both languages, as they are there.
 */
export const COMMAND = 'agent run "<prompt>"'
export const WORKING_TREE = 'working tree'
export const WORKTREE = 'Git worktree'
/** The button in the VS Code panel that lets a stopped run go on. */
export const RESUME = 'resume'

/** The fixed stages of the pipeline, in their order. */
export const STAGES: Record<Locale, readonly string[]> = {
  en: ['intake', 'planning', 'coding', 'testing', 'fixing', 'reviewing', 'documentation', 'pull request'],
  id: ['intake', 'perencanaan', 'coding', 'pengujian', 'perbaikan', 'review', 'dokumentasi', 'pull request'],
}

export const WAITING: Record<Locale, string> = { en: 'waiting at a gate', id: 'menunggu di gerbang' }
export const QUEUE: Record<Locale, string> = { en: 'queue', id: 'antrean' }

/** What a screen reader is told the scene shows. */
export const ALT: Record<Locale, string> = {
  en: 'A prompt starts a run in its own Git worktree, apart from the working tree. It goes through eight fixed stages, waits at a gate until a person resumes it, and ends in a pull request while a second run waits in the queue.',
  id: 'Sebuah prompt memulai run di Git worktree-nya sendiri, terpisah dari working tree. Run melewati delapan tahapan tetap, menunggu di gerbang sampai ada orang yang melanjutkannya, lalu berakhir sebagai pull request sementara run kedua menunggu di antrean.',
}
