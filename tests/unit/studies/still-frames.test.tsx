// @vitest-environment jsdom
import { NextIntlClientProvider } from 'next-intl'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { STUDY_GROUNDS } from '@/components/scene/studies/registry'
import en from '@/messages/en.json'
import id from '@/messages/id.json'

/** What the server sends for a scene: its still frame, whole, before any script has run. */
describe('the still frame of each study scene', () => {
  for (const slug of Object.keys(STUDY_GROUNDS)) {
    for (const [locale, messages] of [['en', en], ['id', id]] as const) {
      it(`${slug} is drawn in ${locale}, with no number left unfinished`, async () => {
        const { Scene } = await import(`../../../components/scene/studies/${slug}/scene.tsx`)
        const html = renderToStaticMarkup(
          <NextIntlClientProvider locale={locale} messages={messages}>
            <Scene name="name" />
          </NextIntlClientProvider>,
        )
        expect(html).toContain('data-part=')
        expect(html).not.toMatch(/NaN|undefined|Infinity/)
      })
    }
  }
})
