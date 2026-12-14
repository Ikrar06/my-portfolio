import type { ContactMessage } from './schema'

/**
 * The address that opens the writer's own mail app with their message in it,
 * signed with their name. Nothing is sent from the site: the message leaves
 * from the writer's account when they press send there, so the reply address
 * is theirs without asking for it.
 */
export function mailtoFor({ name, message }: ContactMessage, to: string, subject: string): string {
  const body = `${message.trim()}\n\n${name.trim()}`
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
