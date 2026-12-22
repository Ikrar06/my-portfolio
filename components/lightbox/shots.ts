import type { Box } from '@/components/lightbox/fly'

/** One image as the lightbox shows it. `preview` is the small file that is already on the page. */
export type ShotView = { link: HTMLAnchorElement; src: string; name: string; caption: string; tone: string; width: number; height: number; preview: string }

const viewOf = (link: HTMLAnchorElement): ShotView => {
  const image = link.querySelector('img')
  const { shot = '', caption = '', tone = '' } = link.dataset
  return {
    link,
    src: link.getAttribute('href') ?? '',
    name: shot,
    caption,
    tone,
    width: Number(image?.getAttribute('width')) || 1,
    height: Number(image?.getAttribute('height')) || 1,
    preview: image?.currentSrc ?? '',
  }
}

/** The set a pressed image belongs to: what it is called, and every image in it in the order of the page. */
export function setOf(link: HTMLAnchorElement): { label: string; shots: readonly ShotView[]; at: number } {
  const set = link.closest<HTMLElement>('[data-shots]')
  const links = set ? [...set.querySelectorAll<HTMLAnchorElement>('a[data-shot]')] : [link]
  return { label: set?.dataset.shots ?? link.dataset.shot ?? '', shots: links.map(viewOf), at: links.indexOf(link) }
}

/** Where the small image is on the screen now, or null when it is out of sight. */
export function thumbnailBox({ link }: ShotView): Box | null {
  const box = link.querySelector('img')?.getBoundingClientRect()
  if (!box || box.width === 0) return null
  const inSight = box.right > 0 && box.bottom > 0 && box.left < window.innerWidth && box.top < window.innerHeight
  return inSight ? { x: box.x, y: box.y, width: box.width, height: box.height } : null
}
